import { StreamChat } from "stream-chat";
import { env } from "@/lib/env";
import type {
  CreateChannelOptions,
  GetChannelTokenOptions,
  SendMessageOptions,
  StreamChannel,
  StreamChatProvider,
  StreamMessage,
  StreamUser,
} from "./types";

/**
 * Stream Chat implementation of the StreamChatProvider interface
 */
class StreamChatImplementation implements StreamChatProvider {
  private client: StreamChat | null = null;

  /**
   * Gets or initializes the Stream Chat client
   */
  private getClient(): StreamChat {
    if (!this.client) {
      if (!(env.STREAM_API_KEY && env.STREAM_API_SECRET)) {
        throw new Error(
          "Stream Chat API key and secret must be configured in environment variables"
        );
      }
      this.client = new StreamChat(env.STREAM_API_KEY, env.STREAM_API_SECRET);
    }
    return this.client;
  }

  /**
   * Creates a new channel for a pod
   */
  async createChannel(options: CreateChannelOptions): Promise<StreamChannel> {
    const client = this.getClient();

    if (!options.createdById) {
      throw new Error(
        "createdById is required for server-side channel creation"
      );
    }

    const channel = client.channel("messaging", options.channelId, {
      ...(options.name && { name: options.name }),
      members: options.members || [],
      created_by_id: options.createdById,
    });

    await channel.create();

    return {
      id: channel.id || options.channelId,
      name: options.name,
      members: (options.members || []).map((userId) => ({ id: userId })),
      createdAt: new Date(),
    };
  }

  /**
   * Gets a channel token for a user to connect to Stream Chat
   */
  // biome-ignore lint/suspicious/useAwait: Returns promise that may be awaited by caller
  async getChannelToken(options: GetChannelTokenOptions): Promise<string> {
    const client = this.getClient();
    // Create token using server-side SDK
    const token = client.createToken(options.userId);
    return token;
  }

  /**
   * Sends a message to a channel
   */
  async sendMessage(options: SendMessageOptions): Promise<StreamMessage> {
    const client = this.getClient();
    const channel = client.channel("messaging", options.channelId);

    // Ensure channel is watched before sending message
    await channel.watch();

    const response = await channel.sendMessage({
      text: options.text,
      user: { id: options.userId },
    });

    return {
      id: response.message?.id || "",
      text: response.message?.text || "",
      userId: options.userId,
      createdAt: response.message?.created_at
        ? new Date(response.message.created_at)
        : new Date(),
    };
  }

  /**
   * Gets channel members
   */
  async getChannelMembers(channelId: string): Promise<StreamUser[]> {
    const client = this.getClient();
    const channel = client.channel("messaging", channelId);

    const state = await channel.watch();
    const members = state.members || {};

    return Object.values(members).map((member) => ({
      id: member.user_id || "",
      name: member.user?.name,
      image: member.user?.image,
    }));
  }

  /**
   * Adds a user to a channel
   */
  async addUserToChannel(channelId: string, userId: string): Promise<void> {
    const client = this.getClient();
    const channel = client.channel("messaging", channelId);
    await channel.watch();
    await channel.addMembers([userId]);
  }

  /**
   * Removes a user from a channel
   */
  async removeUserFromChannel(
    channelId: string,
    userId: string
  ): Promise<void> {
    const client = this.getClient();
    const channel = client.channel("messaging", channelId);
    await channel.watch();
    await channel.removeMembers([userId]);
  }

  /**
   * Sends a session start notification to pod chat
   */
  // biome-ignore lint/suspicious/useAwait: Calls async sendMessage method
  async sendSessionNotification(
    channelId: string,
    userId: string,
    userName: string,
    duration: number
  ): Promise<StreamMessage> {
    return this.sendMessage({
      channelId,
      userId,
      text: `🎯 ${userName} started a ${duration}-minute focus session! Join me?`,
    });
  }

  /**
   * Posts session outcome to pod chat
   */
  // biome-ignore lint/suspicious/useAwait: Calls async sendMessage method
  async sendSessionOutcome(
    channelId: string,
    userId: string,
    userName: string,
    outcome: string
  ): Promise<StreamMessage> {
    return this.sendMessage({
      channelId,
      userId,
      text: `✅ Focus session complete! ${userName}: "${outcome}"`,
    });
  }
}

// Export singleton instance
export const streamChatProvider = new StreamChatImplementation();
