import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const updateConfigSchema = z.object({
  question1: z.string().min(1).optional(),
  question2: z.string().min(1).optional(),
  scheduleDay: z
    .enum(["monday", "tuesday", "wednesday", "thursday", "friday"])
    .optional(),
  scheduleTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  channel: z.enum(["slack", "email", "both"]).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const config = await prisma.pulseConfig.findUnique({
      where: { teamId: params.teamId },
      include: {
        team: { select: { name: true } },
      },
    });

    if (!config) {
      return NextResponse.json(
        { error: "Config not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ...config,
      teamName: config.team.name,
      team: undefined,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { teamId: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const body = await request.json();
    const data = updateConfigSchema.parse(body);

    const config = await prisma.pulseConfig.update({
      where: { teamId: params.teamId },
      data,
    });

    return NextResponse.json(config);
  } catch (error) {
    return handleApiError(error);
  }
}
