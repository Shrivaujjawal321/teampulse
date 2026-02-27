import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateActionPlan } from "@/lib/mock-ai";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const actionPlanSchema = z.object({
  teamId: z.string().min(1, "Team ID is required"),
  themes: z
    .array(z.string())
    .min(1, "At least one theme is required")
    .optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }
    const body = await request.json();
    const data = actionPlanSchema.parse(body);

    // Get team and latest insight
    const team = await prisma.team.findUnique({
      where: { id: data.teamId },
      select: { id: true, name: true },
    });

    if (!team) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    // Gather theme data from responses
    const responses = await prisma.pulseResponse.findMany({
      where: { teamId: data.teamId },
      select: { themes: true, sentimentScore: true },
      orderBy: { submittedAt: "desc" },
      take: 50,
    });

    // Compute per-theme sentiment averages
    const themeData: Record<string, { totalSentiment: number; count: number }> = {};
    responses.forEach((r) => {
      try {
        const parsed = JSON.parse(r.themes) as string[];
        parsed.forEach((theme) => {
          if (!themeData[theme]) {
            themeData[theme] = { totalSentiment: 0, count: 0 };
          }
          themeData[theme].totalSentiment += r.sentimentScore;
          themeData[theme].count += 1;
        });
      } catch {
        // ignore
      }
    });

    // Filter to low-sentiment areas or requested themes
    let lowSentimentAreas = Object.entries(themeData)
      .map(([theme, d]) => ({
        theme,
        avgSentiment: d.totalSentiment / d.count,
        mentionCount: d.count,
        teamName: team.name,
      }))
      .sort((a, b) => a.avgSentiment - b.avgSentiment);

    if (data.themes && data.themes.length > 0) {
      lowSentimentAreas = lowSentimentAreas.filter((a) =>
        data.themes!.includes(a.theme)
      );
    } else {
      // Default: take the 3 lowest sentiment themes
      lowSentimentAreas = lowSentimentAreas.slice(0, 3);
    }

    if (lowSentimentAreas.length === 0) {
      return NextResponse.json(
        { error: "No theme data found for this team" },
        { status: 400 }
      );
    }

    const actionPlans = generateActionPlan(lowSentimentAreas);

    return NextResponse.json({
      teamId: team.id,
      teamName: team.name,
      generatedAt: new Date().toISOString(),
      plans: actionPlans,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
