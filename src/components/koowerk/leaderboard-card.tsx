"use client";

import { Award, Medal, Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

type LeaderboardCardProps = {
  rank: number;
  name: string;
  image: string | null;
  value: number;
  badgeCount: number;
  type: "streak" | "sessions" | "minutes" | "composite";
  isCurrentUser?: boolean;
};

/**
 * Minimalistic, high-value leaderboard entry card
 */
export function LeaderboardCard({
  rank,
  name,
  image,
  value,
  badgeCount,
  type,
  isCurrentUser = false,
}: LeaderboardCardProps) {
  const getRankDisplay = () => {
    if (rank === 1) {
      return (
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-yellow-500/30 bg-gradient-to-br from-yellow-400/20 to-yellow-600/20">
          <Trophy className="h-5 w-5 text-yellow-500" />
        </div>
      );
    }
    if (rank === 2) {
      return (
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-400/30 bg-gradient-to-br from-slate-300/20 to-slate-500/20">
          <Medal className="h-5 w-5 text-slate-400" />
        </div>
      );
    }
    if (rank === 3) {
      return (
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-500/30 bg-gradient-to-br from-amber-300/20 to-amber-600/20">
          <Award className="h-5 w-5 text-amber-600" />
        </div>
      );
    }
    return (
      <div className="flex h-10 w-10 items-center justify-center">
        <span className="font-semibold text-muted-foreground/60 text-sm">
          {rank}
        </span>
      </div>
    );
  };

  const formatValue = () => {
    switch (type) {
      case "streak":
        return `${value} day${value !== 1 ? "s" : ""}`;
      case "sessions":
        return `${value} session${value !== 1 ? "s" : ""}`;
      case "minutes":
        return `${value.toLocaleString()} min`;
      case "composite":
        return `${value} pts`;
      default:
        return value.toString();
    }
  };

  const getInitials = (userName: string) =>
    userName
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  return (
    <div
      className={cn(
        "group flex items-center gap-4 rounded-lg px-4 py-3 transition-all duration-200",
        isCurrentUser
          ? "border-primary border-l-2 bg-primary/5"
          : "hover:bg-muted/30"
      )}
    >
      {/* Rank */}
      {getRankDisplay()}

      {/* Avatar */}
      <Avatar className="h-11 w-11 shadow-sm ring-2 ring-background">
        <AvatarImage alt={name} src={image || undefined} />
        <AvatarFallback className="bg-gradient-to-br from-primary/20 to-primary/10 font-semibold text-primary">
          {getInitials(name as string)}
        </AvatarFallback>
      </Avatar>

      {/* User Info */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <h3 className="truncate font-semibold text-sm">{name}</h3>
          {isCurrentUser && (
            <span className="font-medium text-primary/80 text-xs">You</span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-3">
          <span className="font-medium text-muted-foreground text-xs">
            {formatValue()}
          </span>
          {badgeCount > 0 && (
            <span className="text-muted-foreground/70 text-xs">
              • {badgeCount} badge{badgeCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
