"use client";

import { CheckCircle2, Filter, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { getActivePodSession } from "@/actions/koowerk/sessions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

type Participant = {
  id: string;
  name: string | null;
  image: string | null;
  joinedAt: Date;
  isActive?: boolean;
  phasesCompleted?: number;
  participationPercentage?: number;
};

type ActiveSession = {
  id: string;
  duration: number;
  startedAt: Date;
  sessionStartedAt: Date;
  remainingSeconds: number;
  creator: {
    id: string;
    name: string | null;
    image: string | null;
  };
  participants: Participant[];
};

type SessionParticipantsListProps = {
  podId: string;
  currentUserId?: string;
  pollInterval?: number; // in milliseconds, default 5000
};

export function SessionParticipantsList({
  podId,
  currentUserId,
  pollInterval = 5000,
}: SessionParticipantsListProps) {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showActiveOnly, setShowActiveOnly] = useState(false);

  useEffect(() => {
    const fetchSession = async () => {
      try {
        const activeSession = await getActivePodSession(podId);
        setSession(activeSession);
      } catch (error) {
        console.error("Error fetching active session:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSession();

    // Poll for updates
    const interval = setInterval(fetchSession, pollInterval);

    return () => clearInterval(interval);
  }, [podId, pollInterval]);

  if (isLoading) {
    return (
      <div className="text-muted-foreground text-sm">
        Loading participants...
      </div>
    );
  }

  if (!session) {
    return null;
  }

  const filteredParticipants = showActiveOnly
    ? session.participants.filter((p) => p.isActive !== false)
    : session.participants;

  const activeCount = session.participants.filter(
    (p) => p.isActive !== false
  ).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="font-medium text-muted-foreground text-xs">
          {filteredParticipants.length} participant
          {filteredParticipants.length !== 1 ? "s" : ""} in session
          {showActiveOnly && ` (${activeCount} active)`}
        </div>
        {session.participants.length > 1 && (
          <Button
            className="h-6 px-2 text-xs"
            onClick={() => setShowActiveOnly(!showActiveOnly)}
            size="sm"
            variant="ghost"
          >
            <Filter className="mr-1 h-3 w-3" />
            {showActiveOnly ? "Show All" : "Active Only"}
          </Button>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {filteredParticipants.map((participant) => (
          <div
            className="flex items-center gap-2 rounded-lg border bg-background p-2"
            key={participant.id}
          >
            <Avatar className="h-6 w-6">
              <AvatarImage src={participant.image || undefined} />
              <AvatarFallback>
                {participant.name
                  ? participant.name.charAt(0).toUpperCase()
                  : "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col">
              <div className="flex items-center gap-1">
                <span className="font-medium text-xs">
                  {participant.name || "Anonymous"}
                </span>
                {participant.isActive !== false ? (
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                ) : (
                  <XCircle className="h-3 w-3 text-gray-400" />
                )}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                {participant.id === session.creator.id && <span>host</span>}
                {participant.id === currentUserId && <span>you</span>}
                {participant.participationPercentage !== undefined && (
                  <span>{participant.participationPercentage}%</span>
                )}
                {participant.phasesCompleted !== undefined &&
                  participant.phasesCompleted > 0 && (
                    <>
                      <span>•</span>
                      <span>{participant.phasesCompleted} phases</span>
                    </>
                  )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
