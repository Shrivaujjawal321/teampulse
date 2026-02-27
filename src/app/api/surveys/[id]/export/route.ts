import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

  // params.id is the teamId for which we export survey data
  const teamId = params.id;

  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: { name: true },
  });

  if (!team) {
    return NextResponse.json({ error: "Team not found" }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const week = searchParams.get("week");

  const whereClause: Record<string, unknown> = { teamId };
  if (week) {
    whereClause.pulseWeek = week;
  }

  const responses = await prisma.pulseResponse.findMany({
    where: whereClause,
    orderBy: { submittedAt: "desc" },
  });

  if (responses.length === 0) {
    return NextResponse.json(
      { error: "No responses found" },
      { status: 404 }
    );
  }

  // Build CSV
  const headers = [
    "Response ID",
    "Team",
    "Week",
    "Rating",
    "Response",
    "Improvement Suggestion",
    "Sentiment",
    "Sentiment Score",
    "Themes",
    "Submitted At",
  ];

  const escapeCSV = (value: string): string => {
    if (value.includes(",") || value.includes('"') || value.includes("\n")) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  };

  const rows = responses.map((r) => {
    let themes: string[] = [];
    try {
      themes = JSON.parse(r.themes);
    } catch {
      // ignore
    }

    return [
      r.id,
      escapeCSV(team.name),
      r.pulseWeek,
      String(r.rating),
      escapeCSV(r.answer1),
      escapeCSV(r.answer2 || ""),
      r.sentiment,
      String(r.sentimentScore),
      escapeCSV(themes.join("; ")),
      r.submittedAt.toISOString(),
    ].join(",");
  });

  const csv = [headers.join(","), ...rows].join("\n");

  const filename = `survey-export-${team.name.toLowerCase().replace(/\s+/g, "-")}-${week || "all"}-${new Date().toISOString().split("T")[0]}.csv`;

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
