"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HealthGauge } from "@/components/health-gauge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Users,
  Activity,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  ArrowRight,
  Download,
  FileText,
} from "lucide-react";
import Link from "next/link";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { DashboardOverview } from "@/lib/types";

const TEAM_COLORS = ["#6366F1", "#EC4899", "#F59E0B", "#10B981", "#8B5CF6"];

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving")
    return <TrendingUp className="h-4 w-4 text-green-600" />;
  if (trend === "declining")
    return <TrendingDown className="h-4 w-4 text-red-600" />;
  return <Minus className="h-4 w-4 text-gray-500" />;
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery<DashboardOverview>({
    queryKey: ["dashboard-overview"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/overview");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!data) return null;

  const teamNames = data.teams.map((t) => t.name);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Team Health Dashboard</h1>
          <p className="text-muted-foreground">
            Monitor your teams&apos; wellbeing and culture health
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open("/api/reports/team-health", "_blank")}
          >
            <FileText className="h-4 w-4 mr-2" />
            Health Report
          </Button>
        </div>
      </div>

      {/* Alert Banner */}
      {data.alerts.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h3 className="font-semibold text-red-800">
              Teams Need Attention
            </h3>
          </div>
          <div className="space-y-1">
            {data.alerts.slice(0, 3).map((alert) => (
              <p key={alert.id} className="text-sm text-red-700">
                <strong>{alert.teamName}</strong> ({alert.week}):{" "}
                {alert.summary.substring(0, 120)}...
              </p>
            ))}
          </div>
          <Link
            href="/alerts"
            className="text-sm text-red-700 font-medium hover:underline mt-2 inline-flex items-center gap-1"
          >
            View all alerts <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Teams</p>
                <p className="text-3xl font-bold">{data.totalTeams}</p>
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
                <p className="text-sm text-muted-foreground">Total Members</p>
                <p className="text-3xl font-bold">{data.totalMembers}</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-purple-100 flex items-center justify-center">
                <Users className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  Avg Response Rate
                </p>
                <p className="text-3xl font-bold">{data.avgResponseRate}%</p>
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
                <p className="text-sm text-muted-foreground">
                  Needing Attention
                </p>
                <p className="text-3xl font-bold">
                  {data.teamsNeedingAttention}
                </p>
              </div>
              <div className="h-12 w-12 rounded-full bg-amber-100 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-amber-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Team Cards */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Team Overview</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.teams.map((team) => (
            <Link key={team.id} href={`/teams/${team.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="font-semibold text-lg">{team.name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {team._count.members} members
                      </p>
                    </div>
                    <HealthGauge
                      alertLevel={
                        team.latestInsight?.alertLevel || "green"
                      }
                      size="sm"
                      showLabel={false}
                    />
                  </div>

                  {team.latestInsight && (
                    <>
                      <div className="space-y-3">
                        <div>
                          <div className="flex items-center justify-between text-sm mb-1">
                            <span className="text-muted-foreground">
                              Response Rate
                            </span>
                            <span className="font-medium">
                              {team.latestInsight.responseRate}%
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-indigo-500 rounded-full transition-all"
                              style={{
                                width: `${Math.min(100, team.latestInsight.responseRate)}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1">
                            <TrendIcon
                              trend={team.latestInsight.sentimentTrend}
                            />
                            <span className="text-sm capitalize">
                              {team.latestInsight.sentimentTrend}
                            </span>
                          </div>
                          <Badge
                            variant={
                              team.latestInsight.alertLevel === "green"
                                ? "success"
                                : team.latestInsight.alertLevel === "yellow"
                                ? "warning"
                                : "danger"
                            }
                          >
                            {team.latestInsight.alertLevel === "green"
                              ? "Healthy"
                              : team.latestInsight.alertLevel === "yellow"
                              ? "Caution"
                              : "At Risk"}
                          </Badge>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Sentiment Trend Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sentiment Trends (Last 12 Weeks)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.sentimentTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis
                  dataKey="week"
                  fontSize={12}
                  tickFormatter={(v) => v.split("-W")[1] ? `W${v.split("-W")[1]}` : v}
                />
                <YAxis
                  fontSize={12}
                  domain={[-1, 1]}
                  tickFormatter={(v) => v.toFixed(1)}
                />
                <Tooltip />
                <Legend />
                {teamNames.map((name, idx) => (
                  <Line
                    key={name}
                    type="monotone"
                    dataKey={name}
                    stroke={TEAM_COLORS[idx % TEAM_COLORS.length]}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
