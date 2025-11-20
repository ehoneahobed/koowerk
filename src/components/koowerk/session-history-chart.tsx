"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type HistoryData = {
  sessionDate: Date;
  sessionCount: number;
  totalParticipants: number;
  averageDuration: number;
};

type SessionHistoryChartProps = {
  history: HistoryData[];
  period: "day" | "week" | "month";
};

/**
 * Visual representation of session frequency over time
 */
export function SessionHistoryChart({
  history,
  period,
}: SessionHistoryChartProps) {
  if (history.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Session Frequency</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground text-sm">
            No session data available for this period.
          </p>
        </CardContent>
      </Card>
    );
  }

  const maxSessions = Math.max(...history.map((h) => h.sessionCount), 1);
  const _maxParticipants = Math.max(
    ...history.map((h) => h.totalParticipants),
    1
  );

  const formatDate = (date: Date) => {
    const d = new Date(date);
    switch (period) {
      case "day":
        return d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      case "week":
        return `Week of ${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
      case "month":
        return d.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });
      default:
        return d.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Session Frequency</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Total Sessions</p>
              <p className="font-semibold text-lg">
                {history.reduce((sum, h) => sum + h.sessionCount, 0)}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Total Participants</p>
              <p className="font-semibold text-lg">
                {history.reduce((sum, h) => sum + h.totalParticipants, 0)}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {history.map((entry) => (
              <div className="space-y-1" key={entry.sessionDate.toISOString()}>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {formatDate(entry.sessionDate)}
                  </span>
                  <span className="font-medium">
                    {entry.sessionCount} session
                    {entry.sessionCount !== 1 ? "s" : ""} •{" "}
                    {entry.totalParticipants} participant
                    {entry.totalParticipants !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className="h-2 rounded-full bg-primary"
                        style={{
                          width: `${(entry.sessionCount / maxSessions) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="w-16 text-right text-muted-foreground text-xs">
                    {entry.averageDuration} min avg
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
