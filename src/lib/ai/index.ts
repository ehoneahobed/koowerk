/**
 * AI abstraction layer
 * This allows us to switch AI providers in the future without changing the rest of the codebase
 */
// biome-ignore lint/performance/noBarrelFile: This is an intentional abstraction layer
export { aiProvider } from "./client";
export { getAIProvider, isAIConfigured } from "./config";
export { generateWeeklySummary } from "./summaries";
export type { AIProvider, WeeklySummaryData } from "./types";
