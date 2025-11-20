import { Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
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

type StreakDisplayProps = {
  streak: number;
  history?: StreakHistory;
};

export function StreakDisplay({ streak, history }: StreakDisplayProps) {
  const formatDate = (date: Date): string =>
    date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  return (
    <Card>
      <CardContent className="space-y-4 p-6">
        <div className="flex items-center gap-4">
          <div className="rounded-full bg-orange-100 p-3 dark:bg-orange-900/20">
            <Flame className="h-6 w-6 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <p className="text-muted-foreground text-sm">Current Streak</p>
            <p className="font-bold text-2xl">{streak} days</p>
          </div>
        </div>

        {history && history.length > 0 && (
          <div className="space-y-2">
            <p className="text-muted-foreground text-xs">Last 7 days</p>
            <TooltipProvider>
              <div className="flex gap-1">
                {history.map((day) => (
                  <Tooltip key={day.date.toISOString()}>
                    <TooltipTrigger asChild>
                      <div
                        className={`h-3 w-3 rounded-sm ${
                          day.hasCheckin
                            ? "bg-green-500 dark:bg-green-600"
                            : "bg-muted"
                        }`}
                      />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p className="text-xs">
                        {formatDate(day.date)}:{" "}
                        {day.hasCheckin ? "Check-in" : "No check-in"}
                      </p>
                    </TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </TooltipProvider>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
