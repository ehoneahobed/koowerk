"use client";

import { FaGithub, FaGoogle } from "react-icons/fa";
import { MdEmail } from "react-icons/md";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithProvider } from "@/lib/auth/actions";
import { getLastUsedLoginMethod } from "@/lib/auth-client";

export function SocialLoginButtons({
  searchParams,
}: {
  searchParams?: { from?: string };
}) {
  const showGithub = process.env.NEXT_PUBLIC_AUTH_GITHUB_ENABLED === "true";
  const showGoogle = process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true";
  const showEmail = process.env.NEXT_PUBLIC_AUTH_EMAIL_ENABLED === "true";
  const lastLoginMethod = getLastUsedLoginMethod();

  const showSocial = showGithub || showGoogle;

  const handleEmailSubmit = async (formData: FormData) => {
    const email = formData.get("email") as string;
    await signInWithProvider({
      provider: "magic-link",
      email,
      from: searchParams?.from,
    });
  };

  if (!(showSocial || showEmail)) {
    return null;
  }

  return (
    <div className="flex flex-col space-y-4">
      {showSocial && (
        <div className="flex flex-col space-y-2">
          {showGithub && (
            <form
              action={() =>
                signInWithProvider({
                  provider: "github",
                  from: searchParams?.from,
                })
              }
            >
              <Button
                className="relative flex w-full items-center justify-center gap-2"
                type="submit"
                variant="outline"
              >
                <FaGithub className="h-5 w-5" />
                <span>Continue with GitHub</span>
                {lastLoginMethod === "github" && (
                  <Badge
                    className="-top-3 -right-3 absolute z-10"
                    variant="outline"
                  >
                    Last used
                  </Badge>
                )}
              </Button>
            </form>
          )}
          {showGoogle && (
            <form
              action={() =>
                signInWithProvider({
                  provider: "google",
                  from: searchParams?.from,
                })
              }
            >
              <Button
                className="relative flex w-full items-center justify-center gap-2"
                type="submit"
                variant="outline"
              >
                <FaGoogle className="h-5 w-5" />
                <span>Continue with Google</span>
                {lastLoginMethod === "google" && (
                  <Badge
                    className="-top-3 -right-3 absolute z-10"
                    variant="outline"
                  >
                    Last used
                  </Badge>
                )}
              </Button>
            </form>
          )}
        </div>
      )}

      {showSocial && showEmail && (
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-background px-2 text-muted-foreground">Or</span>
          </div>
        </div>
      )}

      {showEmail && (
        <form action={handleEmailSubmit} className="space-y-2">
          <Input
            name="email"
            placeholder="name@example.com"
            required
            type="email"
          />
          <Button
            className="relative flex w-full items-center justify-center gap-2"
            type="submit"
            variant="outline"
          >
            <MdEmail className="h-5 w-5" />
            <span>Continue with Email</span>
            {lastLoginMethod === "email" && (
              <Badge
                className="-top-3 -right-3 absolute z-10"
                variant="outline"
              >
                Last used
              </Badge>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
