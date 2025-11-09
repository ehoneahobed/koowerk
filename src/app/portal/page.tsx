import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";

import { redirectAfterLogin } from "@/lib/utils";

export default async function PortalPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal" }));
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-4 font-bold text-2xl">
        Welcome, {session.user.name || session.user.email}
      </h1>
      <div className="rounded-lg bg-white p-6 shadow">
        <p className="text-gray-600">
          You are successfully logged in to the portal.
        </p>
      </div>
    </div>
  );
}
