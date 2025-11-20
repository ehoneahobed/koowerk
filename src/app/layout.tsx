import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import { AnalyticsProvider } from "@/components/analytics/analytics-provider";
import { ThemeInjector } from "@/components/theme-injector";
import { siteConfig } from "@/lib/config";
import { getAnalyticsConfig } from "@/lib/server-utils";
import { cn } from "@/lib/utils";
import { AppProviders } from "@/providers/app-provider";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Xpresaas - SaaS Boilerplate",
  description: "Build your SaaS faster with Xpresaas",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const activeThemeValue = cookieStore.get("active_theme")?.value;
  const isScaled = activeThemeValue?.endsWith("-scaled");

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: <needed for next-themes initialization>
          dangerouslySetInnerHTML={{
            __html: `
          (function() {
            try {
              const theme = localStorage.getItem('theme') || 'system';
              let isDark = false;
              
              if (theme === 'dark') {
                isDark = true;
              } else if (theme === 'light') {
                isDark = false;
              } else {
                // system preference
                isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
              }
              
              if (isDark) {
                document.documentElement.classList.add('dark');
              } else {
                document.documentElement.classList.remove('dark');
              }
            } catch (_) {}
          })();
              `,
          }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: <needed for theme color state persistence>
          dangerouslySetInnerHTML={{
            __html: `
          try {
            if (localStorage.theme === 'dark' || ((!('theme' in localStorage) || localStorage.theme === 'system') && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
              document.querySelector('meta[name="theme-color"]').setAttribute('content', '${siteConfig.themeColors.dark}')
              }
              } catch (_) {}
              `,
          }}
        />
      </head>
      <body
        className={cn(
          geistSans.variable,
          geistMono.variable,
          activeThemeValue ? `theme-${activeThemeValue}` : "",
          isScaled ? "theme-scaled" : ""
        )}
      >
        <AppProviders>
          <ThemeInjector />
          <AnalyticsProvider config={await getAnalyticsConfig()} />
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
