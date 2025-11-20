"use client";

import { useTheme } from "next-themes";
import { useCallback, useEffect, useState } from "react";
import { getSiteSettings } from "@/actions/site-settings";

/**
 * ThemeInjector component that applies theme colors from site settings
 * to CSS custom properties that can be used throughout the application.
 * Automatically switches between light and dark theme colors based on the current theme.
 */
export function ThemeInjector() {
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Helper function to determine if we're in dark mode
  const getIsDark = useCallback(() => {
    const root = document.documentElement;
    const hasDarkClass = root.classList.contains("dark");
    return (
      resolvedTheme === "dark" ||
      (resolvedTheme === undefined && (theme === "dark" || hasDarkClass))
    );
  }, [theme, resolvedTheme]);

  // Helper function to get color value with proper fallback
  const getColor = useCallback(
    (
      lightColor: string | null | undefined,
      darkColor: string | null | undefined,
      isDark: boolean
    ) => {
      if (isDark) {
        return darkColor || lightColor || "";
      }
      return lightColor || "";
    },
    []
  );

  // Apply base color variables
  const applyBaseColors = useCallback(
    (
      root: HTMLElement,
      colors: {
        primary: string;
        secondary: string;
        accent: string;
        destructive: string;
        muted: string;
        border: string;
      }
    ) => {
      if (colors.primary) {
        root.style.setProperty("--primary", colors.primary);
        root.style.setProperty("--theme-primary", colors.primary);
      }
      if (colors.secondary) {
        root.style.setProperty("--secondary", colors.secondary);
        root.style.setProperty("--theme-secondary", colors.secondary);
      }
      if (colors.accent) {
        root.style.setProperty("--accent", colors.accent);
        root.style.setProperty("--theme-accent", colors.accent);
      }
      if (colors.destructive) {
        root.style.setProperty("--destructive", colors.destructive);
        root.style.setProperty("--theme-destructive", colors.destructive);
      }
      if (colors.muted) {
        root.style.setProperty("--muted", colors.muted);
      }
      if (colors.border) {
        root.style.setProperty("--border", colors.border);
        root.style.setProperty("--input", colors.border);
      }
    },
    []
  );

  // Apply background and foreground colors
  const applyBackgroundColors = useCallback(
    (root: HTMLElement, muted: string, isDark: boolean) => {
      if (!muted) {
        return;
      }

      root.style.setProperty("--background", muted);
      root.style.setProperty("--sidebar", muted);

      if (isDark) {
        root.style.setProperty("--card", "oklch(0.205 0 0)");
        root.style.setProperty("--card-foreground", "oklch(0.985 0 0)");
        root.style.setProperty("--foreground", "#ffffff");
        root.style.setProperty("--sidebar-foreground", "#ffffff");
      } else {
        root.style.setProperty("--card", "#ffffff");
        root.style.setProperty("--card-foreground", "oklch(0.145 0 0)");
        root.style.setProperty("--foreground", "#000000");
        root.style.setProperty("--sidebar-foreground", "#000000");
      }
    },
    []
  );

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const applyTheme = async () => {
      const settings = await getSiteSettings();
      if (!settings) {
        return;
      }

      const root = document.documentElement;
      const isDark = getIsDark();

      // Get colors based on current theme
      const colors = {
        primary: getColor(
          settings.brandColorPrimary,
          settings.brandColorPrimaryDark,
          isDark
        ),
        secondary: getColor(
          settings.brandColorSecondary,
          settings.brandColorSecondaryDark,
          isDark
        ),
        accent: getColor(
          settings.brandColorAccent,
          settings.brandColorAccentDark,
          isDark
        ),
        destructive: getColor(
          settings.brandColorDestructive,
          settings.brandColorDestructiveDark,
          isDark
        ),
        muted: getColor(
          settings.brandColorMuted,
          settings.brandColorMutedDark,
          isDark
        ),
        border: getColor(
          settings.brandColorBorder,
          settings.brandColorBorderDark,
          isDark
        ),
      };

      applyBaseColors(root, colors);
      applyBackgroundColors(root, colors.muted, isDark);
    };

    applyTheme();
  }, [mounted, getIsDark, getColor, applyBaseColors, applyBackgroundColors]);

  // Also listen for theme changes via class changes on document element
  useEffect(() => {
    if (!mounted) {
      return;
    }

    const observer = new MutationObserver(() => {
      const applyTheme = async () => {
        const settings = await getSiteSettings();
        if (!settings) {
          return;
        }

        const root = document.documentElement;
        const isDark = root.classList.contains("dark");

        const colors = {
          primary: getColor(
            settings.brandColorPrimary,
            settings.brandColorPrimaryDark,
            isDark
          ),
          secondary: getColor(
            settings.brandColorSecondary,
            settings.brandColorSecondaryDark,
            isDark
          ),
          accent: getColor(
            settings.brandColorAccent,
            settings.brandColorAccentDark,
            isDark
          ),
          destructive: getColor(
            settings.brandColorDestructive,
            settings.brandColorDestructiveDark,
            isDark
          ),
          muted: getColor(
            settings.brandColorMuted,
            settings.brandColorMutedDark,
            isDark
          ),
          border: getColor(
            settings.brandColorBorder,
            settings.brandColorBorderDark,
            isDark
          ),
        };

        applyBaseColors(root, colors);
        applyBackgroundColors(root, colors.muted, isDark);
      };

      applyTheme();
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, [mounted, getColor, applyBaseColors, applyBackgroundColors]);

  return null;
}
