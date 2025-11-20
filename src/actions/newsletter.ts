"use server";

import {
  convertkitSubscribe,
  mailchimpSubscribe,
  resendSubscribe,
  webhookSubscribe,
} from "@/lib/newsletter-providers";
import { prisma } from "@/lib/prisma";

type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

type SubscriptionField = {
  name: string;
  label: string;
  type: "text" | "email" | "tel";
  required: boolean;
};

type NewsletterFormConfig = {
  fields: SubscriptionField[];
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NEWSLETTER_PROVIDERS = [
  "convertkit",
  "mailchimp",
  "resend",
  "webhook",
] as string[];

/**
 * Merges a single field into the field map, handling required flag
 */
function mergeFieldIntoMap(
  fieldMap: Map<string, SubscriptionField>,
  field: SubscriptionField
): void {
  const existing = fieldMap.get(field.name);
  if (existing) {
    // If field exists, make it required if ANY provider requires it
    if (field.required) {
      existing.required = true;
    }
  } else {
    fieldMap.set(field.name, field);
  }
}

/**
 * Processes subscription fields from a single integration config
 */
function processIntegrationFields(
  fieldMap: Map<string, SubscriptionField>,
  config: unknown
): void {
  const typedConfig = config as
    | {
        subscriptionFields?: SubscriptionField[];
      }
    | null
    | undefined;

  if (!typedConfig?.subscriptionFields) {
    return;
  }

  for (const field of typedConfig.subscriptionFields) {
    mergeFieldIntoMap(fieldMap, field);
  }
}

function mergeFieldConfigurations(
  integrations: Array<{ config: unknown }>
): SubscriptionField[] {
  const fieldMap = new Map<string, SubscriptionField>();

  // Email is always required
  fieldMap.set("email", {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
  });

  // Merge fields from all integrations
  for (const integration of integrations) {
    processIntegrationFields(fieldMap, integration.config);
  }

  // Convert map to array and ensure email is first
  const emailField = fieldMap.get("email");
  if (!emailField) {
    // This should never happen since we set it above, but TypeScript needs this
    return [
      {
        name: "email",
        label: "Email",
        type: "email",
        required: true,
      },
    ];
  }

  return [
    emailField,
    ...Array.from(fieldMap.values()).filter((f) => f.name !== "email"),
  ];
}

const DEFAULT_EMAIL_FIELD: SubscriptionField = {
  name: "email",
  label: "Email",
  type: "email",
  required: true,
};

/**
 * Get newsletter form configuration from all enabled newsletter integrations
 * Merges field configurations from all enabled providers
 */
export async function getNewsletterFormConfig(): Promise<NewsletterFormConfig> {
  try {
    // Get all enabled newsletter integrations from all users
    // In a multi-user system, this collects all active newsletter integrations
    const integrations = await prisma.integration.findMany({
      where: {
        provider: {
          in: NEWSLETTER_PROVIDERS,
        },
        enabled: true,
      },
    });

    if (integrations.length === 0) {
      // Default: email only
      return {
        fields: [DEFAULT_EMAIL_FIELD],
      };
    }

    const fields = mergeFieldConfigurations(integrations);
    return { fields };
  } catch (error) {
    console.error("Error getting newsletter form config:", error);
    // Return default email-only config on error
    return {
      fields: [DEFAULT_EMAIL_FIELD],
    };
  }
}

async function subscribeToProvider(
  integration: {
    provider: string;
    apiKey: string | null;
    config: unknown;
  },
  email: string,
  fields: Record<string, unknown>
): Promise<{ success: boolean; error?: string } | null> {
  const config = (integration.config as Record<string, unknown>) || {};

  switch (integration.provider) {
    case "convertkit": {
      if (!integration.apiKey) {
        return { success: false, error: "ConvertKit: API key required" };
      }
      return await convertkitSubscribe(integration.apiKey, email, fields, {
        formId: config.formId as string | undefined,
        tag: config.tag as string | undefined,
      });
    }

    case "mailchimp": {
      if (!integration.apiKey) {
        return { success: false, error: "Mailchimp: API key required" };
      }
      const listId = config.listId as string | undefined;
      const serverPrefix = (config.serverPrefix as string | undefined) || "us1";
      if (!listId) {
        return { success: false, error: "Mailchimp: List ID required" };
      }
      return await mailchimpSubscribe(
        {
          apiKey: integration.apiKey,
          serverPrefix,
          listId,
        },
        email,
        fields
      );
    }

    case "resend": {
      if (!integration.apiKey) {
        return { success: false, error: "Resend: API key required" };
      }
      return await resendSubscribe(
        integration.apiKey,
        email,
        fields,
        config.audienceId as string | undefined
      );
    }

    case "webhook": {
      const webhookUrl = config.webhookUrl as string | undefined;
      if (!webhookUrl) {
        return { success: false, error: "Webhook: URL not configured" };
      }
      return await webhookSubscribe(webhookUrl, { email, ...fields });
    }

    default:
      return {
        success: false,
        error: `${integration.provider}: Unsupported provider`,
      };
  }
}

/**
 * Validates email input
 */
function validateEmail(email: unknown): ActionResult<string> {
  if (!email || typeof email !== "string") {
    return { success: false, error: "Email is required" };
  }

  if (!EMAIL_REGEX.test(email)) {
    return { success: false, error: "Invalid email format" };
  }

  return { success: true, data: email };
}

/**
 * Processes a single integration subscription
 */
async function processIntegrationSubscription(
  integration: {
    provider: string;
    apiKey: string | null;
    config: unknown;
  },
  email: string,
  fields: Record<string, unknown>
): Promise<{ success: boolean; error?: string } | null> {
  try {
    if (!integration.apiKey && integration.provider !== "webhook") {
      return { success: false, error: "API key not configured" };
    }

    return await subscribeToProvider(integration, email, fields);
  } catch (error) {
    console.error(`Error subscribing to ${integration.provider}:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Processes all integrations and collects results
 */
async function processAllIntegrations(
  integrations: Array<{
    provider: string;
    apiKey: string | null;
    config: unknown;
  }>,
  email: string,
  fields: Record<string, unknown>
): Promise<{ errors: string[]; successCount: number }> {
  const errors: string[] = [];
  let successCount = 0;

  for (const integration of integrations) {
    const result = await processIntegrationSubscription(
      integration,
      email,
      fields
    );

    if (!result) {
      continue;
    }

    if (result.success) {
      successCount += 1;
    } else {
      errors.push(
        `${integration.provider}: ${result.error || "Unknown error"}`
      );
    }
  }

  return { errors, successCount };
}

/**
 * Subscribe to newsletter using all enabled newsletter integrations
 * @param data - Subscription data including email and additional fields
 */
export async function subscribeToNewsletter(
  data: Record<string, unknown>
): Promise<ActionResult<void>> {
  try {
    const { email, ...fields } = data;

    // Validate email
    const emailValidation = validateEmail(email);
    if (!emailValidation.success) {
      return emailValidation;
    }

    const validEmail = emailValidation.data;

    // Get all enabled newsletter integrations
    const integrations = await prisma.integration.findMany({
      where: {
        provider: {
          in: NEWSLETTER_PROVIDERS,
        },
        enabled: true,
      },
    });

    if (integrations.length === 0) {
      return {
        success: false,
        error:
          "No newsletter integrations are configured. Please contact the site administrator.",
      };
    }

    // Process all integrations
    const { errors, successCount } = await processAllIntegrations(
      integrations,
      validEmail,
      fields
    );

    // If at least one subscription succeeded, consider it a success
    if (successCount > 0) {
      if (errors.length > 0) {
        console.warn("Some newsletter subscriptions failed:", errors);
      }
      return { success: true, data: undefined };
    }

    // All subscriptions failed
    return {
      success: false,
      error:
        errors.length > 0
          ? errors.join("; ")
          : "Failed to subscribe to newsletter",
    };
  } catch (error) {
    console.error("Error subscribing to newsletter:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to subscribe to newsletter",
    };
  }
}
