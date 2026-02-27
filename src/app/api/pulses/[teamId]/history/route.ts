import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  const team = await prisma.team.findUnique({
    where: { id: params.teamId },
    select: { name: true, _count: { select: { members: true } } },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  const insights = await prisma.weeklyInsight.findMany({
    where: { teamId: params.teamId },
    orderBy: { week: "desc" },
    select: {
      week: true,
      responseRate: true,
      avgSentiment: true,
      avgRating: true,
      alertLevel: true,
    },
  });

  const history = insights.map((i) => ({
    week: i.week,
    teamId: params.teamId,
    teamName: team.name,
    responseCount: Math.round((i.responseRate / 100) * team._count.members),
    responseRate: i.responseRate,
    avgSentiment: i.avgSentiment,
    avgRating: i.avgRating,
    alertLevel: i.alertLevel,
  }));

    return NextResponse.json(history);
  } catch (error) {
    return handleApiError(error);
  }
}
