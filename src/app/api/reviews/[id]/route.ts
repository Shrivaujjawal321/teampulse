import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

const updateReviewSchema = z.object({
  ratings: z.record(z.number().min(1).max(5)).optional(),
  overallRating: z.number().min(1).max(5).optional(),
  strengths: z.string().optional(),
  improvements: z.string().optional(),
  goals: z.array(z.string()).optional(),
  managerNotes: z.string().optional(),
  status: z.enum(["draft", "in-progress", "completed"]).optional(),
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

    const review = await prisma.performanceReview.findUnique({
      where: { id: params.id },
    });

    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }

    return NextResponse.json({
      ...review,
      ratings: JSON.parse(review.ratings),
      goals: JSON.parse(review.goals),
    });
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
    const data = updateReviewSchema.parse(body);

    const updateData: Record<string, unknown> = {};
    if (data.ratings !== undefined) updateData.ratings = JSON.stringify(data.ratings);
    if (data.overallRating !== undefined) updateData.overallRating = data.overallRating;
    if (data.strengths !== undefined) updateData.strengths = data.strengths;
    if (data.improvements !== undefined) updateData.improvements = data.improvements;
    if (data.goals !== undefined) updateData.goals = JSON.stringify(data.goals);
    if (data.managerNotes !== undefined) updateData.managerNotes = data.managerNotes;
    if (data.status !== undefined) updateData.status = data.status;

    const review = await prisma.performanceReview.update({
      where: { id: params.id },
      data: updateData,
    });

    return NextResponse.json({
      ...review,
      ratings: JSON.parse(review.ratings),
      goals: JSON.parse(review.goals),
    });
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

    await prisma.performanceReview.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
