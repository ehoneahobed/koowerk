import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/get-current-user";
import { getSession } from "@/actions/get-session";
import { isAdmin } from "@/lib/rbac";
import { redirectAfterLogin } from "@/lib/utils";
import { ThemeSettingsClient } from "./theme-settings-client";

export default async function ThemeSettingsPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/settings/theme" }));
  }

  // Get full user data to check role (session.user doesn't include role)
  const user = await getCurrentUser();

  if (!user) {
    redirect("/portal/settings");
  }

  if (!isAdmin(user)) {
    redirect("/portal/settings");
  }

  return <ThemeSettingsClient />;
}
