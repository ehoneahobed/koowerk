import { BookOpen, Eye, FileText, Users } from "lucide-react";
import { getPublicPosts } from "@/actions/blog/posts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export async function BlogStats() {
  await getPublicPosts({ limit: 1 });

  // TODO: Replace with actual analytics data when available
  const stats = [
    {
      label: "New Posts",
      value: "14",
      icon: FileText,
      color: "text-blue-600",
    },
    {
      label: "Total Visitors",
      value: "480",
      icon: Eye,
      color: "text-green-600",
    },
    {
      label: "New Subscribers",
      value: "29",
      icon: Users,
      color: "text-purple-600",
    },
    {
      label: "Blog Read",
      value: "138",
      icon: BookOpen,
      color: "text-orange-600",
    },
  ];

  return (
    <Card className="hover-lift">
      <CardHeader>
        <CardTitle className="font-semibold text-lg tracking-tight">
          Today's Update
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-3">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                className="flex flex-col items-center justify-center rounded-lg border border-border bg-muted/30 p-4 text-center transition-colors hover:border-primary/30 hover:bg-muted/50"
                key={stat.label}
              >
                <div className="mb-2 rounded-full bg-primary/10 p-2">
                  <Icon className="h-5 w-5 text-primary" />
                </div>
                <p className="font-bold text-lg tracking-tight">{stat.value}</p>
                <p className="mt-1 text-muted-foreground text-xs">
                  {stat.label}
                </p>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
