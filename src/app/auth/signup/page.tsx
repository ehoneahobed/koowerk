import type { Route } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/actions/get-session";

import { CredentialSignUpForm } from "@/components/auth/credential-signup-form";

export default async function SignUpPage(props: PageProps<"/auth/signup">) {
  const { callbackUrl } = await props.searchParams;

  const session = await getSession();

  if (session) {
    redirect("/portal");
  }

  return (
    <div className="flex flex-col space-y-4">
      <div className="text-center">
        <h1 className="font-semibold text-2xl tracking-tight">
          Create an account
        </h1>
        <p className="text-muted-foreground text-sm">
          Enter your details below to create your account
        </p>
      </div>
      <CredentialSignUpForm
        searchParams={{ callbackURL: callbackUrl as Route }}
      />
    </div>
  );
}
