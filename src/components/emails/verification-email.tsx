import * as React from "react"
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components"

export function VerificationEmail({
  verificationUrl,
}: {
  verificationUrl: string
  unsubscribeUrl: string
}) {
  return (
    <Html>
      <Head />
      <Preview>Verify your email address</Preview>
      <Tailwind>
        <Body className="bg-gray-100 font-sans">
          <Container className="mx-auto px-[12px] py-[20px]">
            <Section className="mb-[32px] text-center">
              <Img
                src="https://auth-system.com/assets/images/auth-system-logo.png"
                alt="GRANTED"
                className="mx-auto h-auto w-full max-w-[200px] object-cover"
              />
            </Section>

            <Section className="rounded-[8px] bg-white p-[24px] shadow-sm">
              <Heading className="mt-0 mb-[16px] text-[24px] font-bold text-gray-800">
                Verify your email address
              </Heading>

              <Text className="mb-[24px] text-[16px] text-gray-600">
                Thanks for signing up! Please verify your email address to
                complete your registration.
              </Text>

              <Button
                href={verificationUrl}
                className="box-border block rounded-[4px] bg-black px-[20px] py-[12px] text-center font-medium text-white no-underline"
              >
                Verify Email Address
              </Button>

              <Text className="mt-[24px] text-[14px] text-gray-600">
                If you didn&apos;t create an account, you can safely ignore this
                email.
              </Text>

              <Text className="mt-[16px] text-[14px] text-gray-600">
                If the button above doesn&apos;t work, copy and paste this link
                into your browser:
              </Text>

              <Text className="mt-[8px] text-[14px] break-all text-blue-600">
                <Link
                  href={verificationUrl}
                  className="text-blue-600 no-underline"
                >
                  {verificationUrl}
                </Link>
              </Text>
            </Section>

            <Text className="mb-[24px] text-[14px] leading-[22px] text-[#020304]">
              Thank you for using AUTH SYSTEM to streamline your authentication
              process. We&apos;re committed to keeping your funding
              opportunities secure and accessible.
            </Text>

            <Hr className="my-[32px] border-gray-200" />

            <Text className="mb-[8px] text-center text-[12px] leading-[18px] text-gray-600">
              AUTH SYSTEM is a modern authentication system built with Next.js,
              Better Auth, Prisma, and Tailwind CSS.
            </Text>

            <Text className="m-0 text-center text-[12px] leading-[16px] text-gray-500">
              © 2025 AUTH SYSTEM. All rights reserved.
            </Text>

            <Section className="mt-[16px] text-center">
              <Text className="text-[12px] text-[#3B82F6] no-underline">
                <Link
                  href="https://auth-system.com"
                  className="text-[#3B82F6] no-underline"
                >
                  Visit AUTH SYSTEM
                </Link>
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  )
}

export default VerificationEmail
