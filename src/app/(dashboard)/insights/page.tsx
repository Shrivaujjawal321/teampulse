"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Lightbulb, TrendingUp, TrendingDown, Minus, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { TeamWithDetails } from "@/lib/types";

function TrendIcon({ trend }: { trend: string }) {
  if (trend === "improving")
    return <TrendingUp className="h-4 w-4 text-green-600" />;
  if (trend === "declining")
    return <TrendingDown className="h-4 w-4 text-red-600" />;
  return <Minus className="h-4 w-4 text-gray-500" />;
}

export default function InsightsPage() {
  const { data: teams, isLoading } = useQuery<TeamWithDetails[]>({
    queryKey: ["teams"],
    queryFn: async () => {
      const res = await fetch("/api/teams");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-48" />)}
      </div>
    );
  }

  const teamsWithInsights = teams?.filter((t) => t.latestInsight) || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Lightbulb className="h-6 w-6 text-amber-500" />
          Insights
        </h1>
        <p className="text-muted-foreground">
          AI-generated insights from your team pulse data
        </p>
      </div>

      {teamsWithInsights.length === 0 && (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <Lightbulb className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <h2 className="text-xl font-semibold">No Insights Yet</h2>
            <p className="text-muted-foreground mt-1">
              Insights will appear once teams start submitting pulse responses.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {teamsWithInsights.map((team) => (
          <Card key={team.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CardTitle className="text-lg">{team.name}</CardTitle>
                  <Badge
                    variant={
                      team.latestInsight!.alertLevel === "green"
                        ? "success"
                        : team.latestInsight!.alertLevel === "yellow"
                        ? "warning"
                        : "danger"
                    }
                  >
                    {team.latestInsight!.alertLevel === "green"
                      ? "Healthy"
                      : team.latestInsight!.alertLevel === "yellow"
                      ? "Caution"
                      : "At Risk"}
                  </Badge>
                </div>
                <Link
                  href={`/teams/${team.id}`}
                  className="text-sm text-indigo-600 hover:underline flex items-center gap-1"
                >
                  Details <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm">{team.latestInsight!.summary}</p>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <span>Week: {team.latestInsight!.week}</span>
                <span className="flex items-center gap-1">
                  <TrendIcon trend={team.latestInsight!.sentimentTrend} />
                  <span className="capitalize">{team.latestInsight!.sentimentTrend}</span>
                </span>
                <span>Sentiment: {team.latestInsight!.avgSentiment.toFixed(2)}</span>
                <span>Rating: {team.latestInsight!.avgRating.toFixed(1)}/5</span>
                <span>Response: {team.latestInsight!.responseRate}%</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
