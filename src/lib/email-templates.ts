// Email template generators for TeamPulse notifications

export function surveyReminderTemplate(data: {
  recipientName: string;
  teamName: string;
  dueDate: string;
  pulseUrl: string;
}): { subject: string; html: string; text: string } {
  return {
    subject: `[TeamPulse] Pulse survey due for ${data.teamName}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #4F46E5; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">TeamPulse</h1>
        </div>
        <div style="padding: 24px; background: #ffffff; border: 1px solid #E5E7EB;">
          <h2 style="color: #1F2937; margin-top: 0;">Hi ${data.recipientName},</h2>
          <p style="color: #4B5563; font-size: 16px; line-height: 1.6;">
            Your weekly pulse survey for <strong>${data.teamName}</strong> is ready.
            Please take a moment to share how you are feeling about work this week.
          </p>
          <p style="color: #6B7280; font-size: 14px;">
            Due by: <strong>${data.dueDate}</strong>
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.pulseUrl}" style="background: #4F46E5; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
              Complete Your Pulse
            </a>
          </div>
          <p style="color: #9CA3AF; font-size: 13px;">
            Your responses are anonymous and help your team lead understand team health.
          </p>
        </div>
        <div style="padding: 16px; text-align: center; color: #9CA3AF; font-size: 12px;">
          TeamPulse - Team Health Analytics
        </div>
      </div>
    `,
    text: `Hi ${data.recipientName},\n\nYour weekly pulse survey for ${data.teamName} is ready. Due by: ${data.dueDate}.\n\nComplete your pulse at: ${data.pulseUrl}\n\nYour responses are anonymous.\n\n- TeamPulse`,
  };
}

export function reviewNotificationTemplate(data: {
  recipientName: string;
  reviewerName: string;
  period: string;
  reviewUrl: string;
}): { subject: string; html: string; text: string } {
  return {
    subject: `[TeamPulse] Performance review assigned - ${data.period}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #4F46E5; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">TeamPulse</h1>
        </div>
        <div style="padding: 24px; background: #ffffff; border: 1px solid #E5E7EB;">
          <h2 style="color: #1F2937; margin-top: 0;">Hi ${data.recipientName},</h2>
          <p style="color: #4B5563; font-size: 16px; line-height: 1.6;">
            A performance review has been assigned to you by <strong>${data.reviewerName}</strong>
            for the period: <strong>${data.period}</strong>.
          </p>
          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.reviewUrl}" style="background: #4F46E5; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
              View Review
            </a>
          </div>
        </div>
        <div style="padding: 16px; text-align: center; color: #9CA3AF; font-size: 12px;">
          TeamPulse - Team Health Analytics
        </div>
      </div>
    `,
    text: `Hi ${data.recipientName},\n\nA performance review has been assigned to you by ${data.reviewerName} for period: ${data.period}.\n\nView it at: ${data.reviewUrl}\n\n- TeamPulse`,
  };
}

export function weeklyDigestTemplate(data: {
  recipientName: string;
  orgName: string;
  weekLabel: string;
  teamSummaries: {
    teamName: string;
    alertLevel: string;
    avgRating: number;
    responseRate: number;
    trend: string;
  }[];
  topAlerts: { teamName: string; message: string }[];
  dashboardUrl: string;
}): { subject: string; html: string; text: string } {
  const teamRows = data.teamSummaries
    .map(
      (t) => `
      <tr>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E5E7EB; font-weight: 500;">${t.teamName}</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E5E7EB; text-align: center;">
          <span style="display: inline-block; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; background: ${
            t.alertLevel === "green"
              ? "#DCFCE7; color: #166534"
              : t.alertLevel === "yellow"
              ? "#FEF9C3; color: #854D0E"
              : "#FEE2E2; color: #991B1B"
          };">
            ${t.alertLevel === "green" ? "Healthy" : t.alertLevel === "yellow" ? "Caution" : "At Risk"}
          </span>
        </td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E5E7EB; text-align: center;">${t.avgRating.toFixed(1)}/5</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E5E7EB; text-align: center;">${t.responseRate.toFixed(0)}%</td>
        <td style="padding: 8px 12px; border-bottom: 1px solid #E5E7EB; text-align: center; text-transform: capitalize;">${t.trend}</td>
      </tr>`
    )
    .join("");

  const alertList = data.topAlerts
    .map(
      (a) =>
        `<li style="margin-bottom: 8px; color: #991B1B;"><strong>${a.teamName}:</strong> ${a.message}</li>`
    )
    .join("");

  return {
    subject: `[TeamPulse] Weekly Digest - ${data.weekLabel}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 700px; margin: 0 auto;">
        <div style="background: #4F46E5; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">TeamPulse Weekly Digest</h1>
          <p style="color: #C7D2FE; margin: 4px 0 0 0; font-size: 14px;">${data.orgName} - ${data.weekLabel}</p>
        </div>
        <div style="padding: 24px; background: #ffffff; border: 1px solid #E5E7EB;">
          <h2 style="color: #1F2937; margin-top: 0;">Hi ${data.recipientName},</h2>
          <p style="color: #4B5563; font-size: 16px; line-height: 1.6;">
            Here is your weekly team health summary:
          </p>

          <table style="width: 100%; border-collapse: collapse; margin: 16px 0;">
            <thead>
              <tr style="background: #F9FAFB;">
                <th style="padding: 8px 12px; text-align: left; font-size: 13px; color: #6B7280; border-bottom: 2px solid #E5E7EB;">Team</th>
                <th style="padding: 8px 12px; text-align: center; font-size: 13px; color: #6B7280; border-bottom: 2px solid #E5E7EB;">Status</th>
                <th style="padding: 8px 12px; text-align: center; font-size: 13px; color: #6B7280; border-bottom: 2px solid #E5E7EB;">Rating</th>
                <th style="padding: 8px 12px; text-align: center; font-size: 13px; color: #6B7280; border-bottom: 2px solid #E5E7EB;">Response</th>
                <th style="padding: 8px 12px; text-align: center; font-size: 13px; color: #6B7280; border-bottom: 2px solid #E5E7EB;">Trend</th>
              </tr>
            </thead>
            <tbody>${teamRows}</tbody>
          </table>

          ${
            data.topAlerts.length > 0
              ? `
            <div style="background: #FEF2F2; border: 1px solid #FECACA; border-radius: 8px; padding: 16px; margin: 16px 0;">
              <h3 style="color: #991B1B; margin-top: 0; font-size: 15px;">Alerts</h3>
              <ul style="padding-left: 20px; margin: 0;">${alertList}</ul>
            </div>
          `
              : ""
          }

          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.dashboardUrl}" style="background: #4F46E5; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
              View Dashboard
            </a>
          </div>
        </div>
        <div style="padding: 16px; text-align: center; color: #9CA3AF; font-size: 12px;">
          TeamPulse - Team Health Analytics
        </div>
      </div>
    `,
    text: `Hi ${data.recipientName},\n\nWeekly Digest for ${data.orgName} - ${data.weekLabel}\n\n${data.teamSummaries
      .map(
        (t) =>
          `${t.teamName}: ${t.alertLevel} | Rating: ${t.avgRating.toFixed(1)}/5 | Response: ${t.responseRate.toFixed(0)}% | Trend: ${t.trend}`
      )
      .join("\n")}\n\n${
      data.topAlerts.length > 0
        ? "Alerts:\n" + data.topAlerts.map((a) => `- ${a.teamName}: ${a.message}`).join("\n")
        : ""
    }\n\nView dashboard: ${data.dashboardUrl}\n\n- TeamPulse`,
  };
}

export function lowSentimentAlertTemplate(data: {
  recipientName: string;
  teamName: string;
  alertLevel: string;
  avgSentiment: number;
  avgRating: number;
  suggestedActions: string[];
  dashboardUrl: string;
}): { subject: string; html: string; text: string } {
  const actionItems = data.suggestedActions
    .map(
      (a, i) =>
        `<li style="margin-bottom: 6px; color: #4B5563;">${i + 1}. ${a}</li>`
    )
    .join("");

  return {
    subject: `[TeamPulse] Alert: ${data.teamName} needs attention`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <div style="background: #DC2626; padding: 24px; text-align: center;">
          <h1 style="color: white; margin: 0; font-size: 24px;">TeamPulse Alert</h1>
        </div>
        <div style="padding: 24px; background: #ffffff; border: 1px solid #E5E7EB;">
          <h2 style="color: #1F2937; margin-top: 0;">Hi ${data.recipientName},</h2>
          <p style="color: #4B5563; font-size: 16px; line-height: 1.6;">
            <strong>${data.teamName}</strong> has been flagged as
            <span style="color: ${data.alertLevel === "red" ? "#DC2626" : "#D97706"}; font-weight: 600;">
              ${data.alertLevel === "red" ? "At Risk" : "Caution"}
            </span>.
          </p>

          <div style="background: #FEF2F2; border-radius: 8px; padding: 16px; margin: 16px 0;">
            <p style="margin: 0 0 4px 0; font-size: 14px; color: #6B7280;">Average Sentiment</p>
            <p style="margin: 0; font-size: 24px; font-weight: 700; color: #991B1B;">${data.avgSentiment.toFixed(2)}</p>
          </div>

          <h3 style="color: #1F2937; font-size: 16px;">Recommended Actions:</h3>
          <ul style="padding-left: 0; list-style: none;">${actionItems}</ul>

          <div style="text-align: center; margin: 32px 0;">
            <a href="${data.dashboardUrl}" style="background: #DC2626; color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 16px;">
              View Team Dashboard
            </a>
          </div>
        </div>
        <div style="padding: 16px; text-align: center; color: #9CA3AF; font-size: 12px;">
          TeamPulse - Team Health Analytics
        </div>
      </div>
    `,
    text: `Hi ${data.recipientName},\n\n${data.teamName} has been flagged as ${data.alertLevel === "red" ? "At Risk" : "Caution"}.\n\nAvg Sentiment: ${data.avgSentiment.toFixed(2)}\nAvg Rating: ${data.avgRating.toFixed(1)}/5\n\nRecommended Actions:\n${data.suggestedActions.map((a, i) => `${i + 1}. ${a}`).join("\n")}\n\nView dashboard: ${data.dashboardUrl}\n\n- TeamPulse`,
  };
}
