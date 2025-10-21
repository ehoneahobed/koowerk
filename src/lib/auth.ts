import { checkout, polar, portal, usage, webhooks } from "@polar-sh/better-auth"
import { Polar } from "@polar-sh/sdk"
import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"
import { lastLoginMethod, magicLink, twoFactor } from "better-auth/plugins"

import { PasswordResetAlert, VerificationEmail } from "@/components/emails"

import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/send-email"

const polarClient = new Polar({
  accessToken: process.env.POLAR_ACCESS_TOKEN,
  server: "sandbox",
})

export const auth = betterAuth({
  appName: "Auth System",
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Reset your password",
        react: PasswordResetAlert({ resetUrl: url, userEmail: user.email }),
      })
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const host = new URL(url).host

      await sendEmail({
        to: user.email,
        subject: "Verify your email address",
        react: VerificationEmail({
          verificationUrl: url,
          unsubscribeUrl: `${host}/unsubscribe`,
        }),
      })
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
        const { host } = new URL(url)

        await sendEmail({
          to: email,
          subject: "Sign in to GRANTED",
          react: VerificationEmail({
            verificationUrl: url,
            unsubscribeUrl: `${host}/unsubscribe`,
          }),
        })
      },
    }),
    twoFactor(),
    lastLoginMethod(),
    polar({
      client: polarClient,
      createCustomerOnSignUp: true,
      use: [
        checkout({
          products: [
            {
              productId: process.env.POLAR_PRO_PRODUCT_ID as string,
              slug: "starter", // Custom slug for easy reference in Checkout URL, e.g. /checkout/pro
            },
            {
              productId: process.env.POLAR_PREMIUM_PRODUCT_ID as string,
              slug: "premium",
            },
          ],
          successUrl: "/success?checkout_id={CHECKOUT_ID}",
          authenticatedUsersOnly: true,
        }),
        portal(),
        usage(),
        webhooks({
          secret: process.env.POLAR_WEBHOOK_SECRET as string,
          onCheckoutCreated: async (payload) => {
            console.log(payload)
          },
          onSubscriptionCreated: async (payload) => {
            console.log(payload)
          },
          onCustomerStateChanged: async (payload) => {
            console.log(payload)
          },
          onOrderPaid: async (payload) => {
            console.log(payload)
          },
          onPayload: async (payload) => {
            console.log(payload)
          },
        }),
      ],
    }),
  ],
})
