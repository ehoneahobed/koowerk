import { Sparkles } from "lucide-react";
import Link from "next/link";
import { NavWrapper } from "@/components/navigation/nav-wrapper";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/config";

export function BlogHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-14 items-center justify-between px-4">
        <Link
          className="flex items-center gap-2 font-bold text-xl transition-opacity hover:opacity-80"
          href="/"
        >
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
            <Button>Get Started</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
