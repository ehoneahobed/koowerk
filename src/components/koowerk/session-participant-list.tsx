"use client";

import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ParticipantData = {
  userId: string;
  userName: string | null;
  userImage: string | null;
  userEmail: string;
  joinedAt: Date;
  leftAt: Date | null;
  isActive: boolean;
  phasesCompleted: number;
  participationPercentage: number;
  participationDuration: number;
  outcome: string | null;
  lastActivityAt: Date | null;
};

type SessionParticipantListProps = {
  participants: ParticipantData[];
  showActiveOnly?: boolean;
};

/**
 * Displays detailed participant data for a session
 */
export function SessionParticipantList({
  participants,
  showActiveOnly = false,
}: SessionParticipantListProps) {
  const filteredParticipants = showActiveOnly
    ? participants.filter((p) => p.isActive)
    : participants;

  if (filteredParticipants.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Participants</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="py-8 text-center text-muted-foreground text-sm">
            {showActiveOnly
              ? "No active participants in this session."
              : "No participants in this session."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const getInitials = (name: string | null) => {
    if (!name) {
      return "?";
    }
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Participants ({filteredParticipants.length}
          {showActiveOnly && ` / ${participants.length} active`})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {filteredParticipants.map((participant) => (
            <div
              className="flex items-center justify-between rounded-lg border p-3"
              key={participant.userId}
            >
              <div className="flex items-center gap-3">
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    alt={participant.userName || "User"}
                    src={participant.userImage || undefined}
                  />
                  <AvatarFallback>
                    {getInitials(participant.userName)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-sm">
                      {participant.userName || "Anonymous"}
                    </p>
                    {participant.isActive ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <XCircle className="h-4 w-4 text-gray-400" />
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-muted-foreground text-xs">
                    <Clock className="h-3 w-3" />
                    <span>
                      {participant.participationDuration} min (
                      {participant.participationPercentage}%)
                    </span>
                    {participant.phasesCompleted > 0 && (
                      <>
                        <span>•</span>
                        <span>{participant.phasesCompleted} phases</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge variant={participant.isActive ? "default" : "secondary"}>
                  {participant.isActive ? "Active" : "Inactive"}
                </Badge>
                {participant.outcome && (
                  <p className="max-w-[200px] truncate text-muted-foreground text-xs">
                    {participant.outcome}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
