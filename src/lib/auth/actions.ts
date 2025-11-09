import { signIn } from "@/lib/auth-client";

type Props = {
  provider: "google" | "github" | "magic-link";
  email?: string;
  name?: string;
  from?: string;
};

export async function signInWithProvider({
  provider,
  email,
  from = "/portal",
  name,
}: Props) {
  if (provider === "magic-link") {
    if (!email) {
      throw new Error("Email is required for magic link sign in");
    }
    await signIn.magicLink({
      email,
      name,
      callbackURL: from,
    });

    return;
  }

  await signIn.social({
    provider,
    callbackURL: from,
  });
}
