"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { completePhasePrompt } from "@/actions/koowerk/flow-instances";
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
import { useSession } from "@/hooks/use-session";

type PhaseCompleteModalProps = {
  instanceId: string;
  phaseId: string;
  phaseName: string;
  phasePrompt: string | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

/**
 * Modal shown when a flow phase completes
 * Collects user response to the phase prompt and creates a check-in if linked to POD
 * If user already submitted a response, the modal will be pre-filled or skipped
 */
export function PhaseCompleteModal({
  instanceId,
  phaseId,
  phaseName,
  phasePrompt,
  isOpen,
  onClose,
  onSuccess,
}: PhaseCompleteModalProps) {
  const { user } = useSession();
  const [response, setResponse] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasExistingResponse, setHasExistingResponse] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // Check if user already has a response for this phase
  useEffect(() => {
    if (isOpen && user?.id) {
      setIsChecking(true);
      fetch(
        `/api/flow-instances/${instanceId}/phase-progress?phaseId=${phaseId}&userId=${user.id}`
      )
        .then((res) => res.json())
        .then((data) => {
          if (data?.response) {
            setResponse(data.response);
            setHasExistingResponse(true);
            // If response exists, auto-close after a brief moment
            setTimeout(() => {
              onClose();
              onSuccess?.();
            }, 1500);
          }
          setIsChecking(false);
        })
        .catch(() => {
          setIsChecking(false);
        });
    } else if (!isOpen) {
      // Reset when modal closes
      setResponse("");
      setHasExistingResponse(false);
      setIsChecking(true);
    }
  }, [isOpen, instanceId, phaseId, user?.id, onClose, onSuccess]);

  const handleSubmit = async () => {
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
      const result = await completePhasePrompt({
        instanceId,
        phaseId,
        response: response.trim(),
      });

      if (result.success) {
        toast.success("Response saved! 🎉");
        setResponse("");
        onClose();
        onSuccess?.();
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

  const handleClose = () => {
    if (!isSubmitting) {
      setResponse("");
      onClose();
    }
  };

  // Don't show modal if user already has a response
  if (hasExistingResponse) {
    return null;
  }

  return (
    <Dialog onOpenChange={handleClose} open={isOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Phase Complete: {phaseName}</DialogTitle>
          <DialogDescription>
            {phasePrompt || "Share your thoughts about this phase."}
          </DialogDescription>
        </DialogHeader>
        {isChecking ? (
          <div className="py-4 text-center text-muted-foreground text-sm">
            Checking for existing response...
          </div>
        ) : (
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="response">Your Response</Label>
              <Textarea
                disabled={isSubmitting}
                id="response"
                maxLength={1000}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Share your thoughts, progress, or reflections..."
                rows={4}
                value={response}
              />
              <div className="text-right text-muted-foreground text-xs">
                {response.length}/1000 characters
              </div>
            </div>
          </div>
        )}
        <DialogFooter>
          <Button
            disabled={isSubmitting || isChecking}
            onClick={handleClose}
            variant="outline"
          >
            Skip
          </Button>
          <Button
            disabled={isSubmitting || isChecking || !response.trim()}
            onClick={handleSubmit}
          >
            {isSubmitting ? "Saving..." : "Save Response"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
