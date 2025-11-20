"use client";

import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Loader,
  Plus,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import type { Integration } from "@/actions/integrations";
import { updateIntegration } from "@/actions/integrations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type SubscriptionField = {
  name: string;
  label: string;
  type: "text" | "email" | "tel";
  required: boolean;
};

type IntegrationItemProps = {
  integration: Integration | null;
  provider:
    | "ga4"
    | "plausible"
    | "posthog"
    | "convertkit"
    | "mailchimp"
    | "resend"
    | "webhook";
  title: string;
  description: string;
  apiKeyLabel?: string;
  apiKeyPlaceholder?: string;
  apiKeyHelper?: string;
  additionalFields?: React.ReactNode;
};

const isNewsletterProvider = (p: string): boolean =>
  ["convertkit", "mailchimp", "resend", "webhook"].includes(p);

/**
 * Build provider-specific config object
 */
function buildProviderConfig(
  provider: IntegrationItemProps["provider"],
  state: {
    domain: string;
    formId: string;
    tag: string;
    listId: string;
    serverPrefix: string;
    audienceId: string;
    webhookUrl: string;
    subscriptionFields: SubscriptionField[];
  }
): Record<string, unknown> {
  const baseConfig: Record<string, unknown> = {};

  switch (provider) {
    case "plausible":
      if (state.domain) {
        baseConfig.domain = state.domain;
      }
      break;

    case "convertkit":
      if (state.formId) {
        baseConfig.formId = state.formId;
      }
      if (state.tag) {
        baseConfig.tag = state.tag;
      }
      break;

    case "mailchimp":
      baseConfig.listId = state.listId || undefined;
      baseConfig.serverPrefix = state.serverPrefix || "us1";
      break;

    case "resend":
      if (state.audienceId) {
        baseConfig.audienceId = state.audienceId;
      }
      break;

    case "webhook":
      baseConfig.webhookUrl = state.webhookUrl || undefined;
      break;

    default:
      break;
  }

  // Add subscription fields for newsletter providers
  if (isNewsletterProvider(provider) && state.subscriptionFields.length > 0) {
    baseConfig.subscriptionFields = state.subscriptionFields;
  }

  return baseConfig;
}

/**
 * API Key input field component
 */
function ApiKeyField({
  provider,
  apiKey,
  showApiKey,
  isSubmitting,
  apiKeyLabel,
  apiKeyPlaceholder,
  apiKeyHelper,
  onApiKeyChange,
  onToggleVisibility,
}: {
  provider: IntegrationItemProps["provider"];
  apiKey: string;
  showApiKey: boolean;
  isSubmitting: boolean;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  apiKeyHelper?: string;
  onApiKeyChange: (value: string) => void;
  onToggleVisibility: () => void;
}) {
  if (provider === "plausible") {
    return null;
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`${provider}-api-key`}>{apiKeyLabel}</Label>
      <div className="relative">
        <Input
          disabled={isSubmitting}
          id={`${provider}-api-key`}
          onChange={(e) => onApiKeyChange(e.target.value)}
          placeholder={apiKeyPlaceholder}
          type={showApiKey ? "text" : "password"}
          value={apiKey}
        />
        <Button
          className="-translate-y-1/2 absolute top-1/2 right-2"
          onClick={(e) => {
            e.preventDefault();
            onToggleVisibility();
          }}
          size="icon-sm"
          type="button"
          variant="ghost"
        >
          {showApiKey ? (
            <EyeOff className="h-4 w-4" />
          ) : (
            <Eye className="h-4 w-4" />
          )}
        </Button>
      </div>
      {apiKeyHelper && (
        <p className="text-muted-foreground text-xs">{apiKeyHelper}</p>
      )}
    </div>
  );
}

/**
 * Provider-specific fields component
 */
function ProviderFields({
  provider,
  isSubmitting,
  domain,
  formId,
  tag,
  listId,
  serverPrefix,
  audienceId,
  webhookUrl,
  onDomainChange,
  onFormIdChange,
  onTagChange,
  onListIdChange,
  onServerPrefixChange,
  onAudienceIdChange,
  onWebhookUrlChange,
}: {
  provider: IntegrationItemProps["provider"];
  isSubmitting: boolean;
  domain: string;
  formId: string;
  tag: string;
  listId: string;
  serverPrefix: string;
  audienceId: string;
  webhookUrl: string;
  onDomainChange: (value: string) => void;
  onFormIdChange: (value: string) => void;
  onTagChange: (value: string) => void;
  onListIdChange: (value: string) => void;
  onServerPrefixChange: (value: string) => void;
  onAudienceIdChange: (value: string) => void;
  onWebhookUrlChange: (value: string) => void;
}) {
  if (provider === "plausible") {
    return (
      <div className="space-y-2">
        <Label htmlFor={`${provider}-domain`}>Domain</Label>
        <Input
          disabled={isSubmitting}
          id={`${provider}-domain`}
          onChange={(e) => onDomainChange(e.target.value)}
          placeholder="yourdomain.com"
          type="text"
          value={domain}
        />
        <p className="text-muted-foreground text-xs">
          Your website domain (without protocol)
        </p>
      </div>
    );
  }

  if (provider === "convertkit") {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-form-id`}>Form ID (optional)</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-form-id`}
            onChange={(e) => onFormIdChange(e.target.value)}
            placeholder="1234567"
            type="text"
            value={formId}
          />
          <p className="text-muted-foreground text-xs">
            Your ConvertKit form ID (leave empty to use API key only)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-tag`}>Tag (optional)</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-tag`}
            onChange={(e) => onTagChange(e.target.value)}
            placeholder="newsletter"
            type="text"
            value={tag}
          />
          <p className="text-muted-foreground text-xs">
            Tag to apply to new subscribers
          </p>
        </div>
      </>
    );
  }

  if (provider === "mailchimp") {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-list-id`}>List ID *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-list-id`}
            onChange={(e) => onListIdChange(e.target.value)}
            placeholder="abc123def456"
            required
            type="text"
            value={listId}
          />
          <p className="text-muted-foreground text-xs">
            Your Mailchimp audience/list ID (required)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-server-prefix`}>Server Prefix</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-server-prefix`}
            onChange={(e) => onServerPrefixChange(e.target.value)}
            placeholder="us1"
            type="text"
            value={serverPrefix}
          />
          <p className="text-muted-foreground text-xs">
            Mailchimp server prefix (e.g., us1, us2, eu1)
          </p>
        </div>
      </>
    );
  }

  if (provider === "resend") {
    return (
      <div className="space-y-2">
        <Label htmlFor={`${provider}-audience-id`}>
          Audience ID (optional)
        </Label>
        <Input
          disabled={isSubmitting}
          id={`${provider}-audience-id`}
          onChange={(e) => onAudienceIdChange(e.target.value)}
          placeholder="abc123def456"
          type="text"
          value={audienceId}
        />
        <p className="text-muted-foreground text-xs">
          Resend audience ID (leave empty for default)
        </p>
      </div>
    );
  }

  if (provider === "webhook") {
    return (
      <div className="space-y-2">
        <Label htmlFor={`${provider}-webhook-url`}>Webhook URL *</Label>
        <Input
          disabled={isSubmitting}
          id={`${provider}-webhook-url`}
          onChange={(e) => onWebhookUrlChange(e.target.value)}
          placeholder="https://example.com/webhook"
          required
          type="url"
          value={webhookUrl}
        />
        <p className="text-muted-foreground text-xs">
          URL to POST subscription data to
        </p>
      </div>
    );
  }

  return null;
}

/**
 * Subscription fields configuration component
 */
function SubscriptionFieldsConfig({
  provider,
  isSubmitting,
  subscriptionFields,
  onAddField,
  onRemoveField,
  onFieldChange,
}: {
  provider: IntegrationItemProps["provider"];
  isSubmitting: boolean;
  subscriptionFields: SubscriptionField[];
  onAddField: () => void;
  onRemoveField: (index: number) => void;
  onFieldChange: (index: number, field: Partial<SubscriptionField>) => void;
}) {
  if (!isNewsletterProvider(provider)) {
    return null;
  }

  return (
    <div className="space-y-3 border-border border-t pt-4">
      <div className="flex items-center justify-between">
        <Label className="font-semibold text-base">
          Subscription Form Fields
        </Label>
        <Button
          onClick={(e) => {
            e.preventDefault();
            onAddField();
          }}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus className="mr-1 h-3 w-3" />
          Add Field
        </Button>
      </div>
      <p className="text-muted-foreground text-xs">
        Configure which fields appear on the newsletter signup form. Email is
        always included.
      </p>

      {subscriptionFields.length === 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Checkbox checked disabled id="email-field" />
            <Label className="cursor-default font-normal" htmlFor="email-field">
              Email (always required)
            </Label>
          </div>
        </div>
      )}

      {subscriptionFields.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Checkbox checked disabled id="email-field" />
            <Label className="cursor-default font-normal" htmlFor="email-field">
              Email (always required)
            </Label>
          </div>
          {subscriptionFields.map((field) => {
            const fieldIdx = subscriptionFields.findIndex(
              (f) => f.name === field.name
            );
            return (
              <div
                className="flex gap-2 rounded-md border border-border bg-muted/30 p-2"
                key={field.name}
              >
                <div className="flex-1 space-y-2">
                  <Input
                    disabled={isSubmitting}
                    onChange={(e) => {
                      if (fieldIdx >= 0) {
                        onFieldChange(fieldIdx, { name: e.target.value });
                      }
                    }}
                    placeholder="Field name (e.g., firstName)"
                    value={field.name}
                  />
                  <Input
                    disabled={isSubmitting}
                    onChange={(e) => {
                      if (fieldIdx >= 0) {
                        onFieldChange(fieldIdx, { label: e.target.value });
                      }
                    }}
                    placeholder="Field label (e.g., First Name)"
                    value={field.label}
                  />
                  <div className="flex items-center gap-2">
                    <select
                      className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                      disabled={isSubmitting}
                      onChange={(e) => {
                        if (fieldIdx >= 0) {
                          onFieldChange(fieldIdx, {
                            type: e.target.value as "text" | "email" | "tel",
                          });
                        }
                      }}
                      value={field.type}
                    >
                      <option value="text">Text</option>
                      <option value="email">Email</option>
                      <option value="tel">Phone</option>
                    </select>
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={field.required}
                        disabled={isSubmitting}
                        id={`${provider}-field-${field.name}-required`}
                        onCheckedChange={(checked) => {
                          if (fieldIdx >= 0) {
                            onFieldChange(fieldIdx, { required: !!checked });
                          }
                        }}
                      />
                      <Label
                        className="cursor-pointer text-xs"
                        htmlFor={`${provider}-field-${field.name}-required`}
                      >
                        Required
                      </Label>
                    </div>
                  </div>
                </div>
                <Button
                  onClick={(e) => {
                    e.preventDefault();
                    if (fieldIdx >= 0) {
                      onRemoveField(fieldIdx);
                    }
                  }}
                  size="icon-sm"
                  type="button"
                  variant="ghost"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function IntegrationItem({
  integration,
  provider,
  title,
  description,
  apiKeyLabel = "API Key",
  apiKeyPlaceholder = "Enter your API key",
  apiKeyHelper,
  additionalFields,
}: IntegrationItemProps) {
  // Using simple state instead of Collapsible to avoid infinite loop
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  // Initialize state with lazy initializers (no useEffect to avoid loops)
  const [apiKey, setApiKey] = useState(() => integration?.apiKey || "");
  const [enabled, setEnabled] = useState(() => integration?.enabled ?? false);
  const [domain, setDomain] = useState(() => {
    if (integration?.config && provider === "plausible") {
      return (
        ((integration.config as Record<string, unknown>).domain as string) || ""
      );
    }
    return "";
  });

  // Newsletter provider specific state
  const [formId, setFormId] = useState(() => {
    if (integration?.config && provider === "convertkit") {
      return (
        ((integration.config as Record<string, unknown>).formId as string) || ""
      );
    }
    return "";
  });
  const [tag, setTag] = useState(() => {
    if (integration?.config && provider === "convertkit") {
      return (
        ((integration.config as Record<string, unknown>).tag as string) || ""
      );
    }
    return "";
  });
  const [listId, setListId] = useState(() => {
    if (integration?.config && provider === "mailchimp") {
      return (
        ((integration.config as Record<string, unknown>).listId as string) || ""
      );
    }
    return "";
  });
  const [serverPrefix, setServerPrefix] = useState(() => {
    if (integration?.config && provider === "mailchimp") {
      return (
        ((integration.config as Record<string, unknown>)
          .serverPrefix as string) || "us1"
      );
    }
    return "us1";
  });
  const [audienceId, setAudienceId] = useState(() => {
    if (integration?.config && provider === "resend") {
      return (
        ((integration.config as Record<string, unknown>)
          .audienceId as string) || ""
      );
    }
    return "";
  });
  const [webhookUrl, setWebhookUrl] = useState(() => {
    if (integration?.config && provider === "webhook") {
      return (
        ((integration.config as Record<string, unknown>)
          .webhookUrl as string) || ""
      );
    }
    return "";
  });

  // Subscription fields configuration
  const [subscriptionFields, setSubscriptionFields] = useState<
    SubscriptionField[]
  >(() => {
    if (integration?.config && isNewsletterProvider(provider)) {
      return (
        ((integration.config as Record<string, unknown>)
          .subscriptionFields as SubscriptionField[]) || []
      );
    }
    return [];
  });

  function handleAddField() {
    setSubscriptionFields([
      ...subscriptionFields,
      {
        name: `field_${subscriptionFields.length + 1}`,
        label: "Field Label",
        type: "text",
        required: false,
      },
    ]);
  }

  function handleRemoveField(index: number) {
    setSubscriptionFields(subscriptionFields.filter((_, i) => i !== index));
  }

  function handleFieldChange(index: number, field: Partial<SubscriptionField>) {
    const updated = [...subscriptionFields];
    updated[index] = { ...updated[index], ...field };
    setSubscriptionFields(updated);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const newConfig = buildProviderConfig(provider, {
        domain,
        formId,
        tag,
        listId,
        serverPrefix,
        audienceId,
        webhookUrl,
        subscriptionFields,
      });

      // Preserve existing config for other fields
      const existingConfig =
        (integration?.config as Record<string, unknown>) || {};
      const mergedConfig = { ...existingConfig, ...newConfig };

      const result = await updateIntegration({
        provider,
        apiKey: apiKey.trim() || undefined,
        enabled,
        config: Object.keys(mergedConfig).length > 0 ? mergedConfig : undefined,
      });

      if (result.success) {
        toast.success(`${title} integration updated successfully`);
        setIsOpen(false);
      } else {
        toast.error(result.error ?? "Failed to update integration");
      }
    } catch (error) {
      console.error("Error updating integration:", error);
      toast.error("An error occurred while updating the integration");
    } finally {
      setIsSubmitting(false);
    }
  }

  const isEnabled = enabled;

  return (
    <div className="group rounded-lg border border-border bg-card text-card-foreground transition-all hover:border-primary/20 hover:shadow-sm">
      <button
        className="w-full text-left"
        onClick={() => setIsOpen(!isOpen)}
        type="button"
      >
        <div className="flex w-full items-center justify-between p-5">
          <div className="flex flex-1 items-center gap-4">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-lg transition-colors",
                isEnabled
                  ? "bg-primary/10 ring-1 ring-primary/20"
                  : "bg-muted/50"
              )}
            >
              {isEnabled ? (
                <CheckCircle2 className="h-6 w-6 text-primary" />
              ) : (
                <div className="h-3 w-3 rounded-full bg-muted-foreground/40" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-3">
                <h3 className="font-semibold text-foreground text-lg">
                  {title}
                </h3>
                <Badge
                  className={cn(
                    "font-medium text-xs",
                    isEnabled
                      ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                      : "bg-muted text-muted-foreground"
                  )}
                  variant="secondary"
                >
                  {isEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="mt-1.5 text-muted-foreground text-sm leading-relaxed">
                {description}
              </p>
            </div>
          </div>
          <ChevronDown
            className={cn(
              "h-5 w-5 shrink-0 text-muted-foreground transition-all duration-200",
              isOpen && "rotate-180 text-foreground"
            )}
          />
        </div>
      </button>

      {isOpen && (
        <div className="border-border border-t bg-muted/30 px-5 py-6">
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="flex items-center gap-3 rounded-lg border border-border bg-background p-4">
              <Checkbox
                checked={enabled}
                id={`${provider}-enabled`}
                onCheckedChange={(checked) => setEnabled(!!checked)}
              />
              <Label
                className="cursor-pointer font-medium text-sm"
                htmlFor={`${provider}-enabled`}
              >
                Enable {title}
              </Label>
            </div>

            <ApiKeyField
              apiKey={apiKey}
              apiKeyHelper={apiKeyHelper}
              apiKeyLabel={apiKeyLabel}
              apiKeyPlaceholder={apiKeyPlaceholder}
              isSubmitting={isSubmitting}
              onApiKeyChange={setApiKey}
              onToggleVisibility={() => setShowApiKey(!showApiKey)}
              provider={provider}
              showApiKey={showApiKey}
            />

            <ProviderFields
              audienceId={audienceId}
              domain={domain}
              formId={formId}
              isSubmitting={isSubmitting}
              listId={listId}
              onAudienceIdChange={setAudienceId}
              onDomainChange={setDomain}
              onFormIdChange={setFormId}
              onListIdChange={setListId}
              onServerPrefixChange={setServerPrefix}
              onTagChange={setTag}
              onWebhookUrlChange={setWebhookUrl}
              provider={provider}
              serverPrefix={serverPrefix}
              tag={tag}
              webhookUrl={webhookUrl}
            />

            <SubscriptionFieldsConfig
              isSubmitting={isSubmitting}
              onAddField={handleAddField}
              onFieldChange={handleFieldChange}
              onRemoveField={handleRemoveField}
              provider={provider}
              subscriptionFields={subscriptionFields}
            />

            {additionalFields}

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button
                className="min-w-[120px]"
                disabled={isSubmitting}
                type="submit"
                variant="default"
              >
                {isSubmitting && (
                  <Loader className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Settings
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
