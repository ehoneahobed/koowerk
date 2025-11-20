"use client";

import { useState } from "react";
import { toast } from "sonner";
import { completeSessionPrompt } from "@/actions/koowerk/flow-instances";
import { submitSessionOutcome } from "@/actions/koowerk/sessions";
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

type SessionOutcomeModalProps = {
  sessionId: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

export function SessionOutcomeModal({
  sessionId,
  isOpen,
  onClose,
  onSuccess,
}: SessionOutcomeModalProps) {
  const [outcome, setOutcome] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!outcome.trim()) {
      toast.error("Please share what you accomplished");
      return;
    }

    if (outcome.length > 500) {
      toast.error("Outcome must be 1-2 sentences (max 500 characters)");
      return;
    }

    setIsSubmitting(true);
    try {
      // Try using the new completeSessionPrompt first (creates check-in)
      const promptResult = await completeSessionPrompt({
        instanceId: sessionId, // Reusing field name
        phaseId: "", // Not used for session prompts
        response: outcome.trim(),
      });

      if (promptResult.success) {
        toast.success("Reflection saved! 🎉");
        setOutcome("");
        onClose();
        onSuccess?.();
        return;
      }

      // Fallback to original submitSessionOutcome
      const result = await submitSessionOutcome({
        sessionId,
        outcome: outcome.trim(),
      });

      if (result.success) {
        toast.success("Outcome shared with your pod! 🎉");
        setOutcome("");
        onClose();
        onSuccess?.();
      } else {
        toast.error(result.error || "Failed to submit outcome");
      }
    } catch (error) {
      console.error("Error submitting outcome:", error);
      toast.error("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setOutcome("");
      onClose();
    }
  };

  return (
    <Dialog onOpenChange={handleClose} open={isOpen}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>What did you accomplish?</DialogTitle>
          <DialogDescription>
            Share a brief summary (1-2 sentences) of what you completed during
            this focus session. This will be posted to your pod chat.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="outcome">Session Outcome</Label>
            <Textarea
              disabled={isSubmitting}
              id="outcome"
              maxLength={500}
              onChange={(e) => setOutcome(e.target.value)}
              placeholder="e.g., Finished writing the introduction section and outlined the next chapter..."
              rows={3}
              value={outcome}
            />
            <div className="text-right text-muted-foreground text-xs">
              {outcome.length}/500 characters
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button
            disabled={isSubmitting}
            onClick={handleClose}
            variant="outline"
          >
            Skip
          </Button>
          <Button disabled={isSubmitting} onClick={handleSubmit}>
            {isSubmitting ? "Sharing..." : "Share with Pod"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
