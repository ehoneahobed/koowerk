/**
 * Badge type definitions
 */
export type BadgeType =
  | "first_checkin"
  | "first_session"
  | "streak_7"
  | "streak_30"
  | "streak_100"
  | "sessions_10"
  | "sessions_50"
  | "sessions_100"
  | "minutes_1000"
  | "minutes_5000"
  | "early_adopter";

/**
 * Badge metadata for display
 */
export const BADGE_DEFINITIONS: Record<
  BadgeType,
  {
    name: string;
    description: string;
    icon?: string;
  }
> = {
  first_checkin: {
    name: "First Check-in",
    description: "Completed your first check-in",
  },
  first_session: {
    name: "First Session",
    description: "Completed your first focus session",
  },
  streak_7: {
    name: "Week Warrior",
    description: "Maintained a 7-day streak",
  },
  streak_30: {
    name: "Monthly Master",
    description: "Maintained a 30-day streak",
  },
  streak_100: {
    name: "Century Champion",
    description: "Maintained a 100-day streak",
  },
  sessions_10: {
    name: "Getting Started",
    description: "Completed 10 focus sessions",
  },
  sessions_50: {
    name: "Dedicated",
    description: "Completed 50 focus sessions",
  },
  sessions_100: {
    name: "Centurion",
    description: "Completed 100 focus sessions",
  },
  minutes_1000: {
    name: "Focus Master",
    description: "Accumulated 1000 focus minutes",
  },
  minutes_5000: {
    name: "Focus Legend",
    description: "Accumulated 5000 focus minutes",
  },
  early_adopter: {
    name: "Early Adopter",
    description: "Joined in the first month",
  },
};
