"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function TryAgainButton() {
  const router = useRouter();

  return (
    <Button
      className="-mx-2 h-auto cursor-pointer rounded-sm px-2 py-1 font-medium text-primary text-xs hover:bg-primary/10"
      onClick={() => router.push("/auth/signin?callbackUrl=/portal")}
      size="sm"
      variant="ghost"
    >
      try again
    </Button>
  );
}
