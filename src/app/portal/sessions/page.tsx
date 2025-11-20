import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getGlobalSessionHistory } from "@/actions/koowerk/session-history";
import { getSessionStats, getUserSessions } from "@/actions/koowerk/sessions";
import { FocusTimer } from "@/components/koowerk/focus-timer";
import { SessionHistory } from "@/components/koowerk/session-history";
import { SessionHistoryView } from "@/components/koowerk/session-history-view";
import { SessionStats } from "@/components/koowerk/session-stats";
import { redirectAfterLogin } from "@/lib/utils";

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: "day" | "week" | "month" }>;
}) {
  const { period = "week" } = await searchParams;
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/sessions" }));
  }

  const [sessions, stats, globalHistory] = await Promise.all([
    getUserSessions(session.user.id, 20),
    getSessionStats(session.user.id, "all"),
    getGlobalSessionHistory(period),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Focus Sessions</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Track your focus sessions and build consistency
        </p>
      </div>

      <SessionStats
        averageDuration={stats.averageDuration}
        completedSessions={stats.completedSessions}
        totalMinutes={stats.totalMinutes}
        totalSessions={stats.totalSessions}
      />

      <SessionHistoryView defaultPeriod={period} history={globalHistory} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SessionHistory sessions={sessions} />
        </div>
        <div>
          <FocusTimer />
        </div>
      </div>
    </div>
  );
}
