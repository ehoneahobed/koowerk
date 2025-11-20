import { CheckCircle2, Globe, Layout, Shield, Zap } from "lucide-react";
import Link from "next/link";
import { PricingCard } from "@/components/pricing-card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { PLANS } from "@/lib/plan";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-2 font-bold text-xl">
            <Zap className="h-6 w-6 text-primary" />
            <span>SaaS Starter</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link
              className="font-medium text-sm transition-colors hover:text-primary"
              href="/blog"
            >
              Blog
            </Link>
            <Link
              className="font-medium text-sm transition-colors hover:text-primary"
              href="#features"
            >
              Features
            </Link>
            <Link
              className="font-medium text-sm transition-colors hover:text-primary"
              href="#pricing"
            >
              Pricing
            </Link>
            <ThemeToggle />
            <Link href="/auth/signin">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/auth/signup">
              <Button>Get Started</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-16 pb-16 md:pt-20 md:pb-20 lg:pt-32 lg:pb-32">
          <div className="-z-10 absolute inset-0 h-full w-full bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] bg-white dark:bg-black">
            <div className="-z-10 absolute top-0 right-0 left-0 m-auto h-[310px] w-[310px] rounded-full bg-primary/20 opacity-20 blur-[100px]" />
          </div>
          <div className="container mx-auto flex max-w-[64rem] flex-col items-center gap-4 px-4 text-center">
            <div className="rounded-2xl bg-muted px-4 py-1.5 font-medium text-muted-foreground text-sm">
              🚀 Ready for production
            </div>
            <h1 className="font-bold font-heading text-4xl tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
              Build your SaaS <span className="text-primary">faster</span>
            </h1>
            <p className="max-w-[42rem] text-muted-foreground leading-normal sm:text-xl sm:leading-8">
              The complete starter kit for your next big idea. Includes
              Authentication, Payments, Database, and everything you need to
              launch today.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-4">
              <Link href="/auth/signup">
                <Button className="h-12 px-8 text-lg" size="lg">
                  Get Started
                </Button>
              </Link>
              <Link href="#features">
                <Button
                  className="h-12 px-8 text-lg"
                  size="lg"
                  variant="outline"
                >
                  Learn More
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section
          className="container mx-auto space-y-12 px-4 py-16 md:py-24 lg:py-32"
          id="features"
        >
          <div className="mx-auto flex max-w-[58rem] flex-col items-center space-y-4 text-center">
            <h2 className="font-bold font-heading text-3xl leading-[1.1] sm:text-3xl md:text-5xl">
              Everything you need
            </h2>
            <p className="max-w-[85%] text-muted-foreground leading-normal sm:text-lg sm:leading-7">
              Don't waste time reinventing the wheel. We've handled the boring
              stuff so you can focus on your product.
            </p>
          </div>
          <div className="mx-auto grid justify-center gap-4 sm:grid-cols-2 md:max-w-[64rem] md:grid-cols-3">
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <Shield className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Authentication</h3>
                  <p className="text-muted-foreground text-sm">
                    Secure user authentication with Better Auth. Social logins,
                    2FA, and more.
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <Zap className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Subscriptions</h3>
                  <p className="text-muted-foreground text-sm">
                    Stripe integration for recurring payments. Webhooks and
                    portal included.
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <Layout className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Dashboard</h3>
                  <p className="text-muted-foreground text-sm">
                    Ready-to-use user dashboard with billing management and
                    settings.
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <Globe className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Database</h3>
                  <p className="text-muted-foreground text-sm">
                    Prisma ORM with PostgreSQL. Type-safe database access.
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <CheckCircle2 className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Type Safe</h3>
                  <p className="text-muted-foreground text-sm">
                    Built with TypeScript and Zod for end-to-end type safety.
                  </p>
                </div>
              </div>
            </div>
            <div className="relative overflow-hidden rounded-lg border bg-background p-2 transition-all hover:shadow-lg">
              <div className="flex h-[200px] flex-col justify-between rounded-md p-6">
                <Layout className="mb-4 h-12 w-12 text-primary" />
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Modern UI</h3>
                  <p className="text-muted-foreground text-sm">
                    Beautiful components built with Shadcn UI and Tailwind CSS.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section */}
        <section
          className="container mx-auto bg-slate-50 px-4 py-16 md:py-24 lg:py-32 dark:bg-transparent"
          id="pricing"
        >
          <div className="mx-auto mb-12 flex max-w-[58rem] flex-col items-center space-y-4 text-center">
            <h2 className="font-bold font-heading text-3xl leading-[1.1] sm:text-3xl md:text-5xl">
              Simple Pricing
            </h2>
            <p className="max-w-[85%] text-muted-foreground leading-normal sm:text-lg sm:leading-7">
              Start for free, upgrade when you grow. No hidden fees.
            </p>
          </div>
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 md:grid-cols-3">
            <PricingCard
              description="For hobbyists and side projects"
              features={[
                "1 Connected Account",
                "1 Booking Link",
                "Community Support",
              ]}
              price="Free"
              priceId=""
              title={PLANS.free.name}
            />
            <PricingCard
              description="For growing businesses"
              features={[
                "5 Connected Accounts",
                "3 Booking Links",
                "Email Support",
                "Priority Updates",
              ]}
              isPopular
              price="$5"
              priceId={PLANS.starter.priceId}
              title={PLANS.starter.name}
            />
            <PricingCard
              description="For large teams"
              features={[
                "Unlimited Accounts",
                "Unlimited Links",
                "Priority Support",
                "Custom Branding",
                "API Access",
              ]}
              price="$12"
              priceId={PLANS.pro.priceId}
              title={PLANS.pro.name}
            />
          </div>
        </section>
      </main>

      <footer className="border-t py-12">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <p className="text-muted-foreground text-sm">
              © 2024 SaaS Starter. All rights reserved.
            </p>
          </div>
          <div className="flex gap-4">
            <Link
              className="text-muted-foreground text-sm hover:text-primary"
              href="#"
            >
              Terms
            </Link>
            <Link
              className="text-muted-foreground text-sm hover:text-primary"
              href="#"
            >
              Privacy
            </Link>
            <Link
              className="text-muted-foreground text-sm hover:text-primary"
              href="#"
            >
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
