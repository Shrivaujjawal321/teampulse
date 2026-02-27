import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { analyzeSentiment } from "@/lib/mock-ai";
import { handleApiError } from "@/lib/api-helpers";

const respondSchema = z.object({
  teamId: z.string().min(1, "Team ID is required"),
  rating: z.number().min(1).max(5),
  answer1: z.string().min(1, "Response is required"),
  answer2: z.string().optional(),
});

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

// This endpoint is PUBLIC - no auth required (anonymity)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const data = respondSchema.parse(body);

    // Verify team exists
    const team = await prisma.team.findUnique({
      where: { id: data.teamId },
    });

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Analyze sentiment using mock AI
    const { sentiment, score, themes } = analyzeSentiment(
      `${data.answer1} ${data.answer2 || ""}`
    );

    const pulseWeek = getCurrentWeek();

    // CRITICAL: No member ID stored - fully anonymous
    const response = await prisma.pulseResponse.create({
      data: {
        teamId: data.teamId,
        pulseWeek,
        rating: data.rating,
        answer1: data.answer1,
        answer2: data.answer2 || null,
        sentiment,
        sentimentScore: score,
        themes: JSON.stringify(themes),
      },
    });

    return NextResponse.json(
      { success: true, id: response.id },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
