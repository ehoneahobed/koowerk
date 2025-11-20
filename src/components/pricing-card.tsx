"use client";

import { Check } from "lucide-react";
import type { Route } from "next";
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
import { useSession } from "@/lib/auth-client"; // Assuming client-side auth hook exists or using next-auth/react
import { cn } from "@/lib/utils";

type PricingCardProps = {
  title: string;
  price: string;
  description: string;
  features: string[];
  priceId: string;
  isPopular?: boolean;
};

export function PricingCard({
  title,
  price,
  description,
  features,
  priceId,
  isPopular,
}: PricingCardProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const handleSubscribe = async () => {
    if (!session?.user) {
      router.push("/auth/sign-in" as Route);
      return;
    }

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          priceId,
          returnUrl: `${window.location.origin}/portal`,
        }),
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast.error("Failed to start checkout");
      }
    } catch (_error) {
      toast.error("Something went wrong");
    }
  };

  return (
    <Card
      className={cn(
        "hover-lift flex w-[350px] flex-col transition-smooth",
        isPopular
          ? "border-2 border-primary shadow-medium hover:shadow-strong"
          : "hover:border-primary/30 hover:shadow-medium"
      )}
    >
      <CardHeader>
        <CardTitle className="font-bold text-2xl tracking-tight">
          {title}
        </CardTitle>
        <CardDescription className="leading-relaxed">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="mb-4 font-bold text-4xl tracking-tight">
          {price}
          <span className="font-normal text-muted-foreground text-sm">
            /month
          </span>
        </div>
        <ul className="space-y-3">
          {features.map((feature) => (
            <li className="flex items-center gap-3" key={feature}>
              <div className="rounded-full bg-accent/20 p-1">
                <Check className="h-4 w-4 text-accent" />
              </div>
              <span className="text-sm leading-relaxed">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        <Button className="w-full" onClick={handleSubscribe}>
          {price === "Free" ? "Get Started" : "Subscribe"}
        </Button>
      </CardFooter>
    </Card>
  );
}
