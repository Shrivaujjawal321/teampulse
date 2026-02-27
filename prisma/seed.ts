import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function getWeekString(weeksAgo: number): string {
  const now = new Date();
  const target = new Date(now.getTime() - weeksAgo * 7 * 24 * 60 * 60 * 1000);
  const year = target.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const dayOfYear = Math.floor(
    (target.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000)
  );
  const week = Math.ceil((dayOfYear + startOfYear.getDay() + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

const positiveResponses = [
  "I'm feeling great about work this week! The project is moving forward nicely.",
  "Really productive week. Love the collaboration with the team.",
  "Happy with the progress we've made. Excited about the upcoming release.",
  "Things are going well. I feel supported and productive.",
  "Great week! The new tools are making our workflow so much better.",
  "Feeling motivated and energized. The team dynamic is excellent.",
];

const neutralResponses = [
  "It's been an okay week. Nothing major to report.",
  "Average week. Some good moments, some challenges.",
  "Things are steady. Working through the backlog as usual.",
  "Normal week. Getting things done at a regular pace.",
  "Mixed feelings. Some tasks went well, others were a bit tedious.",
];

const negativeResponses = [
  "Feeling stressed about the deadline. We might need more resources.",
  "Frustrated with the communication gaps between teams.",
  "Overwhelmed with the workload. Burnout is becoming a concern.",
  "Difficult week. Too many meetings and not enough focus time.",
  "Struggling with unclear priorities. Need better direction from leadership.",
  "Feeling disconnected from the team. Remote work is isolating sometimes.",
];

const improvementSuggestions = [
  "More async communication, fewer meetings",
  "Better documentation for onboarding",
  "Clearer project priorities",
  "More team social events",
  "Better tooling for code review",
  "Flexible working hours",
  "Regular 1-on-1s with manager",
  "More learning and development time",
  "Reduce context switching",
  "Improve deployment pipeline",
];

const themes = [
  "workload",
  "collaboration",
  "communication",
  "tooling",
  "leadership",
  "work-life-balance",
  "career-growth",
  "team-culture",
  "productivity",
  "remote-work",
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickRandomThemes(): string[] {
  const count = Math.floor(Math.random() * 3) + 1;
  const shuffled = [...themes].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function analyzeSentiment(text: string): {
  sentiment: string;
  score: number;
} {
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
  ];

  const lower = text.toLowerCase();
  let score = 0;
  positiveWords.forEach((w) => {
    if (lower.includes(w)) score += 0.2;
  });
  negativeWords.forEach((w) => {
    if (lower.includes(w)) score -= 0.25;
  });

  score = Math.max(-1, Math.min(1, score));
  const sentiment = score > 0.1 ? "positive" : score < -0.1 ? "negative" : "neutral";
  return { sentiment, score: Math.round(score * 100) / 100 };
}

async function main() {
  // Clean existing data
  await prisma.pulseResponse.deleteMany();
  await prisma.weeklyInsight.deleteMany();
  await prisma.pulseConfig.deleteMany();
  await prisma.member.deleteMany();
  await prisma.team.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const hashedPassword = await bcrypt.hash("password123", 10);

  // Create organization
  const org = await prisma.organization.create({
    data: {
      name: "Acme Remote Co",
      plan: "team",
      slackWorkspaceId: "T12345MOCK",
    },
  });

  // Create users
  const user1 = await prisma.user.create({
    data: {
      orgId: org.id,
      email: "sarah@acme.com",
      password: hashedPassword,
      name: "Sarah Chen",
      role: "admin",
    },
  });

  const user2 = await prisma.user.create({
    data: {
      orgId: org.id,
      email: "mike@acme.com",
      password: hashedPassword,
      name: "Mike Johnson",
      role: "manager",
    },
  });

  // Create teams
  const engineering = await prisma.team.create({
    data: {
      orgId: org.id,
      name: "Engineering",
      managerId: user1.id,
      slackChannelId: "C-ENG-MOCK",
    },
  });

  const design = await prisma.team.create({
    data: {
      orgId: org.id,
      name: "Design",
      managerId: user2.id,
      slackChannelId: "C-DES-MOCK",
    },
  });

  const marketing = await prisma.team.create({
    data: {
      orgId: org.id,
      name: "Marketing",
      managerId: user1.id,
      slackChannelId: "C-MKT-MOCK",
    },
  });

  const teamsList = [engineering, design, marketing];

  // Create members for each team
  const engineeringMembers = [
    { name: "Alex Rivera", email: "alex@acme.com" },
    { name: "Priya Patel", email: "priya@acme.com" },
    { name: "James Wilson", email: "james@acme.com" },
    { name: "Lin Zhang", email: "lin@acme.com" },
    { name: "Emma Davis", email: "emma@acme.com" },
  ];

  const designMembers = [
    { name: "Sofia Martinez", email: "sofia@acme.com" },
    { name: "Kai Nakamura", email: "kai@acme.com" },
    { name: "Olivia Brown", email: "olivia@acme.com" },
    { name: "Noah Garcia", email: "noah@acme.com" },
    { name: "Ava Thompson", email: "ava@acme.com" },
  ];

  const marketingMembers = [
    { name: "Lucas Anderson", email: "lucas@acme.com" },
    { name: "Mia Lee", email: "mia@acme.com" },
    { name: "Ethan Clark", email: "ethan@acme.com" },
    { name: "Isabella Moore", email: "isabella@acme.com" },
    { name: "Liam Harris", email: "liam@acme.com" },
  ];

  const membersByTeam: Record<string, { name: string; email: string }[]> = {
    [engineering.id]: engineeringMembers,
    [design.id]: designMembers,
    [marketing.id]: marketingMembers,
  };

  for (const team of teamsList) {
    const members = membersByTeam[team.id];
    for (const member of members) {
      await prisma.member.create({
        data: {
          teamId: team.id,
          name: member.name,
          email: member.email,
          role: "member",
        },
      });
    }
  }

  // Create pulse configs
  for (const team of teamsList) {
    await prisma.pulseConfig.create({
      data: {
        teamId: team.id,
        question1: "How are you feeling about work this week?",
        question2: "What could be improved?",
        scheduleDay: "monday",
        scheduleTime: "09:00",
        channel: "email",
        isActive: true,
      },
    });
  }

  // Create 12 weeks of pulse responses and insights
  for (let weeksAgo = 11; weeksAgo >= 0; weeksAgo--) {
    const weekStr = getWeekString(weeksAgo);

    for (const team of teamsList) {
      const memberCount = 5;
      // Vary response count (3-5 per week per team)
      const responseCount = Math.floor(Math.random() * 3) + 3;

      const weekResponses: { rating: number; sentiment: string; score: number; themes: string[] }[] = [];

      for (let r = 0; r < responseCount; r++) {
        // Create varied sentiment distribution
        // Engineering: mostly positive, Design: mixed, Marketing: trending negative recently
        let responsePool: string[];
        let rating: number;

        if (team.id === engineering.id) {
          // Engineering: generally positive
          const rand = Math.random();
          if (rand < 0.6) {
            responsePool = positiveResponses;
            rating = Math.floor(Math.random() * 2) + 4; // 4-5
          } else if (rand < 0.85) {
            responsePool = neutralResponses;
            rating = 3;
          } else {
            responsePool = negativeResponses;
            rating = Math.floor(Math.random() * 2) + 1; // 1-2
          }
        } else if (team.id === design.id) {
          // Design: mixed/neutral
          const rand = Math.random();
          if (rand < 0.35) {
            responsePool = positiveResponses;
            rating = Math.floor(Math.random() * 2) + 4;
          } else if (rand < 0.7) {
            responsePool = neutralResponses;
            rating = 3;
          } else {
            responsePool = negativeResponses;
            rating = Math.floor(Math.random() * 2) + 1;
          }
        } else {
          // Marketing: trending negative (more negative in recent weeks)
          const negativeBias = Math.min(0.7, 0.2 + (11 - weeksAgo) * 0.05);
          const rand = Math.random();
          if (rand < 0.2) {
            responsePool = positiveResponses;
            rating = Math.floor(Math.random() * 2) + 4;
          } else if (rand < 1 - negativeBias) {
            responsePool = neutralResponses;
            rating = 3;
          } else {
            responsePool = negativeResponses;
            rating = Math.floor(Math.random() * 2) + 1;
          }
        }

        const answer1 = pickRandom(responsePool);
        const answer2 = pickRandom(improvementSuggestions);
        const { sentiment, score } = analyzeSentiment(answer1);
        const responseThemes = pickRandomThemes();

        weekResponses.push({ rating, sentiment, score, themes: responseThemes });

        await prisma.pulseResponse.create({
          data: {
            teamId: team.id,
            pulseWeek: weekStr,
            rating,
            answer1,
            answer2,
            sentiment,
            sentimentScore: score,
            themes: JSON.stringify(responseThemes),
          },
        });
      }

      // Generate weekly insight
      const avgRating =
        weekResponses.reduce((sum, r) => sum + r.rating, 0) / weekResponses.length;
      const avgSentiment =
        weekResponses.reduce((sum, r) => sum + r.score, 0) / weekResponses.length;
      const responseRate = (responseCount / memberCount) * 100;

      // Determine trend
      let sentimentTrend = "stable";
      if (weeksAgo < 11) {
        // Simple trend based on team
        if (team.id === engineering.id) sentimentTrend = "improving";
        else if (team.id === marketing.id) sentimentTrend = weeksAgo < 4 ? "declining" : "stable";
        else sentimentTrend = "stable";
      }

      // Determine alert level
      let alertLevel = "green";
      if (avgSentiment > 0.3) alertLevel = "green";
      else if (avgSentiment >= 0) alertLevel = "yellow";
      else alertLevel = "red";

      // Collect all themes from responses
      const allThemes = weekResponses.flatMap((r) => r.themes);
      const themeCounts: Record<string, number> = {};
      allThemes.forEach((t) => {
        themeCounts[t] = (themeCounts[t] || 0) + 1;
      });
      const topThemes = Object.entries(themeCounts)
        .sort(([, a], [, b]) => b - a)
        .slice(0, 4)
        .map(([theme]) => theme);

      const trendWord =
        sentimentTrend === "improving"
          ? "improving"
          : sentimentTrend === "declining"
          ? "declining"
          : "stable";

      const summaryTexts = {
        green: `Team sentiment is ${trendWord} this week with an average rating of ${avgRating.toFixed(1)}/5. Key themes include ${topThemes.join(", ")}. Continue fostering the positive team dynamics.`,
        yellow: `Team sentiment is ${trendWord} this week with an average rating of ${avgRating.toFixed(1)}/5. Key themes include ${topThemes.join(", ")}. Consider addressing workload concerns and improving communication.`,
        red: `Team sentiment is ${trendWord} and needs attention. Average rating is ${avgRating.toFixed(1)}/5. Key themes include ${topThemes.join(", ")}. Recommend scheduling 1-on-1s to address burnout and frustration concerns.`,
      };

      const actionsMap = {
        green: [
          "Celebrate team wins in next standup",
          "Share positive feedback with leadership",
        ],
        yellow: [
          "Schedule a team retrospective",
          "Review current workload distribution",
          "Increase async check-ins",
        ],
        red: [
          "Schedule urgent 1-on-1s with team members",
          "Review and reduce meeting load",
          "Discuss workload with leadership",
          "Plan a team-building activity",
        ],
      };

      await prisma.weeklyInsight.create({
        data: {
          teamId: team.id,
          week: weekStr,
          responseRate: Math.round(responseRate * 10) / 10,
          avgSentiment: Math.round(avgSentiment * 100) / 100,
          avgRating: Math.round(avgRating * 10) / 10,
          sentimentTrend,
          summary: summaryTexts[alertLevel as keyof typeof summaryTexts],
          keyThemes: JSON.stringify(topThemes),
          suggestedActions: JSON.stringify(
            actionsMap[alertLevel as keyof typeof actionsMap]
          ),
          alertLevel,
        },
      });
    }
  }

  // ============================================================
  // Phase C: Seed Performance Reviews
  // ============================================================
  await prisma.performanceReview.deleteMany();

  const reviewPeriods = ["Q4 2025", "Q1 2026"];
  const competencies = [
    "Technical Skills",
    "Communication",
    "Collaboration",
    "Problem Solving",
    "Leadership",
    "Initiative",
    "Reliability",
    "Adaptability",
  ];

  const strengthsPool = [
    "Consistently delivers high-quality work ahead of schedule.",
    "Excellent communication skills, both written and verbal.",
    "Natural collaborator who raises the performance of the entire team.",
    "Creative problem solver who finds innovative solutions.",
    "Strong technical foundation with eagerness to learn new technologies.",
    "Reliable and dependable team member who meets commitments.",
  ];

  const improvementsPool = [
    "Could improve time management and prioritization skills.",
    "Would benefit from taking more initiative on cross-team projects.",
    "Documentation practices could be more thorough.",
    "Should work on giving and receiving feedback more openly.",
    "Could improve presentation skills for leadership audiences.",
    "Would benefit from delegating more effectively.",
  ];

  const goalsPool = [
    "Lead a cross-team initiative by end of quarter",
    "Complete advanced certification in core technology",
    "Mentor one junior team member",
    "Improve code review turnaround time to under 24 hours",
    "Present at one company all-hands meeting",
    "Reduce personal task cycle time by 15%",
    "Contribute to open source project related to our stack",
    "Document three key processes for team knowledge base",
  ];

  for (const teamObj of teamsList) {
    const teamMembers = membersByTeam[teamObj.id];
    const managerId = teamObj.managerId;
    const managerName = managerId === user1.id ? "Sarah Chen" : "Mike Johnson";

    for (const member of teamMembers.slice(0, 3)) {
      for (const period of reviewPeriods) {
        const reviewRatings: Record<string, number> = {};
        competencies.forEach((comp) => {
          reviewRatings[comp] = Math.floor(Math.random() * 3) + 3; // 3-5
        });
        const overallRating =
          Math.round(
            (Object.values(reviewRatings).reduce((s, v) => s + v, 0) /
              Object.values(reviewRatings).length) *
              10
          ) / 10;

        const memberGoals = [...goalsPool]
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);

        await prisma.performanceReview.create({
          data: {
            orgId: org.id,
            reviewerId: managerId,
            reviewerName: managerName,
            revieweeId: `member-${member.email.split("@")[0]}`,
            revieweeName: member.name,
            teamId: teamObj.id,
            period,
            status: period === "Q4 2025" ? "completed" : pickRandom(["draft", "in-progress", "completed"]),
            ratings: JSON.stringify(reviewRatings),
            overallRating,
            strengths: pickRandom(strengthsPool),
            improvements: pickRandom(improvementsPool),
            goals: JSON.stringify(memberGoals),
            managerNotes: "Regular check-ins scheduled. Tracking progress on goals.",
          },
        });
      }
    }
  }

  // ============================================================
  // Phase C: Seed Notifications
  // ============================================================
  await prisma.notification.deleteMany();

  const notificationTemplates = [
    {
      type: "survey_due",
      title: "Pulse Survey Due",
      message: "Weekly pulse survey for Engineering team is ready. Share how you are feeling.",
      link: "/pulses/respond",
    },
    {
      type: "low_sentiment",
      title: "Low Sentiment Alert",
      message: "Marketing team sentiment has dropped to 'At Risk' level. Review recommended actions.",
      link: "/alerts",
    },
    {
      type: "review_assigned",
      title: "Performance Review Assigned",
      message: "A new performance review for Q1 2026 has been assigned to you.",
      link: "/reviews",
    },
    {
      type: "weekly_digest",
      title: "Weekly Digest Available",
      message: "Your weekly team health digest is ready. 2 teams need attention this week.",
      link: "/",
    },
    {
      type: "insight_generated",
      title: "New Insight Generated",
      message: "Weekly insight for Design team has been generated. View the latest analysis.",
      link: "/insights",
    },
  ];

  for (const notif of notificationTemplates) {
    await prisma.notification.create({
      data: {
        orgId: org.id,
        userId: user1.id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        link: notif.link,
        read: Math.random() > 0.5,
      },
    });
  }

  // Add some for user2 as well
  for (const notif of notificationTemplates.slice(0, 3)) {
    await prisma.notification.create({
      data: {
        orgId: org.id,
        userId: user2.id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        link: notif.link,
        read: false,
      },
    });
  }

  console.log("Seed completed successfully!");
  console.log("Login credentials:");
  console.log("  sarah@acme.com / password123 (admin)");
  console.log("  mike@acme.com / password123 (manager)");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
