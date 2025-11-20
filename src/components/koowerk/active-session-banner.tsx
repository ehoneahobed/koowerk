"use client";

import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getActivePodSession,
  joinSharedSession,
} from "@/actions/koowerk/sessions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useSession } from "@/hooks/use-session";

type ActiveSession = {
  id: string;
  duration: number;
  startedAt: Date;
  sessionStartedAt: Date;
  remainingSeconds: number;
  creator: {
    id: string;
    name: string | null;
    image: string | null;
  };
  participants: Array<{
    id: string;
    name: string | null;
    image: string | null;
    joinedAt: Date;
  }>;
};

type ActiveSessionBannerProps = {
  podId: string;
  onJoin?: () => void;
  pollInterval?: number; // in milliseconds, default 5000
};

export function ActiveSessionBanner({
  podId,
  onJoin,
  pollInterval = 5000,
}: ActiveSessionBannerProps) {
  const router = useRouter();
  const { user } = useSession();
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isJoining, setIsJoining] = useState(false);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const activeSession = await getActivePodSession(podId);
        setSession(activeSession);
      } catch (error) {
        console.error("Error fetching active session:", error);
        setSession(null);
      }
    };

    fetchSession();

    // Poll for updates
    const interval = setInterval(fetchSession, pollInterval);

    return () => clearInterval(interval);
  }, [podId, pollInterval]);

  const handleJoin = async () => {
    if (!session) {
      return;
    }

    setIsJoining(true);
    try {
      const result = await joinSharedSession({
        sessionId: session.id,
      });

      if (result.success) {
        toast.success("Joined focus session! 🎯");
        router.refresh();
        onJoin?.();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to join session. Please try again.");
      console.error("Error joining session:", error);
    } finally {
      setIsJoining(false);
    }
  };

  if (!session) {
    return null;
  }

  // Check if user is already a participant
  const isParticipant = session.participants.some((p) => p.id === user?.id);
  if (isParticipant) {
    return null; // Don't show banner if user is already in session
  }

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <Card className="border-primary/50 bg-primary/5">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-primary/10 p-2">
            <Users className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="font-medium">
              Active Focus Session ({session.duration} min)
            </div>
            <div className="text-muted-foreground text-sm">
              Started by {session.creator.name || "Someone"} •{" "}
              {session.participants.length} participant
              {session.participants.length !== 1 ? "s" : ""}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-center">
            <div className="text-muted-foreground text-xs">Time remaining</div>
            <div className="font-mono font-semibold">
              {formatTime(session.remainingSeconds)}
            </div>
          </div>
          <Button disabled={isJoining} onClick={handleJoin} size="sm">
            {isJoining ? "Joining..." : "Join Session"}
          </Button>
        </div>
      </div>
    </Card>
  );
}
