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

  const alerts = await prisma.weeklyInsight.findMany({
    where: {
      team: { orgId: user.orgId },
      alertLevel: { in: ["yellow", "red"] },
    },
    include: {
      team: { select: { name: true } },
    },
    orderBy: [{ alertLevel: "asc" }, { week: "desc" }],
  });

  const parsed = alerts.map((a) => ({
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

    return NextResponse.json(parsed);
  } catch (error) {
    return handleApiError(error);
  }
}
