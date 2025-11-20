"use client";

import { Loader2, Send, Target } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type Channel, type Message, StreamChat } from "stream-chat";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PodChatProps = {
  channelId: string;
  userId: string;
  userName?: string;
  userImage?: string;
  streamApiKey: string;
  podId?: string;
  onPresenceUpdate?: (presence: Record<string, boolean>) => void;
};

type ChatMessage = {
  id: string;
  text: string;
  userId: string;
  userName?: string;
  userImage?: string;
  createdAt: Date;
  isOwn: boolean;
};

type StreamMessageWithDate = Message & {
  created_at?: string;
};

type ChatMessageItemProps = {
  message: ChatMessage;
  showAvatar: boolean;
  presence: Record<string, boolean>;
  activeSessionParticipants: string[];
  formatTime: (date: Date) => string;
  getInitials: (name?: string) => string;
};

/**
 * Individual chat message component
 */
function ChatMessageItem({
  message,
  showAvatar,
  presence,
  activeSessionParticipants,
  formatTime,
  getInitials,
}: ChatMessageItemProps) {
  return (
    <div
      className={cn(
        "flex gap-3",
        message.isOwn ? "flex-row-reverse" : "flex-row"
      )}
    >
      {showAvatar && !message.isOwn && (
        <Avatar className="h-8 w-8 shrink-0">
          <AvatarImage alt={message.userName} src={message.userImage} />
          <AvatarFallback className="text-xs">
            {getInitials(message.userName)}
          </AvatarFallback>
        </Avatar>
      )}
      {showAvatar && message.isOwn && <div className="w-8 shrink-0" />}

      <div
        className={cn(
          "flex max-w-[70%] flex-col gap-1",
          message.isOwn ? "items-end" : "items-start"
        )}
      >
        {showAvatar && (
          <div className="flex flex-wrap items-center gap-2 px-1">
            <span className="font-medium text-foreground text-xs">
              {message.isOwn ? "You" : message.userName}
            </span>
            {!message.isOwn && presence[message.userId] && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
              </span>
            )}
            {activeSessionParticipants.includes(message.userId) && (
              <Badge className="gap-1 px-1.5 py-0 text-xs" variant="secondary">
                <Target className="h-3 w-3" />
                In Focus Session
              </Badge>
            )}
            <span className="text-muted-foreground text-xs">
              {formatTime(message.createdAt)}
            </span>
          </div>
        )}

        <div
          className={cn(
            "break-words rounded-2xl px-4 py-2 text-sm",
            message.isOwn
              ? "rounded-br-sm bg-primary text-primary-foreground"
              : "rounded-bl-sm bg-muted text-foreground",
            !showAvatar && message.isOwn && "rounded-tr-2xl",
            !(showAvatar || message.isOwn) && "rounded-tl-2xl"
          )}
        >
          {message.text}
        </div>

        {!showAvatar && (
          <span className="px-1 text-muted-foreground text-xs">
            {formatTime(message.createdAt)}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Formats a Stream Chat message into the ChatMessage format
 * @param msg - Stream Chat message
 * @param currentUserId - Current user's ID to determine if message is own
 * @returns Formatted ChatMessage
 */
function formatMessage(
  msg: StreamMessageWithDate,
  currentUserId: string
): ChatMessage {
  const createdAt = msg.created_at
    ? new Date(msg.created_at)
    : new Date(msg.created_at || Date.now());

  // biome-ignore lint/suspicious/noExplicitAny: StreamChat user type
  const user = msg.user as any;

  return {
    id: msg.id || "",
    text: msg.text || "",
    userId: user?.id || "",
    userName: user?.name || user?.username || "Unknown",
    userImage: user?.image || undefined,
    createdAt,
    isOwn: user?.id === currentUserId,
  };
}

/**
 * Determines if avatar should be shown for a message
 */
function shouldShowAvatar(
  index: number,
  message: ChatMessage,
  messages: ChatMessage[]
): boolean {
  if (index === 0) {
    return true;
  }
  const previousMessage = messages[index - 1];
  if (previousMessage.userId !== message.userId) {
    return true;
  }
  const timeDiff =
    new Date(message.createdAt).getTime() -
    new Date(previousMessage.createdAt).getTime();
  return timeDiff > 300_000; // 5 minutes
}

export function PodChat({
  channelId,
  userId,
  userName,
  userImage,
  streamApiKey,
  podId,
  onPresenceUpdate,
}: PodChatProps) {
  const [chatClient, setChatClient] = useState<StreamChat | null>(null);
  const [channel, setChannel] = useState<Channel | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [presence, setPresence] = useState<Record<string, boolean>>({});
  const [activeSessionParticipants, setActiveSessionParticipants] = useState<
    string[]
  >([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    let presenceInterval: NodeJS.Timeout | null = null;
    let currentClient: StreamChat | null = null;

    async function initializeChat() {
      try {
        if (!streamApiKey) {
          console.error("Stream API key not provided");
          setIsLoading(false);
          return;
        }

        // Get token from API route
        const response = await fetch("/api/stream/token");
        if (!response.ok) {
          throw new Error("Failed to get token");
        }

        const { token: tokenResponse } = await response.json();

        // Initialize Stream Chat client
        const client = new StreamChat(streamApiKey);
        currentClient = client;

        await client.connectUser(
          {
            id: userId,
            name: userName,
            image: userImage,
          },
          tokenResponse
        );

        setChatClient(client);

        // Get or create channel
        const channelInstance = client.channel("messaging", channelId);
        await channelInstance.watch();

        setChannel(channelInstance);

        // Load initial messages
        const state = channelInstance.state;
        if (state.messages) {
          const formattedMessages = state.messages
            .filter((msg) => msg.type === "regular" && msg.text)
            .map((msg) => {
              // Convert LocalMessage to StreamMessageWithDate format
              // Convert through unknown to handle type incompatibilities
              const streamMsg = msg as unknown as StreamMessageWithDate;
              // Ensure created_at is a string if it's a Date
              const created_at = (msg as { created_at?: Date | string })
                .created_at;
              if (created_at instanceof Date) {
                streamMsg.created_at = created_at.toISOString();
              }
              return formatMessage(streamMsg, userId);
            });
          setMessages(formattedMessages);
        }

        // Listen for new messages
        channelInstance.on("message.new", (event) => {
          if (
            event.message &&
            event.message.type === "regular" &&
            event.message.text
          ) {
            const formatted = formatMessage(
              event.message as StreamMessageWithDate,
              userId
            );
            setMessages((prev) => {
              // Avoid duplicates
              if (prev.some((m) => m.id === formatted.id)) {
                return prev;
              }
              return [...prev, formatted];
            });
          }
        });

        // Listen for message updates
        channelInstance.on("message.updated", (event) => {
          if (
            event.message &&
            event.message.type === "regular" &&
            event.message.text
          ) {
            const formatted = formatMessage(
              event.message as StreamMessageWithDate,
              userId
            );
            setMessages((prev) =>
              prev.map((m) => (m.id === formatted.id ? formatted : m))
            );
          }
        });

        // Listen for message deletions
        channelInstance.on("message.deleted", (event) => {
          if (event.message?.id) {
            setMessages((prev) =>
              prev.filter((m) => m.id !== event.message?.id)
            );
          }
        });

        // Helper function to check if member is online
        const isMemberOnline = (lastActive: string | undefined): boolean => {
          if (!lastActive) {
            return false;
          }
          const lastActiveDate = new Date(lastActive);
          const now = new Date();
          const diffMs = now.getTime() - lastActiveDate.getTime();
          return diffMs < 5 * 60 * 1000;
        };

        // Track presence (online/offline status)
        const updatePresence = () => {
          const members = channelInstance.state.members || {};
          const presenceMap: Record<string, boolean> = {};

          for (const member of Object.values(members)) {
            // biome-ignore lint/suspicious/noExplicitAny: StreamChat member type
            const memberData = member as any;
            if (memberData.user_id) {
              const lastActive = memberData.user?.last_active;
              presenceMap[memberData.user_id] = isMemberOnline(lastActive);
            }
          }

          setPresence(presenceMap);
          onPresenceUpdate?.(presenceMap);
        };

        // Initial presence update
        updatePresence();

        // Listen for presence changes
        // biome-ignore lint/suspicious/noExplicitAny: StreamChat event type
        channelInstance.on("presence.changed" as any, updatePresence);
        channelInstance.on("member.added", updatePresence);
        channelInstance.on("member.removed", updatePresence);

        // Poll for presence updates periodically
        presenceInterval = setInterval(updatePresence, 30_000); // Every 30 seconds
      } catch (error) {
        console.error("Error initializing Stream Chat:", error);
      } finally {
        setIsLoading(false);
      }
    }

    initializeChat();

    return () => {
      if (presenceInterval) {
        clearInterval(presenceInterval);
      }
      if (currentClient) {
        currentClient.disconnectUser();
      }
    };
  }, [channelId, userId, userName, userImage, streamApiKey, onPresenceUpdate]);

  // Poll for active session participants
  useEffect(() => {
    if (!podId) {
      return;
    }

    const fetchActiveParticipants = async () => {
      try {
        const response = await fetch(
          `/api/pods/${podId}/active-session-participants`
        );
        if (response.ok) {
          const data = await response.json();
          setActiveSessionParticipants(data.participantIds || []);
        }
      } catch (error) {
        console.error("Error fetching active session participants:", error);
      }
    };

    fetchActiveParticipants();
    const interval = setInterval(fetchActiveParticipants, 10_000); // Poll every 10 seconds

    return () => clearInterval(interval);
  }, [podId]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!(messageText.trim() && channel) || isSending) {
      return;
    }

    setIsSending(true);
    try {
      await channel.sendMessage({
        text: messageText.trim(),
      });
      setMessageText("");
      inputRef.current?.focus();
    } catch (error) {
      console.error("Error sending message:", error);
    } finally {
      setIsSending(false);
    }
  }

  function getInitials(name?: string): string {
    if (!name) {
      return "?";
    }
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  function formatTime(date: Date): string {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60_000);
    const hours = Math.floor(diff / 3_600_000);
    const days = Math.floor(diff / 86_400_000);

    if (minutes < 1) {
      return "Just now";
    }
    if (minutes < 60) {
      return `${minutes}m ago`;
    }
    if (hours < 24) {
      return `${hours}h ago`;
    }
    if (days < 7) {
      return `${days}d ago`;
    }

    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  }

  if (isLoading) {
    return (
      <Card className="flex h-[600px] flex-col">
        <CardContent className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground text-sm">Loading chat...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!(channel && chatClient)) {
    return (
      <Card className="flex h-[600px] flex-col">
        <CardContent className="flex flex-1 items-center justify-center">
          <p className="text-muted-foreground text-sm">
            Chat channel not available
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex h-[600px] flex-col">
      <CardContent className="flex min-h-0 flex-1 flex-col p-0">
        {/* Messages Area */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 rounded-full bg-muted p-6">
                <Send className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="mb-1 font-medium text-foreground text-sm">
                No messages yet
              </p>
              <p className="max-w-sm text-muted-foreground text-xs">
                Start the conversation! Share your goals, progress, or just say
                hello to your pod members.
              </p>
            </div>
          ) : (
            <>
              {messages.map((message, index) => {
                const showAvatar = shouldShowAvatar(index, message, messages);
                return (
                  <ChatMessageItem
                    activeSessionParticipants={activeSessionParticipants}
                    formatTime={formatTime}
                    getInitials={getInitials}
                    key={message.id}
                    message={message}
                    presence={presence}
                    showAvatar={showAvatar}
                  />
                );
              })}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Area */}
        <div className="border-border border-t p-4">
          <form className="flex gap-2" onSubmit={handleSendMessage}>
            <Input
              className="flex-1"
              disabled={isSending}
              onChange={(e) => setMessageText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage(e);
                }
              }}
              placeholder="Type your message..."
              ref={inputRef}
              value={messageText}
            />
            <Button
              disabled={!messageText.trim() || isSending}
              size="icon"
              type="submit"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
}
