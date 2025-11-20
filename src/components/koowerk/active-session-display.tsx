"use client";

import { Play, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  endSession,
  getSessionRemainingTimeAction,
  joinSharedSession,
  leaveSharedSession,
} from "@/actions/koowerk/sessions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useSession } from "@/hooks/use-session";
import { useMusic } from "@/providers/music-provider";
import { CheckinForm } from "./checkin-form";
import { FocusMusicPlayer } from "./focus-music-player";
import { ShareSession } from "./share-session";

type ActiveSession = NonNullable<
  Awaited<
    ReturnType<typeof import("@/actions/koowerk/sessions").getActivePodSession>
  >
>;

type ActiveSessionDisplayProps = {
  session: ActiveSession;
  focusMusicUrl?: string | null;
  podId?: string;
  isOwner?: boolean;
  onSessionEnded?: () => void;
};

/**
 * Formats seconds into MM:SS format
 */
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Timer display component for active participants
 */
function SessionTimer({
  remainingSeconds,
  progress,
}: {
  remainingSeconds: number;
  progress: number;
}) {
  return (
    <div className="space-y-4 rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-8 text-center shadow-lg">
      <div className="space-y-2">
        <span className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
          Time Remaining
        </span>
        <div className="font-bold font-mono text-7xl text-foreground tracking-tighter">
          {formatTime(remainingSeconds)}
        </div>
      </div>
      <Progress className="h-3" value={progress} />
      <p className="text-muted-foreground text-xs">
        {Math.round(progress)}% complete
      </p>
    </div>
  );
}

/**
 * Participants display component
 */
function ParticipantsList({
  participants,
}: {
  participants: ActiveSession["participants"];
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 font-medium text-sm">
        <Users className="h-4 w-4" />
        {participants.length} Participant
        {participants.length !== 1 ? "s" : ""}
      </div>
      <div className="flex items-center gap-2">
        {participants.slice(0, 4).map((participant) => (
          <Avatar
            className="h-10 w-10 border-2 border-background ring-2 ring-primary/20 transition-all hover:scale-110 hover:ring-primary/40"
            key={participant.id}
            title={participant.name ?? undefined}
          >
            <AvatarImage
              alt={participant.name ?? undefined}
              src={participant.image ?? undefined}
            />
            <AvatarFallback className="bg-primary/10 font-semibold text-primary text-sm">
              {participant.name?.charAt(0).toUpperCase() ?? "?"}
            </AvatarFallback>
          </Avatar>
        ))}
        {participants.length > 4 && (
          <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-muted ring-2 ring-primary/20">
            <span className="font-semibold text-muted-foreground text-xs">
              +{participants.length - 4}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Session action buttons component
 */
function SessionActions({
  isParticipant,
  isCreator,
  isJoining,
  isLeaving,
  isEnding,
  showEndDialog,
  sessionId,
  sessionDuration,
  onJoin,
  onLeave,
  onEnd,
  onShowEndDialog,
}: {
  isParticipant: boolean;
  isCreator: boolean;
  isJoining: boolean;
  isLeaving: boolean;
  isEnding: boolean;
  showEndDialog: boolean;
  sessionId: string;
  sessionDuration: number;
  onJoin: () => void;
  onLeave: () => void;
  onEnd: () => void;
  onShowEndDialog: (show: boolean) => void;
}) {
  if (isParticipant) {
    return (
      <>
        {!isCreator && (
          <Button
            className="flex-1"
            disabled={isLeaving}
            onClick={onLeave}
            variant="outline"
          >
            {isLeaving ? "Leaving..." : "Leave Session"}
          </Button>
        )}
        {isCreator && (
          <>
            <AlertDialog onOpenChange={onShowEndDialog} open={showEndDialog}>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>End Session</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to end this session for everyone? This
                    action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={isEnding}>
                    Cancel
                  </AlertDialogCancel>
                  <AlertDialogAction disabled={isEnding} onClick={onEnd}>
                    {isEnding ? "Ending..." : "End Session"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            <Button
              className="flex-1"
              disabled={isEnding}
              onClick={() => onShowEndDialog(true)}
              variant="destructive"
            >
              End Session
            </Button>
          </>
        )}
        <ShareSession
          completed={false}
          duration={sessionDuration}
          podName="Pod"
          sessionId={sessionId}
        />
      </>
    );
  }

  return (
    <Button className="flex-1" disabled={isJoining} onClick={onJoin}>
      {isJoining ? "Joining..." : "Join Session"}
    </Button>
  );
}

/**
 * Displays an active focus session with timer, participants, and controls
 */
export function ActiveSessionDisplay({
  session,
  focusMusicUrl,
  podId,
  isOwner = false,
  onSessionEnded,
}: ActiveSessionDisplayProps) {
  const router = useRouter();
  const { user } = useSession();
  const { stopMusic } = useMusic();
  const [remainingSeconds, setRemainingSeconds] = useState(
    session.remainingSeconds
  );
  const [isJoining, setIsJoining] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);

  const isParticipant = session.participants.some((p) => p.id === user?.id);
  const isCreator = session.creator.id === user?.id;
  const durationSeconds = session.duration * 60;
  const elapsedSeconds = durationSeconds - remainingSeconds;
  const progress = (elapsedSeconds / durationSeconds) * 100;

  // Update remaining time every second
  useEffect(() => {
    if (!isParticipant) {
      return;
    }

    const interval = setInterval(async () => {
      const remaining = await getSessionRemainingTimeAction(session.id);
      if (remaining !== null) {
        setRemainingSeconds(remaining);
        if (remaining <= 0) {
          router.refresh();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [session.id, isParticipant, router]);

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const result = await joinSharedSession({
        sessionId: session.id,
      });

      if (result.success) {
        toast.success("Joined session! 🎯");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error joining session:", error);
      toast.error("Failed to join session");
    } finally {
      setIsJoining(false);
    }
  };

  const handleLeave = async () => {
    setIsLeaving(true);
    try {
      const result = await leaveSharedSession({
        sessionId: session.id,
      });

      if (result.success) {
        toast.success("Left session");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error leaving session:", error);
      toast.error("Failed to leave session");
    } finally {
      setIsLeaving(false);
    }
  };

  const handleEnd = async () => {
    setIsEnding(true);
    try {
      const result = await endSession({
        sessionId: session.id,
      });

      if (result.success) {
        // Stop music when session ends
        stopMusic();
        toast.success("Session ended");
        setShowEndDialog(false);
        // Notify parent to update state immediately
        onSessionEnded?.();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error ending session:", error);
      toast.error("Failed to end session");
    } finally {
      setIsEnding(false);
    }
  };

  return (
    <Card className="border-primary/30 bg-primary/5 shadow-lg">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                <Play className="h-5 w-5 text-primary" />
              </div>
              Active Focus Session
            </CardTitle>
            <p className="font-medium text-muted-foreground text-sm">
              Started by {session.creator.name}
            </p>
          </div>
          <Badge
            className="bg-primary text-primary-foreground shadow-sm"
            variant="default"
          >
            {session.duration} min
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Timer - Center Stage */}
        {isParticipant && (
          <SessionTimer
            progress={progress}
            remainingSeconds={remainingSeconds}
          />
        )}

        {/* Participants */}
        <ParticipantsList participants={session.participants} />

        {/* Focus Music Player */}
        {(isParticipant || isOwner) && (
          <FocusMusicPlayer
            isOwner={isOwner}
            musicUrl={session.focusMusicUrl || focusMusicUrl || ""}
            podId={podId}
            sessionId={session.id}
            sessionType="focus-session"
          />
        )}

        {/* Actions */}
        <div className="flex gap-2">
          <SessionActions
            isCreator={isCreator}
            isEnding={isEnding}
            isJoining={isJoining}
            isLeaving={isLeaving}
            isParticipant={isParticipant}
            onEnd={handleEnd}
            onJoin={handleJoin}
            onLeave={handleLeave}
            onShowEndDialog={setShowEndDialog}
            sessionDuration={session.duration}
            sessionId={session.id}
            showEndDialog={showEndDialog}
          />
        </div>

        {/* Session Features: Check-ins */}
        {isParticipant && (
          <div className="mt-6">
            <CheckinForm
              focusSessionId={session.id}
              onSuccess={() => {
                toast.success("Check-in posted!");
                router.refresh();
              }}
              podId={podId || ""}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
