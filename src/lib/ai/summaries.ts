import { aiProvider } from "./client";
import type { WeeklySummaryData } from "./types";

/**
 * Generates a weekly summary for a user
 * @param data - Weekly activity data
 * @returns Generated summary text
 */
export function generateWeeklySummary(
  data: WeeklySummaryData
): Promise<string> {
  return aiProvider.generateWeeklySummary(data);
}
