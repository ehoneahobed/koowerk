import { polarClient } from "@polar-sh/better-auth";
import { createAuthClient } from "better-auth/client";
import {
  lastLoginMethodClient,
  magicLinkClient,
  twoFactorClient,
} from "better-auth/client/plugins";
import { toast } from "sonner";

const authClient = createAuthClient({
  plugins: [
    magicLinkClient(),
    twoFactorClient({
      onTwoFactorRedirect: () => {
        const searchParams = new URLSearchParams(window.location.search);
        const from = searchParams.get("from");

        const target = new URL("/auth/2fa", window.location.origin);

        if (from) {
          target.searchParams.set("from", from);
        }

        window.location.href = target.toString();
      },
    }),
    lastLoginMethodClient(),
    polarClient(),
  ],
  fetchOptions: {
    onError(e) {
      if (e.error.status === 429) {
        toast.error("Too many requests. Please try again later.");
      }
    },
  },
});

export const {
  signIn,
  signUp,
  signOut,
  magicLink,
  getSession,
  getLastUsedLoginMethod,
  requestPasswordReset,
  resetPassword,
  changePassword,
  twoFactor,
  $fetch,
  changeEmail,
  checkout,
  customer,
} = authClient;
