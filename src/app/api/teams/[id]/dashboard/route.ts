import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

    const team = await prisma.team.findUnique({
    where: { id: params.id },
    include: {
      _count: { select: { members: true, responses: true } },
      pulseConfig: true,
      members: {
        select: { id: true, name: true, email: true, role: true },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  // Get latest insight
  const latestInsight = await prisma.weeklyInsight.findFirst({
    where: { teamId: params.id },
    orderBy: { createdAt: "desc" },
  });

  // Get sentiment history (last 12 weeks)
  const insights = await prisma.weeklyInsight.findMany({
    where: { teamId: params.id },
    orderBy: { week: "asc" },
    take: 12,
    select: {
      week: true,
      avgSentiment: true,
      avgRating: true,
      responseRate: true,
      alertLevel: true,
    },
  });

  // Get all responses for theme breakdown
  const allResponses = await prisma.pulseResponse.findMany({
    where: { teamId: params.id },
    select: { themes: true },
  });

  const themeCounts: Record<string, number> = {};
  allResponses.forEach((r) => {
    try {
      const parsed = JSON.parse(r.themes) as string[];
      parsed.forEach((t) => {
        themeCounts[t] = (themeCounts[t] || 0) + 1;
      });
    } catch {
      // ignore
    }
  });

  const themeBreakdown = Object.entries(themeCounts)
    .map(([theme, count]) => ({ theme, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Get pulse history grouped by week (last 8 weeks)
  const responses = await prisma.pulseResponse.findMany({
    where: { teamId: params.id },
    orderBy: { submittedAt: "desc" },
    select: {
      id: true,
      pulseWeek: true,
      rating: true,
      answer1: true,
      answer2: true,
      sentiment: true,
      sentimentScore: true,
      themes: true,
    },
  });

  // Group by week
  const weekMap = new Map<
    string,
    {
      id: string;
      rating: number;
      answer1: string;
      answer2: string | null;
      sentiment: string;
      sentimentScore: number;
      themes: string[];
    }[]
  >();

  responses.forEach((r) => {
    const existing = weekMap.get(r.pulseWeek) || [];
    existing.push({
      id: r.id,
      rating: r.rating,
      answer1: r.answer1,
      answer2: r.answer2,
      sentiment: r.sentiment,
      sentimentScore: r.sentimentScore,
      themes: JSON.parse(r.themes),
    });
    weekMap.set(r.pulseWeek, existing);
  });

  const pulseHistory = Array.from(weekMap.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .slice(0, 8)
    .map(([week, resps]) => ({ week, responses: resps }));

  // Parse latest insight's JSON fields
  let parsedInsight = null;
  if (latestInsight) {
    parsedInsight = {
      ...latestInsight,
      keyThemes: JSON.parse(latestInsight.keyThemes),
      suggestedActions: JSON.parse(latestInsight.suggestedActions),
    };
  }

    return NextResponse.json({
      team: {
        ...team,
        latestInsight: latestInsight
        ? {
            alertLevel: latestInsight.alertLevel,
            avgSentiment: latestInsight.avgSentiment,
            avgRating: latestInsight.avgRating,
            responseRate: latestInsight.responseRate,
            sentimentTrend: latestInsight.sentimentTrend,
            summary: latestInsight.summary,
            week: latestInsight.week,
          }
        : null,
    },
    members: team.members,
    latestInsight: parsedInsight,
    sentimentHistory: insights,
    themeBreakdown,
      pulseHistory,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
