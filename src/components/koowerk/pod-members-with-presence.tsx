"use client";

"use client";

import { useEffect, useState } from "react";
import { StreamChat } from "stream-chat";
import { PodMembers } from "./pod-members";

type PodMember = {
  id: string;
  role: string;
  user: {
    id: string;
    name: string | null;
    email: string;
    image: string | null;
  };
};

type PodMembersWithPresenceProps = {
  members: PodMember[];
  currentUserId?: string;
  channelId?: string | null;
  streamApiKey?: string;
};

/**
 * Helper function to check if member is online based on last active time
 */
function isMemberOnline(lastActive: string | undefined): boolean {
  if (!lastActive) {
    return false;
  }
  const lastActiveDate = new Date(lastActive);
  const now = new Date();
  const diffMs = now.getTime() - lastActiveDate.getTime();
  return diffMs < 5 * 60 * 1000;
}

/**
 * Initializes Stream Chat client
 */
function initializeStreamClient(apiKey: string): StreamChat {
  try {
    return StreamChat.getInstance(apiKey);
  } catch {
    return new StreamChat(apiKey);
  }
}

/**
 * Creates presence map from channel members
 */
function createPresenceMap(
  channel: ReturnType<StreamChat["channel"]>
): Record<string, boolean> {
  const channelMembers = channel.state.members || {};
  const presenceMap: Record<string, boolean> = {};

  for (const member of Object.values(channelMembers)) {
    // biome-ignore lint/suspicious/noExplicitAny: StreamChat member type
    const memberData = member as any;
    if (memberData.user_id) {
      const lastActive = memberData.user?.last_active;
      presenceMap[memberData.user_id] = isMemberOnline(lastActive);
    }
  }

  return presenceMap;
}

export function PodMembersWithPresence({
  members,
  currentUserId,
  channelId,
  streamApiKey,
}: PodMembersWithPresenceProps) {
  const [presence, setPresence] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!(channelId && streamApiKey)) {
      return;
    }

    let chatClient: StreamChat | null = null;
    let presenceInterval: NodeJS.Timeout | null = null;

    async function initializePresence() {
      try {
        // Get token from API route
        const response = await fetch("/api/stream/token");
        if (!response.ok) {
          return;
        }

        const { token } = await response.json();

        if (!(currentUserId && streamApiKey)) {
          return;
        }

        // Initialize Stream Chat client
        // streamApiKey is guaranteed to be defined after the check above
        // Type narrowing: streamApiKey is truthy after the check above
        const apiKey: string = streamApiKey;
        const client = initializeStreamClient(apiKey);
        await client.connectUser(
          {
            id: currentUserId,
          },
          token
        );

        chatClient = client;

        // Get channel
        const channel = client.channel("messaging", channelId);
        await channel.watch();

        // Update presence
        const updatePresence = () => {
          const presenceMap = createPresenceMap(channel);
          setPresence(presenceMap);
        };

        updatePresence();

        // Listen for presence changes
        // biome-ignore lint/suspicious/noExplicitAny: StreamChat event type
        channel.on("presence.changed" as any, updatePresence);
        channel.on("member.added", updatePresence);
        channel.on("member.removed", updatePresence);

        // Poll for presence updates
        presenceInterval = setInterval(updatePresence, 30_000);
      } catch (error) {
        console.error("Error initializing presence:", error);
      }
    }

    initializePresence();

    return () => {
      if (presenceInterval) {
        clearInterval(presenceInterval);
      }
      if (chatClient) {
        chatClient.disconnectUser();
      }
    };
  }, [channelId, currentUserId, streamApiKey]);

  // Enhance members with presence
  const membersWithPresence = members.map((member) => ({
    ...member,
    isOnline: presence[member.user.id] ?? false,
  }));

  return <PodMembers members={membersWithPresence} />;
}
