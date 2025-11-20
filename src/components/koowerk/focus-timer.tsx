"use client";

import { CheckCircle2, Pause, Play, Square, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  endSession,
  getActivePodSession,
  getSessionRemainingTimeAction,
  getUserActiveSession,
  joinSharedSession,
  startSession,
} from "@/actions/koowerk/sessions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useSession } from "@/hooks/use-session";
import { FocusMusicPlayer } from "./focus-music-player";
import { SessionOutcomeModal } from "./session-outcome-modal";
import { SessionParticipantsList } from "./session-participants-list";

type FocusTimerProps = {
  podId?: string;
  focusMusicUrl?: string | null;
};

type SessionMode = "solo" | "pod";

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

type SessionSettingsProps = {
  showSessionSettings: boolean;
  sessionFocusMusicUrl: string;
  sessionRitualPrompt: string;
  sessionRitualIntention: string;
  onToggleSettings: () => void;
  onFocusMusicUrlChange: (value: string) => void;
  onRitualPromptChange: (value: string) => void;
  onRitualIntentionChange: (value: string) => void;
};

/**
 * Session settings component for configuring session-specific options
 */
function SessionSettings({
  showSessionSettings,
  sessionFocusMusicUrl,
  sessionRitualPrompt,
  sessionRitualIntention,
  onToggleSettings,
  onFocusMusicUrlChange,
  onRitualPromptChange,
  onRitualIntentionChange,
}: SessionSettingsProps) {
  return (
    <>
      <Button
        className="w-full text-xs"
        onClick={onToggleSettings}
        size="sm"
        type="button"
        variant="ghost"
      >
        {showSessionSettings ? "Hide" : "Show"} Session Settings
      </Button>

      {showSessionSettings && (
        <div className="space-y-3 rounded-lg border bg-muted/50 p-3">
          <div className="space-y-2">
            <label
              className="font-medium text-xs"
              htmlFor="session-focus-music-url"
            >
              Focus Music URL (optional)
            </label>
            <input
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              id="session-focus-music-url"
              onChange={(e) => onFocusMusicUrlChange(e.target.value)}
              placeholder="https://youtube.com/..."
              type="url"
              value={sessionFocusMusicUrl}
            />
            <p className="text-muted-foreground text-xs">
              Override POD default music for this session
            </p>
          </div>
          <div className="space-y-2">
            <label
              className="font-medium text-xs"
              htmlFor="session-ritual-prompt"
            >
              Ritual Prompt (optional)
            </label>
            <textarea
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              id="session-ritual-prompt"
              maxLength={500}
              onChange={(e) => onRitualPromptChange(e.target.value)}
              placeholder="What's your focus for this session?"
              rows={2}
              value={sessionRitualPrompt}
            />
            <p className="text-muted-foreground text-xs">
              Override POD default prompt for this session
            </p>
          </div>
          <div className="space-y-2">
            <label
              className="font-medium text-xs"
              htmlFor="session-ritual-intention"
            >
              Ritual Intention (optional)
            </label>
            <textarea
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
              id="session-ritual-intention"
              maxLength={500}
              onChange={(e) => onRitualIntentionChange(e.target.value)}
              placeholder="What do you hope to accomplish?"
              rows={2}
              value={sessionRitualIntention}
            />
            <p className="text-muted-foreground text-xs">
              Override POD default intention for this session
            </p>
          </div>
        </div>
      )}
    </>
  );
}

type DurationSelectorProps = {
  duration: 25 | 50 | 90;
  onDurationChange: (duration: 25 | 50 | 90) => void;
  disabled: boolean;
};

/**
 * Duration selector component
 */
function DurationSelector({
  duration,
  onDurationChange,
  disabled,
}: DurationSelectorProps) {
  return (
    <div className="flex gap-2">
      {([25, 50, 90] as const).map((d) => (
        <Button
          disabled={disabled}
          key={d}
          onClick={() => onDurationChange(d)}
          size="sm"
          variant={duration === d ? "default" : "outline"}
        >
          {d} min
        </Button>
      ))}
    </div>
  );
}

type TimerControlsProps = {
  canStart: boolean;
  showJoinButton: boolean;
  isStarting: boolean;
  isSharedSession: boolean;
  isRunning: boolean;
  isEnding: boolean;
  onStart: () => void;
  onTogglePause: () => void;
  onStop: () => void;
};

/**
 * Timer controls component
 */
function TimerControls({
  canStart,
  showJoinButton,
  isStarting,
  isSharedSession,
  isRunning,
  isEnding,
  onStart,
  onTogglePause,
  onStop,
}: TimerControlsProps) {
  if (canStart && !showJoinButton) {
    return (
      <Button className="flex-1" disabled={isStarting} onClick={onStart}>
        <Play className="mr-2 h-4 w-4" />
        {isStarting ? "Starting..." : "Start Session"}
      </Button>
    );
  }

  return (
    <>
      {!isSharedSession && (
        <Button
          className="flex-1"
          disabled={isSharedSession}
          onClick={onTogglePause}
          variant={isRunning ? "outline" : "default"}
        >
          {isRunning ? (
            <>
              <Pause className="mr-2 h-4 w-4" />
              Pause
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Resume
            </>
          )}
        </Button>
      )}
      <Button disabled={isEnding} onClick={onStop} variant="destructive">
        <Square className="mr-2 h-4 w-4" />
        {isEnding ? "Ending..." : "End"}
      </Button>
    </>
  );
}

type ActiveSessionBannerProps = {
  activeSession: ActiveSession;
  isJoining: boolean;
  onJoin: () => void;
};

/**
 * Active session banner component
 */
function ActiveSessionBanner({
  activeSession,
  isJoining,
  onJoin,
}: ActiveSessionBannerProps) {
  return (
    <div className="rounded-lg border bg-muted p-3">
      <div className="mb-2 font-medium text-sm">
        Active session: {activeSession.duration} minutes
      </div>
      <div className="mb-3 text-muted-foreground text-xs">
        Started by {activeSession.creator.name || "Someone"}
      </div>
      <Button
        className="w-full"
        disabled={isJoining}
        onClick={onJoin}
        size="sm"
      >
        {isJoining ? "Joining..." : "Join Session"}
      </Button>
    </div>
  );
}

export function FocusTimer({ podId, focusMusicUrl }: FocusTimerProps) {
  const router = useRouter();
  const { user } = useSession();
  const [mode, setMode] = useState<SessionMode>(podId ? "pod" : "solo");
  const [duration, setDuration] = useState<25 | 50 | 90>(25);
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeft, setTimeLeft] = useState(duration * 60); // in seconds
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(
    null
  );
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [isSharedSession, setIsSharedSession] = useState(false);
  const [userActiveSession, setUserActiveSession] = useState<{
    id: string;
    pod: { id: string; name: string } | null;
  } | null>(null);
  const syncIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null);
  // Session-specific settings
  const [showSessionSettings, setShowSessionSettings] = useState(false);
  const [sessionFocusMusicUrl, setSessionFocusMusicUrl] = useState("");
  const [sessionRitualPrompt, setSessionRitualPrompt] = useState("");
  const [sessionRitualIntention, setSessionRitualIntention] = useState("");

  const handleSessionComplete = useCallback(async () => {
    if (!sessionId) {
      return;
    }

    try {
      await endSession({ sessionId });
      setSessionId(null);
      setTimeLeft(duration * 60);
      setIsSharedSession(false);

      // Show outcome modal for all sessions (to collect summary)
      setShowOutcomeModal(true);
    } catch (error) {
      console.error("Error completing session:", error);
      toast.error("Failed to complete session");
    }
  }, [sessionId, duration]);

  // Check for user's active session (any pod)
  useEffect(() => {
    if (!user?.id) {
      return;
    }

    const checkUserActiveSession = async () => {
      try {
        const userActiveSessionData = await getUserActiveSession(user.id);
        if (userActiveSessionData) {
          setUserActiveSession({
            id: userActiveSessionData.id,
            pod: userActiveSessionData.pod,
          });
        } else {
          setUserActiveSession(null);
        }
      } catch (error) {
        console.error("Error checking user active session:", error);
      }
    };

    checkUserActiveSession();
    const interval = setInterval(checkUserActiveSession, 10_000);

    return () => clearInterval(interval);
  }, [user?.id]);

  // Check for active pod session
  useEffect(() => {
    if (!podId || mode !== "pod") {
      setActiveSession(null);
      return;
    }

    const checkActiveSession = async () => {
      try {
        const session = await getActivePodSession(podId);
        setActiveSession(session);

        // If user is already a participant, join the session
        if (session && user?.id) {
          const isParticipant = session.participants.some(
            (p) => p.id === user.id
          );
          if (isParticipant && !sessionId) {
            setSessionId(session.id);
            setTimeLeft(session.remainingSeconds);
            setIsSharedSession(true);
            setIsRunning(true);
          }
        }
      } catch (error) {
        console.error("Error checking active session:", error);
      }
    };

    checkActiveSession();

    // Poll for active session updates
    pollIntervalRef.current = setInterval(checkActiveSession, 5000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [podId, mode, user?.id, sessionId]);

  // Sync timer with server for shared sessions
  useEffect(() => {
    if (isSharedSession && sessionId && isRunning) {
      const syncTimer = async () => {
        try {
          const remaining = await getSessionRemainingTimeAction(sessionId);
          if (remaining !== null) {
            setTimeLeft(remaining);
            if (remaining <= 0) {
              setIsRunning(false);
              handleSessionComplete();
            }
          }
        } catch (error) {
          console.error("Error syncing timer:", error);
        }
      };

      // Sync every 5 seconds
      syncIntervalRef.current = setInterval(syncTimer, 5000);
      syncTimer(); // Initial sync

      return () => {
        if (syncIntervalRef.current) {
          clearInterval(syncIntervalRef.current);
        }
      };
    }
  }, [isSharedSession, sessionId, isRunning, handleSessionComplete]);

  // Local timer countdown
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null;

    if (isRunning && timeLeft > 0 && !isSharedSession) {
      // Only use local timer for solo sessions
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isRunning, timeLeft, isSharedSession, handleSessionComplete]);

  const resetSessionSettings = () => {
    setSessionFocusMusicUrl("");
    setSessionRitualPrompt("");
    setSessionRitualIntention("");
    setShowSessionSettings(false);
  };

  const handleStartSuccess = (sessionIdValue: string) => {
    setSessionId(sessionIdValue);
    setIsRunning(true);
    setIsSharedSession(mode === "pod" && !!podId);
    resetSessionSettings();
    toast.success(
      mode === "pod"
        ? "Shared focus session started! 🎯"
        : "Focus session started!"
    );
  };

  async function handleStart() {
    if (mode === "pod" && activeSession) {
      await handleJoinSession();
      return;
    }

    setIsStarting(true);
    try {
      const result = await startSession({
        duration: duration.toString(),
        podId: mode === "pod" ? podId : undefined,
        isShared: mode === "pod" && !!podId,
        focusMusicUrl: sessionFocusMusicUrl || undefined,
        ritualPrompt: sessionRitualPrompt || undefined,
        ritualIntention: sessionRitualIntention || undefined,
      });

      if (result.success) {
        handleStartSuccess(result.data.id);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to start session. Please try again.");
      console.error("Error starting session:", error);
    } finally {
      setIsStarting(false);
    }
  }

  async function handleJoinSession() {
    if (!activeSession) {
      return;
    }

    setIsJoining(true);
    try {
      const result = await joinSharedSession({
        sessionId: activeSession.id,
      });

      if (result.success) {
        setSessionId(activeSession.id);
        setTimeLeft(result.data.remainingSeconds);
        setIsRunning(true);
        setIsSharedSession(true);
        toast.success("Joined focus session! 🎯");
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to join session. Please try again.");
      console.error("Error joining session:", error);
    } finally {
      setIsJoining(false);
    }
  }

  async function handleStop() {
    if (!sessionId) {
      return;
    }

    setIsEnding(true);
    try {
      const result = await endSession({ sessionId });

      if (result.success) {
        setIsRunning(false);
        setSessionId(null);
        setTimeLeft(duration * 60);
        setIsSharedSession(false);
        toast.success("Session ended");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to end session. Please try again.");
      console.error("Error ending session:", error);
    } finally {
      setIsEnding(false);
    }
  }

  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  function handleDurationChange(newDuration: 25 | 50 | 90) {
    if (!isRunning) {
      setDuration(newDuration);
      setTimeLeft(newDuration * 60);
    }
  }

  const canStart = !(isRunning || sessionId);
  const showJoinButton = !!(mode === "pod" && activeSession && !sessionId);
  const isParticipant = activeSession?.participants.some(
    (p) => p.id === user?.id
  );

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Focus Timer</CardTitle>
            {userActiveSession?.pod && (
              <Link href={`/portal/pods/${userActiveSession.pod.id}`}>
                <Badge className="gap-1.5" variant="secondary">
                  <CheckCircle2 className="h-3 w-3" />
                  In {userActiveSession.pod.name}
                </Badge>
              </Link>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mode Toggle (only show if podId is provided) */}
          {podId && (
            <Tabs
              onValueChange={(value) => {
                if (!isRunning) {
                  setMode(value as SessionMode);
                }
              }}
              value={mode}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger disabled={isRunning} value="solo">
                  Solo
                </TabsTrigger>
                <TabsTrigger disabled={isRunning} value="pod">
                  <Users className="mr-2 h-4 w-4" />
                  With Pod
                </TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          {/* Active Session Banner */}
          {mode === "pod" && activeSession && !isParticipant && (
            <ActiveSessionBanner
              activeSession={activeSession}
              isJoining={isJoining}
              onJoin={handleJoinSession}
            />
          )}

          {/* Participants List (for shared sessions) */}
          {mode === "pod" &&
            podId &&
            (sessionId || activeSession) &&
            (isParticipant || sessionId) && (
              <SessionParticipantsList currentUserId={user?.id} podId={podId} />
            )}

          {/* Duration Selector */}
          {canStart && (
            <div className="space-y-3">
              <DurationSelector
                disabled={isRunning}
                duration={duration}
                onDurationChange={handleDurationChange}
              />
              <SessionSettings
                onFocusMusicUrlChange={setSessionFocusMusicUrl}
                onRitualIntentionChange={setSessionRitualIntention}
                onRitualPromptChange={setSessionRitualPrompt}
                onToggleSettings={() =>
                  setShowSessionSettings(!showSessionSettings)
                }
                sessionFocusMusicUrl={sessionFocusMusicUrl}
                sessionRitualIntention={sessionRitualIntention}
                sessionRitualPrompt={sessionRitualPrompt}
                showSessionSettings={showSessionSettings}
              />
            </div>
          )}

          {/* Timer Display */}
          <div className="text-center">
            <div className="font-bold font-mono text-6xl">
              {formatTime(timeLeft)}
            </div>
            <p className="mt-2 text-muted-foreground text-sm">
              {duration} minute focus session
              {isSharedSession && " (shared)"}
            </p>
          </div>

          {/* Focus Music Player - Show when session is active and music URL is set */}
          {isRunning && focusMusicUrl && (
            <FocusMusicPlayer musicUrl={focusMusicUrl} />
          )}

          {/* Controls */}
          <div className="flex gap-2">
            <TimerControls
              canStart={canStart}
              isEnding={isEnding}
              isRunning={isRunning}
              isSharedSession={isSharedSession}
              isStarting={isStarting}
              onStart={handleStart}
              onStop={handleStop}
              onTogglePause={() => setIsRunning(!isRunning)}
              showJoinButton={showJoinButton}
            />
          </div>
        </CardContent>
      </Card>

      {/* Outcome Modal */}
      {showOutcomeModal && sessionId && (
        <SessionOutcomeModal
          isOpen={showOutcomeModal}
          onClose={() => {
            setShowOutcomeModal(false);
            toast.success("Focus session completed! 🎉");
            router.refresh();
          }}
          onSuccess={() => {
            setShowOutcomeModal(false);
            router.refresh();
          }}
          sessionId={sessionId}
        />
      )}
    </>
  );
}
