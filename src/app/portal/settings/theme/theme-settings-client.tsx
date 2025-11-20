"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getSiteSettings, updateSiteSettings } from "@/actions/site-settings";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Get color value with fallback logic
 * @param darkColor - Dark theme color value
 * @param lightColor - Light theme color value (fallback)
 * @param defaultColor - Default color if neither is valid
 * @returns Valid color value
 */
function getColorWithFallback(
  darkColor: string | null | undefined,
  lightColor: string | null | undefined,
  defaultColor: string
): string {
  if (darkColor?.startsWith("#")) {
    return darkColor;
  }
  if (lightColor?.startsWith("#")) {
    return lightColor;
  }
  return defaultColor;
}

/**
 * Get color value if it starts with #
 * @param color - Color value to check
 * @param defaultColor - Default color if invalid
 * @returns Valid color value
 */
function getValidColor(
  color: string | null | undefined,
  defaultColor: string
): string {
  return color?.startsWith("#") ? color : defaultColor;
}

export function ThemeSettingsClient() {
  // Light theme colors
  const [primaryColor, setPrimaryColor] = useState("#3b82f6");
  const [secondaryColor, setSecondaryColor] = useState("#8b5cf6");
  const [accentColor, setAccentColor] = useState("#10b981");
  const [destructiveColor, setDestructiveColor] = useState("#ef4444");
  const [mutedColor, setMutedColor] = useState("#f3f4f6");
  const [borderColor, setBorderColor] = useState("#e5e7eb");

  // Dark theme colors
  const [primaryColorDark, setPrimaryColorDark] = useState("#3b82f6");
  const [secondaryColorDark, setSecondaryColorDark] = useState("#8b5cf6");
  const [accentColorDark, setAccentColorDark] = useState("#10b981");
  const [destructiveColorDark, setDestructiveColorDark] = useState("#ef4444");
  const [mutedColorDark, setMutedColorDark] = useState("#1f2937");
  const [borderColorDark, setBorderColorDark] = useState("#374151");

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      const settings = await getSiteSettings();
      if (settings) {
        // Light theme colors
        setPrimaryColor(getValidColor(settings.brandColorPrimary, "#3b82f6"));
        setSecondaryColor(
          getValidColor(settings.brandColorSecondary, "#8b5cf6")
        );
        setAccentColor(getValidColor(settings.brandColorAccent, "#10b981"));
        setDestructiveColor(
          getValidColor(settings.brandColorDestructive, "#ef4444")
        );
        setMutedColor(getValidColor(settings.brandColorMuted, "#f3f4f6"));
        setBorderColor(getValidColor(settings.brandColorBorder, "#e5e7eb"));

        // Dark theme colors
        setPrimaryColorDark(
          getColorWithFallback(
            settings.brandColorPrimaryDark,
            settings.brandColorPrimary,
            "#3b82f6"
          )
        );
        setSecondaryColorDark(
          getColorWithFallback(
            settings.brandColorSecondaryDark,
            settings.brandColorSecondary,
            "#8b5cf6"
          )
        );
        setAccentColorDark(
          getColorWithFallback(
            settings.brandColorAccentDark,
            settings.brandColorAccent,
            "#10b981"
          )
        );
        setDestructiveColorDark(
          getColorWithFallback(
            settings.brandColorDestructiveDark,
            settings.brandColorDestructive,
            "#ef4444"
          )
        );
        setMutedColorDark(
          getValidColor(settings.brandColorMutedDark, "#1f2937")
        );
        setBorderColorDark(
          getValidColor(settings.brandColorBorderDark, "#374151")
        );
      }
      setIsLoading(false);
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    const result = await updateSiteSettings({
      brandColorPrimary: primaryColor,
      brandColorSecondary: secondaryColor,
      brandColorAccent: accentColor,
      brandColorDestructive: destructiveColor,
      brandColorMuted: mutedColor,
      brandColorBorder: borderColor,
      brandColorPrimaryDark: primaryColorDark,
      brandColorSecondaryDark: secondaryColorDark,
      brandColorAccentDark: accentColorDark,
      brandColorDestructiveDark: destructiveColorDark,
      brandColorMutedDark: mutedColorDark,
      brandColorBorderDark: borderColorDark,
    });

    if (result.success) {
      toast.success("Theme updated successfully!");
      window.location.reload();
    } else {
      toast.error("Failed to update theme.");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <p className="text-muted-foreground">Loading settings...</p>
      </div>
    );
  }

  const ColorInput = ({
    id,
    label,
    value,
    onChange,
    placeholder,
    description,
  }: {
    id: string;
    label: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    description: string;
  }) => (
    <div className="space-y-3">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-3">
        <div className="relative">
          <input
            className="h-12 w-12 cursor-pointer rounded border-2 border-border"
            id={`${id}-picker`}
            onChange={(e) => onChange(e.target.value)}
            style={{
              padding: 0,
            }}
            type="color"
            value={value}
          />
        </div>
        <Input
          className="font-mono"
          id={id}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          value={value}
        />
      </div>
      <p className="text-muted-foreground text-xs">{description}</p>
    </div>
  );

  const ColorPreview = ({
    primary,
    secondary,
    accent,
    destructive,
    muted,
    border,
    isDark = false,
  }: {
    primary: string;
    secondary: string;
    accent: string;
    destructive: string;
    muted: string;
    border: string;
    isDark?: boolean;
  }) => (
    <div className="flex flex-wrap gap-3">
      <Button style={{ backgroundColor: primary, color: "white" }}>
        Primary
      </Button>
      <Button
        style={{ borderColor: secondary, color: secondary }}
        variant="outline"
      >
        Secondary
      </Button>
      <Button style={{ backgroundColor: accent, color: "white" }}>
        Accent
      </Button>
      <Button style={{ backgroundColor: destructive, color: "white" }}>
        Destructive
      </Button>
      <div
        className={`rounded px-4 py-2 text-sm ${isDark ? "text-white" : "text-gray-900"}`}
        style={{ backgroundColor: muted, border: `1px solid ${border}` }}
      >
        Muted Background
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-bold text-3xl text-foreground">Theme Settings</h1>
        <p className="mt-2 text-muted-foreground">
          Customize your brand colors for both light and dark themes
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Brand Colors</CardTitle>
          <CardDescription>
            Configure separate color schemes for light and dark themes
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs className="w-full" defaultValue="light">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="light">Light Theme</TabsTrigger>
              <TabsTrigger value="dark">Dark Theme</TabsTrigger>
            </TabsList>

            <TabsContent className="mt-6 space-y-6" value="light">
              <div className="grid gap-4 md:grid-cols-2">
                <ColorInput
                  description="Main brand color for buttons and primary actions"
                  id="primary-light"
                  label="Primary Color"
                  onChange={setPrimaryColor}
                  placeholder="#3b82f6"
                  value={primaryColor}
                />
                <ColorInput
                  description="Secondary brand color for accents"
                  id="secondary-light"
                  label="Secondary Color"
                  onChange={setSecondaryColor}
                  placeholder="#8b5cf6"
                  value={secondaryColor}
                />
                <ColorInput
                  description="For highlights and success states"
                  id="accent-light"
                  label="Accent Color"
                  onChange={setAccentColor}
                  placeholder="#10b981"
                  value={accentColor}
                />
                <ColorInput
                  description="For delete buttons and error states"
                  id="destructive-light"
                  label="Destructive Color"
                  onChange={setDestructiveColor}
                  placeholder="#ef4444"
                  value={destructiveColor}
                />
                <ColorInput
                  description="For subtle backgrounds, disabled states, and main page background in light mode"
                  id="muted-light"
                  label="Muted Background"
                  onChange={setMutedColor}
                  placeholder="#f3f4f6"
                  value={mutedColor}
                />
                <ColorInput
                  description="For borders and dividers"
                  id="border-light"
                  label="Border Color"
                  onChange={setBorderColor}
                  placeholder="#e5e7eb"
                  value={borderColor}
                />
              </div>

              <div className="border-t pt-4">
                <Label className="mb-3 block">Light Theme Preview</Label>
                <div className="rounded-lg border border-gray-200 bg-white p-4">
                  <ColorPreview
                    accent={accentColor}
                    border={borderColor}
                    destructive={destructiveColor}
                    isDark={false}
                    muted={mutedColor}
                    primary={primaryColor}
                    secondary={secondaryColor}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent className="mt-6 space-y-6" value="dark">
              <div className="grid gap-4 md:grid-cols-2">
                <ColorInput
                  description="Main brand color for buttons and primary actions"
                  id="primary-dark"
                  label="Primary Color"
                  onChange={setPrimaryColorDark}
                  placeholder="#3b82f6"
                  value={primaryColorDark}
                />
                <ColorInput
                  description="Secondary brand color for accents"
                  id="secondary-dark"
                  label="Secondary Color"
                  onChange={setSecondaryColorDark}
                  placeholder="#8b5cf6"
                  value={secondaryColorDark}
                />
                <ColorInput
                  description="For highlights and success states"
                  id="accent-dark"
                  label="Accent Color"
                  onChange={setAccentColorDark}
                  placeholder="#10b981"
                  value={accentColorDark}
                />
                <ColorInput
                  description="For delete buttons and error states"
                  id="destructive-dark"
                  label="Destructive Color"
                  onChange={setDestructiveColorDark}
                  placeholder="#ef4444"
                  value={destructiveColorDark}
                />
                <ColorInput
                  description="For subtle backgrounds, disabled states, and main page background in dark mode"
                  id="muted-dark"
                  label="Muted Background"
                  onChange={setMutedColorDark}
                  placeholder="#1f2937"
                  value={mutedColorDark}
                />
                <ColorInput
                  description="For borders and dividers"
                  id="border-dark"
                  label="Border Color"
                  onChange={setBorderColorDark}
                  placeholder="#374151"
                  value={borderColorDark}
                />
              </div>

              <div className="border-t pt-4">
                <Label className="mb-3 block">Dark Theme Preview</Label>
                <div className="rounded-lg border border-gray-700 bg-gray-900 p-4">
                  <ColorPreview
                    accent={accentColorDark}
                    border={borderColorDark}
                    destructive={destructiveColorDark}
                    isDark={true}
                    muted={mutedColorDark}
                    primary={primaryColorDark}
                    secondary={secondaryColorDark}
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSave}>Save Changes</Button>
        </CardFooter>
      </Card>
    </div>
  );
}
