"use client";

import { Clock, Sparkles, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  endFlowInstance,
  getCurrentPhaseRemainingTime,
  joinFlowInstance,
} from "@/actions/koowerk/flow-instances";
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
import { FocusMusicPlayer } from "./focus-music-player";
import { PhaseResponseForm } from "./phase-response-form";

type FlowInstance = {
  id: string;
  flow: {
    id: string;
    name: string;
    phases: Array<{
      id: string;
      type: string;
      name: string;
      description: string | null;
      prompt: string | null;
      duration: number;
      order: number;
    }>;
  };
  startedAt: Date;
  currentPhaseIndex: number;
  remainingSeconds: number;
  creator: {
    id: string;
    name: string;
    image: string | null;
  };
  participants: Array<{
    id: string;
    name: string;
    image: string | null;
    joinedAt: Date;
  }>;
  currentPhase: {
    id: string;
    type: string;
    name: string;
    description: string | null;
    prompt: string | null;
    duration: number;
    musicUrl: string | null;
    startedAt: Date;
    remainingSeconds: number;
  } | null;
};

type FocusFlowDisplayProps = {
  instance: FlowInstance;
  isOwner?: boolean;
  focusMusicUrl?: string | null;
  podId?: string;
  onFlowEnded?: () => void;
};

/**
 * Displays an active focus flow instance with timer, participants, and controls
 * Shows current phase information and allows interaction with phases
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex flow display logic required
export function FocusFlowDisplay({
  instance,
  isOwner = false,
  focusMusicUrl,
  podId,
  onFlowEnded,
}: FocusFlowDisplayProps) {
  const router = useRouter();
  const { user } = useSession();
  const { stopMusic } = useMusic();
  const [remainingSeconds, setRemainingSeconds] = useState(
    instance.remainingSeconds
  );
  const [isJoining, setIsJoining] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [showEndDialog, setShowEndDialog] = useState(false);

  const isParticipant = instance.participants.some((p) => p.id === user?.id);
  const isCreator = instance.creator.id === user?.id;
  const currentPhase = instance.currentPhase;
  const totalPhases = instance.flow.phases.length;
  const currentPhaseNumber = instance.currentPhaseIndex + 1;
  const progress = (currentPhaseNumber / totalPhases) * 100;

  // Get music URL - prefer phase music, then pod music, then fallback
  const musicUrl = currentPhase?.musicUrl || focusMusicUrl || "";

  // Update remaining time every second for participants
  useEffect(() => {
    if (!(isParticipant && currentPhase)) {
      return;
    }

    const interval = setInterval(async () => {
      const remaining = await getCurrentPhaseRemainingTime(instance.id);
      if (remaining !== null) {
        setRemainingSeconds(remaining);
        if (remaining <= 0) {
          router.refresh();
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [instance.id, isParticipant, currentPhase, router]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const result = await joinFlowInstance({
        instanceId: instance.id,
      });

      if (result.success) {
        toast.success("Joined flow! 🎯");
        router.refresh();
      } else if (result.error?.startsWith("PRE_JOIN_PHASES_REQUIRED")) {
        // Check if pre-join phases are required
        toast.error("Please complete required phases first");
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error joining flow:", error);
      toast.error("Failed to join flow");
    } finally {
      setIsJoining(false);
    }
  };

  const handleEnd = async () => {
    setIsEnding(true);
    try {
      const result = await endFlowInstance({
        instanceId: instance.id,
      });

      if (result.success) {
        // Stop music when flow ends
        stopMusic();
        toast.success("Flow ended");
        // Notify parent to update state immediately
        onFlowEnded?.();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error ending flow:", error);
      toast.error("Failed to end flow");
    } finally {
      setIsEnding(false);
      setShowEndDialog(false);
    }
  };

  const getPhaseEmoji = (phaseType: string): string => {
    switch (phaseType) {
      case "ice-breaker":
        return "❄️";
      case "check-in":
        return "✅";
      case "work":
        return "💼";
      case "share":
        return "🎯";
      case "break":
        return "☕";
      default:
        return "📝";
    }
  };

  return (
    <Card className="border-primary/30 bg-primary/5 shadow-lg">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <CardTitle className="flex items-center gap-3 text-xl">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                <Sparkles className="h-5 w-5 text-primary" />
              </div>
              {instance.flow.name}
            </CardTitle>
            <p className="font-medium text-muted-foreground text-sm">
              Started by {instance.creator.name}
            </p>
          </div>
          <Badge
            className="bg-primary text-primary-foreground shadow-sm"
            variant="default"
          >
            Phase {currentPhaseNumber} / {totalPhases}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Current Phase Info */}
        {currentPhase && (
          <div className="space-y-3 rounded-xl border-2 border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-background p-6">
            <div className="flex items-center gap-2">
              <span className="text-2xl">
                {getPhaseEmoji(currentPhase.type)}
              </span>
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{currentPhase.name}</h3>
                {currentPhase.description && (
                  <p className="mt-1 text-muted-foreground text-sm">
                    {currentPhase.description}
                  </p>
                )}
              </div>
            </div>
            {isParticipant && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-muted-foreground text-sm uppercase tracking-wider">
                    Time Remaining
                  </span>
                  <div className="font-bold font-mono text-3xl text-foreground tracking-tighter">
                    {formatTime(remainingSeconds)}
                  </div>
                </div>
                <Progress
                  className="h-2"
                  value={
                    (remainingSeconds / (currentPhase.duration * 60)) * 100
                  }
                />
              </div>
            )}
            {!isParticipant && (
              <div className="flex items-center gap-2 text-muted-foreground text-sm">
                <Clock className="h-4 w-4" />
                {formatTime(remainingSeconds)} remaining
              </div>
            )}
          </div>
        )}

        {/* Overall Flow Progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Flow Progress</span>
            <span className="text-muted-foreground">
              {currentPhaseNumber} of {totalPhases} phases
            </span>
          </div>
          <Progress className="h-2" value={progress} />
        </div>

        {/* Participants */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-medium text-sm">
            <Users className="h-4 w-4" />
            {instance.participants.length} Participant
            {instance.participants.length !== 1 ? "s" : ""}
          </div>
          <div className="flex items-center gap-2">
            {instance.participants.slice(0, 4).map((participant) => (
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
            {instance.participants.length > 4 && (
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-background bg-muted ring-2 ring-primary/20">
                <span className="font-semibold text-muted-foreground text-xs">
                  +{instance.participants.length - 4}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Focus Music Player */}
        {(isParticipant || isOwner) && musicUrl && (
          <FocusMusicPlayer
            isOwner={isOwner}
            musicUrl={musicUrl}
            podId={podId}
            sessionId={instance.id}
            sessionType="flow-instance"
          />
        )}

        {/* Phase Response Form - Show for interactive phases */}
        {isParticipant && currentPhase && (
          <PhaseResponseForm
            instanceId={instance.id}
            onSuccess={() => {
              toast.success("Response submitted!");
              router.refresh();
            }}
            phaseId={currentPhase.id}
            phaseType={currentPhase.type}
            prompt={currentPhase.prompt}
          />
        )}

        {/* Actions */}
        <div className="flex gap-2">
          {isParticipant ? (
            (isCreator || isOwner) && (
              <>
                <AlertDialog
                  onOpenChange={setShowEndDialog}
                  open={showEndDialog}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>End Flow</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to end this flow for everyone?
                        This action cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel disabled={isEnding}>
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        disabled={isEnding}
                        onClick={handleEnd}
                      >
                        {isEnding ? "Ending..." : "End Flow"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
                <Button
                  className="flex-1"
                  disabled={isEnding}
                  onClick={() => setShowEndDialog(true)}
                  variant="destructive"
                >
                  {isEnding ? "Ending..." : "End Flow"}
                </Button>
              </>
            )
          ) : (
            <Button
              className="flex-1"
              disabled={isJoining}
              onClick={handleJoin}
            >
              {isJoining ? "Joining..." : "Join Flow"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
