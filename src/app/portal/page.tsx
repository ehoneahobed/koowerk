import {
  Activity,
  CreditCard,
  FileText,
  LayoutDashboard,
  Plus,
  Settings,
  TrendingUp,
  Users,
} from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { QuickActionCard } from "@/components/ui/quick-action-card";
import { Separator } from "@/components/ui/separator";
import { StatCard } from "@/components/ui/stat-card";
import { redirectAfterLogin } from "@/lib/utils";

export default async function PortalPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal" }));
  }

  // Mock data - replace with real data from your database
  // Customize these stats based on your SaaS metrics
  const stats = [
    {
      title: "Total Users",
      value: "2,543",
      icon: Users,
      trend: { value: "12.5%", isPositive: true },
      gradientClass: "gradient-teal-blue",
    },
    {
      title: "Active Sessions",
      value: "573",
      icon: Activity,
      trend: { value: "3.1%", isPositive: false },
      gradientClass: "gradient-purple-pink",
    },
    {
      title: "Content Items",
      value: "1,234",
      icon: FileText,
      trend: { value: "8.2%", isPositive: true },
      gradientClass: "gradient-orange-yellow",
    },
    {
      title: "Growth Rate",
      value: "23.5%",
      icon: TrendingUp,
      trend: { value: "4.3%", isPositive: true },
      gradientClass: "gradient-green-emerald",
    },
  ];

  const quickActions = [
    {
      title: "Create New Post",
      description: "Write and publish a new blog post",
      icon: Plus,
      href: "/portal/cms/posts/new",
      iconColor: "var(--theme-primary)",
    },
    {
      title: "CMS Dashboard",
      description: "Manage your content and media",
      icon: LayoutDashboard,
      href: "/portal/cms",
      iconColor: "var(--theme-secondary)",
    },
    {
      title: "Settings",
      description: "Configure your account and preferences",
      icon: Settings,
      href: "/portal/settings",
      iconColor: "var(--theme-accent)",
    },
    {
      title: "Billing",
      description: "Manage your subscription and payments",
      icon: CreditCard,
      href: "/portal/billing",
      iconColor: "var(--theme-accent)",
    },
  ];

  const recentActivities = [
    {
      title: "New user registration",
      description: "john.doe@example.com signed up",
      time: "5 minutes ago",
      icon: Users,
    },
    {
      title: "New post published",
      description: "Getting Started with Next.js",
      time: "3 hours ago",
      icon: FileText,
    },
    {
      title: "Settings updated",
      description: "Theme colors changed",
      time: "1 day ago",
      icon: Settings,
    },
    {
      title: "Content updated",
      description: "Homepage content modified",
      time: "2 days ago",
      icon: FileText,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-bold text-2xl text-foreground">Dashboard</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          Welcome back! Here's an overview of your account activity.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <StatCard
            gradientClass={stat.gradientClass}
            icon={stat.icon}
            key={stat.title}
            title={stat.title}
            trend={stat.trend}
            value={stat.value}
          />
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-3 font-semibold text-foreground text-lg">
          Quick Actions
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickActions.map((action) => (
            <QuickActionCard
              description={action.description}
              href={action.href}
              icon={action.icon}
              iconColor={action.iconColor}
              key={action.href}
              title={action.title}
            />
          ))}
        </div>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {recentActivities.map((activity, index) => (
              <div key={`${activity.title}-${activity.time}`}>
                <div className="flex items-start gap-4">
                  <div className="rounded-lg bg-muted p-2">
                    <activity.icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <p className="font-medium text-foreground text-sm leading-none">
                      {activity.title}
                    </p>
                    <p className="text-muted-foreground text-sm">
                      {activity.description}
                    </p>
                  </div>
                  <div className="text-muted-foreground text-xs">
                    {activity.time}
                  </div>
                </div>
                {index < recentActivities.length - 1 && (
                  <Separator className="mt-4" />
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
