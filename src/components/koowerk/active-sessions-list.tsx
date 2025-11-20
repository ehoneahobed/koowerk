"use client";

import { Clock, Filter, Search, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { getAllActiveFlowInstances } from "@/actions/koowerk/flow-instances";
import { getAllActiveSessions } from "@/actions/koowerk/sessions";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSession } from "@/hooks/use-session";
import { ActiveSessionCard } from "./active-session-card";

type ActiveSession = {
  id: string;
  duration: number;
  startedAt: Date;
  sessionStartedAt: Date;
  remainingSeconds: number;
  pod: {
    id: string | undefined;
    name: string | undefined;
    focusMusicUrl: string | null | undefined;
    memberCount: number | undefined;
  };
  creator: {
    id: string;
    name: string | null;
    image: string | null;
  };
  participants: Array<{
    id: string;
    name: string | null;
    image: string | null;
    joinedAt: Date;
  }>;
  participantCount: number;
  isFlowInstance?: boolean;
  flowName?: string;
  currentPhase?: {
    id: string;
    type: string;
    name: string;
  };
};

type SortOption = "time-remaining" | "participants" | "recently-started";

/**
 * Main component displaying all active focus sessions with filtering and sorting
 */
export function ActiveSessionsList() {
  const { user } = useSession();
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [filteredSessions, setFilteredSessions] = useState<ActiveSession[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [durationFilter, setDurationFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("time-remaining");

  useEffect(() => {
    const fetchSessions = async () => {
      setIsLoading(true);
      try {
        const [activeSessions, activeFlowInstances] = await Promise.all([
          getAllActiveSessions(),
          getAllActiveFlowInstances(),
        ]);

        // Format flow instances to match ActiveSession structure
        const formattedFlowInstances: ActiveSession[] = activeFlowInstances.map(
          (flow) => {
            // Flow instances have variable durations, use a placeholder or calculate from remaining time
            // We'll use 0 as placeholder since duration varies by phase
            const totalDuration = 0; // Flow instances have variable phase durations

            return {
              id: flow.id,
              duration: totalDuration,
              startedAt: flow.startedAt,
              sessionStartedAt: flow.startedAt,
              remainingSeconds: flow.remainingSeconds,
              pod: flow.pod,
              creator: flow.creator,
              participants: flow.participants,
              participantCount: flow.participantCount,
              isFlowInstance: true, // Add discriminator
              flowName: flow.flow.name,
              currentPhase: flow.currentPhase,
            } as ActiveSession & {
              isFlowInstance: true;
              flowName: string;
              currentPhase: { id: string; type: string; name: string };
            };
          }
        );

        // Combine sessions and flow instances
        setSessions([...activeSessions, ...formattedFlowInstances]);
      } catch (error) {
        console.error("Error fetching active sessions:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSessions();
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchSessions, 10_000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let filtered = [...sessions];

    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((session) =>
        session.pod.name?.toLowerCase().includes(query)
      );
    }

    // Apply duration filter
    if (durationFilter !== "all") {
      const duration = Number.parseInt(durationFilter, 10);
      filtered = filtered.filter((session) => session.duration === duration);
    }

    // Apply sorting
    filtered.sort((a, b) => {
      switch (sortBy) {
        case "time-remaining":
          return a.remainingSeconds - b.remainingSeconds;
        case "participants":
          return b.participantCount - a.participantCount;
        case "recently-started":
          return (
            new Date(b.sessionStartedAt).getTime() -
            new Date(a.sessionStartedAt).getTime()
          );
        default:
          return 0;
      }
    });

    setFilteredSessions(filtered);
  }, [sessions, searchQuery, durationFilter, sortBy]);

  function handleJoin() {
    // Refresh sessions after joining
    const fetchSessions = async () => {
      try {
        const activeSessions = await getAllActiveSessions();
        setSessions(activeSessions as ActiveSession[]);
      } catch (error) {
        console.error("Error fetching active sessions:", error);
      }
    };
    fetchSessions();
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-muted-foreground text-sm">
            Loading active sessions...
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters and Search */}
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="relative flex-1">
          <Search className="-translate-y-1/2 absolute top-1/2 left-3 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by pod name..."
            value={searchQuery}
          />
        </div>
        <Select onValueChange={setDurationFilter} value={durationFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Duration" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Durations</SelectItem>
            <SelectItem value="25">25 minutes</SelectItem>
            <SelectItem value="50">50 minutes</SelectItem>
            <SelectItem value="90">90 minutes</SelectItem>
          </SelectContent>
        </Select>
        <Select
          onValueChange={(value) => setSortBy(value as SortOption)}
          value={sortBy}
        >
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="time-remaining">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Time Remaining
              </div>
            </SelectItem>
            <SelectItem value="participants">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                Most Participants
              </div>
            </SelectItem>
            <SelectItem value="recently-started">Recently Started</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground text-sm">
              {sessions.length === 0
                ? "No active focus sessions at the moment. Start one to get going! 🎯"
                : "No sessions match your filters."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSessions.map((session) => (
            <ActiveSessionCard
              currentUserId={user?.id}
              key={session.id}
              onJoin={handleJoin}
              // biome-ignore lint/suspicious/noExplicitAny: Type compatibility between different ActiveSession definitions
              session={session as any}
            />
          ))}
        </div>
      )}
    </div>
  );
}
