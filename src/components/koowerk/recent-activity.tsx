import { CheckCircle2, Clock } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type RecentActivityProps = {
  recentCheckins: Array<{
    id: string;
    message: string;
    createdAt: Date;
    pod: { id: string; name: string };
  }>;
  recentSessions: Array<{
    id: string;
    duration: number;
    startedAt: Date;
    completed: boolean;
  }>;
};

export function RecentActivity({
  recentCheckins,
  recentSessions,
}: RecentActivityProps) {
  const activities = [
    ...recentCheckins.map((c) => ({
      type: "checkin" as const,
      id: c.id,
      message: c.message,
      time: c.createdAt,
      podId: c.pod.id,
      podName: c.pod.name,
    })),
    ...recentSessions.map((s) => ({
      type: "session" as const,
      id: s.id,
      duration: s.duration,
      time: s.startedAt,
      completed: s.completed,
    })),
  ]
    .sort((a, b) => b.time.getTime() - a.time.getTime())
    .slice(0, 10);

  if (activities.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground text-sm">
            No recent activity. Start checking in and focusing!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {activities.map((activity) => (
            <div
              className="flex items-start gap-3 rounded-lg border p-3"
              key={`${activity.type}-${activity.id}`}
            >
              <div className="rounded-full bg-muted p-2">
                {activity.type === "checkin" ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <Clock className="h-4 w-4" />
                )}
              </div>
              <div className="flex-1">
                {activity.type === "checkin" ? (
                  <>
                    <p className="font-medium text-sm">Check-in</p>
                    <p className="text-muted-foreground text-sm">
                      {activity.message}
                    </p>
                    <Link
                      className="text-muted-foreground text-xs hover:underline"
                      href={`/portal/pods/${activity.podId}`}
                    >
                      {activity.podName}
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="font-medium text-sm">
                      {activity.duration} minute focus session
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {activity.completed ? "Completed" : "Incomplete"}
                    </p>
                  </>
                )}
              </div>
              <div className="text-muted-foreground text-xs">
                {new Date(activity.time).toLocaleDateString()} at{" "}
                {new Date(activity.time).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
