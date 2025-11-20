/**
 * Analytics configuration types
 * These types can be imported by both server and client code
 */
export type AnalyticsProvider = "ga4" | "plausible" | "posthog" | null;

export type AnalyticsConfig = {
  ga4?: {
    measurementId: string;
    enabled: boolean;
  };
  plausible?: {
    domain: string;
    enabled: boolean;
  };
  posthog?: {
    apiKey: string;
    host?: string;
    enabled: boolean;
  };
};
