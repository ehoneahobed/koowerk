import { Zap } from "lucide-react";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

export function BlogHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <Link
          className="flex items-center gap-2 font-bold text-xl transition-opacity hover:opacity-80"
          href="/"
        >
          <Zap className="h-6 w-6 text-primary" />
          <span>SaaS Starter</span>
        </Link>
        <nav className="flex items-center gap-4">
          <Link
            className="font-medium text-sm transition-colors hover:text-primary"
            href="/blog"
          >
            Blog
          </Link>
          <Link
            className="font-medium text-sm transition-colors hover:text-primary"
            href="/#features"
          >
            Features
          </Link>
          <Link
            className="font-medium text-sm transition-colors hover:text-primary"
            href="/#pricing"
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
  );
}
