import { Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getCheckins, getStreak } from "@/actions/koowerk/checkins";
import { getUserPods } from "@/actions/koowerk/pods";
import { getSessionStats, getUserSessions } from "@/actions/koowerk/sessions";
import { DashboardStats } from "@/components/koowerk/dashboard-stats";
import { FocusTimer } from "@/components/koowerk/focus-timer";
import { PodCard } from "@/components/koowerk/pod-card";
import { RecentActivity } from "@/components/koowerk/recent-activity";
import { Button } from "@/components/ui/button";
import { redirectAfterLogin } from "@/lib/utils";

export default async function DashboardPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal" }));
  }

  const [pods, streak, sessionStats] = await Promise.all([
    getUserPods(session.user.id),
    getStreak(session.user.id),
    getSessionStats(session.user.id, "week"),
  ]);

  // Get recent check-ins and sessions
  let recentCheckins: Array<{
    id: string;
    message: string;
    createdAt: Date;
    pod: { id: string; name: string };
  }> = [];

  if (pods.length > 0) {
    const checkins = await getCheckins(pods[0]?.id || "", { limit: 5 });
    recentCheckins = checkins.map((c) => ({
      id: c.id,
      message: c.message,
      createdAt: c.createdAt,
      pod: c.pod,
    }));
  }

  const recentSessions = await getUserSessions(session.user.id, 5);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Dashboard</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Welcome back! Here's your productivity overview.
        </p>
      </div>

      <DashboardStats
        completedSessions={sessionStats.completedSessions}
        streak={streak}
        totalMinutes={sessionStats.totalMinutes}
        totalSessions={sessionStats.totalSessions}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <RecentActivity
            recentCheckins={recentCheckins}
            recentSessions={recentSessions}
          />

          {pods.length > 0 && (
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-semibold text-foreground text-lg">
                  Your Pods
                </h2>
                <Link href="/portal/pods">
                  <Button size="sm" variant="outline">
                    View All
                  </Button>
                </Link>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {pods.slice(0, 2).map((pod) => (
                  <PodCard
                    createdAt={pod.createdAt}
                    id={pod.id}
                    key={pod.id}
                    maxMembers={pod.maxMembers}
                    memberCount={pod.memberCount}
                    name={pod.name}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <FocusTimer />
          {pods.length === 0 && (
            <div className="rounded-lg border border-dashed p-6 text-center">
              <p className="mb-4 text-muted-foreground text-sm">
                Join or create a pod to start your accountability journey
              </p>
              <Link href="/portal/pods">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Pod
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
