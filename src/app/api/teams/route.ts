import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createTeamSchema = z.object({
  name: z.string().min(1, "Team name is required"),
  members: z
    .array(
      z.object({
        name: z.string().min(1),
        email: z.string().email(),
      })
    )
    .optional(),
});

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { orgId: string };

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
        select: {
          alertLevel: true,
          avgSentiment: true,
          avgRating: true,
          responseRate: true,
          sentimentTrend: true,
          summary: true,
          week: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const teamsWithInsight = teams.map((t) => ({
    ...t,
    latestInsight: t.insights[0] || null,
    insights: undefined,
  }));

    return NextResponse.json(teamsWithInsight);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { id: string; orgId: string };
    const body = await request.json();
    const data = createTeamSchema.parse(body);

    const team = await prisma.team.create({
      data: {
        orgId: user.orgId,
        name: data.name,
        managerId: user.id,
        pulseConfig: {
          create: {
            question1: "How are you feeling about work this week?",
            question2: "What could be improved?",
            scheduleDay: "monday",
            scheduleTime: "09:00",
            channel: "email",
            isActive: true,
          },
        },
        members: data.members
          ? {
              create: data.members.map((m) => ({
                name: m.name,
                email: m.email,
                role: "member",
              })),
            }
          : undefined,
      },
      include: {
        _count: { select: { members: true, responses: true } },
        pulseConfig: true,
      },
    });

    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
