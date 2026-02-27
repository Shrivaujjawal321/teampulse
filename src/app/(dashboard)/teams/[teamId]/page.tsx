"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { HealthGauge } from "@/components/health-gauge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  Star,
  Plus,
  Trash2,
  Users,
  Send,
  Sparkles,
  Download,
  FileText,
  Brain,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useState } from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { TeamDashboard } from "@/lib/types";

function SentimentBadge({ sentiment }: { sentiment: string }) {
  const variant =
    sentiment === "positive"
      ? "success"
      : sentiment === "negative"
      ? "danger"
      : "secondary";
  return (
    <Badge variant={variant} className="text-xs">
      {sentiment}
    </Badge>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${
            i <= rating
              ? "text-yellow-400 fill-yellow-400"
              : "text-gray-300"
          }`}
        />
      ))}
    </div>
  );
}

const THEME_COLORS = [
  "#6366F1",
  "#EC4899",
  "#F59E0B",
  "#10B981",
  "#8B5CF6",
  "#EF4444",
  "#06B6D4",
  "#84CC16",
];

export default function TeamDetailPage({
  params,
}: {
  params: { teamId: string };
}) {
  const queryClient = useQueryClient();
  const [memberDialogOpen, setMemberDialogOpen] = useState(false);
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberEmail, setNewMemberEmail] = useState("");

  const { data, isLoading } = useQuery<TeamDashboard>({
    queryKey: ["team-dashboard", params.teamId],
    queryFn: async () => {
      const res = await fetch(`/api/teams/${params.teamId}/dashboard`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const { data: aiInsights } = useQuery<{
    burnoutRisk: {
      overallRisk: number;
      riskLevel: string;
      factors: { factor: string; impact: number; description: string }[];
      individualRisks: { name: string; risk: number; riskLevel: string }[];
    };
    managerEffectiveness: {
      score: number;
      level: string;
      factors: { name: string; score: number }[];
    };
    engagementTrends: {
      trend: string;
      prediction: { nextWeek: number; nextMonth: number; confidence: number };
      insights: string[];
    };
  }>({
    queryKey: ["ai-insights", params.teamId],
    queryFn: async () => {
      const res = await fetch(`/api/teams/${params.teamId}/ai-insights`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: !!data,
  });

  const addMember = useMutation({
    mutationFn: async (member: { name: string; email: string }) => {
      const res = await fetch(`/api/teams/${params.teamId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(member),
      });
      if (!res.ok) throw new Error("Failed to add member");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-dashboard", params.teamId],
      });
      toast.success("Member added");
      setMemberDialogOpen(false);
      setNewMemberName("");
      setNewMemberEmail("");
    },
    onError: () => toast.error("Failed to add member"),
  });

  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      const res = await fetch(
        `/api/teams/${params.teamId}/members/${memberId}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-dashboard", params.teamId],
      });
      toast.success("Member removed");
    },
    onError: () => toast.error("Failed to remove member"),
  });

  const sendPulse = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/pulse/send/${params.teamId}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: (data) => toast.success(data.message),
    onError: () => toast.error("Failed to send pulse"),
  });

  const generateInsight = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/insights/generate/${params.teamId}`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["team-dashboard", params.teamId],
      });
      toast.success("Insight generated");
    },
    onError: () => toast.error("No responses found for current week"),
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      </div>
    );
  }

  if (!data) return <p>Team not found</p>;

  const { team, members, latestInsight, sentimentHistory, themeBreakdown, pulseHistory } = data;
  const alertLevel = team.latestInsight?.alertLevel || "green";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/teams"
          className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Teams
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{team.name}</h1>
            <p className="text-muted-foreground">
              {team._count.members} members &middot; {team._count.responses}{" "}
              total responses
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => sendPulse.mutate()}
              disabled={sendPulse.isPending}
            >
              <Send className="h-4 w-4 mr-2" />
              {sendPulse.isPending ? "Sending..." : "Send Pulse"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => generateInsight.mutate()}
              disabled={generateInsight.isPending}
            >
              <Sparkles className="h-4 w-4 mr-2" />
              {generateInsight.isPending ? "Generating..." : "Generate Insight"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(`/api/surveys/${params.teamId}/export`, "_blank")
              }
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(`/api/reports/team-health?teamId=${params.teamId}`, "_blank")
              }
            >
              <FileText className="h-4 w-4 mr-2" />
              Health Report
            </Button>
          </div>
        </div>
      </div>

      {/* Top Section: Gauge + Response Rate + Latest Insight */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="flex flex-col items-center justify-center py-8">
          <HealthGauge alertLevel={alertLevel} size="lg" />
          <p className="mt-3 text-sm text-muted-foreground">
            Team Health Score
          </p>
          {team.latestInsight && (
            <p className="text-xs text-muted-foreground mt-1">
              Week: {team.latestInsight.week}
            </p>
          )}
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Response Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            {team.latestInsight ? (
              <>
                <p className="text-3xl font-bold">
                  {team.latestInsight.responseRate}%
                </p>
                <div className="mt-3 h-3 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{
                      width: `${Math.min(100, team.latestInsight.responseRate)}%`,
                    }}
                  />
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  Avg Rating: {team.latestInsight.avgRating}/5
                </p>
              </>
            ) : (
              <p className="text-muted-foreground">No data yet</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Weekly Insight
            </CardTitle>
          </CardHeader>
          <CardContent>
            {latestInsight ? (
              <div className="space-y-2">
                <p className="text-sm leading-relaxed line-clamp-4">
                  {latestInsight.summary}
                </p>
                <div className="flex flex-wrap gap-1">
                  {latestInsight.keyThemes.map((theme: string) => (
                    <Badge key={theme} variant="secondary" className="text-xs">
                      {theme}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground">No insights yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Suggested Actions */}
      {latestInsight && latestInsight.suggestedActions.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Suggested Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {latestInsight.suggestedActions.map(
                (action: string, i: number) => (
                  <li key={i} className="flex items-start gap-2 text-sm">
                    <span className="h-5 w-5 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center flex-shrink-0 text-xs font-bold mt-0.5">
                      {i + 1}
                    </span>
                    {action}
                  </li>
                )
              )}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Charts Section */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Sentiment History */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Sentiment History (12 Weeks)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sentimentHistory}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="week"
                    fontSize={11}
                    tickFormatter={(v) =>
                      v.split("-W")[1] ? `W${v.split("-W")[1]}` : v
                    }
                  />
                  <YAxis fontSize={11} domain={[-1, 1]} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="avgSentiment"
                    stroke="#6366F1"
                    strokeWidth={2}
                    name="Sentiment"
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avgRating"
                    stroke="#EC4899"
                    strokeWidth={2}
                    name="Rating (scaled)"
                    dot={{ r: 3 }}
                    yAxisId={0}
                    hide
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Theme Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Theme Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={themeBreakdown} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" fontSize={11} />
                  <YAxis
                    dataKey="theme"
                    type="category"
                    fontSize={11}
                    width={100}
                  />
                  <Tooltip />
                  <Bar dataKey="count" name="Mentions" radius={[0, 4, 4, 0]}>
                    {themeBreakdown.map(
                      (_: { theme: string; count: number }, index: number) => (
                        <Cell
                          key={index}
                          fill={THEME_COLORS[index % THEME_COLORS.length]}
                        />
                      )
                    )}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AI Insights: Burnout Risk & Engagement */}
      {aiInsights && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="border-orange-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-5 w-5 text-orange-500" />
                Burnout Risk Analysis
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <div className="text-center">
                  <p
                    className={`text-4xl font-bold ${
                      aiInsights.burnoutRisk.overallRisk >= 75
                        ? "text-red-600"
                        : aiInsights.burnoutRisk.overallRisk >= 50
                        ? "text-orange-600"
                        : aiInsights.burnoutRisk.overallRisk >= 30
                        ? "text-yellow-600"
                        : "text-green-600"
                    }`}
                  >
                    {aiInsights.burnoutRisk.overallRisk}%
                  </p>
                  <Badge
                    variant={
                      aiInsights.burnoutRisk.riskLevel === "critical"
                        ? "danger"
                        : aiInsights.burnoutRisk.riskLevel === "high"
                        ? "danger"
                        : aiInsights.burnoutRisk.riskLevel === "moderate"
                        ? "warning"
                        : "success"
                    }
                  >
                    {aiInsights.burnoutRisk.riskLevel}
                  </Badge>
                </div>
                <div className="flex-1 space-y-2">
                  {aiInsights.burnoutRisk.factors.slice(0, 3).map((f, i) => (
                    <div key={i} className="text-sm">
                      <span className="font-medium">{f.factor}:</span>{" "}
                      <span className="text-muted-foreground">{f.description}</span>
                    </div>
                  ))}
                </div>
              </div>
              {aiInsights.burnoutRisk.individualRisks.length > 0 && (
                <div className="space-y-1.5 pt-3 border-t">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Individual Risk Levels</p>
                  {aiInsights.burnoutRisk.individualRisks.map((ir) => (
                    <div key={ir.name} className="flex items-center justify-between text-sm">
                      <span>{ir.name}</span>
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${ir.risk}%`,
                              backgroundColor:
                                ir.risk >= 75 ? "#EF4444" : ir.risk >= 50 ? "#F59E0B" : ir.risk >= 30 ? "#3B82F6" : "#22C55E",
                            }}
                          />
                        </div>
                        <span className="text-xs text-muted-foreground w-8 text-right">{ir.risk}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-indigo-200">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Brain className="h-5 w-5 text-indigo-500" />
                Engagement Predictions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2 mb-4">
                <Badge
                  variant={
                    aiInsights.engagementTrends.trend === "improving"
                      ? "success"
                      : aiInsights.engagementTrends.trend === "declining"
                      ? "danger"
                      : aiInsights.engagementTrends.trend === "volatile"
                      ? "warning"
                      : "secondary"
                  }
                >
                  Trend: {aiInsights.engagementTrends.trend}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Confidence: {Math.round(aiInsights.engagementTrends.prediction.confidence * 100)}%
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="p-3 bg-indigo-50 rounded-lg text-center">
                  <p className="text-xs text-muted-foreground">Next Week</p>
                  <p className="text-2xl font-bold text-indigo-600">
                    {aiInsights.engagementTrends.prediction.nextWeek}
                  </p>
                  <p className="text-xs text-muted-foreground">/100</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg text-center">
                  <p className="text-xs text-muted-foreground">Next Month</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {aiInsights.engagementTrends.prediction.nextMonth}
                  </p>
                  <p className="text-xs text-muted-foreground">/100</p>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t">
                {aiInsights.engagementTrends.insights.map((insight, i) => (
                  <p key={i} className="text-sm text-muted-foreground">{insight}</p>
                ))}
              </div>

              <div className="mt-4 pt-3 border-t">
                <p className="text-xs font-medium text-muted-foreground mb-2">Manager Effectiveness</p>
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold">{aiInsights.managerEffectiveness.score}</span>
                  <span className="text-sm text-muted-foreground">/100</span>
                  <Badge
                    variant={
                      aiInsights.managerEffectiveness.level === "excellent" || aiInsights.managerEffectiveness.level === "good"
                        ? "success"
                        : aiInsights.managerEffectiveness.level === "needs-improvement"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {aiInsights.managerEffectiveness.level.replace(/-/g, " ")}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Pulse History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pulse History</CardTitle>
        </CardHeader>
        <CardContent>
          {pulseHistory.length > 0 ? (
            <Accordion type="single" collapsible className="w-full">
              {pulseHistory.map(
                (week: {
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
                }) => (
                  <AccordionItem key={week.week} value={week.week}>
                    <AccordionTrigger>
                      <div className="flex items-center gap-3">
                        <span className="font-medium">{week.week}</span>
                        <Badge variant="secondary">
                          {week.responses.length} responses
                        </Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-3">
                        {week.responses.map((r) => (
                          <div
                            key={r.id}
                            className="p-3 bg-slate-50 rounded-lg"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <StarRating rating={r.rating} />
                              <SentimentBadge sentiment={r.sentiment} />
                            </div>
                            <p className="text-sm">{r.answer1}</p>
                            {r.answer2 && (
                              <p className="text-sm text-muted-foreground mt-1 italic">
                                Improvement: {r.answer2}
                              </p>
                            )}
                            <div className="flex gap-1 mt-2">
                              {r.themes.map((t: string) => (
                                <Badge
                                  key={t}
                                  variant="outline"
                                  className="text-xs"
                                >
                                  {t}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                )
              )}
            </Accordion>
          ) : (
            <p className="text-muted-foreground">No pulse responses yet</p>
          )}
        </CardContent>
      </Card>

      {/* Members */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-5 w-5" />
              Team Members
            </CardTitle>
            <Dialog
              open={memberDialogOpen}
              onOpenChange={setMemberDialogOpen}
            >
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Team Member</DialogTitle>
                  <DialogDescription>
                    Add a new member to this team.
                  </DialogDescription>
                </DialogHeader>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addMember.mutate({
                      name: newMemberName.trim(),
                      email: newMemberEmail.trim(),
                    });
                  }}
                  className="space-y-4"
                >
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="John Doe"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={newMemberEmail}
                      onChange={(e) => setNewMemberEmail(e.target.value)}
                      placeholder="john@example.com"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700"
                    disabled={addMember.isPending}
                  >
                    {addMember.isPending ? "Adding..." : "Add Member"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-xs text-muted-foreground mb-3 p-2 bg-amber-50 rounded border border-amber-200">
            Individual pulse responses are anonymous and cannot be traced back
            to specific members.
          </p>
          <div className="space-y-2">
            {members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-sm font-semibold text-indigo-600">
                    {member.name[0]}
                  </div>
                  <div>
                    <p className="font-medium text-sm">{member.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {member.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs capitalize">
                    {member.role}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 h-8 w-8 p-0"
                    onClick={() => {
                      if (
                        confirm(`Remove ${member.name} from the team?`)
                      ) {
                        removeMember.mutate(member.id);
                      }
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
