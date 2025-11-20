import { redirect } from "next/navigation";
import { getCurrentUser } from "@/actions/get-current-user";
import { getSession } from "@/actions/get-session";
import { redirectAfterLogin } from "@/lib/utils";
import { ProfileForm } from "./profile-form";

export default async function ProfilePage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/settings/profile" }));
  }

  // Get full user data including profile fields
  const user = await getCurrentUser();

  if (!user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/settings/profile" }));
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-bold text-2xl text-foreground">Edit Profile</h1>
        <p className="mt-1 text-muted-foreground text-sm">
          You may also edit your profile
        </p>
      </div>

      {/* Profile Form */}
      <ProfileForm user={user} />
    </div>
  );
}
