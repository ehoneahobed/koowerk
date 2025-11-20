import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getBorderColorStyle } from "@/lib/koowerk/color-utils";

type Session = {
  id: string;
  duration: number;
  startedAt: Date;
  endedAt: Date | null;
  completed: boolean;
  pod: { name: string } | null;
};

type SessionHistoryProps = {
  sessions: Session[];
};

export function SessionHistory({ sessions }: SessionHistoryProps) {
  if (sessions.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Session History</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground text-sm">
            No sessions yet. Start your first focus session!
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Sessions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {sessions.map((session) => (
            <div
              className="flex items-center justify-between rounded-lg border p-3"
              key={session.id}
              style={getBorderColorStyle(session.id)}
            >
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-muted p-2">
                  <Clock className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">
                      {session.duration} minute session
                    </p>
                    {session.completed ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {new Date(session.startedAt).toLocaleDateString()} at{" "}
                    {new Date(session.startedAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                  {session.pod && (
                    <Badge className="mt-1" variant="secondary">
                      {session.pod.name}
                    </Badge>
                  )}
                </div>
              </div>
              <Badge variant={session.completed ? "default" : "secondary"}>
                {session.completed ? "Completed" : "Incomplete"}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
