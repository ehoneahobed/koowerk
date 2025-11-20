"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { MusicProvider } from "@/providers/music-provider";
import { ThemeProvider } from "@/providers/theme-provider";

export function AppProviders(props: React.PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        disableTransitionOnChange
        enableSystem
      >
        <MusicProvider>
          {props.children}
          <Toaster />
        </MusicProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
