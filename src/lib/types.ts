export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  orgId: string;
  orgName: string;
}

export interface TeamWithDetails {
  id: string;
  orgId: string;
  name: string;
  managerId: string;
  slackChannelId: string | null;
  createdAt: string;
  _count: {
    members: number;
    responses: number;
  };
  pulseConfig: {
    id: string;
    isActive: boolean;
    scheduleDay: string;
    scheduleTime: string;
    channel: string;
  } | null;
  latestInsight?: {
    alertLevel: string;
    avgSentiment: number;
    avgRating: number;
    responseRate: number;
    sentimentTrend: string;
    summary: string;
    week: string;
  } | null;
}

export interface DashboardOverview {
  totalTeams: number;
  totalMembers: number;
  avgResponseRate: number;
  teamsNeedingAttention: number;
  teams: TeamWithDetails[];
  sentimentTrends: {
    week: string;
    [teamName: string]: number | string;
  }[];
  alerts: AlertItem[];
}

export interface AlertItem {
  id: string;
  teamId: string;
  teamName: string;
  alertLevel: string;
  week: string;
  summary: string;
  suggestedActions: string[];
  avgSentiment: number;
  avgRating: number;
  responseRate: number;
}

export interface TeamDashboard {
  team: TeamWithDetails;
  members: MemberItem[];
  latestInsight: InsightItem | null;
  sentimentHistory: {
    week: string;
    avgSentiment: number;
    avgRating: number;
    responseRate: number;
    alertLevel: string;
  }[];
  themeBreakdown: { theme: string; count: number }[];
  pulseHistory: {
    week: string;
    responses: {
      id: string;
      rating: number;
      answer1: string;
      answer2: string | null;
      sentiment: string;
      sentimentScore: number;
      themes: string[];
    }[];
  }[];
}

export interface MemberItem {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface InsightItem {
  id: string;
  teamId: string;
  week: string;
  responseRate: number;
  avgSentiment: number;
  avgRating: number;
  sentimentTrend: string;
  summary: string;
  keyThemes: string[];
  suggestedActions: string[];
  alertLevel: string;
  createdAt: string;
  teamName?: string;
}

export interface PulseConfigItem {
  id: string;
  teamId: string;
  question1: string;
  question2: string;
  scheduleDay: string;
  scheduleTime: string;
  channel: string;
  isActive: boolean;
  teamName?: string;
}

export interface PulseHistoryItem {
  week: string;
  teamId: string;
  teamName: string;
  responseCount: number;
  responseRate: number;
  avgSentiment: number;
  avgRating: number;
  alertLevel: string;
}
