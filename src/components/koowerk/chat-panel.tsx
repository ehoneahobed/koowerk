"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import {
  createChatMessage,
  getPodChatMessages,
  getSessionChatMessages,
} from "@/actions/koowerk/chat";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

// Format time relative to now
function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) {
    return "Just now";
  }
  if (diffMins < 60) {
    return `${diffMins}m ago`;
  }
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  if (diffDays === 1) {
    return "Yesterday";
  }
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });
}

const chatMessageSchema = z.object({
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message is too long"),
});

type ChatMessage = {
  id: string;
  message: string;
  createdAt: Date;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
};

type ChatPanelProps = {
  podId: string;
  focusSessionId?: string; // Optional - if provided, shows session-specific chat
  className?: string;
};

/**
 * Chat panel component for pod-level or session-specific chat
 */
export function ChatPanel({
  podId,
  focusSessionId,
  className,
}: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const form = useForm<{ message: string }>({
    resolver: zodResolver(chatMessageSchema),
    defaultValues: { message: "" },
  });

  // Track if this is the initial load
  const isInitialLoad = useRef(true);
  const previousMessageCount = useRef(0);
  const lastMessageIds = useRef<Set<string>>(new Set());

  /**
   * Check if user is at the bottom of the chat (within 100px)
   */
  const isAtBottom = (): boolean => {
    const container = messagesContainerRef.current;
    if (!container) {
      return true;
    }
    const threshold = 100;
    return (
      container.scrollHeight - container.scrollTop - container.clientHeight <
      threshold
    );
  };

  // Load messages
  useEffect(() => {
    // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Complex message loading logic required
    async function loadMessages(isInitial = false) {
      // Only show loading state on initial load
      if (isInitial) {
        setIsLoading(true);
      }
      try {
        const loadedMessages = focusSessionId
          ? await getSessionChatMessages(focusSessionId)
          : await getPodChatMessages(podId);

        // Check if there are genuinely new messages (not just a reload)
        const currentMessageIds = new Set(loadedMessages.map((m) => m.id));
        const hasNewMessages =
          loadedMessages.length > previousMessageCount.current ||
          (loadedMessages.length > 0 &&
            !currentMessageIds.has(Array.from(lastMessageIds.current)[0]));

        const wasAtBottom = isAtBottom();
        previousMessageCount.current = loadedMessages.length;
        lastMessageIds.current = currentMessageIds;

        setMessages(loadedMessages);

        // Only auto-scroll if:
        // 1. It's the initial load, OR
        // 2. There are new messages AND user was already at the bottom
        if (isInitial || (hasNewMessages && wasAtBottom)) {
          // Small delay to ensure DOM is updated
          setTimeout(() => {
            messagesEndRef.current?.scrollIntoView({
              behavior: isInitial ? "auto" : "smooth",
            });
          }, 50);
        }
      } catch (error) {
        console.error("Error loading messages:", error);
        // Only show error toast on initial load to avoid spam
        if (isInitial) {
          toast.error("Failed to load messages");
        }
      } finally {
        if (isInitial) {
          setIsLoading(false);
          isInitialLoad.current = false;
        }
      }
    }

    // Initial load
    loadMessages(true);

    // Poll for new messages every 5 seconds (reduced from 3 to reduce refresh frequency)
    const interval = setInterval(() => loadMessages(false), 5000);
    return () => clearInterval(interval);
    // biome-ignore lint/correctness/useExhaustiveDependencies: loadMessages is defined inside useEffect
  }, [podId, focusSessionId, isAtBottom]);

  async function onSubmit(data: { message: string }) {
    setIsSubmitting(true);
    try {
      const result = await createChatMessage({
        podId,
        focusSessionId: focusSessionId || undefined,
        message: data.message,
      });

      if (result.success) {
        form.reset();
        // Reload messages to show the new one
        const loadedMessages = focusSessionId
          ? await getSessionChatMessages(focusSessionId)
          : await getPodChatMessages(podId);
        setMessages(loadedMessages);
        previousMessageCount.current = loadedMessages.length;
        // Auto-scroll to show the new message
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 50);
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error("Failed to send message");
      console.error("Error sending message:", error);
    } finally {
      setIsSubmitting(false);
    }
  }

  const getInitials = (name: string) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{focusSessionId ? "Session Chat" : "Pod Chat"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Messages */}
        <div
          className="h-64 space-y-4 overflow-y-auto pr-2"
          ref={messagesContainerRef}
        >
          {isLoading && (
            <div className="py-8 text-center text-muted-foreground">
              Loading messages...
            </div>
          )}
          {!isLoading && messages.length === 0 && (
            <div className="py-8 text-center text-muted-foreground">
              No messages yet. Start the conversation!
            </div>
          )}
          {!isLoading &&
            messages.length > 0 &&
            messages.map((message) => (
              <div className="flex gap-3" key={message.id}>
                <Avatar className="h-8 w-8">
                  <AvatarImage src={message.user.image || undefined} />
                  <AvatarFallback>
                    {getInitials(message.user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 space-y-1">
                  <div className="flex items-baseline gap-2">
                    <span className="font-medium text-sm">
                      {message.user.name}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {formatTimeAgo(new Date(message.createdAt))}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap break-words text-foreground text-sm">
                    {message.message}
                  </p>
                </div>
              </div>
            ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Message input */}
        <form className="space-y-2" onSubmit={form.handleSubmit(onSubmit)}>
          <Textarea
            {...form.register("message")}
            disabled={isSubmitting}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                form.handleSubmit(onSubmit)();
              }
            }}
            placeholder="Type a message..."
            rows={2}
          />
          <div className="flex justify-end">
            <Button disabled={isSubmitting} size="sm" type="submit">
              <Send className="mr-2 h-4 w-4" />
              Send
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
