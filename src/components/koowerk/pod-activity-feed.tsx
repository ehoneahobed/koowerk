import { CheckCircle2, MessageSquare } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { CheckinReactions } from "./checkin-reactions";

type Reaction = {
  id: string;
  emoji: string;
  userId: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
  createdAt: Date;
};

type Activity = {
  type: "checkin" | "session_outcome";
  id: string;
  userId: string;
  userName: string | null;
  userEmail: string;
  userImage: string | null;
  message?: string;
  outcome?: string;
  createdAt: Date;
  focusSessionId?: string; // Session context for check-ins
  flowInstanceId?: string; // Flow instance context for check-ins
  reactions?: Reaction[]; // Reactions for check-ins
};

type PodActivityFeedProps = {
  activities: Activity[];
};

export function PodActivityFeed({ activities }: PodActivityFeedProps) {
  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return email[0]?.toUpperCase() || "U";
  };

  function formatTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60_000);
    const diffHours = Math.floor(diffMs / 3_600_000);
    const diffDays = Math.floor(diffMs / 86_400_000);

    if (diffMins < 1) {
      return "Just now";
    }
    if (diffMins < 60) {
      return `${diffMins}m ago`;
    }
    if (diffHours < 24) {
      return `${diffHours}h ago`;
    }
    if (diffDays === 1) {
      return "Yesterday";
    }
    if (diffDays < 7) {
      return `${diffDays}d ago`;
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  }

  if (activities.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-muted-foreground text-sm">
          No activity yet. Check-ins and session summaries will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => (
        <Card key={activity.id}>
          <CardContent className="p-4">
            <div className="flex gap-3">
              <div className="relative">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    alt={activity.userName || activity.userEmail}
                    src={activity.userImage || ""}
                  />
                  <AvatarFallback>
                    {getInitials(activity.userName, activity.userEmail)}
                  </AvatarFallback>
                </Avatar>
                <div className="-bottom-1 -right-1 absolute rounded-full bg-background p-0.5">
                  {activity.type === "checkin" ? (
                    <MessageSquare className="h-4 w-4 text-blue-500" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                  )}
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-medium text-sm">
                    {activity.userName || activity.userEmail}
                  </p>
                  <span className="text-muted-foreground text-xs">
                    {formatTime(activity.createdAt)}
                  </span>
                </div>
                {activity.type === "checkin" && activity.message && (
                  <div className="mt-1">
                    {activity.flowInstanceId && (
                      <span className="mb-1 block text-muted-foreground text-xs">
                        Flow session check-in
                      </span>
                    )}
                    {activity.focusSessionId && !activity.flowInstanceId && (
                      <span className="mb-1 block text-muted-foreground text-xs">
                        Session check-in
                      </span>
                    )}
                    <p className="text-sm">{activity.message}</p>
                    {activity.reactions && activity.reactions.length > 0 && (
                      <CheckinReactions
                        checkinId={activity.id}
                        reactions={activity.reactions}
                      />
                    )}
                    {(!activity.reactions ||
                      activity.reactions.length === 0) && (
                      <CheckinReactions
                        checkinId={activity.id}
                        reactions={[]}
                      />
                    )}
                  </div>
                )}
                {activity.type === "session_outcome" && activity.outcome && (
                  <div className="mt-1">
                    <p className="mb-1 text-muted-foreground text-xs">
                      Focus session complete
                    </p>
                    <p className="text-sm">{activity.outcome}</p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
