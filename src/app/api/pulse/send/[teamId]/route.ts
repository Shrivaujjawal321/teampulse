import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

// Mock "send pulse" - in production this would send Slack/email
export async function POST(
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
    include: {
      members: true,
      pulseConfig: true,
    },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  // Mock: Log the send action
  console.log(`[MOCK] Sending pulse to team "${team.name}"`);
  console.log(`[MOCK] Channel: ${team.pulseConfig?.channel || "email"}`);
  console.log(`[MOCK] Members: ${team.members.map((m) => m.email).join(", ")}`);
  console.log(`[MOCK] Q1: ${team.pulseConfig?.question1}`);
  console.log(`[MOCK] Q2: ${team.pulseConfig?.question2}`);

    return NextResponse.json({
      success: true,
      message: `Pulse sent to ${team.members.length} members of ${team.name} via ${team.pulseConfig?.channel || "email"}`,
      sentTo: team.members.map((m) => m.email),
    });
  } catch (error) {
    return handleApiError(error);
  }
}
