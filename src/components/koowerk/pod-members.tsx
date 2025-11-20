import { Crown } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type PodMember = {
  id: string;
  role: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
  isOnline?: boolean;
};

type PodMembersProps = {
  members: PodMember[];
};

export function PodMembers({ members }: PodMembersProps) {
  const getInitials = (name: string | null, email: string) => {
    if (name) {
      return name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2);
    }
    return email[0]?.toUpperCase() || "U";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Members</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {members.map((member) => (
          <div
            className="flex items-center gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/30"
            key={member.id}
          >
            <div className="relative">
              <Avatar className="h-11 w-11">
                <AvatarImage
                  alt={member.user.name || member.user.email}
                  src={member.user.image || ""}
                />
                <AvatarFallback>
                  {getInitials(member.user.name, member.user.email)}
                </AvatarFallback>
              </Avatar>
              {member.isOnline && (
                <span className="absolute right-0 bottom-0 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                  <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-background bg-green-500" />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium text-sm">
                  {member.user.name || member.user.email}
                </p>
                {member.role === "owner" && (
                  <Crown className="h-4 w-4 flex-shrink-0 text-yellow-500" />
                )}
                {member.isOnline && (
                  <span className="flex-shrink-0 text-muted-foreground text-xs">
                    Active now
                  </span>
                )}
              </div>
              <p className="truncate text-muted-foreground text-xs">
                {member.user.email}
              </p>
            </div>
            <Badge
              className="flex-shrink-0"
              variant={member.role === "owner" ? "default" : "secondary"}
            >
              {member.role}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
