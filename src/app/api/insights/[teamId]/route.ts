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

  const { searchParams } = new URL(request.url);
  const week = searchParams.get("week");

  const whereClause: Record<string, unknown> = { teamId: params.teamId };
  if (week) {
    whereClause.week = week;
  }

  const insights = await prisma.weeklyInsight.findMany({
    where: whereClause,
    include: {
      team: { select: { name: true } },
    },
    orderBy: { week: "desc" },
  });

  const parsed = insights.map((i) => ({
    ...i,
    keyThemes: JSON.parse(i.keyThemes),
    suggestedActions: JSON.parse(i.suggestedActions),
    teamName: i.team.name,
    team: undefined,
  }));

    return NextResponse.json(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
