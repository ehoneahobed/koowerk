/**
 * Stream Chat abstraction types
 * These types allow us to switch providers in the future
 */

export type StreamUser = {
  id: string;
  name?: string;
  image?: string;
};

export type StreamMessage = {
  id: string;
  text: string;
  userId: string;
  createdAt: Date;
  user?: StreamUser;
};

export type StreamChannel = {
  id: string;
  name?: string;
  members: StreamUser[];
  createdAt: Date;
};

export type CreateChannelOptions = {
  channelId: string;
  name: string;
  members?: string[]; // User IDs
  createdById?: string; // User ID of the creator (required for server-side)
};

export type SendMessageOptions = {
  channelId: string;
  userId: string;
  text: string;
};

export type GetChannelTokenOptions = {
  userId: string;
  userName?: string;
  userImage?: string;
};

export type StreamChatProvider = {
  /**
   * Creates a new channel for a pod
   */
  createChannel(options: CreateChannelOptions): Promise<StreamChannel>;

  /**
   * Gets a channel token for a user to connect to Stream Chat
   */
  getChannelToken(options: GetChannelTokenOptions): Promise<string>;

  /**
   * Sends a message to a channel
   */
  sendMessage(options: SendMessageOptions): Promise<StreamMessage>;

  /**
   * Gets channel members
   */
  getChannelMembers(channelId: string): Promise<StreamUser[]>;

  /**
   * Adds a user to a channel
   */
  addUserToChannel(channelId: string, userId: string): Promise<void>;

  /**
   * Removes a user from a channel
   */
  removeUserFromChannel(channelId: string, userId: string): Promise<void>;
};
