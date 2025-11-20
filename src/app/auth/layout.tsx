import { Sparkles } from "lucide-react";
import Link from "next/link";

import { ThemeToggle } from "@/components/theme-toggle";
import { siteConfig } from "@/lib/config";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col items-center">
      <header className="sticky top-0 z-40 w-full border-b bg-background">
        <div className="container mx-auto flex h-14 items-center">
          <Link className="flex items-center space-x-2" href="/">
            <Sparkles className="h-6 w-6 text-primary" />
            <span className="font-bold">{siteConfig.name}</span>
          </Link>
          <div className="flex-1" />
          <ThemeToggle />
        </div>
      </header>
      <main className="flex w-full flex-1 items-center justify-center">
        {children}
      </main>
    </div>
  );
}
