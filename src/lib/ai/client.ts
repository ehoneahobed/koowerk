import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { generateText } from "ai";
import { getAIProvider, isAIConfigured } from "./config";
import type { AIProvider, WeeklySummaryData } from "./types";

/**
 * AI client implementation using Vercel AI SDK
 */
class AIClientImplementation implements AIProvider {
  /**
   * Generates a weekly summary based on user activity data
   */
  async generateWeeklySummary(data: WeeklySummaryData): Promise<string> {
    if (!isAIConfigured()) {
      throw new Error(
        "AI provider is not configured. Please set API keys in environment variables."
      );
    }

    const provider = getAIProvider();
    const model =
      provider === "openai"
        ? openai("gpt-4o-mini")
        : google("gemini-1.5-flash");

    // Format the data for the AI prompt
    const checkinCount = data.checkins.length;
    const sessionCount = data.sessions.filter((s) => s.completed).length;
    const totalMinutes = data.sessions
      .filter((s) => s.completed)
      .reduce((sum, s) => sum + s.duration, 0);

    const checkinMessages = data.checkins
      .map(
        (c) => `- ${c.message} (${new Date(c.createdAt).toLocaleDateString()})`
      )
      .join("\n");

    const sessionDetails = data.sessions
      .filter((s) => s.completed)
      .map(
        (s) =>
          `- ${s.duration} minutes on ${new Date(s.startedAt).toLocaleDateString()}`
      )
      .join("\n");

    const prompt = `You are a productivity coach analyzing a user's weekly activity. Generate a friendly, encouraging weekly summary based on the following data:

Week: ${new Date(data.weekStart).toLocaleDateString()} - ${new Date(data.weekEnd).toLocaleDateString()}

Pod: ${data.podActivity.podName} (${data.podActivity.memberCount} members)

Check-ins (${checkinCount}):
${checkinMessages || "No check-ins this week"}

Focus Sessions (${sessionCount} completed, ${totalMinutes} total minutes):
${sessionDetails || "No completed sessions this week"}

Generate a concise, motivational summary (2-3 paragraphs) that:
1. Highlights their achievements and consistency
2. Identifies patterns or areas for improvement
3. Provides encouragement for the upcoming week
4. Mentions their pod activity if relevant

Keep it warm, personal, and actionable.`;

    try {
      const { text } = await generateText({
        model,
        prompt,
        // biome-ignore lint/suspicious/noExplicitAny: AI SDK type compatibility issue
        ...({ maxTokens: 500 } as any),
        temperature: 0.7,
      });

      return text;
    } catch (error) {
      console.error("Error generating AI summary:", error);
      throw new Error(
        "Failed to generate weekly summary. Please try again later."
      );
    }
  }
}

// Export singleton instance
export const aiProvider = new AIClientImplementation();
