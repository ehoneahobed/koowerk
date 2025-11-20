"use client";

import { Calendar, Clock, Play, Sparkles, Zap } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { startFlowInstance } from "@/actions/koowerk/flow-instances";
import {
  createFlow,
  getPodFlows,
  getSystemTemplates,
} from "@/actions/koowerk/flows";
import {
  checkSessionOverlaps,
  createScheduledSession,
} from "@/actions/koowerk/scheduled-sessions";
import { startSharedSession } from "@/actions/koowerk/sessions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { defaultTemplates } from "@/lib/koowerk/flow-templates";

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

type SessionCreationPanelProps = {
  podId: string;
  onSessionStarted?: () => void;
};

type SessionType = "quick" | "flow";
type StartType = "now" | "scheduled";

/**
 * Integrated session creation panel with flow selector
 * Combines session type selection, flow selection, and scheduling in one interface
 */
export function SessionCreationPanel({
  podId,
  onSessionStarted,
}: SessionCreationPanelProps) {
  const router = useRouter();
  const [sessionType, setSessionType] = useState<SessionType>("quick");
  const [startType, setStartType] = useState<StartType>("now");
  const [selectedFlowId, setSelectedFlowId] = useState<string | null>(null);
  const [duration, setDuration] = useState<string>("25");
  const [scheduledDate, setScheduledDate] = useState<string>("");
  const [scheduledTime, setScheduledTime] = useState<string>("");
  const [templates, setTemplates] = useState<FlowTemplate[]>([]);
  const [podFlows, setPodFlows] = useState<PodFlow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [overlapError, setOverlapError] = useState<string | null>(null);

  // Load templates and flows on mount
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [systemTemplates, flows] = await Promise.all([
          getSystemTemplates(),
          getPodFlows(podId),
        ]);

        // If no templates in database, use default templates as fallback
        // Convert default templates to the expected format
        const templatesToUse =
          systemTemplates.length > 0
            ? systemTemplates
            : defaultTemplates.map((template, index) => ({
                id: `default-${index}`,
                name: template.name,
                description: template.description,
                icon: template.icon || null,
                phases: template.phases.map((phase) => ({
                  id: `phase-${index}-${phase.order}`,
                  type: phase.type,
                  name: phase.name,
                  duration: phase.duration,
                  order: phase.order,
                })),
              }));

        setTemplates(templatesToUse);
        setPodFlows(flows);
      } catch (error) {
        console.error("Error loading flows:", error);
        toast.error("Failed to load flows");
        // Fallback to default templates on error
        setTemplates(
          defaultTemplates.map((template, index) => ({
            id: `default-${index}`,
            name: template.name,
            description: template.description,
            icon: template.icon || null,
            phases: template.phases.map((phase) => ({
              id: `phase-${index}-${phase.order}`,
              type: phase.type,
              name: phase.name,
              duration: phase.duration,
              order: phase.order,
            })),
          }))
        );
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [podId]);

  const calculateTotalDuration = (phases: Array<{ duration: number }>) =>
    phases.reduce((sum, phase) => sum + phase.duration, 0);

  /**
   * Handles starting a flow session immediately
   */
  const handleStartFlowNow = async (flowId: string): Promise<boolean> => {
    let actualFlowId = flowId;

    // If it's a template, create a flow from it first
    const template = templates.find((t) => t.id === flowId);
    if (template) {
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
        return false;
      }

      actualFlowId = createResult.data.id;
    }

    const result = await startFlowInstance({
      flowId: actualFlowId,
      podId,
    });

    if (result.success) {
      toast.success("Flow started! 🎯");
      onSessionStarted?.();
      router.refresh();
      return true;
    }
    toast.error(result.error);
    return false;
  };

  /**
   * Handles starting a quick timer session immediately
   */
  const handleStartQuickNow = async (): Promise<boolean> => {
    const result = await startSharedSession({
      duration,
      podId,
      isShared: true,
    });

    if (result.success) {
      toast.success("Session started! 🎯");
      onSessionStarted?.();
      router.refresh();
      return true;
    }
    toast.error(result.error);
    return false;
  };

  /**
   * Handles starting a session immediately (now)
   */
  const handleStartNow = async (): Promise<boolean> => {
    if (sessionType === "flow") {
      if (!selectedFlowId) {
        toast.error("Please select a flow");
        return false;
      }
      return await handleStartFlowNow(selectedFlowId);
    }
    return await handleStartQuickNow();
  };

  /**
   * Handles scheduling a session for later
   */
  const handleScheduleSession = async (): Promise<boolean> => {
    if (!(scheduledDate && scheduledTime)) {
      toast.error("Please select a date and time");
      return false;
    }

    const scheduledStartAt = new Date(`${scheduledDate}T${scheduledTime}`);

    // Validate no overlaps
    const actualDuration =
      sessionType === "flow" && selectedFlowId
        ? calculateTotalDuration(
            [...templates, ...podFlows].find((f) => f.id === selectedFlowId)
              ?.phases ?? []
          )
        : Number.parseInt(duration, 10);

    const overlapCheck = await checkSessionOverlaps(
      podId,
      scheduledStartAt,
      actualDuration
    );

    if (overlapCheck.hasOverlap) {
      setOverlapError(
        overlapCheck.errorMessage ??
          "This session overlaps with an existing session"
      );
      return false;
    }

    const result = await createScheduledSession({
      podId,
      flowId:
        sessionType === "flow" ? (selectedFlowId ?? undefined) : undefined,
      scheduledStartAt,
      duration: Number.parseInt(duration, 10),
    });

    if (result.success) {
      toast.success("Session scheduled! 📅");
      onSessionStarted?.();
      router.refresh();
      return true;
    }
    toast.error(result.error);
    return false;
  };

  const handleStart = async () => {
    if (sessionType === "flow" && !selectedFlowId) {
      toast.error("Please select a flow");
      return;
    }

    setIsStarting(true);
    setOverlapError(null);

    try {
      const success =
        startType === "now"
          ? await handleStartNow()
          : await handleScheduleSession();

      if (!success) {
        setIsStarting(false);
      }
    } catch (error) {
      console.error("Error starting session:", error);
      toast.error("Failed to start session");
      setIsStarting(false);
    }
  };

  return (
    <Card className="border-2 shadow-lg">
      <CardHeader className="space-y-2 pb-6">
        <CardTitle className="font-bold text-2xl tracking-tight">
          Start a Focus Session
        </CardTitle>
        <CardDescription className="text-base leading-relaxed">
          Choose between a quick timer or a structured focus flow with phases
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Step 1: Choose Session Type */}
        <div className="space-y-3">
          <Label className="font-medium text-base">Session Type</Label>
          <RadioGroup
            onValueChange={(v) => setSessionType(v as SessionType)}
            value={sessionType}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <label
                className="flex cursor-pointer flex-col gap-3 rounded-lg border-2 border-muted p-4 transition-colors hover:border-primary data-[checked]:border-primary data-[checked]:bg-primary/5"
                data-checked={sessionType === "quick"}
                htmlFor="quick"
              >
                <RadioGroupItem className="sr-only" id="quick" value="quick" />
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  <span className="font-semibold">Quick Timer</span>
                </div>
                <p className="text-muted-foreground text-sm">
                  Simple duration-based focus session
                </p>
              </label>
              <label
                className="flex cursor-pointer flex-col gap-3 rounded-lg border-2 border-muted p-4 transition-colors hover:border-primary data-[checked]:border-primary data-[checked]:bg-primary/5"
                data-checked={sessionType === "flow"}
                htmlFor="flow"
              >
                <RadioGroupItem className="sr-only" id="flow" value="flow" />
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  <span className="font-semibold">Focus Flow</span>
                </div>
                <p className="text-muted-foreground text-sm">
                  Structured ritual with multiple phases
                </p>
              </label>
            </div>
          </RadioGroup>
        </div>

        {/* Step 2: Select Flow (if flow type) */}
        {sessionType === "flow" && (
          <div className="space-y-3">
            <Label className="font-medium text-base">Select Flow</Label>
            {isLoading ? (
              <div className="py-8 text-center text-muted-foreground">
                Loading flows...
              </div>
            ) : (
              <Tabs className="w-full" defaultValue="templates">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="templates">Templates</TabsTrigger>
                  <TabsTrigger value="custom">Custom Flows</TabsTrigger>
                </TabsList>
                <TabsContent className="space-y-3" value="templates">
                  {templates.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                      No templates available. Please contact support to seed
                      templates.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {templates.map((template) => {
                        const totalDuration = calculateTotalDuration(
                          template.phases
                        );
                        const isSelected = selectedFlowId === template.id;
                        return (
                          <Card
                            className={`cursor-pointer transition-all hover:border-primary ${
                              isSelected ? "border-primary bg-primary/5" : ""
                            }`}
                            key={template.id}
                            onClick={() => setSelectedFlowId(template.id)}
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
                              <div className="flex items-center gap-4 text-muted-foreground text-xs">
                                <div className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {totalDuration} min
                                </div>
                                <Badge className="text-xs" variant="secondary">
                                  {template.phases.length} phases
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>
                <TabsContent className="space-y-3" value="custom">
                  {podFlows.length === 0 ? (
                    <div className="py-8 text-center text-muted-foreground">
                      No custom flows yet. Create one in Settings.
                    </div>
                  ) : (
                    <div className="grid gap-3 md:grid-cols-2">
                      {podFlows.map((flow) => {
                        const totalDuration = calculateTotalDuration(
                          flow.phases
                        );
                        const isSelected = selectedFlowId === flow.id;
                        return (
                          <Card
                            className={`cursor-pointer transition-all hover:border-primary ${
                              isSelected ? "border-primary bg-primary/5" : ""
                            }`}
                            key={flow.id}
                            onClick={() => setSelectedFlowId(flow.id)}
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
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </div>
        )}

        {/* Step 3: Configure Session */}
        <div className="space-y-4">
          <div className="space-y-3">
            <Label className="font-medium text-base">When to Start</Label>
            <RadioGroup
              onValueChange={(v) => setStartType(v as StartType)}
              value={startType}
            >
              <div className="flex gap-4">
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-muted p-3 transition-colors hover:border-primary data-[checked]:border-primary data-[checked]:bg-primary/5"
                  data-checked={startType === "now"}
                  htmlFor="now"
                >
                  <RadioGroupItem className="sr-only" id="now" value="now" />
                  <Play className="h-4 w-4" />
                  <span>Start Now</span>
                </label>
                <label
                  className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-muted p-3 transition-colors hover:border-primary data-[checked]:border-primary data-[checked]:bg-primary/5"
                  data-checked={startType === "scheduled"}
                  htmlFor="scheduled"
                >
                  <RadioGroupItem
                    className="sr-only"
                    id="scheduled"
                    value="scheduled"
                  />
                  <Calendar className="h-4 w-4" />
                  <span>Schedule</span>
                </label>
              </div>
            </RadioGroup>
          </div>

          {sessionType === "quick" && (
            <div className="space-y-2">
              <Label htmlFor="duration">Duration (minutes)</Label>
              <Select onValueChange={setDuration} value={duration}>
                <SelectTrigger id="duration">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">25 minutes</SelectItem>
                  <SelectItem value="50">50 minutes</SelectItem>
                  <SelectItem value="90">90 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {startType === "scheduled" && (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="scheduled-date">Date</Label>
                <Input
                  id="scheduled-date"
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  type="date"
                  value={scheduledDate}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="scheduled-time">Time</Label>
                <Input
                  id="scheduled-time"
                  onChange={(e) => setScheduledTime(e.target.value)}
                  type="time"
                  value={scheduledTime}
                />
              </div>
            </div>
          )}

          {overlapError && (
            <div className="rounded-lg border border-destructive bg-destructive/10 p-3 text-destructive text-sm">
              {overlapError}
            </div>
          )}
        </div>

        {/* Step 4: Review & Start */}
        <Button
          className="h-14 w-full font-semibold text-base shadow-lg transition-all hover:shadow-xl"
          disabled={isStarting || (sessionType === "flow" && !selectedFlowId)}
          onClick={handleStart}
          size="lg"
        >
          {(() => {
            if (isStarting) {
              return "Starting...";
            }
            if (startType === "now") {
              return (
                <>
                  <Play className="mr-2 h-5 w-5" />
                  Start Session
                </>
              );
            }
            return (
              <>
                <Calendar className="mr-2 h-5 w-5" />
                Schedule Session
              </>
            );
          })()}
        </Button>
      </CardContent>
    </Card>
  );
}
