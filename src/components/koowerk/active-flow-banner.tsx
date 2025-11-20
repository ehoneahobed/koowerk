"use client";

import { Clock, Sparkles, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  getActivePodFlowInstance,
  joinFlowInstance,
} from "@/actions/koowerk/flow-instances";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useSession } from "@/hooks/use-session";
import { FlowJoinGate } from "./flow-join-gate";
import { FocusFlowDisplay } from "./focus-flow-display";

type ActiveFlowBannerProps = {
  podId: string;
};

export function ActiveFlowBanner({ podId }: ActiveFlowBannerProps) {
  const router = useRouter();
  const { user } = useSession();
  const [activeFlow, setActiveFlow] = useState<Awaited<
    ReturnType<typeof getActivePodFlowInstance>
  > | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isJoining, setIsJoining] = useState(false);
  const [showJoinGate, setShowJoinGate] = useState(false);
  const [incompletePhases, setIncompletePhases] = useState<
    Array<{
      id: string;
      type: string;
      name: string;
      description: string | null;
      prompt: string | null;
      order: number;
    }>
  >([]);

  useEffect(() => {
    const loadActiveFlow = async () => {
      try {
        const flow = await getActivePodFlowInstance(podId);
        setActiveFlow(flow);
      } catch (error) {
        console.error("Error loading active flow:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadActiveFlow();
    const interval = setInterval(loadActiveFlow, 15_000); // Poll every 15 seconds (reduced frequency)

    return () => clearInterval(interval);
  }, [podId]);

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex flow join logic required
  const handleJoinFlow = async () => {
    if (!activeFlow) {
      return;
    }

    setIsJoining(true);
    try {
      const result = await joinFlowInstance({
        instanceId: activeFlow.id,
      });

      if (result.success) {
        toast.success("Joined flow! 🎯");
        router.refresh();
      } else if (result.error?.startsWith("PRE_JOIN_PHASES_REQUIRED")) {
        // Check if pre-join phases are required
        try {
          const errorData = JSON.parse(result.error.split(":")[1] ?? "{}");
          if (errorData.incompletePhases) {
            setIncompletePhases(errorData.incompletePhases);
            setShowJoinGate(true);
          } else {
            toast.error("Please complete required phases first");
          }
        } catch {
          toast.error("Please complete required phases first");
        }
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

  if (isLoading) {
    return null;
  }

  if (!activeFlow) {
    return null;
  }

  const isParticipant = activeFlow.participants.some((p) => p.id === user?.id);

  // If user is already a participant, show full flow display
  if (isParticipant) {
    return (
      <div className="space-y-4">
        <FocusFlowDisplay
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
        />
      </div>
    );
  }

  // If user is not a participant, show join banner
  return (
    <>
      <Card className="border-primary/50 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex items-start justify-between">
            <div className="flex-1 space-y-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">
                  Active Flow: {activeFlow.flow.name}
                </h3>
              </div>
              {activeFlow.currentPhase && (
                <div className="space-y-1">
                  <p className="text-muted-foreground text-sm">
                    Current Phase: {activeFlow.currentPhase.name}
                  </p>
                  <div className="flex items-center gap-4 text-muted-foreground text-xs">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {Math.floor(activeFlow.remainingSeconds / 60)}:
                      {(activeFlow.remainingSeconds % 60)
                        .toString()
                        .padStart(2, "0")}{" "}
                      remaining
                    </div>
                    <div className="flex items-center gap-1">
                      <Users className="h-3 w-3" />
                      {activeFlow.participants.length} participant
                      {activeFlow.participants.length !== 1 ? "s" : ""}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <Button disabled={isJoining} onClick={handleJoinFlow}>
              {isJoining ? "Joining..." : "Join Flow"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {showJoinGate && activeFlow && (
        <FlowJoinGate
          currentPhase={
            activeFlow.currentPhase
              ? {
                  id: activeFlow.currentPhase.id,
                  type: activeFlow.currentPhase.type,
                  name: activeFlow.currentPhase.name,
                  remainingSeconds: activeFlow.remainingSeconds,
                }
              : null
          }
          incompletePhases={incompletePhases}
          instanceId={activeFlow.id}
          isOpen={showJoinGate}
          onClose={() => {
            setShowJoinGate(false);
            setIncompletePhases([]);
          }}
          onJoinSuccess={() => {
            setShowJoinGate(false);
            setIncompletePhases([]);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
