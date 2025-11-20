/**
 * Stream Chat abstraction layer
 * This allows us to switch providers in the future without changing the rest of the codebase
 */
// biome-ignore lint/performance/noBarrelFile: Intentional barrel file for abstraction layer
export { streamChatProvider } from "./stream-chat";
export type {
  CreateChannelOptions,
  GetChannelTokenOptions,
  SendMessageOptions,
  StreamChannel,
  StreamChatProvider,
  StreamMessage,
  StreamUser,
} from "./types";
