"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type StreakCalendarProps = {
  activities: Array<{
    date: Date;
    hasCheckin: boolean;
    hasSession: boolean;
    activityScore: number;
  }>;
};

/**
 * GitHub-style contribution calendar
 * Shows activity heatmap for the past year
 */
export function StreakCalendar({ activities }: StreakCalendarProps) {
  // Group activities by week
  const weeks: (typeof activities)[0][][] = [];
  let currentWeek: (typeof activities)[0][] = [];

  for (const activity of activities) {
    const dayOfWeek = activity.date.getDay();
    if (dayOfWeek === 0 && currentWeek.length > 0) {
      // Start of new week
      weeks.push([...currentWeek]);
      currentWeek = [activity];
    } else {
      currentWeek.push(activity);
    }
  }

  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }

  const getIntensityColor = (score: number): string => {
    if (score === 0) {
      return "bg-muted";
    }
    if (score === 1) {
      return "bg-green-500/30";
    }
    if (score === 2) {
      return "bg-green-500/60";
    }
    if (score >= 3) {
      return "bg-green-500";
    }
    return "bg-muted";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity Calendar</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <div className="flex gap-1">
            {weeks.map((week, weekIndex) => {
              const weekKey =
                week.length > 0
                  ? week[0]?.date.toISOString()
                  : `week-${weekIndex}`;
              return (
                <div className="flex flex-col gap-1" key={weekKey}>
                  {week.map((activity) => {
                    const date = activity.date;
                    const tooltip = `${date.toLocaleDateString()}: ${
                      activity.activityScore > 0
                        ? `Activity score: ${activity.activityScore}`
                        : "No activity"
                    }`;

                    return (
                      <div
                        className={`h-3 w-3 rounded-sm ${getIntensityColor(
                          activity.activityScore
                        )} transition-colors hover:ring-2 hover:ring-primary`}
                        key={`day-${weekKey}-${activity.date.toISOString()}`}
                        title={tooltip}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-muted-foreground text-sm">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="h-3 w-3 rounded-sm bg-muted" />
            <div className="h-3 w-3 rounded-sm bg-green-500/30" />
            <div className="h-3 w-3 rounded-sm bg-green-500/60" />
            <div className="h-3 w-3 rounded-sm bg-green-500" />
          </div>
          <span>More</span>
        </div>
      </CardContent>
    </Card>
  );
}
