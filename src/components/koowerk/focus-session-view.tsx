"use client";

import { Play } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getActivePodFlowInstance } from "@/actions/koowerk/flow-instances";
import { getActivePodSession } from "@/actions/koowerk/sessions";
import { Card, CardContent } from "@/components/ui/card";
import { ActiveSessionDisplay } from "./active-session-display";
import { FocusFlowDisplay } from "./focus-flow-display";
import { ScheduledSessionsList } from "./scheduled-sessions-list";
import { SessionCreationPanel } from "./session-creation-panel";

type ActiveSession = Awaited<
  ReturnType<typeof import("@/actions/koowerk/sessions").getActivePodSession>
>;
type ActiveFlow = Awaited<
  ReturnType<
    typeof import("@/actions/koowerk/flow-instances").getActivePodFlowInstance
  >
>;
type ScheduledSession = Awaited<
  ReturnType<
    typeof import("@/actions/koowerk/scheduled-sessions").getPodScheduledSessions
  >
>[number];
type NextScheduled = Awaited<
  ReturnType<
    typeof import("@/actions/koowerk/scheduled-sessions").getNextScheduledSession
  >
>;

type FocusSessionViewProps = {
  podId: string;
  activeSession: ActiveSession;
  activeFlow: ActiveFlow;
  scheduledSessions: ScheduledSession[];
  nextScheduled: NextScheduled;
  isOwner: boolean;
  focusMusicUrl?: string | null;
};

/**
 * Main Focus Session tab component
 * Displays active sessions, scheduled sessions, and session creation interface
 * Includes real-time updates via polling
 */
export function FocusSessionView({
  podId,
  activeSession: initialActiveSession,
  activeFlow: initialActiveFlow,
  scheduledSessions,
  nextScheduled,
  isOwner,
  focusMusicUrl,
}: FocusSessionViewProps) {
  const router = useRouter();
  const [activeSession, setActiveSession] =
    useState<ActiveSession>(initialActiveSession);
  const [activeFlow, setActiveFlow] = useState<ActiveFlow>(initialActiveFlow);
  const [refreshKey, setRefreshKey] = useState(0);

  // Poll for active session/flow updates every 10 seconds (reduced frequency)
  useEffect(() => {
    // Use refs to access current values without triggering re-runs
    let currentSessionId = initialActiveSession?.id;
    let currentFlowId = initialActiveFlow?.id;
    let currentPhaseIndex = initialActiveFlow?.currentPhaseIndex;
    let refreshTimeoutId: NodeJS.Timeout | null = null;

    const pollInterval = setInterval(
      // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex polling logic required
      async () => {
        try {
          const [session, flow] = await Promise.all([
            getActivePodSession(podId),
            getActivePodFlowInstance(podId),
          ]);

          const sessionId = session?.id;
          const flowId = flow?.id;
          const phaseIndex = flow?.currentPhaseIndex;

          // Check for phase index changes in flow instances
          const phaseIndexChanged = phaseIndex !== currentPhaseIndex;

          // Check if session/flow started or ended
          const sessionStarted = !currentSessionId && sessionId;
          const sessionEnded = currentSessionId && !sessionId;
          const flowStarted = !currentFlowId && flowId;
          const flowEnded = currentFlowId && !flowId;

          // Only update if something changed
          if (
            sessionId !== currentSessionId ||
            flowId !== currentFlowId ||
            phaseIndexChanged
          ) {
            // Update refs
            currentSessionId = sessionId;
            currentFlowId = flowId;
            currentPhaseIndex = phaseIndex;

            setActiveSession(session);
            setActiveFlow(flow);
            setRefreshKey((prev) => prev + 1);

            // Only refresh the page when session/flow starts or ends (major state changes)
            // Don't refresh on phase changes - just update state
            if (sessionStarted || sessionEnded || flowStarted || flowEnded) {
              // Clear any pending refresh
              if (refreshTimeoutId) {
                clearTimeout(refreshTimeoutId);
              }
              // Debounce router refresh to prevent rapid recompilation
              refreshTimeoutId = setTimeout(() => {
                router.refresh();
                refreshTimeoutId = null;
              }, 1000); // Increased delay to batch updates and reduce recompilation
            }
          }
        } catch (error) {
          console.error("Error polling for active session:", error);
        }
      },
      10_000
    ); // Increased to 10 seconds to reduce polling frequency

    return () => {
      clearInterval(pollInterval);
      if (refreshTimeoutId) {
        clearTimeout(refreshTimeoutId);
      }
    };
  }, [
    podId,
    router,
    initialActiveSession?.id,
    initialActiveFlow?.id,
    initialActiveFlow?.currentPhaseIndex,
  ]);

  const handleSessionStarted = () => {
    // Refresh the page data
    setRefreshKey((prev) => prev + 1);
    router.refresh();
  };

  const handleFlowEnded = () => {
    // Immediately update state to clear the active flow
    setActiveFlow(null);
    setRefreshKey((prev) => prev + 1);
    // Trigger a refresh to get latest server state
    router.refresh();
  };

  const handleSessionEnded = () => {
    // Immediately update state to clear the active session
    setActiveSession(null);
    setRefreshKey((prev) => prev + 1);
    // Trigger a refresh to get latest server state
    router.refresh();
  };

  return (
    <div className="space-y-8">
      {/* Active Session/Flow Display */}
      {activeFlow && (
        <div className="space-y-6">
          <FocusFlowDisplay
            focusMusicUrl={focusMusicUrl}
            instance={{
              id: activeFlow.id,
              flow: activeFlow.flow,
              startedAt: activeFlow.startedAt,
              currentPhaseIndex: activeFlow.currentPhaseIndex,
              remainingSeconds: activeFlow.remainingSeconds,
              creator: activeFlow.creator,
              participants: activeFlow.participants,
              currentPhase: activeFlow.currentPhase,
            }}
            isOwner={isOwner}
            key={refreshKey}
            onFlowEnded={handleFlowEnded}
            podId={podId}
          />
        </div>
      )}
      {!activeFlow && activeSession && (
        <ActiveSessionDisplay
          focusMusicUrl={focusMusicUrl}
          isOwner={isOwner}
          key={refreshKey}
          onSessionEnded={handleSessionEnded}
          podId={podId}
          session={activeSession}
        />
      )}
      {!(activeFlow || activeSession) && (
        <Card className="border-dashed bg-muted/30">
          <CardContent className="flex flex-col items-center justify-center px-8 py-24 text-center">
            <div className="max-w-md space-y-6">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-muted">
                <Play className="h-10 w-10 text-muted-foreground" />
              </div>
              <div className="space-y-3">
                <h3 className="font-semibold text-2xl tracking-tight">
                  No Active Session
                </h3>
                <p className="text-muted-foreground leading-relaxed">
                  Start a focus session or flow to begin a collaborative work
                  session with your pod members.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upcoming Scheduled Session - Show next scheduled if no active session */}
      {nextScheduled &&
        !activeSession &&
        !activeFlow &&
        !scheduledSessions.find((s) => s.id === nextScheduled.id) && (
          <ScheduledSessionsList
            isOwner={isOwner}
            onUpdated={handleSessionStarted}
            podId={podId}
            scheduledSessions={[nextScheduled as ScheduledSession]}
          />
        )}

      {/* Scheduled Sessions List */}
      {scheduledSessions.length > 0 && (
        <ScheduledSessionsList
          isOwner={isOwner}
          onUpdated={handleSessionStarted}
          podId={podId}
          scheduledSessions={scheduledSessions}
        />
      )}

      {/* Session Creation Panel */}
      {!(activeSession || activeFlow) && (
        <SessionCreationPanel
          onSessionStarted={handleSessionStarted}
          podId={podId}
        />
      )}
    </div>
  );
}
