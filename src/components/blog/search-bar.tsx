"use client";

import { Search } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  className?: string;
  placeholder?: string;
  size?: "default" | "lg";
};

export function SearchBar({
  className,
  placeholder = "Search posts...",
  size = "default",
}: SearchBarProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(() => searchParams.get("q") || "");
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(() => {
      if (query.trim()) {
        router.push(`/blog/search?q=${encodeURIComponent(query.trim())}`);
      } else {
        router.push("/blog");
      }
    });
  }

  return (
    <form className={cn("relative w-full", className)} onSubmit={handleSubmit}>
      <Search
        className={cn(
          "-translate-y-1/2 absolute top-1/2 left-4 text-muted-foreground",
          size === "lg" ? "h-5 w-5" : "h-4 w-4"
        )}
      />
      <Input
        className={cn(
          "w-full",
          size === "lg" ? "h-14 pr-4 pl-12 text-lg" : "pr-4 pl-10"
        )}
        disabled={isPending}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        type="search"
        value={query}
      />
      {query && (
        <kbd className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-4 hidden h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-medium font-mono text-[10px] opacity-100 sm:flex">
          <span className="text-xs">⌘</span>K
        </kbd>
      )}
    </form>
  );
}
