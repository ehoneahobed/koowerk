"use client";

import { Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  submitPhaseOutcome,
  submitPhaseResponse,
} from "@/actions/koowerk/flow-instances";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type PhaseResponseFormProps = {
  instanceId: string;
  phaseId: string;
  phaseType: string;
  prompt?: string | null;
  onSuccess?: () => void;
};

export function PhaseResponseForm({
  instanceId,
  phaseId,
  phaseType,
  prompt,
  onSuccess,
}: PhaseResponseFormProps) {
  const router = useRouter();
  const [response, setResponse] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOutcomePhase = phaseType === "work" || phaseType === "share";

  const handleSubmit = async () => {
    if (!response.trim()) {
      toast.error("Please enter a response");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = isOutcomePhase
        ? await submitPhaseOutcome({
            instanceId,
            phaseId,
            outcome: response.trim(),
          })
        : await submitPhaseResponse({
            instanceId,
            phaseId,
            response: response.trim(),
          });

      if (result.success) {
        toast.success("Response submitted! Check-in created.");
        setResponse("");
        onSuccess?.();
        // Small delay to ensure server has processed, then refresh to show the check-in
        setTimeout(() => {
          router.refresh();
        }, 300);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error submitting response:", error);
      toast.error("Failed to submit response");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLabel = () => {
    switch (phaseType) {
      case "ice-breaker":
        return "Your Response";
      case "check-in":
        return "Your Intention";
      case "work":
        return "What did you accomplish?";
      case "share":
        return "Share your outcome";
      default:
        return "Your Response";
    }
  };

  const getPlaceholder = () => {
    switch (phaseType) {
      case "ice-breaker":
        return "Share something about yourself...";
      case "check-in":
        return "What's your focus for this session?";
      case "work":
        return "What did you complete during this work block?";
      case "share":
        return "Share what you achieved...";
      default:
        return "Enter your response...";
    }
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-4">
          {prompt && (
            <div>
              <p className="font-medium text-sm">{prompt}</p>
            </div>
          )}
          <div>
            <Label htmlFor="response">{getLabel()}</Label>
            <Textarea
              className="mt-1"
              id="response"
              maxLength={1000}
              onChange={(e) => setResponse(e.target.value)}
              placeholder={getPlaceholder()}
              rows={3}
              value={response}
            />
            <p className="mt-1 text-muted-foreground text-xs">
              {response.length} / 1000 characters
            </p>
          </div>
          <Button
            className="w-full"
            disabled={isSubmitting || !response.trim()}
            onClick={handleSubmit}
          >
            <Send className="mr-2 h-4 w-4" />
            {isSubmitting ? "Submitting..." : "Submit"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
