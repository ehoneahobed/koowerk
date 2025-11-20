/**
 * AI abstraction types
 * These types allow us to switch AI providers in the future
 */

export type WeeklySummaryData = {
  checkins: Array<{
    message: string;
    createdAt: Date;
  }>;
  sessions: Array<{
    duration: number;
    startedAt: Date;
    completed: boolean;
  }>;
  podActivity: {
    podName: string;
    memberCount: number;
  };
  weekStart: Date;
  weekEnd: Date;
};

export type AIProvider = {
  /**
   * Generates a weekly summary based on user activity data
   */
  generateWeeklySummary(data: WeeklySummaryData): Promise<string>;
};
