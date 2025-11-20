"use client";

import { GripVertical, Plus, Save, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { createFlow, getFlow, updateFlow } from "@/actions/koowerk/flows";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { CreateFlowFormValues } from "@/lib/validations/koowerk.schema";

type PhaseType =
  | "ice-breaker"
  | "check-in"
  | "work"
  | "break"
  | "share"
  | "custom";

type FlowPhase = {
  type: PhaseType;
  name: string;
  description?: string;
  prompt?: string;
  duration: number;
  order: number;
  musicUrl?: string;
};

type FocusFlowBuilderProps = {
  podId: string;
  flowId?: string; // If provided, we're editing an existing flow
  initialName?: string;
  initialDescription?: string;
  initialPhases?: FlowPhase[];
  onSuccess?: () => void;
  asDialog?: boolean; // If true, wraps content in Dialog. If false, just renders the form
};

export function FocusFlowBuilder({
  podId,
  flowId,
  initialName = "",
  initialDescription = "",
  initialPhases = [],
  onSuccess,
  asDialog = true,
}: FocusFlowBuilderProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [phases, setPhases] = useState<FlowPhase[]>(
    initialPhases.length > 0
      ? initialPhases
      : [
          {
            type: "ice-breaker",
            name: "Ice Breaker",
            prompt: "Share one thing you're excited to work on today",
            duration: 2,
            order: 1,
          },
        ]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(!!flowId);

  // Load flow data when editing
  useEffect(() => {
    if (flowId && !initialName) {
      const loadFlow = async () => {
        setIsLoading(true);
        try {
          const flow = await getFlow(flowId);
          if (flow) {
            setName(flow.name);
            setDescription(flow.description || "");
            setPhases(
              flow.phases.map((phase) => ({
                type: phase.type as PhaseType,
                name: phase.name,
                description: phase.description || undefined,
                prompt: phase.prompt || undefined,
                duration: phase.duration,
                order: phase.order,
                musicUrl: phase.musicUrl || undefined,
              }))
            );
          }
        } catch (error) {
          console.error("Error loading flow:", error);
          toast.error("Failed to load flow");
        } finally {
          setIsLoading(false);
        }
      };
      loadFlow();
    }
  }, [flowId, initialName]);

  const addPhase = () => {
    const newPhase: FlowPhase = {
      type: "work",
      name: "Work Block",
      duration: 25,
      order: phases.length + 1,
    };
    setPhases([...phases, newPhase]);
  };

  const removePhase = (index: number) => {
    const newPhases = phases
      .filter((_, i) => i !== index)
      .map((phase, i) => ({ ...phase, order: i + 1 }));
    setPhases(newPhases);
  };

  const updatePhase = (index: number, updates: Partial<FlowPhase>) => {
    const newPhases = [...phases];
    newPhases[index] = { ...newPhases[index], ...updates };
    setPhases(newPhases);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      toast.error("Flow name is required");
      return;
    }

    if (phases.length === 0) {
      toast.error("Flow must have at least one phase");
      return;
    }

    setIsSubmitting(true);
    try {
      const flowData: CreateFlowFormValues = {
        podId,
        name: name.trim(),
        description: description.trim() || undefined,
        phases: phases.map((phase) => ({
          type: phase.type,
          name: phase.name.trim(),
          description: phase.description?.trim(),
          prompt: phase.prompt?.trim(),
          duration: phase.duration,
          order: phase.order,
          musicUrl: phase.musicUrl?.trim(),
        })),
      };

      let result:
        | Awaited<ReturnType<typeof updateFlow>>
        | Awaited<ReturnType<typeof createFlow>>;
      if (flowId) {
        result = await updateFlow(flowId, flowData);
      } else {
        result = await createFlow(flowData);
      }

      if (result.success) {
        toast.success(flowId ? "Flow updated!" : "Flow created!");
        setIsOpen(false);
        onSuccess?.();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error saving flow:", error);
      toast.error("Failed to save flow");
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPhaseIcon = (type: PhaseType) => {
    switch (type) {
      case "ice-breaker":
        return "❄️";
      case "check-in":
        return "✏️";
      case "work":
        return "🔥";
      case "break":
        return "☕";
      case "share":
        return "🎤";
      default:
        return "•";
    }
  };

  const totalDuration = phases.reduce((sum, phase) => sum + phase.duration, 0);

  if (isLoading) {
    return (
      <div className="py-8 text-center text-muted-foreground">
        Loading flow...
      </div>
    );
  }

  const formContent = (
    <>
      <div className="space-y-6">
        {/* Flow Details */}
        <div className="space-y-4">
          <div>
            <Label htmlFor="flow-name">Flow Name *</Label>
            <Input
              className="mt-1"
              id="flow-name"
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Morning Deep Work"
              value={name}
            />
          </div>
          <div>
            <Label htmlFor="flow-description">Description</Label>
            <Textarea
              className="mt-1"
              id="flow-description"
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe this flow..."
              rows={2}
              value={description}
            />
          </div>
        </div>

        {/* Phases */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label>Phases ({phases.length})</Label>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground text-xs">
                Total: {totalDuration} min
              </span>
              <Button onClick={addPhase} size="sm" type="button">
                <Plus className="mr-2 h-3 w-3" />
                Add Phase
              </Button>
            </div>
          </div>

          <div className="space-y-3">
            {phases.map((phase, index) => (
              <Card key={`phase-${index}-${phase.name || phase.type || index}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                      <span className="text-lg">
                        {getPhaseIcon(phase.type)}
                      </span>
                      <CardTitle className="text-base">
                        Phase {index + 1}
                      </CardTitle>
                    </div>
                    {phases.length > 1 && (
                      <Button
                        onClick={() => removePhase(index)}
                        size="sm"
                        type="button"
                        variant="ghost"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label>Type *</Label>
                      <Select
                        onValueChange={(value) =>
                          updatePhase(index, { type: value as PhaseType })
                        }
                        value={phase.type}
                      >
                        <SelectTrigger className="mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ice-breaker">
                            ❄️ Ice Breaker
                          </SelectItem>
                          <SelectItem value="check-in">✏️ Check-in</SelectItem>
                          <SelectItem value="work">🔥 Work</SelectItem>
                          <SelectItem value="break">☕ Break</SelectItem>
                          <SelectItem value="share">🎤 Share</SelectItem>
                          <SelectItem value="custom">• Custom</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Duration (minutes) *</Label>
                      <Input
                        className="mt-1"
                        max={180}
                        min={1}
                        onChange={(e) =>
                          updatePhase(index, {
                            duration: Number.parseInt(e.target.value, 10) || 1,
                          })
                        }
                        type="number"
                        value={phase.duration}
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Phase Name *</Label>
                    <Input
                      className="mt-1"
                      onChange={(e) =>
                        updatePhase(index, { name: e.target.value })
                      }
                      placeholder="e.g., Deep Work Block"
                      value={phase.name}
                    />
                  </div>
                  <div>
                    <Label>Description</Label>
                    <Input
                      className="mt-1"
                      onChange={(e) =>
                        updatePhase(index, { description: e.target.value })
                      }
                      placeholder="Optional description"
                      value={phase.description || ""}
                    />
                  </div>
                  <div>
                    <Label>Prompt</Label>
                    <Textarea
                      className="mt-1"
                      onChange={(e) =>
                        updatePhase(index, { prompt: e.target.value })
                      }
                      placeholder="What should participants see/do in this phase?"
                      rows={2}
                      value={phase.prompt || ""}
                    />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2">
          {asDialog && (
            <Button
              onClick={() => setIsOpen(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
          )}
          <Button disabled={isSubmitting} onClick={handleSubmit}>
            <Save className="mr-2 h-4 w-4" />
            {(() => {
              if (isSubmitting) {
                return "Saving...";
              }
              if (flowId) {
                return "Update Flow";
              }
              return "Create Flow";
            })()}
          </Button>
        </div>
      </div>
    </>
  );

  if (!asDialog) {
    return formContent;
  }

  return (
    <Dialog onOpenChange={setIsOpen} open={isOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="mr-2 h-4 w-4" />
          {flowId ? "Edit Flow" : "Create Custom Flow"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {flowId ? "Edit Flow" : "Create Custom Flow"}
          </DialogTitle>
          <DialogDescription>
            Build your own ritual flow with custom phases and durations
          </DialogDescription>
        </DialogHeader>
        {formContent}
      </DialogContent>
    </Dialog>
  );
}
