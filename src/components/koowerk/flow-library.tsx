"use client";

import { BookOpen, Clock, Edit, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { deleteFlow, getPodFlows } from "@/actions/koowerk/flows";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FocusFlowBuilder } from "./focus-flow-builder";

type FlowLibraryProps = {
  podId: string;
  isOwner: boolean;
};

type PodFlow = {
  id: string;
  name: string;
  description: string | null;
  createdAt: Date;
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

export function FlowLibrary({ podId, isOwner }: FlowLibraryProps) {
  const router = useRouter();
  const [flows, setFlows] = useState<PodFlow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingFlowId, setEditingFlowId] = useState<string | null>(null);

  const loadFlows = async () => {
    setIsLoading(true);
    try {
      const podFlows = await getPodFlows(podId);
      setFlows(podFlows);
    } catch (error) {
      console.error("Error loading flows:", error);
      toast.error("Failed to load flows");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFlows();
    // biome-ignore lint/correctness/useExhaustiveDependencies: loadFlows is stable
  }, [loadFlows]);

  const handleDelete = async (flowId: string, flowName: string) => {
    if (
      // biome-ignore lint/suspicious/noAlert: User confirmation required
      !window.confirm(
        `Are you sure you want to delete "${flowName}"? This cannot be undone.`
      )
    ) {
      return;
    }

    try {
      const result = await deleteFlow(flowId);
      if (result.success) {
        toast.success("Flow deleted");
        loadFlows();
        router.refresh();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      console.error("Error deleting flow:", error);
      toast.error("Failed to delete flow");
    }
  };

  const calculateTotalDuration = (phases: Array<{ duration: number }>) =>
    phases.reduce((sum, phase) => sum + phase.duration, 0);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading flows...
        </CardContent>
      </Card>
    );
  }

  if (flows.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Flow Library</CardTitle>
        </CardHeader>
        <CardContent className="py-8 text-center">
          <BookOpen className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <p className="mb-4 text-muted-foreground text-sm">
            No custom flows yet
          </p>
          {isOwner && <FocusFlowBuilder onSuccess={loadFlows} podId={podId} />}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Flow Library</CardTitle>
          {isOwner && <FocusFlowBuilder onSuccess={loadFlows} podId={podId} />}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {flows.map((flow) => {
            const totalDuration = calculateTotalDuration(flow.phases);
            return (
              <div
                className="flex items-center justify-between rounded-lg border p-3"
                key={flow.id}
              >
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <h4 className="font-semibold">{flow.name}</h4>
                  </div>
                  {flow.description && (
                    <p className="mt-1 text-muted-foreground text-xs">
                      {flow.description}
                    </p>
                  )}
                  <div className="mt-2 flex items-center gap-3 text-muted-foreground text-xs">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {totalDuration} min
                    </div>
                    <Badge className="text-xs" variant="secondary">
                      {flow.phases.length} phases
                    </Badge>
                    {flow._count.instances > 0 && (
                      <span>
                        Used {flow._count.instances} time
                        {flow._count.instances !== 1 ? "s" : ""}
                      </span>
                    )}
                  </div>
                </div>
                {isOwner && (
                  <div className="flex gap-2">
                    <Button
                      onClick={() => setEditingFlowId(flow.id)}
                      size="sm"
                      variant="ghost"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                      onClick={() => handleDelete(flow.id, flow.name)}
                      size="sm"
                      variant="ghost"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Edit Dialog */}
        {editingFlowId && (
          <Dialog
            onOpenChange={(open) => !open && setEditingFlowId(null)}
            open={!!editingFlowId}
          >
            <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Edit Flow</DialogTitle>
                <DialogDescription>Update your custom flow</DialogDescription>
              </DialogHeader>
              <FocusFlowBuilder
                asDialog={false}
                flowId={editingFlowId}
                onSuccess={() => {
                  setEditingFlowId(null);
                  loadFlows();
                }}
                podId={podId}
              />
            </DialogContent>
          </Dialog>
        )}
      </CardContent>
    </Card>
  );
}
