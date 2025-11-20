import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";
import { getUserPods } from "@/actions/koowerk/pods";
import { CreatePodForm } from "@/components/koowerk/create-pod-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { redirectAfterLogin } from "@/lib/utils";

export default async function OnboardingPage() {
  const session = await getSession();

  if (!session?.user) {
    redirect(redirectAfterLogin({ callbackUrl: "/portal/onboarding" }));
  }

  // Fetch full user to get timezone
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { timezone: true },
  });

  // Check if user has timezone set
  if (!user?.timezone || user.timezone === "UTC") {
    redirect("/portal/settings/profile");
  }

  // Check if user already has pods
  const pods = await getUserPods(session.user.id);

  if (pods.length > 0) {
    redirect("/portal");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="text-center">
        <h1 className="font-bold text-3xl text-foreground">
          Welcome to Koowerk!
        </h1>
        <p className="mt-2 text-muted-foreground">
          Get started by creating or joining an accountability pod
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Your First Pod</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-muted-foreground text-sm">
            Create a pod to start your accountability journey. You can invite
            others to join later.
          </p>
          <CreatePodForm />
        </CardContent>
      </Card>

      <div className="text-center">
        <p className="mb-4 text-muted-foreground text-sm">
          Already have a pod invite link?
        </p>
        <Link href="/portal/pods">
          <Button variant="outline">Go to Pods</Button>
        </Link>
      </div>
    </div>
  );
}
