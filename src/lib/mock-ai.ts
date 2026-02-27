// Mock AI Sentiment Analysis - simulates OpenAI API

const positiveWords = [
  "great",
  "love",
  "happy",
  "productive",
  "excited",
  "good",
  "well",
  "excellent",
  "motivated",
  "energized",
  "supported",
  "better",
  "amazing",
  "fantastic",
  "wonderful",
  "thriving",
];

const negativeWords = [
  "stressed",
  "frustrated",
  "overwhelmed",
  "difficult",
  "burnout",
  "struggling",
  "disconnected",
  "isolating",
  "unclear",
  "concern",
  "tedious",
  "tired",
  "anxious",
  "worried",
  "unhappy",
  "exhausted",
];

export function analyzeSentiment(text: string): {
  sentiment: string;
  score: number;
  themes: string[];
} {
  const lower = text.toLowerCase();
  let score = 0;

  positiveWords.forEach((w) => {
    if (lower.includes(w)) score += 0.2;
  });
  negativeWords.forEach((w) => {
    if (lower.includes(w)) score -= 0.25;
  });

  score = Math.max(-1, Math.min(1, score));
  score = Math.round(score * 100) / 100;

  const sentiment =
    score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";

  // Theme detection
  const themeMap: Record<string, string[]> = {
    workload: ["workload", "busy", "overloaded", "tasks", "deadline", "overwhelmed"],
    collaboration: ["team", "collaboration", "together", "pair", "group"],
    communication: ["communication", "meetings", "async", "slack", "email", "updates"],
    tooling: ["tools", "tooling", "software", "platform", "system"],
    leadership: ["manager", "leadership", "direction", "priorities", "vision"],
    "work-life-balance": ["balance", "hours", "weekend", "flexible", "burnout", "tired"],
    "career-growth": ["growth", "learning", "career", "skills", "development"],
    "team-culture": ["culture", "fun", "social", "trust", "belonging"],
    productivity: ["productive", "efficient", "focus", "flow", "output"],
    "remote-work": ["remote", "wfh", "home", "office", "hybrid", "disconnected"],
  };

  const themes: string[] = [];
  Object.entries(themeMap).forEach(([theme, keywords]) => {
    if (keywords.some((kw) => lower.includes(kw))) {
      themes.push(theme);
    }
  });

  // If no themes detected, add a default
  if (themes.length === 0) {
    themes.push(sentiment === "positive" ? "team-culture" : sentiment === "negative" ? "workload" : "productivity");
  }

  return { sentiment, score, themes };
}

export function generateWeeklyInsightSummary(
  avgSentiment: number,
  avgRating: number,
  topThemes: string[],
  trend: string,
  responseRate: number
): {
  summary: string;
  suggestedActions: string[];
  alertLevel: string;
} {
  const alertLevel =
    avgSentiment > 0.3 ? "green" : avgSentiment >= 0 ? "yellow" : "red";

  const trendWord =
    trend === "improving"
      ? "improving"
      : trend === "declining"
      ? "declining"
      : "stable";

  const themesStr = topThemes.length > 0 ? topThemes.join(", ") : "general sentiment";

  let summary: string;
  let suggestedActions: string[];

  if (alertLevel === "green") {
    summary = `Team sentiment is ${trendWord} this week with an average rating of ${avgRating.toFixed(1)}/5 and ${responseRate.toFixed(0)}% response rate. Key themes include ${themesStr}. The team appears to be in a healthy state.`;
    suggestedActions = [
      "Celebrate team wins in next standup",
      "Share positive feedback with leadership",
      "Continue current practices",
    ];
  } else if (alertLevel === "yellow") {
    summary = `Team sentiment is ${trendWord} this week with an average rating of ${avgRating.toFixed(1)}/5 and ${responseRate.toFixed(0)}% response rate. Key themes include ${themesStr}. Some areas may need attention to prevent further decline.`;
    suggestedActions = [
      "Schedule a team retrospective",
      "Review current workload distribution",
      "Increase async check-ins",
      "Address specific theme concerns",
    ];
  } else {
    summary = `Team sentiment is ${trendWord} and needs urgent attention. Average rating is ${avgRating.toFixed(1)}/5 with ${responseRate.toFixed(0)}% response rate. Key themes include ${themesStr}. Immediate action recommended.`;
    suggestedActions = [
      "Schedule urgent 1-on-1s with team members",
      "Review and reduce meeting load immediately",
      "Discuss workload concerns with leadership",
      "Plan a team-building activity",
      "Consider temporary workload reduction",
    ];
  }

  return { summary, suggestedActions, alertLevel };
}

// ============================================================
// Phase C: Enhanced AI Insights
// ============================================================

export interface BurnoutRiskResult {
  teamId: string;
  teamName: string;
  overallRisk: number; // 0-100
  riskLevel: "low" | "moderate" | "high" | "critical";
  factors: { factor: string; impact: number; description: string }[];
  individualRisks: { name: string; risk: number; riskLevel: string }[];
}

export interface ActionPlanResult {
  area: string;
  severity: "low" | "moderate" | "high";
  actions: {
    priority: number;
    action: string;
    timeline: string;
    expectedImpact: string;
    owner: string;
  }[];
  estimatedRecoveryWeeks: number;
}

export interface TeamHealthComparison {
  teams: {
    teamId: string;
    teamName: string;
    sentimentScore: number;
    responseRate: number;
    engagementScore: number;
    burnoutRisk: number;
    topThemes: string[];
    trend: string;
  }[];
  bestPerforming: string;
  needsAttention: string;
  insights: string[];
}

export interface EngagementTrendResult {
  dataPoints: {
    week: string;
    engagement: number;
    sentiment: number;
    participation: number;
  }[];
  trend: "improving" | "declining" | "stable" | "volatile";
  prediction: {
    nextWeek: number;
    nextMonth: number;
    confidence: number;
  };
  insights: string[];
}

export function predictBurnoutRisk(
  teamData: {
    teamId: string;
    teamName: string;
    memberCount: number;
    members: { name: string; email: string }[];
  },
  responseHistory: {
    week: string;
    avgSentiment: number;
    avgRating: number;
    responseRate: number;
    themes: string[];
  }[]
): BurnoutRiskResult {
  let riskScore = 30; // baseline

  const recentWeeks = responseHistory.slice(-4);
  const olderWeeks = responseHistory.slice(-8, -4);

  // Factor 1: Declining sentiment
  const recentAvgSentiment =
    recentWeeks.length > 0
      ? recentWeeks.reduce((s, w) => s + w.avgSentiment, 0) / recentWeeks.length
      : 0;
  const olderAvgSentiment =
    olderWeeks.length > 0
      ? olderWeeks.reduce((s, w) => s + w.avgSentiment, 0) / olderWeeks.length
      : 0;

  const sentimentDelta = recentAvgSentiment - olderAvgSentiment;
  if (sentimentDelta < -0.2) riskScore += 20;
  else if (sentimentDelta < -0.1) riskScore += 10;
  else if (sentimentDelta > 0.1) riskScore -= 10;

  // Factor 2: Low average rating
  const recentAvgRating =
    recentWeeks.length > 0
      ? recentWeeks.reduce((s, w) => s + w.avgRating, 0) / recentWeeks.length
      : 3;
  if (recentAvgRating < 2.5) riskScore += 20;
  else if (recentAvgRating < 3.0) riskScore += 10;
  else if (recentAvgRating > 4.0) riskScore -= 10;

  // Factor 3: Low response rates (disengagement)
  const recentResponseRate =
    recentWeeks.length > 0
      ? recentWeeks.reduce((s, w) => s + w.responseRate, 0) / recentWeeks.length
      : 50;
  if (recentResponseRate < 40) riskScore += 15;
  else if (recentResponseRate < 60) riskScore += 5;
  else if (recentResponseRate > 80) riskScore -= 5;

  // Factor 4: Burnout-related themes appearing frequently
  const allThemes = recentWeeks.flatMap((w) => w.themes);
  const burnoutThemes = ["workload", "work-life-balance"];
  const burnoutMentions = allThemes.filter((t) => burnoutThemes.includes(t)).length;
  const burnoutThemeRatio = allThemes.length > 0 ? burnoutMentions / allThemes.length : 0;
  if (burnoutThemeRatio > 0.4) riskScore += 15;
  else if (burnoutThemeRatio > 0.2) riskScore += 8;

  // Factor 5: Negative sentiment in recent responses
  if (recentAvgSentiment < -0.2) riskScore += 15;
  else if (recentAvgSentiment < 0) riskScore += 5;

  riskScore = Math.max(0, Math.min(100, riskScore));

  const riskLevel: BurnoutRiskResult["riskLevel"] =
    riskScore >= 75 ? "critical" : riskScore >= 50 ? "high" : riskScore >= 30 ? "moderate" : "low";

  const factors: BurnoutRiskResult["factors"] = [];

  if (sentimentDelta < -0.1) {
    factors.push({
      factor: "Declining Sentiment",
      impact: Math.abs(sentimentDelta) * 50,
      description: `Sentiment dropped by ${Math.abs(sentimentDelta).toFixed(2)} over the past 4 weeks`,
    });
  }

  if (recentAvgRating < 3.0) {
    factors.push({
      factor: "Low Satisfaction Ratings",
      impact: (3.0 - recentAvgRating) * 20,
      description: `Average rating of ${recentAvgRating.toFixed(1)}/5 indicates low satisfaction`,
    });
  }

  if (recentResponseRate < 60) {
    factors.push({
      factor: "Low Engagement",
      impact: (60 - recentResponseRate) * 0.5,
      description: `Only ${recentResponseRate.toFixed(0)}% response rate suggests disengagement`,
    });
  }

  if (burnoutThemeRatio > 0.2) {
    factors.push({
      factor: "Workload Concerns",
      impact: burnoutThemeRatio * 40,
      description: `${(burnoutThemeRatio * 100).toFixed(0)}% of themes relate to workload/balance`,
    });
  }

  if (factors.length === 0) {
    factors.push({
      factor: "Stable Indicators",
      impact: 0,
      description: "No significant burnout risk factors detected",
    });
  }

  // Generate simulated individual risks based on team data
  const individualRisks = teamData.members.map((member) => {
    // Simulate individual risk with some variance from team risk
    const variance = (hashString(member.email) % 30) - 15;
    const individualScore = Math.max(0, Math.min(100, riskScore + variance));
    return {
      name: member.name,
      risk: individualScore,
      riskLevel:
        individualScore >= 75
          ? "critical"
          : individualScore >= 50
          ? "high"
          : individualScore >= 30
          ? "moderate"
          : "low",
    };
  });

  return {
    teamId: teamData.teamId,
    teamName: teamData.teamName,
    overallRisk: riskScore,
    riskLevel,
    factors,
    individualRisks,
  };
}

export function generateActionPlan(
  lowSentimentAreas: {
    theme: string;
    avgSentiment: number;
    mentionCount: number;
    teamName: string;
  }[]
): ActionPlanResult[] {
  const actionTemplates: Record<
    string,
    { actions: { action: string; timeline: string; expectedImpact: string; owner: string }[]; recoveryWeeks: number }
  > = {
    workload: {
      actions: [
        { action: "Conduct workload audit with each team member", timeline: "This week", expectedImpact: "Identify overloaded individuals", owner: "Team Lead" },
        { action: "Redistribute tasks to balance capacity", timeline: "1-2 weeks", expectedImpact: "Reduce individual overload by 20-30%", owner: "Team Lead" },
        { action: "Review and eliminate low-priority tasks", timeline: "1 week", expectedImpact: "Free up 3-5 hours/week per person", owner: "Product Owner" },
        { action: "Implement no-meeting days (e.g., Focus Fridays)", timeline: "Next sprint", expectedImpact: "Increase deep work time by 20%", owner: "Manager" },
      ],
      recoveryWeeks: 4,
    },
    communication: {
      actions: [
        { action: "Set up structured async updates (daily standups in Slack)", timeline: "This week", expectedImpact: "Reduce unnecessary meetings by 30%", owner: "Team Lead" },
        { action: "Create clear communication guidelines document", timeline: "1 week", expectedImpact: "Improve information flow", owner: "Manager" },
        { action: "Schedule bi-weekly team retrospectives", timeline: "Next week", expectedImpact: "Surface issues early", owner: "Scrum Master" },
      ],
      recoveryWeeks: 3,
    },
    leadership: {
      actions: [
        { action: "Establish weekly 1-on-1s with every direct report", timeline: "This week", expectedImpact: "Increase trust and visibility", owner: "Manager" },
        { action: "Share quarterly roadmap and priorities transparently", timeline: "This month", expectedImpact: "Reduce uncertainty, improve alignment", owner: "Director" },
        { action: "Create career development plans for each team member", timeline: "2-3 weeks", expectedImpact: "Boost motivation and retention", owner: "Manager" },
      ],
      recoveryWeeks: 6,
    },
    "work-life-balance": {
      actions: [
        { action: "Enforce core hours policy (10 AM - 4 PM, flexible otherwise)", timeline: "Immediately", expectedImpact: "Reduce after-hours work by 40%", owner: "Manager" },
        { action: "Review PTO usage and encourage time off", timeline: "This week", expectedImpact: "Prevent burnout escalation", owner: "HR" },
        { action: "Eliminate weekend Slack notifications", timeline: "Immediately", expectedImpact: "Improve disconnection from work", owner: "Team Lead" },
        { action: "Introduce wellness check-ins to standup format", timeline: "Next sprint", expectedImpact: "Normalize discussing well-being", owner: "Scrum Master" },
      ],
      recoveryWeeks: 4,
    },
    collaboration: {
      actions: [
        { action: "Introduce pair programming or buddy system", timeline: "Next sprint", expectedImpact: "Improve knowledge sharing and connection", owner: "Tech Lead" },
        { action: "Schedule monthly cross-team collaboration sessions", timeline: "This month", expectedImpact: "Break silos between teams", owner: "Manager" },
        { action: "Create virtual social events (coffee chats, game time)", timeline: "This week", expectedImpact: "Strengthen team bonds", owner: "Team Lead" },
      ],
      recoveryWeeks: 3,
    },
    "career-growth": {
      actions: [
        { action: "Allocate 10% time for learning and development", timeline: "Next sprint", expectedImpact: "Increase skill development satisfaction", owner: "Manager" },
        { action: "Set up mentorship program within the team", timeline: "2 weeks", expectedImpact: "Accelerate career growth", owner: "HR" },
        { action: "Create clear promotion criteria and share with team", timeline: "This month", expectedImpact: "Reduce uncertainty about career path", owner: "Director" },
      ],
      recoveryWeeks: 8,
    },
    "team-culture": {
      actions: [
        { action: "Establish team values and norms collaboratively", timeline: "This week", expectedImpact: "Improve sense of belonging", owner: "Team Lead" },
        { action: "Recognize and celebrate individual contributions publicly", timeline: "Ongoing", expectedImpact: "Boost morale by 15-20%", owner: "Manager" },
        { action: "Host monthly retrospectives focused on team dynamics", timeline: "This month", expectedImpact: "Surface and address cultural issues", owner: "Scrum Master" },
      ],
      recoveryWeeks: 5,
    },
    productivity: {
      actions: [
        { action: "Audit and reduce meeting load by 25%", timeline: "This week", expectedImpact: "Reclaim 5+ hours/week for focused work", owner: "Manager" },
        { action: "Implement time-boxing for all meetings", timeline: "Immediately", expectedImpact: "Reduce meeting overrun", owner: "Team Lead" },
        { action: "Review and optimize development toolchain", timeline: "2 weeks", expectedImpact: "Reduce context switching", owner: "Tech Lead" },
      ],
      recoveryWeeks: 3,
    },
    tooling: {
      actions: [
        { action: "Survey team on biggest tooling pain points", timeline: "This week", expectedImpact: "Identify top 3 improvement areas", owner: "Tech Lead" },
        { action: "Allocate sprint capacity for tooling improvements", timeline: "Next sprint", expectedImpact: "Reduce friction in daily workflow", owner: "Product Owner" },
        { action: "Evaluate and pilot new tools for identified gaps", timeline: "2-3 weeks", expectedImpact: "Improve developer experience", owner: "Tech Lead" },
      ],
      recoveryWeeks: 4,
    },
    "remote-work": {
      actions: [
        { action: "Establish virtual water cooler channels", timeline: "This week", expectedImpact: "Reduce isolation feelings", owner: "Team Lead" },
        { action: "Schedule optional daily social standups (15 min)", timeline: "This week", expectedImpact: "Increase team connection", owner: "Scrum Master" },
        { action: "Provide home office stipend or equipment", timeline: "This month", expectedImpact: "Improve remote work environment", owner: "HR" },
      ],
      recoveryWeeks: 4,
    },
  };

  return lowSentimentAreas.map((area) => {
    const template = actionTemplates[area.theme] || actionTemplates.workload;
    const severity: ActionPlanResult["severity"] =
      area.avgSentiment < -0.3 ? "high" : area.avgSentiment < 0 ? "moderate" : "low";

    return {
      area: area.theme,
      severity,
      actions: template.actions.map((a, i) => ({
        priority: i + 1,
        ...a,
      })),
      estimatedRecoveryWeeks: template.recoveryWeeks,
    };
  });
}

export function compareTeamHealth(
  teams: {
    teamId: string;
    teamName: string;
    avgSentiment: number;
    avgRating: number;
    responseRate: number;
    topThemes: string[];
    trend: string;
    memberCount: number;
  }[]
): TeamHealthComparison {
  const comparedTeams = teams.map((team) => {
    const engagementScore = Math.round(
      (team.responseRate * 0.3 +
        ((team.avgSentiment + 1) / 2) * 100 * 0.4 +
        (team.avgRating / 5) * 100 * 0.3) *
        10
    ) / 10;

    const burnoutRisk = Math.round(
      Math.max(
        0,
        Math.min(
          100,
          50 -
            team.avgSentiment * 30 -
            (team.avgRating - 3) * 15 +
            (team.responseRate < 50 ? 20 : 0)
        )
      )
    );

    return {
      teamId: team.teamId,
      teamName: team.teamName,
      sentimentScore: Math.round(((team.avgSentiment + 1) / 2) * 100),
      responseRate: Math.round(team.responseRate),
      engagementScore,
      burnoutRisk,
      topThemes: team.topThemes,
      trend: team.trend,
    };
  });

  const sorted = [...comparedTeams].sort(
    (a, b) => b.engagementScore - a.engagementScore
  );

  const bestPerforming = sorted[0]?.teamName || "N/A";
  const needsAttention = sorted[sorted.length - 1]?.teamName || "N/A";

  const insights: string[] = [];

  if (sorted.length >= 2) {
    const gap = sorted[0].engagementScore - sorted[sorted.length - 1].engagementScore;
    if (gap > 20) {
      insights.push(
        `Significant engagement gap of ${gap.toFixed(1)} points between ${sorted[0].teamName} and ${sorted[sorted.length - 1].teamName}. Consider cross-team knowledge sharing.`
      );
    }
  }

  const highBurnoutTeams = comparedTeams.filter((t) => t.burnoutRisk > 60);
  if (highBurnoutTeams.length > 0) {
    insights.push(
      `${highBurnoutTeams.map((t) => t.teamName).join(", ")} ${highBurnoutTeams.length > 1 ? "show" : "shows"} elevated burnout risk. Immediate intervention recommended.`
    );
  }

  const lowResponseTeams = comparedTeams.filter((t) => t.responseRate < 50);
  if (lowResponseTeams.length > 0) {
    insights.push(
      `${lowResponseTeams.map((t) => t.teamName).join(", ")} ${lowResponseTeams.length > 1 ? "have" : "has"} response rates below 50%. Consider adjusting pulse timing or communication.`
    );
  }

  const decliningTeams = comparedTeams.filter((t) => t.trend === "declining");
  if (decliningTeams.length > 0) {
    insights.push(
      `${decliningTeams.map((t) => t.teamName).join(", ")} ${decliningTeams.length > 1 ? "are" : "is"} showing a declining trend. Monitor closely and schedule check-ins.`
    );
  }

  if (insights.length === 0) {
    insights.push("All teams are performing within healthy ranges. Continue monitoring and maintaining current practices.");
  }

  return {
    teams: comparedTeams,
    bestPerforming,
    needsAttention,
    insights,
  };
}

export function detectEngagementTrends(
  historicalData: {
    week: string;
    avgSentiment: number;
    avgRating: number;
    responseRate: number;
  }[]
): EngagementTrendResult {
  const dataPoints = historicalData.map((d) => ({
    week: d.week,
    engagement: Math.round(
      ((d.avgSentiment + 1) / 2) * 40 + (d.avgRating / 5) * 30 + (d.responseRate / 100) * 30
    ),
    sentiment: Math.round(((d.avgSentiment + 1) / 2) * 100),
    participation: Math.round(d.responseRate),
  }));

  // Determine trend via linear regression on engagement
  let trend: EngagementTrendResult["trend"] = "stable";
  if (dataPoints.length >= 4) {
    const recentHalf = dataPoints.slice(-Math.floor(dataPoints.length / 2));
    const olderHalf = dataPoints.slice(0, Math.floor(dataPoints.length / 2));

    const recentAvg =
      recentHalf.reduce((s, d) => s + d.engagement, 0) / recentHalf.length;
    const olderAvg =
      olderHalf.reduce((s, d) => s + d.engagement, 0) / olderHalf.length;

    const delta = recentAvg - olderAvg;

    // Check for volatility
    const engagements = dataPoints.map((d) => d.engagement);
    const mean = engagements.reduce((s, v) => s + v, 0) / engagements.length;
    const variance =
      engagements.reduce((s, v) => s + (v - mean) ** 2, 0) / engagements.length;
    const stddev = Math.sqrt(variance);

    if (stddev > 15) {
      trend = "volatile";
    } else if (delta > 5) {
      trend = "improving";
    } else if (delta < -5) {
      trend = "declining";
    } else {
      trend = "stable";
    }
  }

  // Simple prediction based on trend
  const lastEngagement = dataPoints.length > 0 ? dataPoints[dataPoints.length - 1].engagement : 50;
  const trendDelta =
    trend === "improving" ? 3 : trend === "declining" ? -3 : trend === "volatile" ? 0 : 0;

  const prediction = {
    nextWeek: Math.max(0, Math.min(100, lastEngagement + trendDelta)),
    nextMonth: Math.max(0, Math.min(100, lastEngagement + trendDelta * 4)),
    confidence: trend === "volatile" ? 0.4 : trend === "stable" ? 0.75 : 0.65,
  };

  const insights: string[] = [];
  if (trend === "improving") {
    insights.push("Engagement is on an upward trajectory. The team is responding well to recent changes.");
    insights.push("Predicted engagement next month: " + prediction.nextMonth + "/100.");
  } else if (trend === "declining") {
    insights.push("Engagement is declining. Proactive intervention is recommended before it accelerates.");
    insights.push("Without action, engagement may drop to " + prediction.nextMonth + "/100 within a month.");
  } else if (trend === "volatile") {
    insights.push("Engagement shows high variability. Investigate inconsistent factors such as project cycles or team changes.");
    insights.push("Stabilizing the work environment should be a priority.");
  } else {
    insights.push("Engagement is stable. Maintain current practices and look for opportunities to improve.");
  }

  if (dataPoints.length > 0) {
    const avgParticipation =
      dataPoints.reduce((s, d) => s + d.participation, 0) / dataPoints.length;
    if (avgParticipation < 60) {
      insights.push(
        `Average participation rate is ${avgParticipation.toFixed(0)}%. Improving participation could yield more accurate insights.`
      );
    }
  }

  return { dataPoints, trend, prediction, insights };
}

// Utility: simple string hash for deterministic variation
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}
