"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Star,
  FileText,
  Trash2,
  Edit,
  CheckCircle,
  Clock,
  FileEdit,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";
import type { TeamWithDetails } from "@/lib/types";

interface Review {
  id: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  revieweeName: string;
  teamId: string;
  period: string;
  status: string;
  ratings: Record<string, number>;
  overallRating: number;
  strengths: string;
  improvements: string;
  goals: string[];
  managerNotes: string;
  createdAt: string;
  updatedAt: string;
}

interface Member {
  id: string;
  name: string;
  email: string;
  role: string;
}

const COMPETENCIES = [
  "Technical Skills",
  "Communication",
  "Collaboration",
  "Problem Solving",
  "Leadership",
  "Initiative",
  "Reliability",
  "Adaptability",
];

const STATUS_ICONS: Record<string, React.ReactNode> = {
  draft: <FileEdit className="h-4 w-4 text-gray-500" />,
  "in-progress": <Clock className="h-4 w-4 text-yellow-600" />,
  completed: <CheckCircle className="h-4 w-4 text-green-600" />,
};

function StarRatingInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          onClick={() => onChange(i)}
          className="focus:outline-none"
        >
          <Star
            className={`h-5 w-5 transition-colors ${
              i <= value ? "text-yellow-400 fill-yellow-400" : "text-gray-300 hover:text-yellow-200"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export default function ReviewsPage() {
  const queryClient = useQueryClient();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("all");

  // Form state
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [selectedMemberName, setSelectedMemberName] = useState("");
  const [period, setPeriod] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [strengths, setStrengths] = useState("");
  const [improvements, setImprovements] = useState("");
  const [goals, setGoals] = useState("");
  const [managerNotes, setManagerNotes] = useState("");

  const { data: reviews, isLoading } = useQuery<Review[]>({
    queryKey: ["reviews", filterStatus],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus !== "all") params.set("status", filterStatus);
      const res = await fetch(`/api/reviews?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const { data: teams } = useQuery<TeamWithDetails[]>({
    queryKey: ["teams"],
    queryFn: async () => {
      const res = await fetch("/api/teams");
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
  });

  const { data: members } = useQuery<Member[]>({
    queryKey: ["team-members", selectedTeamId],
    queryFn: async () => {
      if (!selectedTeamId) return [];
      const res = await fetch(`/api/teams/${selectedTeamId}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const data = await res.json();
      return data.members || [];
    },
    enabled: !!selectedTeamId,
  });

  const createReview = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create review");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Review created successfully");
      setCreateDialogOpen(false);
      resetForm();
    },
    onError: () => toast.error("Failed to create review"),
  });

  const updateReview = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Record<string, unknown> }) => {
      const res = await fetch(`/api/reviews/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to update review");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Review updated");
      setEditDialogOpen(false);
      setEditingReview(null);
    },
    onError: () => toast.error("Failed to update review"),
  });

  const deleteReview = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reviews"] });
      toast.success("Review deleted");
    },
    onError: () => toast.error("Failed to delete review"),
  });

  function resetForm() {
    setSelectedTeamId("");
    setSelectedMemberId("");
    setSelectedMemberName("");
    setPeriod("");
    setRatings({});
    setStrengths("");
    setImprovements("");
    setGoals("");
    setManagerNotes("");
  }

  function handleCreate(status: string) {
    const overallRating =
      Object.values(ratings).length > 0
        ? Math.round(
            (Object.values(ratings).reduce((s, v) => s + v, 0) / Object.values(ratings).length) * 10
          ) / 10
        : 0;

    createReview.mutate({
      revieweeId: selectedMemberId,
      revieweeName: selectedMemberName,
      teamId: selectedTeamId,
      period,
      ratings,
      overallRating,
      strengths,
      improvements,
      goals: goals
        .split("\n")
        .map((g) => g.trim())
        .filter(Boolean),
      managerNotes,
      status,
    });
  }

  function handleUpdate(status: string) {
    if (!editingReview) return;
    const overallRating =
      Object.values(ratings).length > 0
        ? Math.round(
            (Object.values(ratings).reduce((s, v) => s + v, 0) / Object.values(ratings).length) * 10
          ) / 10
        : editingReview.overallRating;

    updateReview.mutate({
      id: editingReview.id,
      data: {
        ratings,
        overallRating,
        strengths,
        improvements,
        goals: goals
          .split("\n")
          .map((g) => g.trim())
          .filter(Boolean),
        managerNotes,
        status,
      },
    });
  }

  function openEdit(review: Review) {
    setEditingReview(review);
    setRatings(review.ratings);
    setStrengths(review.strengths);
    setImprovements(review.improvements);
    setGoals(review.goals.join("\n"));
    setManagerNotes(review.managerNotes);
    setEditDialogOpen(true);
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const completedCount = reviews?.filter((r) => r.status === "completed").length || 0;
  const draftCount = reviews?.filter((r) => r.status === "draft").length || 0;
  const inProgressCount = reviews?.filter((r) => r.status === "in-progress").length || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Performance Reviews</h1>
          <p className="text-muted-foreground">
            Manage and track team member performance reviews
          </p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-indigo-600 hover:bg-indigo-700">
              <Plus className="h-4 w-4 mr-2" />
              New Review
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Performance Review</DialogTitle>
              <DialogDescription>
                Set up a new performance review for a team member.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Team</Label>
                  <Select
                    value={selectedTeamId}
                    onValueChange={(v) => {
                      setSelectedTeamId(v);
                      setSelectedMemberId("");
                      setSelectedMemberName("");
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      {teams?.map((team) => (
                        <SelectItem key={team.id} value={team.id}>
                          {team.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Reviewee</Label>
                  <Select
                    value={selectedMemberId}
                    onValueChange={(v) => {
                      setSelectedMemberId(v);
                      const member = members?.find((m) => m.id === v);
                      setSelectedMemberName(member?.name || "");
                    }}
                    disabled={!selectedTeamId}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select member" />
                    </SelectTrigger>
                    <SelectContent>
                      {members?.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Review Period</Label>
                <Input
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  placeholder="e.g., Q1 2026, H1 2026, Jan 2026"
                />
              </div>

              <div className="space-y-3">
                <Label className="text-base font-semibold">Competency Ratings</Label>
                <div className="grid gap-3">
                  {COMPETENCIES.map((comp) => (
                    <div key={comp} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <span className="text-sm font-medium">{comp}</span>
                      <StarRatingInput
                        value={ratings[comp] || 0}
                        onChange={(v) => setRatings((prev) => ({ ...prev, [comp]: v }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Strengths</Label>
                <Textarea
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  placeholder="Key strengths demonstrated during this period..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Areas for Improvement</Label>
                <Textarea
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  placeholder="Areas where growth is needed..."
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Goals (one per line)</Label>
                <Textarea
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  placeholder="Goal 1&#10;Goal 2&#10;Goal 3"
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Manager Notes (private)</Label>
                <Textarea
                  value={managerNotes}
                  onChange={(e) => setManagerNotes(e.target.value)}
                  placeholder="Private notes for the manager..."
                  rows={2}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleCreate("draft")}
                  disabled={!selectedMemberId || !period || createReview.isPending}
                >
                  <FileEdit className="h-4 w-4 mr-2" />
                  Save as Draft
                </Button>
                <Button
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                  onClick={() => handleCreate("completed")}
                  disabled={!selectedMemberId || !period || createReview.isPending}
                >
                  <CheckCircle className="h-4 w-4 mr-2" />
                  {createReview.isPending ? "Creating..." : "Complete Review"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Completed</p>
                <p className="text-3xl font-bold text-green-600">{completedCount}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">In Progress</p>
                <p className="text-3xl font-bold text-yellow-600">{inProgressCount}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Drafts</p>
                <p className="text-3xl font-bold text-gray-600">{draftCount}</p>
              </div>
              <FileEdit className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-2">
        <Label className="text-sm">Filter:</Label>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Reviews</SelectItem>
            <SelectItem value="draft">Drafts</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Reviews Table */}
      <Card>
        <CardContent className="pt-6">
          {reviews && reviews.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reviewee</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Overall Rating</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Reviewer</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reviews.map((review) => (
                  <TableRow key={review.id}>
                    <TableCell className="font-medium">{review.revieweeName}</TableCell>
                    <TableCell>{review.period}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        {review.overallRating > 0 ? (
                          <>
                            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                            <span className="font-medium">{review.overallRating.toFixed(1)}</span>
                          </>
                        ) : (
                          <span className="text-muted-foreground">--</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1.5">
                        {STATUS_ICONS[review.status]}
                        <Badge
                          variant={
                            review.status === "completed"
                              ? "success"
                              : review.status === "in-progress"
                              ? "warning"
                              : "secondary"
                          }
                        >
                          {review.status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">{review.reviewerName}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(review.updatedAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(review)}
                          className="h-8 w-8 p-0"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 w-8 p-0 text-red-500 hover:text-red-700"
                          onClick={() => {
                            if (confirm("Delete this review?")) {
                              deleteReview.mutate(review.id);
                            }
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <h3 className="text-lg font-medium mb-1">No reviews yet</h3>
              <p className="text-muted-foreground mb-4">
                Create your first performance review to get started.
              </p>
              <Button
                className="bg-indigo-600 hover:bg-indigo-700"
                onClick={() => setCreateDialogOpen(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                New Review
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={(open) => {
        setEditDialogOpen(open);
        if (!open) setEditingReview(null);
      }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Edit Review - {editingReview?.revieweeName}
            </DialogTitle>
            <DialogDescription>
              Update the performance review for {editingReview?.period}.
            </DialogDescription>
          </DialogHeader>
          {editingReview && (
            <div className="space-y-4">
              <div className="space-y-3">
                <Label className="text-base font-semibold">Competency Ratings</Label>
                <div className="grid gap-3">
                  {COMPETENCIES.map((comp) => (
                    <div key={comp} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                      <span className="text-sm font-medium">{comp}</span>
                      <StarRatingInput
                        value={ratings[comp] || 0}
                        onChange={(v) => setRatings((prev) => ({ ...prev, [comp]: v }))}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Strengths</Label>
                <Textarea
                  value={strengths}
                  onChange={(e) => setStrengths(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Areas for Improvement</Label>
                <Textarea
                  value={improvements}
                  onChange={(e) => setImprovements(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Goals (one per line)</Label>
                <Textarea
                  value={goals}
                  onChange={(e) => setGoals(e.target.value)}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label>Manager Notes (private)</Label>
                <Textarea
                  value={managerNotes}
                  onChange={(e) => setManagerNotes(e.target.value)}
                  rows={2}
                />
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleUpdate("draft")}
                  disabled={updateReview.isPending}
                >
                  Save as Draft
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleUpdate("in-progress")}
                  disabled={updateReview.isPending}
                >
                  Mark In Progress
                </Button>
                <Button
                  className="flex-1 bg-indigo-600 hover:bg-indigo-700"
                  onClick={() => handleUpdate("completed")}
                  disabled={updateReview.isPending}
                >
                  {updateReview.isPending ? "Saving..." : "Complete"}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
