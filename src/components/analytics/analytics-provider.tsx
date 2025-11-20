"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { initGA4, initPlausible, initPostHog } from "@/lib/analytics";
import type { AnalyticsConfig } from "@/lib/analytics-types";

type AnalyticsProviderProps = {
  config: AnalyticsConfig;
};

export function AnalyticsProvider({ config }: AnalyticsProviderProps) {
  const pathname = usePathname();

  useEffect(() => {
    // Initialize analytics providers
    if (config.ga4?.enabled && config.ga4.measurementId) {
      initGA4(config.ga4.measurementId);
    }

    if (config.plausible?.enabled && config.plausible.domain) {
      initPlausible(config.plausible.domain);
    }

    if (config.posthog?.enabled && config.posthog.apiKey) {
      initPostHog(config.posthog.apiKey, config.posthog.host);
    }
  }, [config]);

  // Track pageviews on route change
  useEffect(() => {
    if (pathname) {
      // Small delay to ensure scripts are loaded
      const timer = setTimeout(() => {
        if (
          config.ga4?.enabled &&
          typeof window !== "undefined" &&
          window.gtag
        ) {
          window.gtag("config", config.ga4.measurementId, {
            page_path: pathname,
          });
        }

        if (
          config.posthog?.enabled &&
          typeof window !== "undefined" &&
          window.posthog
        ) {
          window.posthog.capture("$pageview", {
            $current_url: pathname,
          });
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [pathname, config]);

  return null;
}
