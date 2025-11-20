import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { lastLoginMethod, magicLink, twoFactor } from "better-auth/plugins";

import { PasswordResetAlert, VerificationEmail } from "@/components/emails";

import { prisma } from "@/lib/prisma";
import { sendEmail } from "@/lib/send-email";

export const auth = betterAuth({
  appName: "Auth System",
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: process.env.NODE_ENV !== "development",
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your password",
        react: PasswordResetAlert({ resetUrl: url, userEmail: user.email }),
      });
    },
  },
  emailVerification: {
    sendOnSignUp: process.env.NODE_ENV !== "development",
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const host = new URL(url).host;

      await sendEmail({
        to: user.email,
        subject: "Verify your email address",
        react: VerificationEmail({
          verificationUrl: url,
          unsubscribeUrl: `${host}/unsubscribe`,
        }),
      });
    },
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    },
  },
  account: {
    accountLinking: {
      enable: true,
      trustedProviders: ["google", "email-password"],
      allowDifferentEmails: false,
    },
  },
  advanced: {
    database: {
      generateId: false,
    },
  },
  plugins: [
    magicLink({
      sendMagicLink: async ({ email, url }) => {
        const { host } = new URL(url);

        await sendEmail({
          to: email,
          subject: "Sign in to GRANTED",
          react: VerificationEmail({
            verificationUrl: url,
            unsubscribeUrl: `${host}/unsubscribe`,
          }),
        });
      },
    }),
    twoFactor(),
    lastLoginMethod(),
  ],
});
