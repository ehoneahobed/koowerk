"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SessionHistoryChart } from "@/components/koowerk/session-history-chart";
import { SessionStatsCard } from "@/components/koowerk/session-stats-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type HistoryData = {
  sessionDate: Date;
  sessionCount: number;
  totalParticipants: number;
  averageDuration: number;
};

type SessionHistoryViewProps = {
  history: HistoryData[];
  defaultPeriod?: "day" | "week" | "month";
};

/**
 * Client component for displaying session history with period tabs
 */
export function SessionHistoryView({
  history,
  defaultPeriod = "week",
}: SessionHistoryViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const period =
    (searchParams.get("period") as "day" | "week" | "month") || defaultPeriod;

  const handlePeriodChange = (newPeriod: string) => {
    const _period = newPeriod as "day" | "week" | "month";
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", newPeriod);
    router.push(`?${params.toString()}`);
  };
  const handlePeriodChangeTyped = (newPeriod: string) => {
    handlePeriodChange(newPeriod);
  };

  return (
    <Tabs onValueChange={handlePeriodChangeTyped} value={period}>
      <TabsList>
        <TabsTrigger value="day">Daily</TabsTrigger>
        <TabsTrigger value="week">Weekly</TabsTrigger>
        <TabsTrigger value="month">Monthly</TabsTrigger>
      </TabsList>

      <TabsContent className="space-y-6" value={period}>
        <SessionStatsCard history={history} period={period} />
        <SessionHistoryChart history={history} period={period} />
      </TabsContent>
    </Tabs>
  );
}
