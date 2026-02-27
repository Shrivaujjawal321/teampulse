"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, TrendingDown, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { AlertItem } from "@/lib/types";

export default function AlertsPage() {
  const { data: alerts, isLoading } = useQuery<AlertItem[]>({
    queryKey: ["alerts"],
    queryFn: async () => {
      const res = await fetch("/api/alerts");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-40" />)}
      </div>
    );
  }

  const redAlerts = alerts?.filter((a) => a.alertLevel === "red") || [];
  const yellowAlerts = alerts?.filter((a) => a.alertLevel === "yellow") || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Alerts</h1>
        <p className="text-muted-foreground">
          Teams that need attention based on pulse check-in data
        </p>
      </div>

      {alerts?.length === 0 && (
        <Card>
          <CardContent className="pt-12 pb-12 text-center">
            <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-xl font-semibold">All Clear!</h2>
            <p className="text-muted-foreground mt-1">
              No teams need attention right now.
            </p>
          </CardContent>
        </Card>
      )}

      {redAlerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-red-700 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            At Risk ({redAlerts.length})
          </h2>
          {redAlerts.map((alert) => (
            <Card key={alert.id} className="border-red-200 bg-red-50/50">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{alert.teamName}</h3>
                      <Badge variant="danger">At Risk</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Week {alert.week}</p>
                  </div>
                  <Link
                    href={`/teams/${alert.teamId}`}
                    className="text-sm text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    View Team <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <p className="text-sm mb-3">{alert.summary}</p>
                <div className="flex gap-4 text-sm text-muted-foreground mb-3">
                  <span>Sentiment: {alert.avgSentiment.toFixed(2)}</span>
                  <span>Rating: {alert.avgRating.toFixed(1)}/5</span>
                  <span>Response Rate: {alert.responseRate}%</span>
                </div>
                {alert.suggestedActions.length > 0 && (
                  <div>
                    <p className="text-sm font-medium mb-1">Suggested Actions:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {alert.suggestedActions.map((action, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-red-500 mt-0.5">-</span>
                          {action}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {yellowAlerts.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-amber-700 flex items-center gap-2">
            <TrendingDown className="h-5 w-5" />
            Caution ({yellowAlerts.length})
          </h2>
          {yellowAlerts.map((alert) => (
            <Card key={alert.id} className="border-amber-200 bg-amber-50/50">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg">{alert.teamName}</h3>
                      <Badge variant="warning">Caution</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">Week {alert.week}</p>
                  </div>
                  <Link
                    href={`/teams/${alert.teamId}`}
                    className="text-sm text-indigo-600 hover:underline flex items-center gap-1"
                  >
                    View Team <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <p className="text-sm mb-3">{alert.summary}</p>
                <div className="flex gap-4 text-sm text-muted-foreground">
                  <span>Sentiment: {alert.avgSentiment.toFixed(2)}</span>
                  <span>Rating: {alert.avgRating.toFixed(1)}/5</span>
                  <span>Response Rate: {alert.responseRate}%</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
