import { Calendar, Flame, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type StreakHistory = Array<{
  date: Date;
  hasCheckin: boolean;
}>;

type RitualStatsProps = {
  ritualCompletionCount?: number;
  favoriteRitualPattern?: string | null;
  averageAttendance?: number | null;
  currentStreak?: number;
  longestStreak?: number;
  lastRitualDate?: Date | null;
  streakHistory?: StreakHistory;
};

/**
 * Combined Ritual Stats component that displays completion count and current streak
 * with integrated streak visualization, following a minimalistic design with ample white space
 */
export function RitualStats({
  ritualCompletionCount = 0,
  favoriteRitualPattern,
  averageAttendance,
  currentStreak = 0,
  longestStreak = 0,
  lastRitualDate,
  streakHistory,
}: RitualStatsProps) {
  const formatDate = (date: Date | null | undefined) => {
    if (!date) {
      return "Never";
    }
    const now = new Date();
    const diffMs = now.getTime() - new Date(date).getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return "Today";
    }
    if (diffDays === 1) {
      return "Yesterday";
    }
    if (diffDays < 7) {
      return `${diffDays} days ago`;
    }
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };

  const formatStreakDate = (date: Date): string =>
    date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Ritual Stats</CardTitle>
      </CardHeader>
      <CardContent className="space-y-8">
        {/* Main Stats Grid - Combined Completed and Current Streak */}
        <div className="grid grid-cols-2 gap-6">
          {/* Completed Rituals */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Trophy className="h-4 w-4" />
              <span className="font-medium text-xs">Completed</span>
            </div>
            <p className="font-bold text-3xl tracking-tight">
              {ritualCompletionCount}
            </p>
          </div>

          {/* Current Streak - Integrated with flame icon */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Flame className="h-4 w-4" />
              <span className="font-medium text-xs">Current Streak</span>
            </div>
            <div className="flex items-baseline gap-2">
              <p className="font-bold text-3xl tracking-tight">
                {currentStreak}
              </p>
              <span className="text-muted-foreground text-sm">days</span>
            </div>
            {longestStreak > currentStreak && (
              <p className="text-muted-foreground text-xs">
                Best: {longestStreak} days
              </p>
            )}
          </div>
        </div>

        {/* Streak History Visualization */}
        {streakHistory && streakHistory.length > 0 && (
          <div className="space-y-3 border-border border-t pt-2">
            <p className="font-medium text-muted-foreground text-xs">
              Last 7 days
            </p>
            <TooltipProvider>
              <div className="flex gap-1.5">
                {streakHistory.map((day) => (
                  <Tooltip key={day.date.toISOString()}>
                    <TooltipTrigger asChild>
                      <div
                        className={`h-2.5 w-2.5 rounded-sm transition-colors ${
                          day.hasCheckin ? "bg-primary" : "bg-muted"
                        }`}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        {formatStreakDate(day.date)}:{" "}
                        {day.hasCheckin ? "Check-in" : "No check-in"}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>
          </div>
        )}

        {/* Additional Stats - Only show if available */}
        {(favoriteRitualPattern ||
          averageAttendance !== null ||
          lastRitualDate) && (
          <div className="space-y-6 border-border border-t pt-2">
            {favoriteRitualPattern && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium text-xs">Favorite Pattern</span>
                </div>
                <Badge className="font-normal" variant="secondary">
                  {favoriteRitualPattern}
                </Badge>
              </div>
            )}

            {averageAttendance !== null && averageAttendance !== undefined && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span className="font-medium text-xs">Avg. Attendance</span>
                </div>
                <p className="font-semibold text-base">
                  {averageAttendance.toFixed(1)} participants
                </p>
              </div>
            )}

            {lastRitualDate && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
                  <span className="font-medium text-xs">Last Ritual</span>
                </div>
                <p className="text-sm">{formatDate(lastRitualDate)}</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
