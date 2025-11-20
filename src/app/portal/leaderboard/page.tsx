import { Trophy, Users } from "lucide-react";
import { getSession } from "@/actions/get-session";
import {
  getLeaderboard,
  getLeaderboardStats,
  type LeaderboardPeriod,
  type LeaderboardType,
} from "@/actions/koowerk/leaderboard";
import { LeaderboardCard } from "@/components/koowerk/leaderboard-card";
import { LeaderboardTabs } from "@/components/koowerk/leaderboard-tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type SearchParams = {
  type?: string;
  period?: string;
};

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const session = await getSession();
  const currentUserId = session?.user?.id;

  const params = await searchParams;
  const type = (params.type as LeaderboardType) || "streak";
  const period = (params.period as LeaderboardPeriod) || "all-time";

  const [leaderboard, stats] = await Promise.all([
    getLeaderboard(type, period, 100),
    getLeaderboardStats(),
  ]);

  const currentUserEntry = leaderboard.find(
    (entry) => entry.userId === currentUserId
  );

  return (
    <div className="space-y-6">
      {/* Header - Matching portal page style */}
      <div>
        <div className="flex items-center gap-3">
          <Trophy className="h-8 w-8 text-yellow-500" />
          <h1 className="font-bold text-3xl text-foreground">Leaderboard</h1>
        </div>
        <p className="mt-2 text-muted-foreground text-sm">
          See how you rank against other users
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-medium text-muted-foreground text-sm">
              Total Users
            </CardTitle>
            <div className="rounded-full bg-blue-100 p-2 dark:bg-blue-900/20">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{stats.totalUsers}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-medium text-muted-foreground text-sm">
              Active Users (30 days)
            </CardTitle>
            <div className="rounded-full bg-green-100 p-2 dark:bg-green-900/20">
              <Users className="h-4 w-4 text-green-600" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{stats.activeUsers}</div>
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard Content */}
      <div className="space-y-8">
        <LeaderboardTabs period={period} type={type} />

        {/* Current User Rank */}
        {currentUserEntry && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-muted-foreground text-sm uppercase tracking-wide">
                Your Rank
              </h2>
              <span className="font-bold text-primary text-sm">
                #{currentUserEntry.rank}
              </span>
            </div>
            <div className="rounded-lg border bg-card/50 backdrop-blur-sm">
              <LeaderboardCard
                {...currentUserEntry}
                isCurrentUser
                type={type}
              />
            </div>
          </div>
        )}

        {/* Top Users */}
        <div className="space-y-3">
          <h2 className="font-semibold text-muted-foreground text-sm uppercase tracking-wide">
            Top Users
          </h2>
          <div className="divide-y divide-border/50 rounded-lg border bg-card/50 backdrop-blur-sm">
            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-muted-foreground">
                <p className="text-sm">No users found for this leaderboard</p>
              </div>
            ) : (
              leaderboard.map((entry) => (
                <LeaderboardCard
                  key={entry.userId}
                  {...entry}
                  isCurrentUser={entry.userId === currentUserId}
                  type={type}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
