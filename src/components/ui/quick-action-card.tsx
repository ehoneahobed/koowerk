import type { LucideIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "./card";

type QuickActionCardProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  href: string;
  iconColor?: string; // Can be a CSS variable like "var(--theme-primary)" or a Tailwind class
  className?: string;
};

export function QuickActionCard({
  title,
  description,
  icon: Icon,
  href,
  iconColor = "text-primary",
  className,
}: QuickActionCardProps) {
  return (
    <Link href={href as Route}>
      <Card
        className={cn(
          "hover-lift cursor-pointer shadow-soft transition-smooth hover:shadow-medium",
          className
        )}
      >
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="rounded-lg border border-border bg-primary/10 p-3">
              <Icon
                className={cn(
                  "h-6 w-6 text-primary",
                  iconColor?.startsWith("var(") ? undefined : iconColor
                )}
                style={
                  iconColor?.startsWith("var(")
                    ? { color: iconColor }
                    : undefined
                }
              />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-base tracking-tight">
                {title}
              </h3>
              <p className="mt-1 text-muted-foreground text-sm leading-relaxed">
                {description}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
