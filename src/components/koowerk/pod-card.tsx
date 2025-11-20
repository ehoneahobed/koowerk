import { Users } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getBorderColorStyle } from "@/lib/koowerk/color-utils";

type PodCardProps = {
  id: string;
  name: string;
  memberCount: number;
  maxMembers: number;
  createdAt: Date;
};

export function PodCard({
  id,
  name,
  memberCount,
  maxMembers,
  createdAt,
}: PodCardProps) {
  const isFull = memberCount >= maxMembers;

  return (
    <Link href={`/portal/pods/${id}`}>
      <Card
        className="transition-all hover:shadow-md"
        style={getBorderColorStyle(id)}
      >
        <CardHeader>
          <div className="flex items-start justify-between">
            <CardTitle className="text-lg">{name}</CardTitle>
            {isFull && <Badge variant="secondary">Full</Badge>}
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Users className="h-4 w-4" />
            <span>
              {memberCount} / {maxMembers} members
            </span>
          </div>
          <p className="mt-2 text-muted-foreground text-xs">
            Created {new Date(createdAt).toLocaleDateString()}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
