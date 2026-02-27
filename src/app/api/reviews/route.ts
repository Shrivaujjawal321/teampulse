import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const createReviewSchema = z.object({
  revieweeId: z.string().min(1, "Reviewee is required"),
  revieweeName: z.string().min(1, "Reviewee name is required"),
  teamId: z.string().min(1, "Team is required"),
  period: z.string().min(1, "Period is required"),
  ratings: z.record(z.number().min(1).max(5)).optional(),
  overallRating: z.number().min(1).max(5).optional(),
  strengths: z.string().optional(),
  improvements: z.string().optional(),
  goals: z.array(z.string()).optional(),
  managerNotes: z.string().optional(),
  status: z.enum(["draft", "in-progress", "completed"]).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { id: string; orgId: string };
    const { searchParams } = new URL(request.url);
    const teamId = searchParams.get("teamId");
    const status = searchParams.get("status");

    const whereClause: Record<string, unknown> = { orgId: user.orgId };
    if (teamId) whereClause.teamId = teamId;
    if (status) whereClause.status = status;

    const reviews = await prisma.performanceReview.findMany({
      where: whereClause,
      orderBy: { updatedAt: "desc" },
    });

    const parsed = reviews.map((r) => ({
      ...r,
      ratings: JSON.parse(r.ratings),
      goals: JSON.parse(r.goals),
    }));

    return NextResponse.json(parsed);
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

    const user = session.user as { id: string; orgId: string; name: string };
    const body = await request.json();
    const data = createReviewSchema.parse(body);

    const review = await prisma.performanceReview.create({
      data: {
        orgId: user.orgId,
        reviewerId: user.id,
        reviewerName: user.name,
        revieweeId: data.revieweeId,
        revieweeName: data.revieweeName,
        teamId: data.teamId,
        period: data.period,
        status: data.status || "draft",
        ratings: JSON.stringify(data.ratings || {}),
        overallRating: data.overallRating || 0,
        strengths: data.strengths || "",
        improvements: data.improvements || "",
        goals: JSON.stringify(data.goals || []),
        managerNotes: data.managerNotes || "",
      },
    });

    return NextResponse.json(
      {
        ...review,
        ratings: JSON.parse(review.ratings),
        goals: JSON.parse(review.goals),
      },
      { status: 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}
