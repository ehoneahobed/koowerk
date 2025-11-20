import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { redirectAfterLogin } from "@/lib/utils";
import { ThemeSettingsClient } from "./theme-settings-client";

export default async function ThemeSettingsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/settings/theme" }));
  }

  return <ThemeSettingsClient />;
}
