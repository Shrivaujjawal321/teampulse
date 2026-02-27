"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Settings, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import type { TeamWithDetails, PulseConfigItem } from "@/lib/types";

function TeamConfigCard({ team }: { team: TeamWithDetails }) {
  const queryClient = useQueryClient();
  const { data: config, isLoading } = useQuery<PulseConfigItem>({
    queryKey: ["pulse-config", team.id],
    queryFn: async () => {
      const res = await fetch(`/api/pulse-config/${team.id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const [question1, setQuestion1] = useState("");
  const [question2, setQuestion2] = useState("");
  const [scheduleDay, setScheduleDay] = useState("monday");
  const [scheduleTime, setScheduleTime] = useState("09:00");
  const [channel, setChannel] = useState("email");
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (config) {
      setQuestion1(config.question1);
      setQuestion2(config.question2);
      setScheduleDay(config.scheduleDay);
      setScheduleTime(config.scheduleTime);
      setChannel(config.channel);
      setIsActive(config.isActive);
    }
  }, [config]);

  const updateConfig = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/pulse-config/${team.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question1, question2, scheduleDay, scheduleTime, channel, isActive }),
      });
      if (!res.ok) throw new Error("Failed to update");
      return res.json();
    },
    onSuccess: () => {
      toast.success(`Updated config for ${team.name}`);
      queryClient.invalidateQueries({ queryKey: ["pulse-config", team.id] });
    },
    onError: () => toast.error("Failed to update config"),
  });

  if (isLoading) return <Skeleton className="h-64" />;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">{team.name}</CardTitle>
          <div className="flex items-center gap-2">
            <Label htmlFor={`active-${team.id}`} className="text-sm">Active</Label>
            <Switch id={`active-${team.id}`} checked={isActive} onCheckedChange={setIsActive} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label>Question 1</Label>
          <Input value={question1} onChange={(e) => setQuestion1(e.target.value)} />
        </div>
        <div className="space-y-2">
          <Label>Question 2</Label>
          <Input value={question2} onChange={(e) => setQuestion2(e.target.value)} />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-2">
            <Label>Day</Label>
            <Select value={scheduleDay} onValueChange={setScheduleDay}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {["monday", "tuesday", "wednesday", "thursday", "friday"].map((d) => (
                  <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Time</Label>
            <Input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Channel</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="slack">Slack</SelectItem>
                <SelectItem value="both">Both</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button
          onClick={() => updateConfig.mutate()}
          disabled={updateConfig.isPending}
          className="bg-indigo-600 hover:bg-indigo-700"
        >
          Save Changes
        </Button>
      </CardContent>
    </Card>
  );
}

export default function PulseConfigurePage() {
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
        {[1, 2].map((i) => <Skeleton key={i} className="h-64" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/pulses"><ArrowLeft className="h-4 w-4 mr-1" />Back</Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Settings className="h-6 w-6" /> Pulse Configuration
          </h1>
          <p className="text-muted-foreground">Configure pulse questions and schedules per team</p>
        </div>
      </div>

      <div className="space-y-4">
        {teams?.map((team) => (
          <TeamConfigCard key={team.id} team={team} />
        ))}
      </div>
    </div>
  );
}
