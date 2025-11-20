"use client";

import { Award, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type BadgeShowcaseProps = {
  badges: Array<{
    id: string;
    type: string;
    earnedAt: Date;
    name: string;
    description: string;
  }>;
};

/**
 * Displays user badges in a grid
 */
export function BadgeShowcase({ badges }: BadgeShowcaseProps) {
  if (badges.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Badges</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            <Award className="mx-auto mb-4 h-12 w-12 opacity-50" />
            <p>No badges earned yet</p>
            <p className="mt-2 text-sm">
              Complete activities to earn your first badge!
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy className="h-5 w-5" />
          Badges ({badges.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {badges.map((badge) => (
            <div
              className="flex flex-col items-center rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
              key={badge.id}
            >
              <div className="mb-2 rounded-full bg-primary/10 p-3">
                <Award className="h-6 w-6 text-primary" />
              </div>
              <h3 className="mb-1 text-center font-semibold text-sm">
                {badge.name}
              </h3>
              <p className="mb-2 text-center text-muted-foreground text-xs">
                {badge.description}
              </p>
              <Badge className="text-xs" variant="secondary">
                {new Date(badge.earnedAt).toLocaleDateString("en-US", {
                  month: "short",
                  year: "numeric",
                })}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
