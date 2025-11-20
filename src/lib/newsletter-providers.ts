/**
 * Newsletter provider API client functions
 * Handles subscription requests for different newsletter service providers
 */

type SubscriptionFields = Record<string, unknown>;

type ConvertKitOptions = {
  formId?: string;
  tag?: string;
};

/**
 * Maps common field names to ConvertKit format
 */
function mapConvertKitFields(fields: SubscriptionFields): {
  first_name?: string;
  last_name?: string;
  customFields: Record<string, unknown>;
} {
  const result: {
    first_name?: string;
    last_name?: string;
    customFields: Record<string, unknown>;
  } = {
    customFields: {},
  };

  if (fields.firstName || fields.first_name) {
    result.first_name = String(fields.firstName || fields.first_name);
  }
  if (fields.lastName || fields.last_name) {
    result.last_name = String(fields.lastName || fields.last_name);
  }

  // Add any other custom fields
  const excludedKeys = [
    "email",
    "firstName",
    "first_name",
    "lastName",
    "last_name",
  ];
  for (const [key, value] of Object.entries(fields)) {
    if (!excludedKeys.includes(key.toLowerCase())) {
      result.customFields[key] = value;
    }
  }

  return result;
}

/**
 * Builds ConvertKit payload
 */
function buildConvertKitPayload(
  apiKey: string,
  email: string,
  fields: SubscriptionFields,
  options: ConvertKitOptions
): {
  api_key: string;
  email: string;
  first_name?: string;
  last_name?: string;
  fields?: Record<string, unknown>;
  tags?: string[];
} {
  const { tag } = options;
  const { first_name, last_name, customFields } = mapConvertKitFields(fields);

  const payload: {
    api_key: string;
    email: string;
    first_name?: string;
    last_name?: string;
    fields?: Record<string, unknown>;
    tags?: string[];
  } = {
    api_key: apiKey,
    email,
  };

  if (first_name) {
    payload.first_name = first_name;
  }
  if (last_name) {
    payload.last_name = last_name;
  }
  if (Object.keys(customFields).length > 0) {
    payload.fields = customFields;
  }
  if (tag) {
    payload.tags = [tag];
  }

  return payload;
}

/**
 * Subscribe to ConvertKit newsletter
 * @param apiKey - ConvertKit API key
 * @param email - Subscriber email address
 * @param fields - Additional fields (firstName, lastName, etc.)
 * @param options - Optional ConvertKit options (formId, tag)
 */
export async function convertkitSubscribe(
  apiKey: string,
  email: string,
  fields: SubscriptionFields = {},
  options: ConvertKitOptions = {}
): Promise<{ success: boolean; error?: string }> {
  const { formId } = options;
  try {
    const payload = buildConvertKitPayload(apiKey, email, fields, options);

    const endpoint = formId
      ? `https://api.convertkit.com/v3/forms/${formId}/subscribe`
      : "https://api.convertkit.com/v3/subscribe";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error:
          errorData.message || `ConvertKit API error: ${response.statusText}`,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("ConvertKit subscription error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to subscribe to ConvertKit",
    };
  }
}

type MailchimpConfig = {
  apiKey: string;
  serverPrefix: string;
  listId: string;
};

/**
 * Maps common field names to Mailchimp merge fields
 */
function mapMailchimpFields(
  fields: SubscriptionFields
): Record<string, string> {
  const mergeFields: Record<string, string> = {};

  if (fields.firstName || fields.first_name) {
    mergeFields.FNAME = String(fields.firstName || fields.first_name);
  }
  if (fields.lastName || fields.last_name) {
    mergeFields.LNAME = String(fields.lastName || fields.last_name);
  }
  if (fields.phone) {
    mergeFields.PHONE = String(fields.phone);
  }

  // Add any other custom fields
  const excludedKeys = [
    "email",
    "firstName",
    "first_name",
    "lastName",
    "last_name",
    "phone",
  ];
  for (const [key, value] of Object.entries(fields)) {
    if (!excludedKeys.includes(key.toLowerCase())) {
      mergeFields[key.toUpperCase()] = String(value);
    }
  }

  return mergeFields;
}

/**
 * Subscribe to Mailchimp newsletter
 * @param config - Mailchimp configuration (apiKey, serverPrefix, listId)
 * @param email - Subscriber email address
 * @param fields - Additional fields (firstName, lastName, etc.)
 */
export async function mailchimpSubscribe(
  config: MailchimpConfig,
  email: string,
  fields: SubscriptionFields = {}
): Promise<{ success: boolean; error?: string }> {
  const { apiKey, serverPrefix, listId } = config;
  try {
    const mergeFields = mapMailchimpFields(fields);

    const payload = {
      email_address: email,
      status: "subscribed",
      merge_fields:
        Object.keys(mergeFields).length > 0 ? mergeFields : undefined,
    };

    // Mailchimp uses Basic Auth with API key as username and any string as password
    // Also supports Bearer auth for newer API keys, but Basic Auth is more compatible
    const authHeader = `Basic ${Buffer.from(`${apiKey}:`).toString("base64")}`;

    const response = await fetch(
      `https://${serverPrefix}.api.mailchimp.com/3.0/lists/${listId}/members`,
      {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      // Mailchimp returns 400 if user already exists - this is usually fine
      if (response.status === 400 && errorData.title === "Member Exists") {
        return { success: true };
      }
      return {
        success: false,
        error:
          errorData.detail || `Mailchimp API error: ${response.statusText}`,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Mailchimp subscription error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to subscribe to Mailchimp",
    };
  }
}

/**
 * Subscribe to Resend newsletter (Contacts/Audiences)
 * @param apiKey - Resend API key
 * @param email - Subscriber email address
 * @param fields - Additional fields (firstName, lastName, etc.)
 * @param audienceId - Optional Resend audience ID
 */
export async function resendSubscribe(
  apiKey: string,
  email: string,
  fields: SubscriptionFields = {},
  audienceId?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const payload: {
      email: string;
      unsubscribed?: boolean;
      audience_id?: string;
      first_name?: string;
      last_name?: string;
      [key: string]: unknown;
    } = {
      email,
      unsubscribed: false,
    };

    if (audienceId) {
      payload.audience_id = audienceId;
    }

    // Map common field names
    if (fields.firstName || fields.first_name) {
      payload.first_name = String(fields.firstName || fields.first_name);
    }
    if (fields.lastName || fields.last_name) {
      payload.last_name = String(fields.lastName || fields.last_name);
    }

    // Add any other custom fields
    for (const [key, value] of Object.entries(fields)) {
      if (
        ![
          "email",
          "firstName",
          "first_name",
          "lastName",
          "last_name",
          "audienceId",
          "audience_id",
        ].includes(key.toLowerCase())
      ) {
        payload[key] = value;
      }
    }

    const response = await fetch("https://api.resend.com/contacts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return {
        success: false,
        error: errorData.message || `Resend API error: ${response.statusText}`,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Resend subscription error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to subscribe to Resend",
    };
  }
}

/**
 * Subscribe via generic webhook
 * @param webhookUrl - Webhook URL to POST to
 * @param data - All subscription data including email and additional fields
 */
export async function webhookSubscribe(
  webhookUrl: string,
  data: SubscriptionFields
): Promise<{ success: boolean; error?: string }> {
  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
    });

    // Consider 2xx status codes as success
    if (!response.ok && response.status < 200 && response.status >= 300) {
      const errorText = await response.text().catch(() => "");
      return {
        success: false,
        error: `Webhook returned error: ${response.statusText} - ${errorText}`,
      };
    }

    return { success: true };
  } catch (error) {
    console.error("Webhook subscription error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to call webhook",
    };
  }
}
