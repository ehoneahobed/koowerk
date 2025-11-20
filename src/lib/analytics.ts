/**
 * Analytics configuration type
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

/**
 * Initialize Google Analytics 4
 */
export function initGA4(measurementId: string) {
  if (typeof window === "undefined") {
    return;
  }

  // Load gtag script
  const script1 = document.createElement("script");
  script1.async = true;
  script1.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
  document.head.appendChild(script1);

  // Initialize gtag
  const script2 = document.createElement("script");
  script2.innerHTML = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${measurementId}');
  `;
  document.head.appendChild(script2);
}

/**
 * Initialize Plausible Analytics
 */
export function initPlausible(domain: string) {
  if (typeof window === "undefined") {
    return;
  }

  const script = document.createElement("script");
  script.defer = true;
  script.dataset.domain = domain;
  script.src = "https://plausible.io/js/script.js";
  document.head.appendChild(script);
}

/**
 * Initialize PostHog
 */
export function initPostHog(apiKey: string, host = "https://app.posthog.com") {
  if (typeof window === "undefined") {
    return;
  }

  // Load PostHog script
  const script = document.createElement("script");
  script.type = "text/javascript";
  script.innerHTML = `
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.async=!0,p.src=s.api_host+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset isFeatureEnabled onFeatureFlags getFeatureFlag getFeatureFlagPayload reloadFeatureFlags group updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures getActiveMatchingSurveys getSurveys".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init('${apiKey}', {api_host: '${host}'});
  `;
  document.head.appendChild(script);
}

/**
 * Track pageview
 */
export function trackPageview(url: string, config: AnalyticsConfig) {
  if (typeof window === "undefined") {
    return;
  }

  // Google Analytics 4
  if (config.ga4?.enabled && window.gtag) {
    window.gtag("config", config.ga4.measurementId, {
      page_path: url,
    });
  }

  // PostHog automatically tracks pageviews, but we can trigger manually if needed
  if (config.posthog?.enabled && window.posthog) {
    window.posthog.capture("$pageview", {
      $current_url: url,
    });
  }

  // Plausible automatically tracks pageviews via script
}

/**
 * Track custom event
 */
export function trackEvent(
  eventName: string,
  properties?: Record<string, unknown>,
  config?: AnalyticsConfig
) {
  if (typeof window === "undefined") {
    return;
  }

  // Google Analytics 4
  if (config?.ga4?.enabled && window.gtag) {
    window.gtag("event", eventName, properties);
  }

  // PostHog
  if (config?.posthog?.enabled && window.posthog) {
    window.posthog.capture(eventName, properties);
  }

  // Plausible
  if (config?.plausible?.enabled && window.plausible) {
    window.plausible(eventName, { props: properties });
  }
}

// TypeScript declarations for global analytics objects
declare global {
  // biome-ignore lint/style/useConsistentTypeDefinitions: interface is required for global augmentation
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
    posthog?: {
      init: (apiKey: string, config: { api_host: string }) => void;
      capture: (
        eventName: string,
        properties?: Record<string, unknown>
      ) => void;
      identify: (userId: string, properties?: Record<string, unknown>) => void;
      reset: () => void;
    };
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, unknown> }
    ) => void;
  }
}
