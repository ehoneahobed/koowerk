"use client";

import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

type LoaderProps = React.ComponentProps<typeof Loader2>;

export function Loader(props: LoaderProps) {
  return (
    <div className="flex h-screen items-center justify-center">
      <Loader2 className={cn("size-4 animate-spin", props.className)} />
    </div>
  );
}
