"use client";

import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  joinFlowInstance,
  submitPhaseResponse,
} from "@/actions/koowerk/flow-instances";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Phase = {
  id: string;
  type: string;
  name: string;
  description: string | null;
  prompt: string | null;
  order: number;
};

type FlowJoinGateProps = {
  instanceId: string;
  incompletePhases: Phase[];
  currentPhase: {
    id: string;
    type: string;
    name: string;
    remainingSeconds: number;
  } | null;
  isOpen: boolean;
  onClose: () => void;
  onJoinSuccess: () => void;
};

/**
 * Component that enforces completion of pre-join phases before allowing user to join
 * Shows phase prompts sequentially and only allows join after all are completed
 */
export function FlowJoinGate({
  instanceId,
  incompletePhases,
  currentPhase,
  isOpen,
  onClose,
  onJoinSuccess,
}: FlowJoinGateProps) {
  const [currentPhaseIndex, setCurrentPhaseIndex] = useState(0);
  const [response, setResponse] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  const currentPhaseToComplete = incompletePhases[currentPhaseIndex];
  const isLastPhase = currentPhaseIndex === incompletePhases.length - 1;

  // Reset when modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setCurrentPhaseIndex(0);
      setResponse("");
    }
  }, [isOpen]);

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex phase submission logic required
  const handleSubmitPhase = async () => {
    if (!currentPhaseToComplete) {
      return;
    }

    if (!response.trim()) {
      toast.error("Please provide a response");
      return;
    }

    if (response.length > 1000) {
      toast.error("Response is too long (max 1000 characters)");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await submitPhaseResponse({
        instanceId,
        phaseId: currentPhaseToComplete.id,
        response: response.trim(),
      });

      if (result.success) {
        // Move to next phase or complete
        if (isLastPhase) {
          // All phases completed, now join
          await handleJoin();
        } else {
          setCurrentPhaseIndex((prev) => prev + 1);
          setResponse("");
          toast.success("Response saved!");
        }
      } else {
        toast.error(result.error || "Failed to submit response");
      }
    } catch (error) {
      console.error("Error submitting phase response:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleJoin = async () => {
    setIsJoining(true);
    try {
      const result = await joinFlowInstance({
        instanceId,
      });

      if (result.success) {
        toast.success("Joined flow! 🎯");
        onJoinSuccess();
        onClose();
      } else if (result.error?.startsWith("PRE_JOIN_PHASES_REQUIRED")) {
        // Check if it's the pre-join phases error
        // This shouldn't happen if we completed all phases, but handle it
        toast.error("Please complete all required phases first");
      } else {
        toast.error(result.error || "Failed to join flow");
      }
    } catch (error) {
      console.error("Error joining flow:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsJoining(false);
    }
  };

  const handleSkip = () => {
    if (isLastPhase) {
      // Can't skip the last phase, must complete to join
      toast.error("Please complete this phase to join the flow");
      return;
    }
    // Move to next phase
    setCurrentPhaseIndex((prev) => prev + 1);
    setResponse("");
  };

  if (!isOpen || incompletePhases.length === 0) {
    return null;
  }

  return (
    <Dialog onOpenChange={onClose} open={isOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            Complete Required Steps ({currentPhaseIndex + 1} /{" "}
            {incompletePhases.length})
          </DialogTitle>
          <DialogDescription>
            Please complete these steps before joining the flow session.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <div>
              <h3 className="font-semibold">{currentPhaseToComplete.name}</h3>
              {currentPhaseToComplete.description && (
                <p className="text-muted-foreground text-sm">
                  {currentPhaseToComplete.description}
                </p>
              )}
            </div>
            {currentPhaseToComplete.prompt && (
              <div className="rounded-lg border bg-muted p-3">
                <p className="text-sm">{currentPhaseToComplete.prompt}</p>
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="response">Your Response</Label>
            <Textarea
              disabled={isSubmitting || isJoining}
              id="response"
              maxLength={1000}
              onChange={(e) => setResponse(e.target.value)}
              placeholder="Type your response here..."
              rows={4}
              value={response}
            />
            <div className="text-right text-muted-foreground text-xs">
              {response.length}/1000 characters
            </div>
          </div>
          {currentPhase && (
            <div className="rounded-lg border bg-muted p-3 text-sm">
              <p className="text-muted-foreground">
                Current phase:{" "}
                <span className="font-medium">{currentPhase.name}</span> (
                {Math.floor(currentPhase.remainingSeconds / 60)}:
                {(currentPhase.remainingSeconds % 60)
                  .toString()
                  .padStart(2, "0")}{" "}
                remaining)
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            disabled={isSubmitting || isJoining || isLastPhase}
            onClick={handleSkip}
            variant="outline"
          >
            Skip
          </Button>
          <Button
            disabled={isSubmitting || isJoining}
            onClick={handleSubmitPhase}
          >
            {isSubmitting && (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            )}
            {!isSubmitting && isLastPhase && "Complete & Join"}
            {!(isSubmitting || isLastPhase) && "Next"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
