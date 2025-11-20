"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SessionHistoryView } from "./session-history-view";

type HistoryData = {
  sessionDate: Date;
  sessionCount: number;
  totalParticipants: number;
  averageDuration: number;
};

type PodSessionHistoryProps = {
  podId: string;
  history: HistoryData[];
};

/**
 * Session history tab component for pod page
 * Wraps the existing SessionHistoryView component
 */
export function PodSessionHistory({ history }: PodSessionHistoryProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const period =
    (searchParams.get("period") as "day" | "week" | "month") || "week";

  const _handlePeriodChange = (newPeriod: "day" | "week" | "month") => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", newPeriod);
    router.push(`?${params.toString()}`);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-bold text-2xl">Session History</h2>
        <p className="mt-1 text-muted-foreground text-sm">
          View historical session data and analytics for this pod
        </p>
      </div>

      <SessionHistoryView defaultPeriod={period} history={history} />
    </div>
  );
}
