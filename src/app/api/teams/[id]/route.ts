import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const updateTeamSchema = z.object({
  name: z.string().min(1).optional(),
  slackChannelId: z.string().nullable().optional(),
});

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

    return NextResponse.json(team);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }
    const body = await request.json();
    const data = updateTeamSchema.parse(body);

    const team = await prisma.team.update({
      where: { id: params.id },
      data,
      include: {
        _count: { select: { members: true, responses: true } },
      },
    });

    return NextResponse.json(team);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    // Delete related records first
    await prisma.pulseResponse.deleteMany({ where: { teamId: params.id } });
    await prisma.weeklyInsight.deleteMany({ where: { teamId: params.id } });
    await prisma.team.delete({ where: { id: params.id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
