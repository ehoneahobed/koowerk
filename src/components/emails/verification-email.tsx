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
} from "@react-email/components";

export function VerificationEmail({
  verificationUrl,
}: {
  verificationUrl: string;
  unsubscribeUrl: string;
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
                alt="GRANTED"
                className="mx-auto h-auto w-full max-w-[200px] object-cover"
                src="https://auth-system.com/assets/images/auth-system-logo.png"
              />
            </Section>

            <Section className="rounded-[8px] bg-white p-[24px] shadow-sm">
              <Heading className="mt-0 mb-[16px] font-bold text-[24px] text-gray-800">
                Verify your email address
              </Heading>

              <Text className="mb-[24px] text-[16px] text-gray-600">
                Thanks for signing up! Please verify your email address to
                complete your registration.
              </Text>

              <Button
                className="box-border block rounded-[4px] bg-black px-[20px] py-[12px] text-center font-medium text-white no-underline"
                href={verificationUrl}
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

              <Text className="mt-[8px] break-all text-[14px] text-blue-600">
                <Link
                  className="text-blue-600 no-underline"
                  href={verificationUrl}
                >
                  {verificationUrl}
                </Link>
              </Text>
            </Section>

            <Text className="mb-[24px] text-[#020304] text-[14px] leading-[22px]">
              Thank you for using AUTH SYSTEM to streamline your authentication
              process. We&apos;re committed to keeping your funding
              opportunities secure and accessible.
            </Text>

            <Hr className="my-[32px] border-gray-200" />

            <Text className="mb-[8px] text-center text-[12px] text-gray-600 leading-[18px]">
              AUTH SYSTEM is a modern authentication system built with Next.js,
              Better Auth, Prisma, and Tailwind CSS.
            </Text>

            <Text className="m-0 text-center text-[12px] text-gray-500 leading-[16px]">
              © 2025 AUTH SYSTEM. All rights reserved.
            </Text>

            <Section className="mt-[16px] text-center">
              <Text className="text-[#3B82F6] text-[12px] no-underline">
                <Link
                  className="text-[#3B82F6] no-underline"
                  href="https://auth-system.com"
                >
                  Visit AUTH SYSTEM
                </Link>
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

export default VerificationEmail;
