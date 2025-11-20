import { ArrowRight, Heart, Sparkles, Target, Users, Zap } from "lucide-react";
import Link from "next/link";
import { NavWrapper } from "@/components/navigation/nav-wrapper";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";

export default function AboutPage() {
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
        <section className="relative overflow-hidden border-b py-20 md:py-32">
          <div className="container mx-auto flex max-w-[64rem] flex-col items-center gap-6 px-4 text-center">
            <h1 className="font-bold font-heading text-5xl leading-[1.1] sm:text-6xl md:text-7xl">
              About {siteConfig.name}
            </h1>
            <p className="max-w-[42rem] text-muted-foreground leading-relaxed sm:text-xl sm:leading-8">
              We're building the future of focused, collaborative productivity.
            </p>
          </div>
        </section>

        {/* Mission Section */}
        <section className="container mx-auto space-y-12 px-4 py-24 md:py-32">
          <div className="mx-auto max-w-3xl space-y-6">
            <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl">
              Our Mission
            </h2>
            <div className="space-y-4 text-muted-foreground leading-relaxed sm:text-lg">
              <p>
                In a world full of distractions, finding deep focus has become
                increasingly difficult. We believe that productivity isn't just
                about working harder—it's about working smarter, together.
              </p>
              <p>
                {siteConfig.name} was born from a simple observation: when we
                focus together, we achieve more. Our platform combines
                structured focus sessions, collaborative accountability, and
                real-time connection to help individuals and teams reach their
                full potential.
              </p>
            </div>
          </div>
        </section>

        {/* Story Section */}
        <section className="border-y bg-muted/30 py-24 md:py-32">
          <div className="container mx-auto space-y-12 px-4">
            <div className="mx-auto max-w-3xl space-y-6">
              <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl">
                The Story
              </h2>
              <div className="space-y-4 text-muted-foreground leading-relaxed sm:text-lg">
                <p>
                  The idea for {siteConfig.name} came from our own struggles
                  with maintaining focus and accountability. We noticed that
                  traditional productivity tools focused on individual
                  performance, but missed a crucial element: the power of
                  community and shared commitment.
                </p>
                <p>
                  We set out to create a platform that combines the best of both
                  worlds—structured, time-boxed focus sessions (inspired by
                  techniques like the Pomodoro method) with the accountability
                  and motivation that comes from working alongside others.
                </p>
                <p>
                  Today, {siteConfig.name} is a growing community of focused
                  individuals who support each other in achieving their goals,
                  one session at a time.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="container mx-auto space-y-16 px-4 py-24 md:py-32">
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl">
              How It Works
            </h2>
            <p className="text-muted-foreground leading-relaxed sm:text-lg">
              {siteConfig.name} is built around three core concepts that work
              together to create a powerful productivity system.
            </p>
          </div>
          <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Target className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-xl">Focus Sessions</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Start a timed focus session, set your intention, and track your
                progress. Check in periodically to maintain accountability and
                stay on track.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Users className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-xl">Pods</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Join or create pods with friends, colleagues, or like-minded
                individuals. Focus together, share your progress, and build a
                community of accountability.
              </p>
            </div>
            <div className="space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="font-bold text-xl">Flows</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">
                Create structured workflows that guide you through multi-phase
                focus sessions. Perfect for complex projects that require
                different types of work.
              </p>
            </div>
          </div>
        </section>

        {/* Values Section */}
        <section className="border-y bg-muted/30 py-24 md:py-32">
          <div className="container mx-auto space-y-12 px-4">
            <div className="mx-auto max-w-3xl space-y-6 text-center">
              <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl">
                Our Values
              </h2>
            </div>
            <div className="mx-auto grid max-w-5xl gap-8 sm:grid-cols-3">
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Target className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-xl">Focus</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  We believe in the power of deep, uninterrupted work. Quality
                  over quantity, always.
                </p>
              </div>
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Heart className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-xl">Accountability</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  We're stronger together. Shared commitment and mutual support
                  drive real results.
                </p>
              </div>
              <div className="space-y-4 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-xl">Community</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Building a positive, supportive environment where everyone can
                  thrive and achieve their goals.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="container mx-auto space-y-12 px-4 py-24 md:py-32">
          <div className="mx-auto max-w-3xl space-y-6 text-center">
            <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl">
              Built With Care
            </h2>
            <p className="text-muted-foreground leading-relaxed sm:text-lg">
              {siteConfig.name} is created by a small team passionate about
              productivity and human connection.
            </p>
          </div>
          <div className="mx-auto grid max-w-2xl gap-8 sm:grid-cols-2">
            {siteConfig.authors.map((author) => (
              <div
                className="space-y-2 rounded-2xl border bg-background p-6 text-center"
                key={author.name}
              >
                <h3 className="font-bold text-lg">{author.name}</h3>
                <a
                  className="text-muted-foreground text-sm transition-colors hover:text-primary"
                  href={author.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  View Profile
                  <ArrowRight className="ml-1 inline h-3 w-3" />
                </a>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-y bg-muted/30 py-24 md:py-32">
          <div className="container mx-auto flex max-w-[64rem] flex-col items-center gap-8 px-4 text-center">
            <div className="space-y-4">
              <h2 className="font-bold font-heading text-4xl leading-[1.1] sm:text-5xl md:text-6xl">
                Ready to get started?
              </h2>
              <p className="mx-auto max-w-[42rem] text-muted-foreground leading-relaxed sm:text-lg sm:leading-8">
                Join the beta and become part of a community that's redefining
                productivity.
              </p>
            </div>
            <Link href="/auth/signup">
              <Button className="h-14 px-10 text-lg" size="lg">
                Join Beta — It's Free
              </Button>
            </Link>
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
