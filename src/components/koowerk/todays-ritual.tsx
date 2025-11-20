import { Sparkles } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type TodaysRitualProps = {
  focusTrack?: string | null;
  prompt?: string | null;
  intention?: string | null;
  updatedAt?: Date | null;
};

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) {
    return "just now";
  }
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  if (diffDays === 1) {
    return "yesterday";
  }
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function TodaysRitual({
  focusTrack,
  prompt,
  intention,
  updatedAt,
}: TodaysRitualProps) {
  // Don't show if nothing is set
  if (!(focusTrack || prompt || intention)) {
    return null;
  }

  const isToday =
    updatedAt &&
    new Date(updatedAt).toDateString() === new Date().toDateString();

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">Today's Ritual</CardTitle>
        </div>
        {isToday && updatedAt && (
          <p className="mt-2 text-muted-foreground text-xs">
            Updated {formatRelativeTime(new Date(updatedAt))}
          </p>
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {focusTrack && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Focus Track</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {focusTrack}
            </p>
          </div>
        )}

        {prompt && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Prompt</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {prompt}
            </p>
          </div>
        )}

        {intention && (
          <div className="space-y-2">
            <h4 className="font-semibold text-sm">Intention</h4>
            <p className="text-muted-foreground text-sm leading-relaxed">
              {intention}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
