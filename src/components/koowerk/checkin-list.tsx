import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { CheckinReactions } from "./checkin-reactions";

type Reaction = {
  id: string;
  emoji: string;
  userId: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
  createdAt: Date;
};

type Checkin = {
  id: string;
  message: string;
  createdAt: Date;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
  reactions?: Reaction[];
};

type CheckinListProps = {
  checkins: Checkin[];
};

export function CheckinList({ checkins }: CheckinListProps) {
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

  if (checkins.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="text-muted-foreground text-sm">
          No check-ins yet. Be the first to check in!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {checkins.map((checkin) => (
        <Card key={checkin.id}>
          <CardContent className="p-4">
            <div className="flex gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage
                  alt={checkin.user.name || checkin.user.email}
                  src={checkin.user.image || ""}
                />
                <AvatarFallback>
                  {getInitials(checkin.user.name, checkin.user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">
                    {checkin.user.name || checkin.user.email}
                  </p>
                  <span className="text-muted-foreground text-xs">
                    {new Date(checkin.createdAt).toLocaleDateString()} at{" "}
                    {new Date(checkin.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1 text-sm">{checkin.message}</p>
                {checkin.reactions && (
                  <CheckinReactions
                    checkinId={checkin.id}
                    reactions={checkin.reactions}
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
