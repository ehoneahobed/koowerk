import {
  BarChart3,
  Clock,
  Music,
  Sparkles,
  Target,
  Users,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { NavWrapper } from "@/components/navigation/nav-wrapper";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-14 items-center justify-between px-4">
          <Link className="flex items-center gap-2 font-bold text-xl" href="/">
            <Sparkles className="h-6 w-6 text-primary" />
            <span>{siteConfig.name}</span>
          </Link>
          <div className="flex items-center gap-4">
            <NavWrapper />
            <ThemeToggle />
            <Link href="/auth/signin">
              <Button variant="ghost">Sign In</Button>
            </Link>
            <Link href="/auth/signup">
              <Button>Join Beta</Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden pt-20 pb-20 md:pt-32 md:pb-32 lg:pt-40 lg:pb-40">
          <div className="-z-10 absolute inset-0 h-full w-full bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px]">
            <div className="-z-10 absolute top-0 right-0 left-0 m-auto h-[500px] w-[500px] rounded-full bg-primary/10 opacity-30 blur-[120px]" />
          </div>
          <div className="container mx-auto flex max-w-[64rem] flex-col items-center gap-6 px-4 text-center">
            <div className="rounded-full border bg-muted/50 px-4 py-1.5 font-medium text-muted-foreground text-sm backdrop-blur-sm">
              <span className="mr-2">✨</span>
              Now in Beta — Join Early Access
            </div>
            <h1 className="font-bold font-heading text-5xl tracking-tight sm:text-6xl md:text-7xl lg:text-8xl">
              Deep Focus.
              <br />
              <span className="text-primary">Together.</span>
            </h1>
            <p className="max-w-[42rem] text-muted-foreground leading-relaxed sm:text-xl sm:leading-8">
              Transform your productivity with structured focus sessions,
              collaborative pods, and real-time accountability. Join a community
              that gets things done.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-4">
              <Link href="/auth/signup">
                <Button className="h-14 px-10 text-lg" size="lg">
                  Start Focusing Now
                </Button>
              </Link>
              <Link href="#features">
                <Button
                  className="h-14 px-10 text-lg"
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
          className="container mx-auto space-y-16 px-4 py-24 md:py-32 lg:py-40"
          id="features"
        >
          <div className="mx-auto flex max-w-[58rem] flex-col items-center space-y-4 text-center">
            <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl md:text-6xl">
              Everything you need to focus
            </h2>
            <p className="max-w-[85%] text-muted-foreground leading-relaxed sm:text-lg sm:leading-8">
              A complete productivity system designed for deep work,
              accountability, and meaningful progress.
            </p>
          </div>
          <div className="mx-auto grid justify-center gap-6 sm:grid-cols-2 md:max-w-[64rem] md:grid-cols-3">
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Focus Sessions</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Timed deep work sessions with check-ins and progress
                    tracking. Stay accountable and maintain flow state.
                  </p>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <Users className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Collaborative Pods</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Join or create pods with like-minded individuals. Focus
                    together, share progress, and build accountability.
                  </p>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <Target className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Focus Flows</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Structured workflows that guide you through multi-phase
                    focus sessions. Perfect for complex projects.
                  </p>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <Zap className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Real-time Check-ins</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Share your progress and goals with your pod. Stay connected
                    and motivated throughout your session.
                  </p>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <Music className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">Focus Music</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Curated ambient sounds and music to enhance concentration.
                    Create the perfect environment for deep work.
                  </p>
                </div>
              </div>
            </div>
            <div className="group relative overflow-hidden rounded-2xl border bg-background p-6 transition-all hover:border-primary/50 hover:shadow-xl">
              <div className="flex h-full flex-col space-y-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary/20">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                  <h3 className="font-bold text-xl">
                    Analytics & Leaderboards
                  </h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">
                    Track your progress, see your stats, and compete on
                    leaderboards. Turn productivity into a game.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Beta CTA Section */}
        <section className="relative overflow-hidden border-y bg-muted/30 py-24 md:py-32">
          <div className="container mx-auto flex max-w-[64rem] flex-col items-center gap-8 px-4 text-center">
            <div className="space-y-4">
              <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl md:text-6xl">
                Ready to transform your productivity?
              </h2>
              <p className="mx-auto max-w-[42rem] text-muted-foreground leading-relaxed sm:text-lg sm:leading-8">
                Join the beta and be part of a community that's redefining how
                we work. Get early access to all features and help shape the
                future of focused collaboration.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/auth/signup">
                <Button className="h-14 px-10 text-lg" size="lg">
                  Join Beta — It's Free
                </Button>
              </Link>
              <Link href="/about">
                <Button
                  className="h-14 px-10 text-lg"
                  size="lg"
                  variant="outline"
                >
                  Learn More
                </Button>
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-2 text-muted-foreground text-sm">
              <Sparkles className="h-4 w-4" />
              <span>No credit card required • Full access during beta</span>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12">
        <div className="container mx-auto flex flex-col items-center justify-between gap-4 px-4 md:flex-row">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            <p className="text-muted-foreground text-sm">
              © 2024 {siteConfig.name}. All rights reserved.
            </p>
          </div>
          <div className="flex gap-6">
            <Link
              className="text-muted-foreground text-sm transition-colors hover:text-primary"
              href="/about"
            >
              About
            </Link>
            <Link
              className="text-muted-foreground text-sm transition-colors hover:text-primary"
              href="/terms"
            >
              Terms
            </Link>
            <Link
              className="text-muted-foreground text-sm transition-colors hover:text-primary"
              href="/privacy"
            >
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
