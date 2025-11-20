import { env } from "@/lib/env";

/**
 * Gets the configured AI provider
 */
export function getAIProvider(): "openai" | "google" {
  return env.AI_PROVIDER || "openai";
}

/**
 * Checks if AI is configured
 */
export function isAIConfigured(): boolean {
  const provider = getAIProvider();
  if (provider === "openai") {
    return !!env.OPENAI_API_KEY;
  }
  if (provider === "google") {
    return !!env.GOOGLE_AI_API_KEY;
  }
  return false;
}
