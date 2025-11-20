"use client";

import { Calendar, Clock, TrendingUp, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type HistoryData = {
  sessionDate: Date;
  sessionCount: number;
  totalParticipants: number;
  averageDuration: number;
};

type SessionStatsCardProps = {
  history: HistoryData[];
  period: "day" | "week" | "month";
};

/**
 * Displays aggregated statistics for the selected period
 */
export function SessionStatsCard({ history, period }: SessionStatsCardProps) {
  const totalSessions = history.reduce((sum, h) => sum + h.sessionCount, 0);
  const totalParticipants = history.reduce(
    (sum, h) => sum + h.totalParticipants,
    0
  );
  const totalDuration = history.reduce(
    (sum, h) => sum + h.averageDuration * h.sessionCount,
    0
  );
  const averageDuration =
    totalSessions > 0 ? Math.round(totalDuration / totalSessions) : 0;

  let periodLabel: string;
  if (period === "day") {
    periodLabel = "Daily";
  } else if (period === "week") {
    periodLabel = "Weekly";
  } else {
    periodLabel = "Monthly";
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">Total Sessions</CardTitle>
          <Calendar className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{totalSessions}</div>
          <p className="text-muted-foreground text-xs">{periodLabel} total</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            Total Participants
          </CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{totalParticipants}</div>
          <p className="text-muted-foreground text-xs">Unique participants</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            Average Duration
          </CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">{averageDuration}</div>
          <p className="text-muted-foreground text-xs">Minutes per session</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="font-medium text-sm">
            Average Attendance
          </CardTitle>
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="font-bold text-2xl">
            {totalSessions > 0
              ? Math.round(totalParticipants / totalSessions)
              : 0}
          </div>
          <p className="text-muted-foreground text-xs">
            Participants per session
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
