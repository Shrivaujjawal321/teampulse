"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  Cell,
} from "recharts";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  Download,
  Brain,
  Activity,
  Flame,
  Users,
} from "lucide-react";
import type { TeamWithDetails } from "@/lib/types";

const TEAM_COLORS = ["#6366F1", "#EC4899", "#F59E0B", "#10B981", "#8B5CF6", "#EF4444"];
const THEME_COLORS = ["#6366F1", "#EC4899", "#F59E0B", "#10B981", "#8B5CF6", "#EF4444", "#06B6D4", "#84CC16"];

interface AnalyticsData {
  totalTeams: number;
  totalMembers: number;
  avgResponseRate: number;
  teamsNeedingAttention: number;
  teams: TeamWithDetails[];
  sentimentTrends: Record<string, number | string>[];
  alerts: { id: string; teamName: string; summary: string }[];
}

interface AiInsightsData {
  teamId: string;
  teamName: string;
  burnoutRisk: {
    overallRisk: number;
    riskLevel: string;
    factors: { factor: string; impact: number; description: string }[];
  };
  engagementTrends: {
    dataPoints: { week: string; engagement: number; sentiment: number; participation: number }[];
    trend: string;
    prediction: { nextWeek: number; nextMonth: number; confidence: number };
    insights: string[];
  };
  teamComparison: {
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
  };
  managerEffectiveness: {
    score: number;
    level: string;
    factors: { name: string; score: number }[];
  };
}

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving") return <TrendingUp className="h-4 w-4 text-green-600" />;
  if (trend === "declining") return <TrendingDown className="h-4 w-4 text-red-600" />;
  return <Minus className="h-4 w-4 text-gray-500" />;
}

export default function AnalyticsPage() {
  const { data: overview, isLoading: overviewLoading } = useQuery<AnalyticsData>({
    queryKey: ["dashboard-overview"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/overview");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  // Fetch AI insights for all teams
  const { data: allInsights } = useQuery<AiInsightsData[]>({
    queryKey: ["all-ai-insights"],
    queryFn: async () => {
      if (!overview?.teams) return [];
      const results = await Promise.all(
        overview.teams.map(async (team) => {
          try {
            const res = await fetch(`/api/teams/${team.id}/ai-insights`);
            if (!res.ok) return null;
            return res.json();
          } catch {
            return null;
          }
        })
      );
      return results.filter(Boolean);
    },
    enabled: !!overview?.teams && overview.teams.length > 0,
  });

  if (overviewLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  if (!overview) return null;

  const teamComparison = allInsights?.[0]?.teamComparison;
  const teamNames = overview.teams.map((t) => t.name);

  // Compute org-wide theme breakdown from all team comparison data
  const themeCountMap: Record<string, number> = {};
  teamComparison?.teams.forEach((t) => {
    t.topThemes.forEach((theme) => {
      themeCountMap[theme] = (themeCountMap[theme] || 0) + 1;
    });
  });
  const themeBreakdown = Object.entries(themeCountMap)
    .map(([theme, count]) => ({ theme, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Burnout risk data for chart
  const burnoutData = allInsights?.map((ins) => ({
    name: ins.teamName,
    risk: ins.burnoutRisk.overallRisk,
    riskLevel: ins.burnoutRisk.riskLevel,
  })) || [];

  // Manager effectiveness data
  const managerData = allInsights?.map((ins) => ({
    name: ins.teamName,
    score: ins.managerEffectiveness.score,
    level: ins.managerEffectiveness.level,
  })) || [];

  // Response rate trends from sentiment trends data
  const responseRateTrends = overview.sentimentTrends.map((week) => {
    const entry: Record<string, string | number> = { week: week.week as string };
    teamNames.forEach((name) => {
      const val = week[name];
      // Approximate: sentiment * 50 + 50 for display
      if (typeof val === "number") {
        entry[name] = Math.round(val * 50 + 50);
      }
    });
    return entry;
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Advanced Analytics</h1>
          <p className="text-muted-foreground">
            Organization-wide insights, trends, and AI-powered analysis
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open("/api/reports/team-health", "_blank")}
          >
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Teams</p>
                <p className="text-3xl font-bold">{overview.totalTeams}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-indigo-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Engagement</p>
                <p className="text-3xl font-bold">
                  {teamComparison
                    ? Math.round(
                        teamComparison.teams.reduce((s, t) => s + t.engagementScore, 0) /
                          teamComparison.teams.length
                      )
                    : "--"}
                  <span className="text-base text-muted-foreground">/100</span>
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <Activity className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Avg Burnout Risk</p>
                <p className="text-3xl font-bold">
                  {burnoutData.length > 0
                    ? Math.round(burnoutData.reduce((s, d) => s + d.risk, 0) / burnoutData.length)
                    : "--"}
                  <span className="text-base text-muted-foreground">%</span>
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-orange-100 flex items-center justify-center">
                <Flame className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Needing Attention</p>
                <p className="text-3xl font-bold">{overview.teamsNeedingAttention}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights Banner */}
      {teamComparison && teamComparison.insights.length > 0 && (
        <Card className="border-indigo-200 bg-indigo-50">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <Brain className="h-6 w-6 text-indigo-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-indigo-900 mb-2">AI-Powered Insights</h3>
                <ul className="space-y-1.5">
                  {teamComparison.insights.map((insight, i) => (
                    <li key={i} className="text-sm text-indigo-800">{insight}</li>
                  ))}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sentiment Heatmap / Team Comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Organization Sentiment Heatmap */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Organization Sentiment Heatmap</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {overview.teams.map((team, idx) => {
                const sentiment = team.latestInsight?.avgSentiment ?? 0;
                const normalizedSentiment = ((sentiment + 1) / 2) * 100;
                const bgColor =
                  sentiment > 0.3
                    ? "bg-green-100"
                    : sentiment > 0
                    ? "bg-yellow-50"
                    : sentiment > -0.3
                    ? "bg-orange-50"
                    : "bg-red-100";

                return (
                  <div key={team.id} className={`p-3 rounded-lg ${bgColor} border`}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm">{team.name}</span>
                      <div className="flex items-center gap-2">
                        <TrendIcon trend={team.latestInsight?.sentimentTrend || "stable"} />
                        <Badge
                          variant={
                            team.latestInsight?.alertLevel === "green"
                              ? "success"
                              : team.latestInsight?.alertLevel === "yellow"
                              ? "warning"
                              : team.latestInsight?.alertLevel === "red"
                              ? "danger"
                              : "secondary"
                          }
                        >
                          {sentiment.toFixed(2)}
                        </Badge>
                      </div>
                    </div>
                    <div className="h-2 bg-white/60 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.max(5, normalizedSentiment)}%`,
                          backgroundColor: TEAM_COLORS[idx % TEAM_COLORS.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Team Comparison Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Team Comparison</CardTitle>
          </CardHeader>
          <CardContent>
            {teamComparison ? (
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={teamComparison.teams}
                    layout="vertical"
                    margin={{ left: 10, right: 20 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 100]} fontSize={11} />
                    <YAxis dataKey="teamName" type="category" fontSize={11} width={90} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="engagementScore" name="Engagement" fill="#6366F1" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="sentimentScore" name="Sentiment" fill="#10B981" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center text-muted-foreground">
                Loading comparison data...
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Response Rate Trends & Engagement Over Time */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sentiment Trends (12 Weeks)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={overview.sentimentTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="week"
                    fontSize={11}
                    tickFormatter={(v) => (v.split("-W")[1] ? `W${v.split("-W")[1]}` : v)}
                  />
                  <YAxis fontSize={11} domain={[-1, 1]} tickFormatter={(v) => v.toFixed(1)} />
                  <Tooltip />
                  <Legend />
                  {teamNames.map((name, idx) => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={TEAM_COLORS[idx % TEAM_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Engagement Score Over Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={responseRateTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="week"
                    fontSize={11}
                    tickFormatter={(v) => (v.split("-W")[1] ? `W${v.split("-W")[1]}` : v)}
                  />
                  <YAxis fontSize={11} domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  {teamNames.map((name, idx) => (
                    <Line
                      key={name}
                      type="monotone"
                      dataKey={name}
                      stroke={TEAM_COLORS[idx % TEAM_COLORS.length]}
                      strokeWidth={2}
                      dot={{ r: 2 }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Burnout Risk & Top Themes */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Burnout Risk Indicators */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Flame className="h-5 w-5 text-orange-500" />
              Burnout Risk Per Team
            </CardTitle>
          </CardHeader>
          <CardContent>
            {burnoutData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={burnoutData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={11} />
                    <YAxis domain={[0, 100]} fontSize={11} />
                    <Tooltip
                      formatter={(value: number) => [`${value}%`, "Burnout Risk"]}
                    />
                    <Bar dataKey="risk" name="Burnout Risk %" radius={[4, 4, 0, 0]}>
                      {burnoutData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={
                            entry.risk >= 75
                              ? "#EF4444"
                              : entry.risk >= 50
                              ? "#F59E0B"
                              : entry.risk >= 30
                              ? "#3B82F6"
                              : "#22C55E"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                Loading burnout data...
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Concerns / Themes Word Cloud (approximated as bar chart) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Top Concerns & Themes</CardTitle>
          </CardHeader>
          <CardContent>
            {themeBreakdown.length > 0 ? (
              <div className="space-y-3">
                {themeBreakdown.map((item, idx) => {
                  const maxCount = themeBreakdown[0]?.count || 1;
                  const percentage = (item.count / maxCount) * 100;
                  return (
                    <div key={item.theme}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium capitalize">{item.theme.replace(/-/g, " ")}</span>
                        <span className="text-xs text-muted-foreground">{item.count} mentions</span>
                      </div>
                      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: THEME_COLORS[idx % THEME_COLORS.length],
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-muted-foreground">
                No theme data available
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Manager Effectiveness Scores */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Manager Effectiveness Scores</CardTitle>
        </CardHeader>
        <CardContent>
          {managerData.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-3">
              {managerData.map((mgr, idx) => (
                <div
                  key={mgr.name}
                  className="p-4 border rounded-lg"
                >
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-medium">{mgr.name}</h4>
                    <Badge
                      variant={
                        mgr.level === "excellent"
                          ? "success"
                          : mgr.level === "good"
                          ? "success"
                          : mgr.level === "needs-improvement"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {mgr.level.replace(/-/g, " ")}
                    </Badge>
                  </div>
                  <div className="flex items-end gap-2 mb-2">
                    <span className="text-3xl font-bold" style={{ color: TEAM_COLORS[idx % TEAM_COLORS.length] }}>
                      {mgr.score}
                    </span>
                    <span className="text-muted-foreground text-sm mb-1">/100</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${mgr.score}%`,
                        backgroundColor: TEAM_COLORS[idx % TEAM_COLORS.length],
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-muted-foreground">
              Loading manager effectiveness data...
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detailed AI Analysis per Team */}
      {allInsights && allInsights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Brain className="h-5 w-5 text-indigo-600" />
              Engagement Trend Predictions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {allInsights.map((ins) => (
                <div key={ins.teamId} className="p-4 border rounded-lg space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-medium">{ins.teamName}</h4>
                    <Badge
                      variant={
                        ins.engagementTrends.trend === "improving"
                          ? "success"
                          : ins.engagementTrends.trend === "declining"
                          ? "danger"
                          : ins.engagementTrends.trend === "volatile"
                          ? "warning"
                          : "secondary"
                      }
                    >
                      {ins.engagementTrends.trend}
                    </Badge>
                  </div>
                  <div className="flex gap-4 text-center">
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Next Week</p>
                      <p className="text-lg font-bold">{ins.engagementTrends.prediction.nextWeek}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Next Month</p>
                      <p className="text-lg font-bold">{ins.engagementTrends.prediction.nextMonth}</p>
                    </div>
                    <div className="flex-1">
                      <p className="text-xs text-muted-foreground">Confidence</p>
                      <p className="text-lg font-bold">{Math.round(ins.engagementTrends.prediction.confidence * 100)}%</p>
                    </div>
                  </div>
                  <div className="space-y-1">
                    {ins.engagementTrends.insights.slice(0, 2).map((insight, i) => (
                      <p key={i} className="text-xs text-muted-foreground leading-relaxed">{insight}</p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
