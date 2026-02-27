import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateWeeklyInsightSummary } from "@/lib/mock-ai";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

function getCurrentWeek(): string {
  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor(
    (now.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)
  );
  const week = Math.ceil((dayOfYear + startOfYear.getDay() + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export async function POST(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const currentWeek = getCurrentWeek();

  // Get team member count
  const team = await prisma.team.findUnique({
    where: { id: params.teamId },
    include: { _count: { select: { members: true } } },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  // Get current week responses
  const responses = await prisma.pulseResponse.findMany({
    where: {
      teamId: params.teamId,
      pulseWeek: currentWeek,
    },
  });

  if (responses.length === 0) {
    return NextResponse.json(
      { error: "No responses for current week" },
      { status: 400 }
    );
  }

  const avgRating =
    responses.reduce((sum, r) => sum + r.rating, 0) / responses.length;
  const avgSentiment =
    responses.reduce((sum, r) => sum + r.sentimentScore, 0) / responses.length;
  const responseRate = (responses.length / team._count.members) * 100;

  // Collect themes
  const themeCounts: Record<string, number> = {};
  responses.forEach((r) => {
    try {
      const parsed = JSON.parse(r.themes) as string[];
      parsed.forEach((t) => {
        themeCounts[t] = (themeCounts[t] || 0) + 1;
      });
    } catch {
      // ignore
    }
  });

  const topThemes = Object.entries(themeCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 4)
    .map(([theme]) => theme);

  // Determine trend by comparing to last week
  const lastInsight = await prisma.weeklyInsight.findFirst({
    where: {
      teamId: params.teamId,
      week: { not: currentWeek },
    },
    orderBy: { createdAt: "desc" },
  });

  let trend = "stable";
  if (lastInsight) {
    if (avgSentiment > lastInsight.avgSentiment + 0.1) trend = "improving";
    else if (avgSentiment < lastInsight.avgSentiment - 0.1) trend = "declining";
  }

  // Generate mock AI insight
  const { summary, suggestedActions, alertLevel } =
    generateWeeklyInsightSummary(
      avgSentiment,
      avgRating,
      topThemes,
      trend,
      responseRate
    );

  // Upsert insight for current week
  const insight = await prisma.weeklyInsight.upsert({
    where: {
      id: `${params.teamId}-${currentWeek}`,
    },
    create: {
      teamId: params.teamId,
      week: currentWeek,
      responseRate: Math.round(responseRate * 10) / 10,
      avgSentiment: Math.round(avgSentiment * 100) / 100,
      avgRating: Math.round(avgRating * 10) / 10,
      sentimentTrend: trend,
      summary,
      keyThemes: JSON.stringify(topThemes),
      suggestedActions: JSON.stringify(suggestedActions),
      alertLevel,
    },
    update: {
      responseRate: Math.round(responseRate * 10) / 10,
      avgSentiment: Math.round(avgSentiment * 100) / 100,
      avgRating: Math.round(avgRating * 10) / 10,
      sentimentTrend: trend,
      summary,
      keyThemes: JSON.stringify(topThemes),
      suggestedActions: JSON.stringify(suggestedActions),
      alertLevel,
    },
  });

    return NextResponse.json({
      ...insight,
      keyThemes: topThemes,
      suggestedActions,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
