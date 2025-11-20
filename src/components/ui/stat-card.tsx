import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "./card";

type StatCardProps = {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
  };
  gradientClass?: string;
  className?: string;
};

export function StatCard({
  title,
  value,
  icon: Icon,
  trend,
  gradientClass = "gradient-teal-blue",
  className,
}: StatCardProps) {
  return (
    <Card
      className={cn(
        "hover-lift overflow-hidden shadow-soft hover:shadow-medium",
        className
      )}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="font-medium text-muted-foreground text-sm tracking-tight">
              {title}
            </p>
            <h3 className="mt-2 font-bold text-3xl tracking-tight">{value}</h3>
            {trend && (
              <div className="mt-2 flex items-center gap-1">
                <span
                  className={cn(
                    "font-semibold text-sm",
                    trend.isPositive ? "text-accent" : "text-destructive"
                  )}
                >
                  {trend.isPositive ? "↑" : "↓"} {trend.value}
                </span>
                <span className="text-muted-foreground text-xs">
                  vs last month
                </span>
              </div>
            )}
          </div>
          <div className={cn("rounded-lg bg-primary/10 p-3", gradientClass)}>
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
