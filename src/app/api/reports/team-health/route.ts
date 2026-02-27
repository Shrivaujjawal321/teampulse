import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { handleApiError, unauthorized } from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return unauthorized();
    }

    const user = session.user as { orgId: string; name: string; orgName: string };
  const { searchParams } = new URL(request.url);
  const teamId = searchParams.get("teamId");

  // Get teams
  const whereClause: Record<string, unknown> = { orgId: user.orgId };
  if (teamId) whereClause.id = teamId;

  const teams = await prisma.team.findMany({
    where: whereClause,
    include: {
      _count: { select: { members: true, responses: true } },
      insights: {
        orderBy: { week: "desc" },
        take: 12,
      },
      members: {
        select: { name: true, email: true, role: true },
      },
    },
  });

  const generatedAt = new Date().toISOString();
  const reportDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Build HTML report
  let teamsHtml = "";
  for (const team of teams) {
    const latest = team.insights[0];
    const alertColor =
      latest?.alertLevel === "green"
        ? "#22C55E"
        : latest?.alertLevel === "yellow"
        ? "#EAB308"
        : latest?.alertLevel === "red"
        ? "#EF4444"
        : "#9CA3AF";
    const alertLabel =
      latest?.alertLevel === "green"
        ? "Healthy"
        : latest?.alertLevel === "yellow"
        ? "Caution"
        : latest?.alertLevel === "red"
        ? "At Risk"
        : "No Data";

    const themes = latest ? JSON.parse(latest.keyThemes) : [];
    const actions = latest ? JSON.parse(latest.suggestedActions) : [];

    // Build mini sentiment chart (text-based)
    const sentimentHistory = team.insights
      .slice()
      .reverse()
      .map(
        (i) =>
          `<td style="padding: 4px 6px; text-align: center; font-size: 12px; border: 1px solid #E5E7EB; background: ${
            i.avgSentiment > 0.3
              ? "#DCFCE7"
              : i.avgSentiment >= 0
              ? "#FEF9C3"
              : "#FEE2E2"
          };">${i.avgSentiment.toFixed(2)}</td>`
      )
      .join("");

    const weekHeaders = team.insights
      .slice()
      .reverse()
      .map(
        (i) =>
          `<th style="padding: 4px 6px; font-size: 11px; color: #6B7280; border: 1px solid #E5E7EB; background: #F9FAFB;">${i.week.split("-W")[1] ? "W" + i.week.split("-W")[1] : i.week}</th>`
      )
      .join("");

    teamsHtml += `
      <div style="page-break-inside: avoid; margin-bottom: 32px; border: 1px solid #E5E7EB; border-radius: 8px; overflow: hidden;">
        <div style="background: #F9FAFB; padding: 16px 20px; border-bottom: 1px solid #E5E7EB; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <h2 style="margin: 0; font-size: 20px; color: #1F2937;">${team.name}</h2>
            <p style="margin: 4px 0 0 0; font-size: 14px; color: #6B7280;">${team._count.members} members | ${team._count.responses} total responses</p>
          </div>
          <div style="display: inline-block; padding: 4px 16px; border-radius: 20px; font-weight: 700; font-size: 14px; color: white; background: ${alertColor};">
            ${alertLabel}
          </div>
        </div>
        <div style="padding: 20px;">
          ${
            latest
              ? `
            <div style="display: flex; gap: 24px; margin-bottom: 20px; flex-wrap: wrap;">
              <div style="flex: 1; min-width: 120px; text-align: center; padding: 12px; background: #F0F9FF; border-radius: 8px;">
                <p style="margin: 0; font-size: 12px; color: #6B7280;">Avg Sentiment</p>
                <p style="margin: 4px 0 0 0; font-size: 24px; font-weight: 700; color: #1F2937;">${latest.avgSentiment.toFixed(2)}</p>
              </div>
              <div style="flex: 1; min-width: 120px; text-align: center; padding: 12px; background: #F0FDF4; border-radius: 8px;">
                <p style="margin: 0; font-size: 12px; color: #6B7280;">Avg Rating</p>
                <p style="margin: 4px 0 0 0; font-size: 24px; font-weight: 700; color: #1F2937;">${latest.avgRating.toFixed(1)}/5</p>
              </div>
              <div style="flex: 1; min-width: 120px; text-align: center; padding: 12px; background: #FDF4FF; border-radius: 8px;">
                <p style="margin: 0; font-size: 12px; color: #6B7280;">Response Rate</p>
                <p style="margin: 4px 0 0 0; font-size: 24px; font-weight: 700; color: #1F2937;">${latest.responseRate.toFixed(0)}%</p>
              </div>
              <div style="flex: 1; min-width: 120px; text-align: center; padding: 12px; background: #FFFBEB; border-radius: 8px;">
                <p style="margin: 0; font-size: 12px; color: #6B7280;">Trend</p>
                <p style="margin: 4px 0 0 0; font-size: 24px; font-weight: 700; color: #1F2937; text-transform: capitalize;">${latest.sentimentTrend}</p>
              </div>
            </div>

            <div style="margin-bottom: 16px;">
              <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1F2937;">Summary</h3>
              <p style="margin: 0; font-size: 14px; color: #4B5563; line-height: 1.6;">${latest.summary}</p>
            </div>

            <div style="margin-bottom: 16px;">
              <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1F2937;">Key Themes</h3>
              <div>${themes.map((t: string) => `<span style="display: inline-block; margin: 2px 4px 2px 0; padding: 2px 10px; background: #E0E7FF; color: #4338CA; border-radius: 12px; font-size: 13px;">${t}</span>`).join("")}</div>
            </div>

            ${
              actions.length > 0
                ? `
              <div style="margin-bottom: 16px;">
                <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1F2937;">Suggested Actions</h3>
                <ol style="margin: 0; padding-left: 20px;">${actions.map((a: string) => `<li style="font-size: 14px; color: #4B5563; margin-bottom: 4px;">${a}</li>`).join("")}</ol>
              </div>
            `
                : ""
            }

            ${
              team.insights.length > 1
                ? `
              <div>
                <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1F2937;">Sentiment History</h3>
                <table style="width: 100%; border-collapse: collapse;">
                  <thead><tr>${weekHeaders}</tr></thead>
                  <tbody><tr>${sentimentHistory}</tr></tbody>
                </table>
              </div>
            `
                : ""
            }
          `
              : '<p style="color: #9CA3AF; font-style: italic;">No insight data available for this team yet.</p>'
          }

          <div style="margin-top: 16px;">
            <h3 style="margin: 0 0 8px 0; font-size: 15px; color: #1F2937;">Team Members</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="background: #F9FAFB;">
                  <th style="padding: 6px 12px; text-align: left; font-size: 13px; color: #6B7280; border-bottom: 1px solid #E5E7EB;">Name</th>
                  <th style="padding: 6px 12px; text-align: left; font-size: 13px; color: #6B7280; border-bottom: 1px solid #E5E7EB;">Email</th>
                  <th style="padding: 6px 12px; text-align: left; font-size: 13px; color: #6B7280; border-bottom: 1px solid #E5E7EB;">Role</th>
                </tr>
              </thead>
              <tbody>
                ${team.members.map((m) => `<tr><td style="padding: 6px 12px; font-size: 13px; border-bottom: 1px solid #E5E7EB;">${m.name}</td><td style="padding: 6px 12px; font-size: 13px; border-bottom: 1px solid #E5E7EB;">${m.email}</td><td style="padding: 6px 12px; font-size: 13px; border-bottom: 1px solid #E5E7EB; text-transform: capitalize;">${m.role}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>Team Health Report - ${user.orgName}</title>
      <style>
        @media print {
          body { margin: 0; padding: 20px; }
          .no-print { display: none; }
        }
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1F2937; max-width: 900px; margin: 0 auto; padding: 24px; background: #ffffff; }
      </style>
    </head>
    <body>
      <div style="text-align: center; margin-bottom: 32px; padding-bottom: 24px; border-bottom: 2px solid #4F46E5;">
        <h1 style="margin: 0; font-size: 28px; color: #4F46E5;">Team Health Report</h1>
        <p style="margin: 8px 0 0 0; font-size: 16px; color: #6B7280;">${user.orgName}</p>
        <p style="margin: 4px 0 0 0; font-size: 14px; color: #9CA3AF;">Generated on ${reportDate} by ${user.name}</p>
      </div>

      <div style="margin-bottom: 24px; padding: 16px; background: #F0F9FF; border-radius: 8px; border: 1px solid #BAE6FD;">
        <h3 style="margin: 0 0 8px 0; font-size: 16px; color: #0369A1;">Report Overview</h3>
        <p style="margin: 0; font-size: 14px; color: #4B5563;">
          This report covers ${teams.length} team${teams.length > 1 ? "s" : ""} with a total of ${teams.reduce((s, t) => s + t._count.members, 0)} members.
          Data is based on the most recent pulse survey responses and AI-generated insights.
        </p>
      </div>

      ${teamsHtml}

      <div style="text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid #E5E7EB; color: #9CA3AF; font-size: 12px;">
        Generated by TeamPulse | ${generatedAt}
      </div>
    </body>
    </html>
  `;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="team-health-report-${new Date().toISOString().split("T")[0]}.html"`,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
