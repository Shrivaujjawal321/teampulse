"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity, Send, Settings, Clock, Users } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import type { TeamWithDetails } from "@/lib/types";

export default function PulsesPage() {
  const { data: teams, isLoading } = useQuery<TeamWithDetails[]>({
    queryKey: ["teams"],
    queryFn: async () => {
      const res = await fetch("/api/teams");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const sendPulse = useMutation({
    mutationFn: async (teamId: string) => {
      const res = await fetch(`/api/pulse/send/${teamId}`, { method: "POST" });
      if (!res.ok) throw new Error("Failed to send pulse");
      return res.json();
    },
    onSuccess: (data) => {
      toast.success(data.message);
    },
    onError: () => {
      toast.error("Failed to send pulse");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Pulse Check-ins</h1>
          <p className="text-muted-foreground">
            Manage and send weekly pulse surveys to your teams
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/pulses/configure">
              <Settings className="h-4 w-4 mr-2" />
              Configure
            </Link>
          </Button>
          <Button asChild className="bg-indigo-600 hover:bg-indigo-700">
            <Link href="/pulses/respond">
              <Send className="h-4 w-4 mr-2" />
              Submit Response
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {teams?.map((team) => (
          <Card key={team.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{team.name}</CardTitle>
                <Badge variant={team.pulseConfig?.isActive ? "success" : "secondary"}>
                  {team.pulseConfig?.isActive ? "Active" : "Inactive"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{team._count.members} members</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Activity className="h-4 w-4" />
                  <span>{team._count.responses} responses</span>
                </div>
                {team.pulseConfig && (
                  <>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span className="capitalize">
                        {team.pulseConfig.scheduleDay}s at {team.pulseConfig.scheduleTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Send className="h-4 w-4" />
                      <span className="capitalize">{team.pulseConfig.channel}</span>
                    </div>
                  </>
                )}
              </div>

              {team.latestInsight && (
                <div className="flex items-center justify-between pt-2 border-t">
                  <span className="text-sm text-muted-foreground">
                    Last pulse: {team.latestInsight.week}
                  </span>
                  <span className="text-sm font-medium">
                    {team.latestInsight.responseRate}% response rate
                  </span>
                </div>
              )}

              <Button
                variant="outline"
                className="w-full"
                onClick={() => sendPulse.mutate(team.id)}
                disabled={sendPulse.isPending}
              >
                <Send className="h-4 w-4 mr-2" />
                Send Pulse Now
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
