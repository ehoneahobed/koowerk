"use client";

import { useRouter, useSearchParams } from "next/navigation";
import type {
  LeaderboardPeriod,
  LeaderboardType,
} from "@/actions/koowerk/leaderboard";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type LeaderboardTabsProps = {
  type: LeaderboardType;
  period: LeaderboardPeriod;
};

export function LeaderboardTabs({ type, period }: LeaderboardTabsProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const updateParams = (
    newType?: LeaderboardType,
    newPeriod?: LeaderboardPeriod
  ) => {
    const params = new URLSearchParams(searchParams.toString());
    if (newType) {
      params.set("type", newType);
    }
    if (newPeriod) {
      params.set("period", newPeriod);
    }
    router.push(`/portal/leaderboard?${params.toString()}`);
  };

  const tabs: Array<{ value: LeaderboardType; label: string }> = [
    { value: "streak", label: "Streak" },
    { value: "sessions", label: "Sessions" },
    { value: "minutes", label: "Minutes" },
    { value: "composite", label: "Composite" },
  ];

  return (
    <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
      <div className="inline-flex items-center rounded-lg border bg-muted p-1">
        {tabs.map((tab) => (
          <Button
            className={cn(
              "rounded-md px-3 py-1.5 font-medium text-sm transition-all",
              type === tab.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
            key={tab.value}
            onClick={() => updateParams(tab.value)}
            size="sm"
            variant="ghost"
          >
            {tab.label}
          </Button>
        ))}
      </div>

      <Select
        onValueChange={(value) =>
          updateParams(undefined, value as LeaderboardPeriod)
        }
        value={period}
      >
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Time period" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all-time">All Time</SelectItem>
          <SelectItem value="month">This Month</SelectItem>
          <SelectItem value="week">This Week</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
