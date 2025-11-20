import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getIntegrations } from "@/actions/integrations";
import { IntegrationItem } from "@/components/integrations/integration-item";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Integrations - Settings",
  description: "Manage your third-party integrations",
};

export default async function IntegrationsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(
      redirectAfterLogin({ callbackUrl: "/portal/settings/integrations" })
    );
  }

  if (!isAdmin(session.user)) {
    notFound();
  }

  const integrations = await getIntegrations(session.user.id);

  const ga4Integration = integrations.find((i) => i.provider === "ga4") || null;
  const plausibleIntegration =
    integrations.find((i) => i.provider === "plausible") || null;
  const posthogIntegration =
    integrations.find((i) => i.provider === "posthog") || null;
  const convertkitIntegration =
    integrations.find((i) => i.provider === "convertkit") || null;
  const mailchimpIntegration =
    integrations.find((i) => i.provider === "mailchimp") || null;
  const resendIntegration =
    integrations.find((i) => i.provider === "resend") || null;
  const webhookIntegration =
    integrations.find((i) => i.provider === "webhook") || null;
  const uploadthingIntegration =
    integrations.find((i) => i.provider === "uploadthing") || null;
  const uploadcareIntegration =
    integrations.find((i) => i.provider === "uploadcare") || null;
  const imagekitIntegration =
    integrations.find((i) => i.provider === "imagekit") || null;
  const cloudinaryIntegration =
    integrations.find((i) => i.provider === "cloudinary") || null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Integrations</h1>
        <p className="mt-2 text-muted-foreground">
          Connect and manage third-party services for analytics, tracking, and
          newsletters
        </p>
      </div>

      <Tabs className="w-full" defaultValue="analytics">
        <TabsList className="mb-8 h-auto gap-6 border-border border-b bg-transparent p-0">
          <TabsTrigger
            className="rounded-none border-0 border-transparent border-b-2 bg-transparent px-0 pb-3 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-0 data-[state=active]:border-t-0 data-[state=active]:border-r-0 data-[state=active]:border-b-primary data-[state=active]:border-l-0 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-t-0 dark:data-[state=active]:border-r-0 dark:data-[state=active]:border-b-primary dark:data-[state=active]:border-l-0 dark:data-[state=active]:bg-transparent"
            value="analytics"
          >
            Analytics
          </TabsTrigger>
          <TabsTrigger
            className="rounded-none border-0 border-transparent border-b-2 bg-transparent px-0 pb-3 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-0 data-[state=active]:border-t-0 data-[state=active]:border-r-0 data-[state=active]:border-b-primary data-[state=active]:border-l-0 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-t-0 dark:data-[state=active]:border-r-0 dark:data-[state=active]:border-b-primary dark:data-[state=active]:border-l-0 dark:data-[state=active]:bg-transparent"
            value="newsletter"
          >
            Newsletter Providers
          </TabsTrigger>
          <TabsTrigger
            className="rounded-none border-0 border-transparent border-b-2 bg-transparent px-0 pb-3 font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-0 data-[state=active]:border-t-0 data-[state=active]:border-r-0 data-[state=active]:border-b-primary data-[state=active]:border-l-0 data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none dark:data-[state=active]:border-t-0 dark:data-[state=active]:border-r-0 dark:data-[state=active]:border-b-primary dark:data-[state=active]:border-l-0 dark:data-[state=active]:bg-transparent"
            value="media"
          >
            Media Storage
          </TabsTrigger>
        </TabsList>

        <TabsContent className="mt-6 space-y-4" value="analytics">
          <IntegrationItem
            apiKeyHelper="Get your Measurement ID from Google Analytics 4 dashboard"
            apiKeyLabel="Measurement ID"
            apiKeyPlaceholder="G-XXXXXXXXXX"
            description="Track website traffic and user behavior"
            integration={ga4Integration}
            provider="ga4"
            title="Google Analytics 4"
          />
          <IntegrationItem
            apiKeyHelper="Plausible doesn't require an API key. Just provide your domain."
            description="Privacy-friendly web analytics"
            integration={plausibleIntegration}
            provider="plausible"
            title="Plausible Analytics"
          />
          <IntegrationItem
            apiKeyHelper="Get your Project API Key from PostHog dashboard"
            apiKeyLabel="Project API Key"
            apiKeyPlaceholder="phc_..."
            description="Product analytics and feature flags"
            integration={posthogIntegration}
            provider="posthog"
            title="PostHog"
          />
        </TabsContent>

        <TabsContent className="mt-6 space-y-4" value="newsletter">
          <IntegrationItem
            apiKeyHelper="Get your API key from ConvertKit Settings > Advanced"
            apiKeyLabel="API Key"
            apiKeyPlaceholder="your_convertkit_api_key"
            description="Email marketing and newsletter automation"
            integration={convertkitIntegration}
            provider="convertkit"
            title="ConvertKit"
          />
          <IntegrationItem
            apiKeyHelper="Get your API key from Mailchimp Account > Extras > API keys"
            apiKeyLabel="API Key"
            apiKeyPlaceholder="your_mailchimp_api_key"
            description="Email marketing and audience management"
            integration={mailchimpIntegration}
            provider="mailchimp"
            title="Mailchimp"
          />
          <IntegrationItem
            apiKeyHelper="Get your API key from Resend dashboard (separate from email sending key)"
            apiKeyLabel="API Key"
            apiKeyPlaceholder="re_..."
            description="Email delivery and contact management"
            integration={resendIntegration}
            provider="resend"
            title="Resend"
          />
          <IntegrationItem
            apiKeyHelper="Configure a webhook URL to receive subscription data"
            apiKeyLabel="Not required"
            description="Custom webhook integration for any service"
            integration={webhookIntegration}
            provider="webhook"
            title="Webhook"
          />
        </TabsContent>

        <TabsContent className="mt-6 space-y-4" value="media">
          <IntegrationItem
            apiKeyHelper="Get your API key from UploadThing dashboard"
            apiKeyLabel="API Key"
            apiKeyPlaceholder="sk_live_..."
            description="File upload service with built-in image processing"
            integration={uploadthingIntegration}
            provider="uploadthing"
            title="UploadThing"
          />
          <IntegrationItem
            apiKeyHelper="Get your keys from Uploadcare dashboard"
            apiKeyLabel="API Key (used as public key if not specified separately)"
            apiKeyPlaceholder="demopublickey"
            description="File upload and CDN service with image transformations"
            integration={uploadcareIntegration}
            provider="uploadcare"
            title="Uploadcare"
          />
          <IntegrationItem
            apiKeyHelper="Get your keys from ImageKit dashboard"
            apiKeyLabel="Public Key"
            apiKeyPlaceholder="public_..."
            description="Image optimization and CDN with real-time transformations"
            integration={imagekitIntegration}
            provider="imagekit"
            title="ImageKit"
          />
          <IntegrationItem
            apiKeyHelper="Get your credentials from Cloudinary dashboard"
            apiKeyLabel="API Key"
            apiKeyPlaceholder="123456789012345"
            description="Cloud-based image and video management with transformations"
            integration={cloudinaryIntegration}
            provider="cloudinary"
            title="Cloudinary"
          />
        </TabsContent>
      </Tabs>

      <div className="rounded-lg border border-border bg-muted/30 p-6">
        <h2 className="mb-3 font-semibold text-foreground text-lg">
          How it works
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          Integrations allow you to connect third-party services to your
          application. Enable the integrations you want to use and configure
          them with your API keys or credentials. The analytics providers will
          automatically track pageviews and you can trigger custom events from
          your application code.
        </p>
      </div>
    </div>
  );
}
