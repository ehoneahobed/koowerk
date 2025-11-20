"use client";

import { Calendar, Clock, Repeat, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { deleteScheduledSession } from "@/actions/koowerk/scheduled-sessions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ScheduledSession = Awaited<
  ReturnType<
    typeof import("@/actions/koowerk/scheduled-sessions").getPodScheduledSessions
  >
>[number];

type ScheduledSessionsListProps = {
  scheduledSessions: ScheduledSession[];
  podId: string;
  isOwner: boolean;
  onUpdated?: () => void;
};

type RecurrencePattern = {
  type: "daily" | "weekly" | "monthly";
  interval?: number;
  daysOfWeek?: number[];
} | null;

/**
 * Displays a list of scheduled sessions
 */
export function ScheduledSessionsList({
  scheduledSessions,
  isOwner,
  onUpdated,
}: ScheduledSessionsListProps) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (sessionId: string) => {
    setDeletingId(sessionId);
    try {
      const result = await deleteScheduledSession(sessionId);
      if (result.success) {
        toast.success("Scheduled session deleted");
        onUpdated?.();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error deleting scheduled session:", error);
      toast.error("Failed to delete scheduled session");
    } finally {
      setDeletingId(null);
    }
  };

  const formatDate = (date: Date): string => {
    const d = new Date(date);
    const now = new Date();
    const diffMs = d.getTime() - now.getTime();
    const diffMins = Math.floor(diffMs / 1000 / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) {
      return `in ${diffMins} minute${diffMins !== 1 ? "s" : ""}`;
    }
    if (diffHours < 24) {
      return `in ${diffHours} hour${diffHours !== 1 ? "s" : ""}`;
    }
    if (diffDays < 7) {
      return `in ${diffDays} day${diffDays !== 1 ? "s" : ""}`;
    }
    return d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const formatWeeklyDays = (daysOfWeek: number[]): string => {
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return daysOfWeek.map((d) => dayNames[d]).join(", ");
  };

  const getWeeklyLabel = (
    pattern: RecurrencePattern & { type: "weekly" }
  ): string => {
    const interval = pattern.interval ?? 1;
    if (pattern.daysOfWeek && pattern.daysOfWeek.length > 0) {
      const days = formatWeeklyDays(pattern.daysOfWeek);
      return interval === 1
        ? `Weekly (${days})`
        : `Every ${interval} weeks (${days})`;
    }
    return interval === 1 ? "Weekly" : `Every ${interval} weeks`;
  };

  const getRecurrenceLabel = (pattern: RecurrencePattern): string => {
    if (!pattern) {
      return "One-time";
    }

    const interval = pattern.interval ?? 1;

    switch (pattern.type) {
      case "daily":
        return interval === 1 ? "Daily" : `Every ${interval} days`;
      case "weekly":
        return getWeeklyLabel(
          pattern as RecurrencePattern & { type: "weekly" }
        );
      case "monthly":
        return interval === 1 ? "Monthly" : `Every ${interval} months`;
      default:
        return "Recurring";
    }
  };

  if (scheduledSessions.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Scheduled Sessions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {scheduledSessions.map((session) => {
          const isRecurring = !!session.recurrencePattern;
          const recurrencePattern =
            session.recurrencePattern as RecurrencePattern;
          const recurrenceLabel = getRecurrenceLabel(recurrencePattern);

          return (
            <div
              className="flex items-center justify-between rounded-lg border bg-background p-4"
              key={session.id}
            >
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {session.flow
                      ? session.flow.name
                      : `${session.duration} min Focus Session`}
                  </span>
                  {isRecurring && (
                    <Badge className="text-xs" variant="secondary">
                      <Repeat className="mr-1 h-3 w-3" />
                      {recurrenceLabel}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-4 text-muted-foreground text-sm">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatDate(session.scheduledStartAt)}
                  </div>
                  <div>Created by {session.creator.name}</div>
                </div>
              </div>
              {isOwner && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      disabled={deletingId === session.id}
                      size="sm"
                      variant="ghost"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>
                        Delete Scheduled Session
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete this scheduled session?
                        This action cannot be undone.
                        {isRecurring &&
                          " This will cancel all future occurrences."}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        onClick={() => handleDelete(session.id)}
                      >
                        Delete
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
