"use client";

import { useState } from "react";
import { toast } from "sonner";
import { reactToCheckin } from "@/actions/koowerk/checkins";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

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

type CheckinReactionsProps = {
  checkinId: string;
  reactions: Reaction[];
  onReactionChange?: () => void;
};

const AVAILABLE_EMOJIS = ["👍", "❤️", "🔥", "💪", "🎉", "✨"] as const;

/**
 * Component for displaying and interacting with check-in reactions
 */
export function CheckinReactions({
  checkinId,
  reactions: initialReactions,
  onReactionChange,
}: CheckinReactionsProps) {
  const { user } = useSession();
  const [reactions, setReactions] = useState(initialReactions);
  const [isReacting, setIsReacting] = useState<string | null>(null);

  // Group reactions by emoji
  const reactionsByEmoji = reactions.reduce(
    (acc, reaction) => {
      if (!acc[reaction.emoji]) {
        acc[reaction.emoji] = [];
      }
      acc[reaction.emoji].push(reaction);
      return acc;
    },
    {} as Record<string, Reaction[]>
  );

  // Get users who reacted with each emoji
  const getReactionUsers = (emoji: string) => reactionsByEmoji[emoji] || [];

  // Check if current user has reacted with this emoji
  const hasUserReacted = (emoji: string) =>
    reactions.some((r) => r.emoji === emoji && r.userId === user?.id);

  const handleReactionClick = async (emoji: string) => {
    if (!user) {
      toast.error("Please sign in to react");
      return;
    }

    const isCurrentlyReacted = hasUserReacted(emoji);
    setIsReacting(emoji);

    // Optimistic update
    if (isCurrentlyReacted) {
      // Remove reaction optimistically
      setReactions((prev) =>
        prev.filter((r) => !(r.emoji === emoji && r.userId === user.id))
      );
    } else {
      // Add reaction optimistically
      setReactions((prev) => [
        ...prev,
        {
          id: `temp-${Date.now()}`,
          emoji,
          userId: user.id,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            image: user.image ?? null,
          },
          createdAt: new Date(),
        },
      ]);
    }

    try {
      const result = await reactToCheckin({
        checkinId,
        emoji,
      });

      if (result.success) {
        onReactionChange?.();
      } else {
        // Revert optimistic update on error
        setReactions(initialReactions);
        toast.error(result.error);
      }
    } catch (error) {
      // Revert optimistic update on error
      setReactions(initialReactions);
      console.error("Error reacting to check-in:", error);
      toast.error("Failed to react. Please try again.");
    } finally {
      setIsReacting(null);
    }
  };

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
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {AVAILABLE_EMOJIS.map((emoji) => {
        const reactionUsers = getReactionUsers(emoji);
        const count = reactionUsers.length;
        const isReacted = hasUserReacted(emoji);
        const isLoading = isReacting === emoji;

        if (count === 0 && !isReacted) {
          // Show button even if no reactions yet
          return (
            <Button
              className={cn(
                "h-8 gap-1.5 rounded-full border px-2.5 text-sm transition-all hover:scale-105",
                isReacted && "border-primary bg-primary/10"
              )}
              disabled={isLoading}
              key={emoji}
              onClick={() => handleReactionClick(emoji)}
              size="sm"
              variant="ghost"
            >
              <span className="text-base">{emoji}</span>
            </Button>
          );
        }

        if (count === 0) {
          return null;
        }

        return (
          <TooltipProvider key={emoji}>
            <Tooltip delayDuration={200}>
              <TooltipTrigger asChild>
                <Button
                  className={cn(
                    "h-8 gap-1.5 rounded-full border px-2.5 text-sm transition-all hover:scale-105",
                    isReacted && "border-primary bg-primary/10"
                  )}
                  disabled={isLoading}
                  onClick={() => handleReactionClick(emoji)}
                  size="sm"
                  variant="ghost"
                >
                  <span className="text-base">{emoji}</span>
                  <span className="font-medium text-xs">{count}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent className="max-w-xs" side="top">
                <div className="space-y-2">
                  <p className="font-medium text-xs">
                    {count} {count === 1 ? "reaction" : "reactions"}
                  </p>
                  {reactionUsers.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {reactionUsers.slice(0, 5).map((reaction) => (
                        <div
                          className="flex items-center gap-1.5"
                          key={reaction.id}
                        >
                          <Avatar className="h-5 w-5">
                            <AvatarImage
                              alt={reaction.user.name || reaction.user.email}
                              src={reaction.user.image || ""}
                            />
                            <AvatarFallback className="text-[10px]">
                              {getInitials(
                                reaction.user.name,
                                reaction.user.email
                              )}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs">
                            {reaction.user.name || reaction.user.email}
                          </span>
                        </div>
                      ))}
                      {reactionUsers.length > 5 && (
                        <span className="text-muted-foreground text-xs">
                          +{reactionUsers.length - 5} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        );
      })}
    </div>
  );
}
