import { Compass } from "lucide-react";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { ActiveSessionsList } from "@/components/koowerk/active-sessions-list";
import { redirectAfterLogin } from "@/lib/utils";

export default async function DiscoverPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/discover" }));
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3">
          <Compass className="h-6 w-6 text-primary" />
          <h1 className="font-bold text-3xl text-foreground">
            Discover Sessions
          </h1>
        </div>
        <p className="mt-1 text-muted-foreground text-sm">
          Find and join active focus sessions from any pod. Jump in and focus
          together!
        </p>
      </div>

      <ActiveSessionsList />
    </div>
  );
}
