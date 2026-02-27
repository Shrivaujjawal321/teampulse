import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  predictBurnoutRisk,
  compareTeamHealth,
  detectEngagementTrends,
} from "@/lib/mock-ai";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { orgId: string };

  // Get team with members
  const team = await prisma.team.findUnique({
    where: { id: params.id },
    include: {
      members: { select: { id: true, name: true, email: true } },
      _count: { select: { members: true } },
    },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  // Get insight history
  const insights = await prisma.weeklyInsight.findMany({
    where: { teamId: params.id },
    orderBy: { week: "asc" },
  });

  const responseHistory = insights.map((i) => ({
    week: i.week,
    avgSentiment: i.avgSentiment,
    avgRating: i.avgRating,
    responseRate: i.responseRate,
    themes: JSON.parse(i.keyThemes) as string[],
  }));

  // 1. Burnout Risk Analysis
  const burnoutRisk = predictBurnoutRisk(
    {
      teamId: team.id,
      teamName: team.name,
      memberCount: team._count.members,
      members: team.members.map((m) => ({ name: m.name, email: m.email })),
    },
    responseHistory
  );

  // 2. Engagement Trends
  const engagementTrends = detectEngagementTrends(
    responseHistory.map((r) => ({
      week: r.week,
      avgSentiment: r.avgSentiment,
      avgRating: r.avgRating,
      responseRate: r.responseRate,
    }))
  );

  // 3. Cross-team comparison (all teams in org)
  const allTeams = await prisma.team.findMany({
    where: { orgId: user.orgId },
    include: {
      _count: { select: { members: true } },
      insights: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
    },
  });

  const teamHealthData = allTeams.map((t) => {
    const latest = t.insights[0];
    return {
      teamId: t.id,
      teamName: t.name,
      avgSentiment: latest?.avgSentiment ?? 0,
      avgRating: latest?.avgRating ?? 3,
      responseRate: latest?.responseRate ?? 0,
      topThemes: latest ? (JSON.parse(latest.keyThemes) as string[]) : [],
      trend: latest?.sentimentTrend ?? "stable",
      memberCount: t._count.members,
    };
  });

  const teamComparison = compareTeamHealth(teamHealthData);

  // 4. Manager effectiveness score (derived from team metrics)
  const latestInsight = insights[insights.length - 1];
  const managerScore = latestInsight
    ? Math.round(
        (((latestInsight.avgSentiment + 1) / 2) * 40 +
          (latestInsight.avgRating / 5) * 30 +
          (latestInsight.responseRate / 100) * 30) *
          10
      ) / 10
    : 50;

    return NextResponse.json({
      teamId: params.id,
      teamName: team.name,
      burnoutRisk,
      engagementTrends,
      teamComparison,
      managerEffectiveness: {
      score: managerScore,
      level:
        managerScore >= 75
          ? "excellent"
          : managerScore >= 60
          ? "good"
          : managerScore >= 40
          ? "needs-improvement"
          : "critical",
      factors: [
        {
          name: "Team Sentiment",
          score: Math.round(((latestInsight?.avgSentiment ?? 0) + 1) / 2 * 100),
        },
        {
          name: "Team Satisfaction",
          score: Math.round(((latestInsight?.avgRating ?? 3) / 5) * 100),
        },
        {
          name: "Team Engagement",
          score: Math.round(latestInsight?.responseRate ?? 0),
        },
        ],
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
