import type { Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";

import { CredentialSignInForm } from "@/components/auth/credential-signin-form";
import { SocialLoginButtons } from "@/components/auth/social-login-buttons";

export default async function SignInPage(props: PageProps<"/auth/signin">) {
  const { callbackUrl } = await props.searchParams;

  const showCredentials =
    process.env.NEXT_PUBLIC_AUTH_CREDENTIALS_ENABLED === "true";
  const showSocialOrEmail =
    process.env.NEXT_PUBLIC_AUTH_GITHUB_ENABLED === "true" ||
    process.env.NEXT_PUBLIC_AUTH_GOOGLE_ENABLED === "true" ||
    process.env.NEXT_PUBLIC_AUTH_EMAIL_ENABLED === "true";

  const session = await getSession();

  if (session) {
    redirect("/portal");
  }

  return (
    <div className="flex flex-col space-y-4">
      <div className="text-center">
        <h1 className="font-semibold text-2xl tracking-tight">Welcome back</h1>
        <p className="text-muted-foreground text-sm">
          Sign in to your account to continue
        </p>
      </div>

      {showCredentials && (
        <CredentialSignInForm callbackUrl={callbackUrl as Route} />
      )}

      {showCredentials && showSocialOrEmail && (
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t" />
          </div>
          <div className="relative flex justify-center text-sm">
            <span className="bg-background px-2 text-muted-foreground">
              Or continue with
            </span>
          </div>
        </div>
      )}

      {showSocialOrEmail && (
        <SocialLoginButtons searchParams={{ from: callbackUrl as Route }} />
      )}

      {showCredentials && (
        <p className="px-8 text-center text-muted-foreground text-sm">
          Don&apos;t have an account?{" "}
          <Link
            className="underline underline-offset-4 hover:text-primary"
            href="/auth/signup"
          >
            Sign up
          </Link>
        </p>
      )}
    </div>
  );
}
