"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ActivityChartProps = {
  activities: Array<{
    date: Date;
    hasCheckin: boolean;
    hasSession: boolean;
    activityScore: number;
  }>;
  days?: number;
};

/**
 * Activity chart showing activity over time
 * Defaults to last 30 days
 */
export function ActivityChart({ activities, days = 30 }: ActivityChartProps) {
  // Get last N days
  const recentActivities = activities.slice(-days);

  // Find max activity score for scaling
  const maxScore = Math.max(...recentActivities.map((a) => a.activityScore), 1);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity Over Time</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex h-48 items-end gap-1">
          {recentActivities.map((activity, index) => {
            const height = (activity.activityScore / maxScore) * 100;
            const date = activity.date;
            const tooltip = `${date.toLocaleDateString()}: ${
              activity.activityScore > 0
                ? `Activity score: ${activity.activityScore}`
                : "No activity"
            }`;

            return (
              <div
                className="group relative flex flex-1 flex-col items-center"
                key={`activity-${activity.date.toISOString()}-${index}`}
                title={tooltip}
              >
                <div
                  className={`w-full rounded-t transition-all ${
                    activity.activityScore > 0
                      ? "bg-primary hover:bg-primary/80"
                      : "bg-muted"
                  }`}
                  style={{ height: `${Math.max(height, 2)}%` }}
                />
                {index % 7 === 0 && (
                  <span className="mt-1 text-muted-foreground text-xs">
                    {date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
