"use client";

import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, Star, Shield } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import type { TeamWithDetails } from "@/lib/types";

export default function PulseRespondPage() {
  const [teamId, setTeamId] = useState("");
  const [rating, setRating] = useState(0);
  const [answer1, setAnswer1] = useState("");
  const [answer2, setAnswer2] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const { data: teams, isLoading } = useQuery<TeamWithDetails[]>({
    queryKey: ["teams"],
    queryFn: async () => {
      const res = await fetch("/api/teams");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const submit = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/pulse/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId, rating, answer1, answer2 }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "Failed to submit");
      }
      return res.json();
    },
    onSuccess: () => {
      toast.success("Response submitted anonymously!");
      setSubmitted(true);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardContent className="pt-12 pb-12 text-center space-y-4">
            <div className="h-16 w-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <Shield className="h-8 w-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold">Thank you!</h2>
            <p className="text-muted-foreground">
              Your response has been submitted anonymously. Your feedback helps improve team health.
            </p>
            <Button
              variant="outline"
              onClick={() => {
                setSubmitted(false);
                setTeamId("");
                setRating(0);
                setAnswer1("");
                setAnswer2("");
              }}
            >
              Submit Another Response
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Submit Pulse Response</h1>
        <p className="text-muted-foreground">Your response is completely anonymous</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-green-600" />
            Anonymous Check-in
          </CardTitle>
          <CardDescription>
            No identifying information is stored with your response.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label>Select Team</Label>
            <Select value={teamId} onValueChange={setTeamId}>
              <SelectTrigger>
                <SelectValue placeholder="Choose your team..." />
              </SelectTrigger>
              <SelectContent>
                {teams?.map((t) => (
                  <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>How are you feeling about work this week? (1-5)</Label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => setRating(n)}
                  className="p-2 transition-colors"
                >
                  <Star
                    className={`h-8 w-8 ${
                      n <= rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-slate-300"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label>How are you feeling about work this week?</Label>
            <Textarea
              placeholder="Share your thoughts..."
              value={answer1}
              onChange={(e) => setAnswer1(e.target.value)}
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>What could be improved?</Label>
            <Textarea
              placeholder="Any suggestions..."
              value={answer2}
              onChange={(e) => setAnswer2(e.target.value)}
              rows={3}
            />
          </div>

          <Button
            onClick={() => submit.mutate()}
            disabled={!teamId || rating === 0 || !answer1 || submit.isPending}
            className="w-full bg-indigo-600 hover:bg-indigo-700"
          >
            <Send className="h-4 w-4 mr-2" />
            {submit.isPending ? "Submitting..." : "Submit Anonymously"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
