import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { orgId: string };

  // Get teams with latest insights
  const teams = await prisma.team.findMany({
    where: { orgId: user.orgId },
    include: {
      _count: { select: { members: true, responses: true } },
      pulseConfig: {
        select: {
          id: true,
          isActive: true,
          scheduleDay: true,
          scheduleTime: true,
          channel: true,
        },
      },
      insights: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const totalTeams = teams.length;
  const totalMembers = teams.reduce((sum, t) => sum + t._count.members, 0);

  const teamsWithInsight = teams.map((t) => {
    const latest = t.insights[0] || null;
    return {
      ...t,
      latestInsight: latest
        ? {
            alertLevel: latest.alertLevel,
            avgSentiment: latest.avgSentiment,
            avgRating: latest.avgRating,
            responseRate: latest.responseRate,
            sentimentTrend: latest.sentimentTrend,
            summary: latest.summary,
            week: latest.week,
          }
        : null,
      insights: undefined,
    };
  });

  const teamsWithLatest = teamsWithInsight.filter((t) => t.latestInsight);
  const avgResponseRate =
    teamsWithLatest.length > 0
      ? teamsWithLatest.reduce(
          (sum, t) => sum + (t.latestInsight?.responseRate || 0),
          0
        ) / teamsWithLatest.length
      : 0;

  const teamsNeedingAttention = teamsWithInsight.filter(
    (t) =>
      t.latestInsight?.alertLevel === "red" ||
      t.latestInsight?.alertLevel === "yellow"
  ).length;

  // Get sentiment trends for all teams (last 12 weeks)
  const allInsights = await prisma.weeklyInsight.findMany({
    where: { team: { orgId: user.orgId } },
    include: { team: { select: { name: true } } },
    orderBy: { week: "asc" },
  });

  // Group by week for trend chart
  const weekMap = new Map<string, Record<string, number | string>>();
  allInsights.forEach((i) => {
    const existing = weekMap.get(i.week) || { week: i.week };
    existing[i.team.name] = i.avgSentiment;
    weekMap.set(i.week, existing);
  });

  const sentimentTrends = Array.from(weekMap.values())
    .sort((a, b) => (a.week as string).localeCompare(b.week as string))
    .slice(-12);

  // Get active alerts
  const alerts = await prisma.weeklyInsight.findMany({
    where: {
      team: { orgId: user.orgId },
      alertLevel: { in: ["red"] },
    },
    include: { team: { select: { name: true } } },
    orderBy: { week: "desc" },
    take: 5,
  });

  const parsedAlerts = alerts.map((a) => ({
    id: a.id,
    teamId: a.teamId,
    teamName: a.team.name,
    alertLevel: a.alertLevel,
    week: a.week,
    summary: a.summary,
    suggestedActions: JSON.parse(a.suggestedActions),
    avgSentiment: a.avgSentiment,
    avgRating: a.avgRating,
    responseRate: a.responseRate,
  }));

    return NextResponse.json({
      totalTeams,
      totalMembers,
      avgResponseRate: Math.round(avgResponseRate * 10) / 10,
      teamsNeedingAttention,
      teams: teamsWithInsight,
      sentimentTrends,
      alerts: parsedAlerts,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
