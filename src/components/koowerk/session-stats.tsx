import { Clock, Target, TrendingUp } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type SessionStatsProps = {
  totalSessions: number;
  totalMinutes: number;
  completedSessions: number;
  averageDuration: number;
};

export function SessionStats({
  totalSessions,
  totalMinutes,
  completedSessions,
  averageDuration,
}: SessionStatsProps) {
  const stats = [
    {
      label: "Total Sessions",
      value: totalSessions.toString(),
      icon: Target,
      color: "text-blue-600",
    },
    {
      label: "Total Minutes",
      value: totalMinutes.toString(),
      icon: Clock,
      color: "text-green-600",
    },
    {
      label: "Completed",
      value: completedSessions.toString(),
      icon: TrendingUp,
      color: "text-purple-600",
    },
    {
      label: "Avg Duration",
      value: `${averageDuration} min`,
      icon: Clock,
      color: "text-orange-600",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="font-medium text-muted-foreground text-sm">
              {stat.label}
            </CardTitle>
            <stat.icon className={`h-4 w-4 ${stat.color}`} />
          </CardHeader>
          <CardContent>
            <div className="font-bold text-2xl">{stat.value}</div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
