"use client";

import { Clock, Music, User, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { joinFlowInstance } from "@/actions/koowerk/flow-instances";
import {
  getUserActiveSession,
  joinSharedSession,
} from "@/actions/koowerk/sessions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SessionJoinConfirmation } from "./session-join-confirmation";

type ActiveSession = {
  id: string;
  duration: number;
  startedAt: Date;
  sessionStartedAt: Date;
  remainingSeconds: number;
  pod: {
    id: string;
    name: string;
    focusMusicUrl: string | null;
    memberCount: number;
  };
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
  participantCount: number;
  isFlowInstance?: boolean;
  flowName?: string;
  currentPhase?: {
    id: string;
    type: string;
    name: string;
  };
};

type ActiveSessionCardProps = {
  session: ActiveSession;
  currentUserId?: string;
  onJoin?: () => void;
};

/**
 * Formats time remaining in a human-readable way
 */
function formatTimeRemaining(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${secs}s`;
  }
  return `${secs}s`;
}

/**
 * Card component displaying an active focus session with join button
 */
export function ActiveSessionCard({
  session,
  currentUserId,
  onJoin,
}: ActiveSessionCardProps) {
  const router = useRouter();
  const [isJoining, setIsJoining] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [currentSession, setCurrentSession] = useState<{
    id: string;
    podName: string;
  } | null>(null);

  const isParticipant = session.participants.some(
    (p) => p.id === currentUserId
  );
  const timeRemaining = formatTimeRemaining(session.remainingSeconds);

  async function handleJoinClick() {
    // Check if user is already in a different session
    if (currentUserId) {
      const userSession = await getUserActiveSession(currentUserId);
      if (userSession && userSession.id !== session.id) {
        setCurrentSession({
          id: userSession.id,
          podName: userSession.pod?.name || "Unknown Pod",
        });
        setShowConfirmation(true);
        return;
      }
    }

    await handleJoin();
  }

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex join validation logic required
  async function handleJoin() {
    setIsJoining(true);
    try {
      let result:
        | Awaited<ReturnType<typeof joinSharedSession>>
        | Awaited<ReturnType<typeof joinFlowInstance>>;

      if (session.isFlowInstance) {
        // Join flow instance
        result = await joinFlowInstance({ instanceId: session.id });

        if (result.success) {
          toast.success(
            result.data.leftPreviousInstance
              ? "Left previous flow and joined new one!"
              : "Joined focus flow! 🎯"
          );
          router.refresh();
          onJoin?.();
        } else {
          toast.error(result.error);
        }
      } else {
        // Join regular session
        result = await joinSharedSession({ sessionId: session.id });

        if (result.success) {
          toast.success(
            result.data.leftPreviousSession
              ? "Left previous session and joined new one!"
              : "Joined focus session! 🎯"
          );
          router.refresh();
          onJoin?.();
        } else {
          toast.error(result.error);
        }
      }
    } catch (error) {
      toast.error("Failed to join session. Please try again.");
      console.error("Error joining session:", error);
    } finally {
      setIsJoining(false);
      setShowConfirmation(false);
    }
  }

  return (
    <>
      <Card className="transition-all hover:shadow-md">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <Link href={`/portal/pods/${session.pod.id}`}>
                <CardTitle className="text-lg transition-colors hover:text-primary">
                  {session.isFlowInstance && session.flowName
                    ? `${session.pod.name} - ${session.flowName}`
                    : session.pod.name}
                </CardTitle>
              </Link>
              {session.isFlowInstance && session.currentPhase && (
                <div className="mt-1 text-muted-foreground text-xs">
                  Current phase: {session.currentPhase.name}
                </div>
              )}
              <div className="mt-1 flex items-center gap-2 text-muted-foreground text-sm">
                <User className="h-3 w-3" />
                <span>Hosted by {session.creator.name || "Someone"}</span>
              </div>
            </div>
            {isParticipant && (
              <Badge variant="secondary">You're in this session</Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Session Info */}
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-muted-foreground" />
              {session.isFlowInstance ? (
                <span className="font-medium">Flow Session</span>
              ) : (
                <span className="font-medium">{session.duration} min</span>
              )}
              <span className="text-muted-foreground">•</span>
              <span className="text-muted-foreground">
                {timeRemaining} left
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">
                {session.participantCount} participant
                {session.participantCount !== 1 ? "s" : ""}
              </span>
            </div>
            {session.pod.focusMusicUrl && (
              <div className="flex items-center gap-1.5">
                <Music className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground text-xs">Music</span>
              </div>
            )}
          </div>

          {/* Participants Preview */}
          {session.participants.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="-space-x-2 flex">
                {session.participants.slice(0, 5).map((participant) => (
                  <Avatar
                    className="h-6 w-6 border-2 border-background"
                    key={participant.id}
                  >
                    <AvatarImage src={participant.image || undefined} />
                    <AvatarFallback className="text-xs">
                      {participant.name
                        ? participant.name.charAt(0).toUpperCase()
                        : "?"}
                    </AvatarFallback>
                  </Avatar>
                ))}
              </div>
              {session.participants.length > 5 && (
                <span className="text-muted-foreground text-xs">
                  +{session.participants.length - 5} more
                </span>
              )}
            </div>
          )}

          {/* Join Button */}
          {!isParticipant && (
            <Button
              className="w-full"
              disabled={isJoining || session.remainingSeconds < 60}
              onClick={handleJoinClick}
              size="sm"
            >
              {(() => {
                if (isJoining) {
                  return "Joining...";
                }
                if (session.remainingSeconds < 60) {
                  return "Session ending soon";
                }
                return "Join Session";
              })()}
            </Button>
          )}
          {isParticipant && (
            <Link href={`/portal/pods/${session.pod.id}`}>
              <Button className="w-full" size="sm" variant="outline">
                Go to Session
              </Button>
            </Link>
          )}
        </CardContent>
      </Card>

      {/* Confirmation Dialog */}
      {showConfirmation && currentSession && (
        <SessionJoinConfirmation
          currentPodName={currentSession.podName}
          isOpen={showConfirmation}
          newPodName={session.pod.name}
          onCancel={() => setShowConfirmation(false)}
          onConfirm={handleJoin}
        />
      )}
    </>
  );
}
