"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";

export default function BillingPage() {
  const { data: session } = useSession();
  const _router = useRouter();

  const handleManageSubscription = async () => {
    const user = session?.user;
    if (!(user && "stripeCustomerId" in user && user.stripeCustomerId)) {
      toast.error("No subscription found");
      return;
    }

    try {
      const response = await fetch("/api/portal", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          returnUrl: window.location.href,
        }),
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Failed to open portal");
      }
    } catch (_error) {
      toast.error("Something went wrong");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-bold text-3xl text-foreground">Billing</h1>
      <Card>
        <CardHeader>
          <CardTitle>Subscription Plan</CardTitle>
          <CardDescription>
            Manage your subscription and billing details.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-lg">
            Current Plan: <span className="font-bold">Free</span>
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleManageSubscription}>
            Manage Subscription
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
