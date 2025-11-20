import { Award, Clock, Flame, Target } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { ActivityChart } from "@/components/koowerk/analytics/activity-chart";
import { BadgeShowcase } from "@/components/koowerk/analytics/badge-showcase";
import { StreakCalendar } from "@/components/koowerk/analytics/streak-calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActivityHistory } from "@/lib/koowerk/activity-tracker";
import { getUserBadges } from "@/lib/koowerk/badges";
import { prisma } from "@/lib/prisma";
import { redirectAfterLogin } from "@/lib/utils";

export default async function AnalyticsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/analytics" }));
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      currentStreak: true,
      longestStreak: true,
      totalCompletedSessions: true,
      totalFocusMinutes: true,
    },
  });

  if (!user) {
    redirect("/portal");
  }

  const [activities, badges] = await Promise.all([
    getActivityHistory(session.user.id, 365),
    getUserBadges(session.user.id),
  ]);

  const stats = [
    {
      label: "Current Streak",
      value: user.currentStreak.toString(),
      icon: Flame,
      color: "text-orange-600",
      bgColor: "bg-orange-100 dark:bg-orange-900/20",
    },
    {
      label: "Longest Streak",
      value: user.longestStreak.toString(),
      icon: Flame,
      color: "text-orange-600",
      bgColor: "bg-orange-100 dark:bg-orange-900/20",
    },
    {
      label: "Total Sessions",
      value: user.totalCompletedSessions.toString(),
      icon: Target,
      color: "text-blue-600",
      bgColor: "bg-blue-100 dark:bg-blue-900/20",
    },
    {
      label: "Focus Minutes",
      value: user.totalFocusMinutes.toLocaleString(),
      icon: Clock,
      color: "text-green-600",
      bgColor: "bg-green-100 dark:bg-green-900/20",
    },
    {
      label: "Badges Earned",
      value: badges.length.toString(),
      icon: Award,
      color: "text-purple-600",
      bgColor: "bg-purple-100 dark:bg-purple-900/20",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Analytics</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Track your productivity and achievements
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="font-medium text-muted-foreground text-sm">
                {stat.label}
              </CardTitle>
              <div className={`rounded-full p-2 ${stat.bgColor}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="font-bold text-2xl">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Activity Calendar */}
      <StreakCalendar activities={activities} />

      {/* Activity Chart */}
      <ActivityChart activities={activities} days={30} />

      {/* Badges */}
      <BadgeShowcase badges={badges} />
    </div>
  );
}
