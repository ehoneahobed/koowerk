"use client";

import { Eye, EyeOff, Loader, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { type Integration, updateIntegration } from "@/actions/integrations";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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

type IntegrationCardProps = {
  integration: Integration | null;
  provider:
    | "ga4"
    | "plausible"
    | "posthog"
    | "convertkit"
    | "mailchimp"
    | "resend"
    | "webhook"
    | "uploadthing"
    | "uploadcare"
    | "imagekit"
    | "cloudinary";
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
 * Gets provider-specific initial state values
 * Complexity is expected due to multiple provider configurations
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Multiple provider configurations require this complexity
function getProviderInitialState(
  provider: IntegrationCardProps["provider"],
  integrationConfig: Record<string, unknown>
) {
  if (provider === "plausible") {
    return { domain: (integrationConfig.domain as string) || "" };
  }
  if (provider === "convertkit") {
    return {
      formId: (integrationConfig.formId as string) || "",
      tag: (integrationConfig.tag as string) || "",
    };
  }
  if (provider === "mailchimp") {
    return {
      listId: (integrationConfig.listId as string) || "",
      serverPrefix: (integrationConfig.serverPrefix as string) || "us1",
    };
  }
  if (provider === "resend") {
    return { audienceId: (integrationConfig.audienceId as string) || "" };
  }
  if (provider === "webhook") {
    return { webhookUrl: (integrationConfig.webhookUrl as string) || "" };
  }
  if (provider === "uploadthing") {
    return { endpoint: (integrationConfig.endpoint as string) || "" };
  }
  if (provider === "uploadcare") {
    return {
      publicKey: (integrationConfig.publicKey as string) || "",
      secretKey: (integrationConfig.secretKey as string) || "",
    };
  }
  if (provider === "imagekit") {
    return {
      publicKey: (integrationConfig.publicKey as string) || "",
      privateKey: (integrationConfig.privateKey as string) || "",
      urlEndpoint: (integrationConfig.urlEndpoint as string) || "",
    };
  }
  if (provider === "cloudinary") {
    return {
      cloudName: (integrationConfig.cloudName as string) || "",
      apiSecret: (integrationConfig.apiSecret as string) || "",
    };
  }
  return {};
}

/**
 * Custom hook to manage integration form state
 * Complexity is expected due to multiple provider configurations
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Multiple provider configurations require this complexity
function useIntegrationState(
  integration: Integration | null,
  provider: IntegrationCardProps["provider"]
) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [apiKey, setApiKey] = useState(integration?.apiKey || "");
  const [enabled, setEnabled] = useState(integration?.enabled ?? false);
  const integrationConfig =
    (integration?.config as Record<string, unknown>) || {};

  const providerState = getProviderInitialState(provider, integrationConfig);
  const [domain, setDomain] = useState(
    "domain" in providerState ? (providerState.domain as string) : ""
  );
  const [formId, setFormId] = useState(
    "formId" in providerState ? (providerState.formId as string) : ""
  );
  const [tag, setTag] = useState(
    "tag" in providerState ? (providerState.tag as string) : ""
  );
  const [listId, setListId] = useState(
    "listId" in providerState ? (providerState.listId as string) : ""
  );
  const [serverPrefix, setServerPrefix] = useState(
    "serverPrefix" in providerState
      ? (providerState.serverPrefix as string)
      : "us1"
  );
  const [audienceId, setAudienceId] = useState(
    "audienceId" in providerState ? (providerState.audienceId as string) : ""
  );
  const [webhookUrl, setWebhookUrl] = useState(
    "webhookUrl" in providerState ? (providerState.webhookUrl as string) : ""
  );
  const [endpoint, setEndpoint] = useState(
    "endpoint" in providerState ? (providerState.endpoint as string) : ""
  );
  const [publicKey, setPublicKey] = useState(
    "publicKey" in providerState ? (providerState.publicKey as string) : ""
  );
  const [secretKey, setSecretKey] = useState(
    "secretKey" in providerState ? (providerState.secretKey as string) : ""
  );
  const [privateKey, setPrivateKey] = useState(
    "privateKey" in providerState ? (providerState.privateKey as string) : ""
  );
  const [urlEndpoint, setUrlEndpoint] = useState(
    "urlEndpoint" in providerState ? (providerState.urlEndpoint as string) : ""
  );
  const [cloudName, setCloudName] = useState(
    "cloudName" in providerState ? (providerState.cloudName as string) : ""
  );
  const [apiSecret, setApiSecret] = useState(
    "apiSecret" in providerState ? (providerState.apiSecret as string) : ""
  );

  const initialFields: SubscriptionField[] =
    (integrationConfig.subscriptionFields as SubscriptionField[]) || [];
  const [subscriptionFields, setSubscriptionFields] =
    useState<SubscriptionField[]>(initialFields);

  return {
    isSubmitting,
    setIsSubmitting,
    showApiKey,
    setShowApiKey,
    apiKey,
    setApiKey,
    enabled,
    setEnabled,
    domain,
    setDomain,
    formId,
    setFormId,
    tag,
    setTag,
    listId,
    setListId,
    serverPrefix,
    setServerPrefix,
    audienceId,
    setAudienceId,
    webhookUrl,
    setWebhookUrl,
    subscriptionFields,
    setSubscriptionFields,
    endpoint,
    setEndpoint,
    publicKey,
    setPublicKey,
    secretKey,
    setSecretKey,
    privateKey,
    setPrivateKey,
    urlEndpoint,
    setUrlEndpoint,
    cloudName,
    setCloudName,
    apiSecret,
    setApiSecret,
  };
}

/**
 * Renders API key input field with show/hide toggle
 */
function ApiKeyField({
  provider,
  apiKeyLabel,
  apiKeyPlaceholder,
  apiKeyHelper,
  apiKey,
  setApiKey,
  showApiKey,
  setShowApiKey,
  isSubmitting,
}: {
  provider: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  apiKeyHelper?: string;
  apiKey: string;
  setApiKey: (value: string) => void;
  showApiKey: boolean;
  setShowApiKey: (value: boolean) => void;
  isSubmitting: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={`${provider}-api-key`}>{apiKeyLabel}</Label>
      <div className="relative">
        <Input
          disabled={isSubmitting}
          id={`${provider}-api-key`}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={apiKeyPlaceholder}
          type={showApiKey ? "text" : "password"}
          value={apiKey}
        />
        <Button
          className="-translate-y-1/2 absolute top-1/2 right-2"
          onClick={(e) => {
            e.preventDefault();
            setShowApiKey(!showApiKey);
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
 * Renders a single subscription field configuration item
 */
function SubscriptionFieldItem({
  provider,
  field,
  index,
  isSubmitting,
  onFieldChange,
  onRemove,
}: {
  provider: string;
  field: SubscriptionField;
  index: number;
  isSubmitting: boolean;
  onFieldChange: (index: number, field: Partial<SubscriptionField>) => void;
  onRemove: (index: number) => void;
}) {
  return (
    <div className="flex gap-2 rounded-md border p-2">
      <div className="flex-1 space-y-2">
        <Input
          disabled={isSubmitting}
          onChange={(e) => {
            onFieldChange(index, { name: e.target.value });
          }}
          placeholder="Field name (e.g., firstName)"
          value={field.name}
        />
        <Input
          disabled={isSubmitting}
          onChange={(e) => {
            onFieldChange(index, { label: e.target.value });
          }}
          placeholder="Field label (e.g., First Name)"
          value={field.label}
        />
        <div className="flex items-center gap-2">
          <select
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
            disabled={isSubmitting}
            onChange={(e) => {
              onFieldChange(index, {
                type: e.target.value as "text" | "email" | "tel",
              });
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
                onFieldChange(index, { required: !!checked });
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
          onRemove(index);
        }}
        size="icon-sm"
        type="button"
        variant="ghost"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * Renders subscription fields configuration section
 */
function SubscriptionFieldsConfig({
  provider,
  subscriptionFields,
  isSubmitting,
  onAddField,
  onRemoveField,
  onFieldChange,
}: {
  provider: string;
  subscriptionFields: SubscriptionField[];
  isSubmitting: boolean;
  onAddField: () => void;
  onRemoveField: (index: number) => void;
  onFieldChange: (index: number, field: Partial<SubscriptionField>) => void;
}) {
  return (
    <div className="space-y-3 border-t pt-4">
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
          {subscriptionFields.map((field, index) => (
            <SubscriptionFieldItem
              field={field}
              index={index}
              isSubmitting={isSubmitting}
              key={field.name}
              onFieldChange={onFieldChange}
              onRemove={onRemoveField}
              provider={provider}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Renders provider-specific configuration fields
 * Complexity is expected due to multiple provider configurations
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Multiple provider configurations require this complexity
function ProviderSpecificFields({
  provider,
  isSubmitting,
  domain,
  setDomain,
  formId,
  setFormId,
  tag,
  setTag,
  listId,
  setListId,
  serverPrefix,
  setServerPrefix,
  audienceId,
  setAudienceId,
  webhookUrl,
  setWebhookUrl,
  endpoint,
  setEndpoint,
  publicKey,
  setPublicKey,
  secretKey,
  setSecretKey,
  privateKey,
  setPrivateKey,
  urlEndpoint,
  setUrlEndpoint,
  cloudName,
  setCloudName,
  apiSecret,
  setApiSecret,
}: {
  provider: IntegrationCardProps["provider"];
  isSubmitting: boolean;
  domain: string;
  setDomain: (value: string) => void;
  formId: string;
  setFormId: (value: string) => void;
  tag: string;
  setTag: (value: string) => void;
  listId: string;
  setListId: (value: string) => void;
  serverPrefix: string;
  setServerPrefix: (value: string) => void;
  audienceId: string;
  setAudienceId: (value: string) => void;
  webhookUrl: string;
  setWebhookUrl: (value: string) => void;
  endpoint?: string;
  setEndpoint?: (value: string) => void;
  publicKey?: string;
  setPublicKey?: (value: string) => void;
  secretKey?: string;
  setSecretKey?: (value: string) => void;
  privateKey?: string;
  setPrivateKey?: (value: string) => void;
  urlEndpoint?: string;
  setUrlEndpoint?: (value: string) => void;
  cloudName?: string;
  setCloudName?: (value: string) => void;
  apiSecret?: string;
  setApiSecret?: (value: string) => void;
}) {
  if (provider === "plausible") {
    return (
      <div className="space-y-2">
        <Label htmlFor={`${provider}-domain`}>Domain</Label>
        <Input
          disabled={isSubmitting}
          id={`${provider}-domain`}
          onChange={(e) => setDomain(e.target.value)}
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
            onChange={(e) => setFormId(e.target.value)}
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
            onChange={(e) => setTag(e.target.value)}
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
            onChange={(e) => setListId(e.target.value)}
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
            onChange={(e) => setServerPrefix(e.target.value)}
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
          onChange={(e) => setAudienceId(e.target.value)}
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
          onChange={(e) => setWebhookUrl(e.target.value)}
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

  if (provider === "uploadthing") {
    return (
      <div className="space-y-2">
        <Label htmlFor={`${provider}-endpoint`}>Endpoint (optional)</Label>
        <Input
          disabled={isSubmitting}
          id={`${provider}-endpoint`}
          onChange={(e) => setEndpoint?.(e.target.value)}
          placeholder="imageUploader"
          type="text"
          value={endpoint || ""}
        />
        <p className="text-muted-foreground text-xs">
          Your UploadThing endpoint name (optional)
        </p>
      </div>
    );
  }

  if (provider === "uploadcare") {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-public-key`}>Public Key *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-public-key`}
            onChange={(e) => setPublicKey?.(e.target.value)}
            placeholder="demopublickey"
            required
            type="text"
            value={publicKey || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your Uploadcare public key (required)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-secret-key`}>Secret Key *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-secret-key`}
            onChange={(e) => setSecretKey?.(e.target.value)}
            placeholder="demosecretkey"
            required
            type="password"
            value={secretKey || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your Uploadcare secret key (required)
          </p>
        </div>
      </>
    );
  }

  if (provider === "imagekit") {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-public-key`}>Public Key *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-public-key`}
            onChange={(e) => setPublicKey?.(e.target.value)}
            placeholder="public_..."
            required
            type="text"
            value={publicKey || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your ImageKit public key (required)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-private-key`}>Private Key *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-private-key`}
            onChange={(e) => setPrivateKey?.(e.target.value)}
            placeholder="private_..."
            required
            type="password"
            value={privateKey || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your ImageKit private key (required)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-url-endpoint`}>URL Endpoint *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-url-endpoint`}
            onChange={(e) => setUrlEndpoint?.(e.target.value)}
            placeholder="https://ik.imagekit.io/your_imagekit_id"
            required
            type="url"
            value={urlEndpoint || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your ImageKit URL endpoint (required)
          </p>
        </div>
      </>
    );
  }

  if (provider === "cloudinary") {
    return (
      <>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-cloud-name`}>Cloud Name *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-cloud-name`}
            onChange={(e) => setCloudName?.(e.target.value)}
            placeholder="your-cloud-name"
            required
            type="text"
            value={cloudName || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your Cloudinary cloud name (required)
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor={`${provider}-api-secret`}>API Secret *</Label>
          <Input
            disabled={isSubmitting}
            id={`${provider}-api-secret`}
            onChange={(e) => setApiSecret?.(e.target.value)}
            placeholder="your-api-secret"
            required
            type="password"
            value={apiSecret || ""}
          />
          <p className="text-muted-foreground text-xs">
            Your Cloudinary API secret (required)
          </p>
        </div>
      </>
    );
  }

  return null;
}

export function IntegrationCard({
  integration,
  provider,
  title,
  description,
  apiKeyLabel = "API Key",
  apiKeyPlaceholder = "Enter your API key",
  apiKeyHelper,
  additionalFields,
}: IntegrationCardProps) {
  const {
    isSubmitting,
    setIsSubmitting,
    showApiKey,
    setShowApiKey,
    apiKey,
    setApiKey,
    enabled,
    setEnabled,
    domain,
    setDomain,
    formId,
    setFormId,
    tag,
    setTag,
    listId,
    setListId,
    serverPrefix,
    setServerPrefix,
    audienceId,
    setAudienceId,
    webhookUrl,
    setWebhookUrl,
    subscriptionFields,
    setSubscriptionFields,
    endpoint,
    setEndpoint,
    publicKey,
    setPublicKey,
    secretKey,
    setSecretKey,
    privateKey,
    setPrivateKey,
    urlEndpoint,
    setUrlEndpoint,
    cloudName,
    setCloudName,
    apiSecret,
    setApiSecret,
  } = useIntegrationState(integration, provider);

  const integrationConfig =
    (integration?.config as Record<string, unknown>) || {};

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

  // Build ConvertKit configuration
  function buildConvertKitConfig(): Record<string, unknown> {
    const providerConfig: Record<string, unknown> = {
      ...(formId && { formId }),
      ...(tag && { tag }),
    };
    if (subscriptionFields.length > 0) {
      providerConfig.subscriptionFields = subscriptionFields;
    }
    return providerConfig;
  }

  // Build Mailchimp configuration
  function buildMailchimpConfig(): Record<string, unknown> {
    const providerConfig: Record<string, unknown> = {
      listId: listId || undefined,
      serverPrefix: serverPrefix || "us1",
    };
    if (subscriptionFields.length > 0) {
      providerConfig.subscriptionFields = subscriptionFields;
    }
    return providerConfig;
  }

  // Build Resend configuration
  function buildResendConfig(): Record<string, unknown> {
    const providerConfig: Record<string, unknown> = {
      ...(audienceId && { audienceId }),
    };
    if (subscriptionFields.length > 0) {
      providerConfig.subscriptionFields = subscriptionFields;
    }
    return providerConfig;
  }

  // Build Webhook configuration
  function buildWebhookConfig(): Record<string, unknown> {
    const providerConfig: Record<string, unknown> = {
      webhookUrl: webhookUrl || undefined,
    };
    if (subscriptionFields.length > 0) {
      providerConfig.subscriptionFields = subscriptionFields;
    }
    return providerConfig;
  }

  // Build provider-specific configuration
  // Complexity is expected due to multiple provider configurations
  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: Multiple provider configurations require this complexity
  function buildProviderConfig(): Record<string, unknown> {
    if (provider === "plausible") {
      return domain ? { domain } : {};
    }

    if (provider === "convertkit") {
      return buildConvertKitConfig();
    }

    if (provider === "mailchimp") {
      return buildMailchimpConfig();
    }

    if (provider === "resend") {
      return buildResendConfig();
    }

    if (provider === "webhook") {
      return buildWebhookConfig();
    }

    if (provider === "uploadthing") {
      return endpoint ? { endpoint } : {};
    }

    if (provider === "uploadcare") {
      const config: Record<string, unknown> = {};
      if (publicKey) {
        config.publicKey = publicKey;
      }
      if (secretKey) {
        config.secretKey = secretKey;
      }
      return config;
    }

    if (provider === "imagekit") {
      const config: Record<string, unknown> = {};
      if (publicKey) {
        config.publicKey = publicKey;
      }
      if (privateKey) {
        config.privateKey = privateKey;
      }
      if (urlEndpoint) {
        config.urlEndpoint = urlEndpoint;
      }
      return config;
    }

    if (provider === "cloudinary") {
      const config: Record<string, unknown> = {};
      if (cloudName) {
        config.cloudName = cloudName;
      }
      if (apiSecret) {
        config.apiSecret = apiSecret;
      }
      return config;
    }

    return {};
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const newConfig = buildProviderConfig();

      // Preserve existing config for other fields
      const existingConfig = integrationConfig;
      const mergedConfig = { ...existingConfig, ...newConfig };

      const result = await updateIntegration({
        provider,
        apiKey: apiKey.trim() || undefined,
        enabled,
        config: Object.keys(mergedConfig).length > 0 ? mergedConfig : undefined,
      });

      if (result.success) {
        toast.success(`${title} integration updated successfully`);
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
    <Card
      className={cn(
        "hover-lift",
        isEnabled && "border-2 border-primary shadow-medium"
      )}
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2 py-1 text-xs",
                isEnabled
                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                  : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
              )}
            >
              {isEnabled ? "Enabled" : "Disabled"}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex items-center gap-2">
            <input
              checked={enabled}
              className="h-4 w-4 rounded border-gray-300"
              id={`${provider}-enabled`}
              onChange={(e) => setEnabled(e.target.checked)}
              type="checkbox"
            />
            <Label
              className="cursor-pointer font-normal"
              htmlFor={`${provider}-enabled`}
            >
              Enable {title}
            </Label>
          </div>

          {provider !== "plausible" && (
            <ApiKeyField
              apiKey={apiKey}
              apiKeyHelper={apiKeyHelper}
              apiKeyLabel={apiKeyLabel}
              apiKeyPlaceholder={apiKeyPlaceholder}
              isSubmitting={isSubmitting}
              provider={provider}
              setApiKey={setApiKey}
              setShowApiKey={setShowApiKey}
              showApiKey={showApiKey}
            />
          )}

          <ProviderSpecificFields
            apiSecret={apiSecret}
            audienceId={audienceId}
            cloudName={cloudName}
            domain={domain}
            endpoint={endpoint}
            formId={formId}
            isSubmitting={isSubmitting}
            listId={listId}
            privateKey={privateKey}
            provider={provider}
            publicKey={publicKey}
            secretKey={secretKey}
            serverPrefix={serverPrefix}
            setApiSecret={setApiSecret}
            setAudienceId={setAudienceId}
            setCloudName={setCloudName}
            setDomain={setDomain}
            setEndpoint={setEndpoint}
            setFormId={setFormId}
            setListId={setListId}
            setPrivateKey={setPrivateKey}
            setPublicKey={setPublicKey}
            setSecretKey={setSecretKey}
            setServerPrefix={setServerPrefix}
            setTag={setTag}
            setUrlEndpoint={setUrlEndpoint}
            setWebhookUrl={setWebhookUrl}
            tag={tag}
            urlEndpoint={urlEndpoint}
            webhookUrl={webhookUrl}
          />

          {/* Subscription fields configuration for newsletter providers */}
          {isNewsletterProvider(provider) && (
            <SubscriptionFieldsConfig
              isSubmitting={isSubmitting}
              onAddField={handleAddField}
              onFieldChange={handleFieldChange}
              onRemoveField={handleRemoveField}
              provider={provider}
              subscriptionFields={subscriptionFields}
            />
          )}

          {additionalFields}

          <Button disabled={isSubmitting} type="submit">
            {isSubmitting && <Loader className="mr-2" />}
            Save Settings
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
