"use client";

import { Clock, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { startFlowInstance } from "@/actions/koowerk/flow-instances";
import {
  createFlow,
  getPodFlows,
  getSystemTemplates,
} from "@/actions/koowerk/flows";
import { Badge } from "@/components/ui/badge";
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

type FlowTemplate = {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  phases: Array<{
    id: string;
    type: string;
    name: string;
    duration: number;
    order: number;
  }>;
};

type PodFlow = {
  id: string;
  name: string;
  description: string | null;
  phases: Array<{
    id: string;
    type: string;
    name: string;
    duration: number;
    order: number;
  }>;
  _count: {
    instances: number;
  };
};

type FocusFlowSelectorProps = {
  podId?: string;
  onFlowStarted?: (instanceId: string) => void;
};

export function FocusFlowSelector({
  podId,
  onFlowStarted,
}: FocusFlowSelectorProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [templates, setTemplates] = useState<FlowTemplate[]>([]);
  const [podFlows, setPodFlows] = useState<PodFlow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStarting, setIsStarting] = useState<string | null>(null);

  // Load templates and flows when dialog opens
  const loadData = async () => {
    setIsLoading(true);
    try {
      const [systemTemplates, flows] = await Promise.all([
        getSystemTemplates(),
        podId ? getPodFlows(podId) : Promise.resolve([]),
      ]);
      setTemplates(systemTemplates);
      setPodFlows(flows);
    } catch (error) {
      console.error("Error loading flows:", error);
      toast.error("Failed to load flows");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) {
      loadData();
    }
  };

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex flow start logic required
  const handleStartFlow = async (flowId: string, isTemplate: boolean) => {
    if (!podId) {
      toast.error("Pod ID is required");
      return;
    }

    setIsStarting(flowId);
    try {
      let actualFlowId = flowId;

      // If it's a template, create a flow from it first
      if (isTemplate) {
        const template = templates.find((t) => t.id === flowId);
        if (!template) {
          toast.error("Template not found");
          setIsStarting(null);
          return;
        }

        const createResult = await createFlow({
          podId,
          templateId: template.id,
          name: template.name,
          description: template.description || undefined,
          phases: template.phases.map((phase) => ({
            type: phase.type as
              | "ice-breaker"
              | "check-in"
              | "work"
              | "break"
              | "share"
              | "custom",
            name: phase.name,
            duration: phase.duration,
            order: phase.order,
          })),
        });

        if (!createResult.success) {
          toast.error(createResult.error);
          setIsStarting(null);
          return;
        }

        actualFlowId = createResult.data.id;
      }

      const result = await startFlowInstance({
        flowId: actualFlowId,
        podId,
      });

      if (result.success) {
        toast.success("Flow started! 🎯");
        setIsOpen(false);
        onFlowStarted?.(result.data.id);
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error starting flow:", error);
      toast.error("Failed to start flow");
    } finally {
      setIsStarting(null);
    }
  };

  const calculateTotalDuration = (phases: Array<{ duration: number }>) =>
    phases.reduce((sum, phase) => sum + phase.duration, 0);

  return (
    <Dialog onOpenChange={handleOpenChange} open={isOpen}>
      <DialogTrigger asChild>
        <Button>
          <Sparkles className="mr-2 h-4 w-4" />
          Start Flow
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose a Focus Flow</DialogTitle>
          <DialogDescription>
            Select a template or custom flow to start your ritual
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-8 text-center text-muted-foreground">
            Loading flows...
          </div>
        ) : (
          <div className="space-y-6">
            {/* System Templates */}
            {templates.length > 0 && (
              <div>
                <h3 className="mb-3 font-semibold text-sm">Templates</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {templates.map((template) => {
                    const totalDuration = calculateTotalDuration(
                      template.phases
                    );
                    return (
                      <Card
                        className="cursor-pointer transition-colors hover:border-primary"
                        key={template.id}
                        onClick={() => handleStartFlow(template.id, true)}
                      >
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                {template.icon && (
                                  <span className="text-xl">
                                    {template.icon}
                                  </span>
                                )}
                                <CardTitle className="text-base">
                                  {template.name}
                                </CardTitle>
                              </div>
                              {template.description && (
                                <p className="mt-1 text-muted-foreground text-xs">
                                  {template.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-muted-foreground text-xs">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {totalDuration} min
                              </div>
                              <Badge className="text-xs" variant="secondary">
                                {template.phases.length} phases
                              </Badge>
                            </div>
                            <Button
                              disabled={isStarting === template.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartFlow(template.id, true);
                              }}
                              size="sm"
                            >
                              {isStarting === template.id
                                ? "Starting..."
                                : "Start"}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pod Custom Flows */}
            {podFlows.length > 0 && (
              <div>
                <h3 className="mb-3 font-semibold text-sm">Custom Flows</h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {podFlows.map((flow) => {
                    const totalDuration = calculateTotalDuration(flow.phases);
                    return (
                      <Card
                        className="cursor-pointer transition-colors hover:border-primary"
                        key={flow.id}
                        onClick={() => handleStartFlow(flow.id, false)}
                      >
                        <CardHeader>
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base">
                                  {flow.name}
                                </CardTitle>
                              </div>
                              {flow.description && (
                                <p className="mt-1 text-muted-foreground text-xs">
                                  {flow.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4 text-muted-foreground text-xs">
                              <div className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {totalDuration} min
                              </div>
                              <Badge className="text-xs" variant="secondary">
                                {flow.phases.length} phases
                              </Badge>
                              {flow._count.instances > 0 && (
                                <span className="text-xs">
                                  Used {flow._count.instances} time
                                  {flow._count.instances !== 1 ? "s" : ""}
                                </span>
                              )}
                            </div>
                            <Button
                              disabled={isStarting === flow.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleStartFlow(flow.id, false);
                              }}
                              size="sm"
                            >
                              {isStarting === flow.id ? "Starting..." : "Start"}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            )}

            {templates.length === 0 && podFlows.length === 0 && (
              <div className="py-8 text-center text-muted-foreground">
                <p>No flows available</p>
                {podId && (
                  <p className="mt-2 text-xs">
                    Create a custom flow to get started
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
