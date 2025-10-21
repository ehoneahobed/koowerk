import * as React from "react"
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components"

export function PasswordResetAlert(props: {
  resetUrl: string
  userEmail: string
}) {
  const { resetUrl, userEmail } = props

  return (
    <Html lang="en" dir="ltr">
      <Tailwind>
        <Head />
        <Preview>Password reset requested for your GRANTED account</Preview>
        <Body className="bg-[#F6F8FA] py-[40px] font-sans">
          <Container className="mx-auto max-w-[600px] rounded-[8px] bg-[#FFFFFF] px-[32px] py-[40px] shadow-sm">
            {/* Logo */}
            <Section className="mb-[32px] text-center">
              <Img
                src="https://grantedtech.ca/assets/images/granted-logo.png"
                alt="GRANTED"
                className="mx-auto h-auto w-full max-w-[200px] object-cover"
              />
            </Section>

            {/* Main Content */}
            <Section>
              <Heading className="mb-[24px] text-center text-[24px] font-bold text-[#020304]">
                Password Reset Requested
              </Heading>

              <Text className="mb-[16px] text-[16px] leading-[24px] text-[#020304]">
                Hello,
              </Text>

              <Text className="mb-[16px] text-[16px] leading-[24px] text-[#020304]">
                We received a request to reset the password for your GRANTED
                account associated with <strong>{userEmail}</strong>.
              </Text>

              <Text className="mb-[24px] text-[16px] leading-[24px] text-[#020304]">
                If you initiated this request, please click the button below to
                complete your password reset. This link will expire in 24 hours
                for security purposes.
              </Text>

              {/* Reset Button */}
              <Section className="mb-[32px] text-center">
                <Button
                  href={resetUrl}
                  className="box-border inline-block rounded-[6px] bg-[#3B82F6] px-[32px] py-[12px] text-[16px] font-medium text-white no-underline"
                >
                  Reset Your Password
                </Button>
              </Section>

              <Text className="mb-[16px] text-[16px] leading-[24px] text-[#020304]">
                If the button above doesn&apos;t work, you can copy and paste
                this link into your browser:
              </Text>

              <Text className="mb-[24px] text-[14px] leading-[20px] break-all text-[#3B82F6]">
                <Link href={resetUrl} className="text-[#3B82F6] no-underline">
                  {resetUrl}
                </Link>
              </Text>

              {/* Security Notice */}
              <Section className="mb-[24px] rounded-[6px] bg-[#F6F8FA] p-[16px]">
                <Text className="mb-[8px] text-[14px] leading-[20px] font-medium text-[#020304]">
                  Security Notice:
                </Text>
                <Text className="m-0 text-[14px] leading-[20px] text-[#020304]">
                  If you did not request this password reset, please ignore this
                  email. Your account remains secure and no changes have been
                  made.
                </Text>
              </Section>

              <Text className="mb-[8px] text-[16px] leading-[24px] text-[#020304]">
                Need help? Contact our support team at{" "}
                <Link
                  href="mailto:support@grantedtech.ca"
                  className="text-[#3B82F6] no-underline"
                >
                  support@grantedtech.ca
                </Link>
              </Text>

              <Text className="text-[16px] leading-[24px] text-[#020304]">
                Best regards,
                <br />
                The GRANTED Team
              </Text>
            </Section>

            {/* Footer */}
            <Section className="mt-[32px] border-t border-solid border-[#E5E7EB] pt-[24px]">
              <Text className="mb-[8px] text-center text-[12px] leading-[16px] text-[#6B7280]">
                AI-powered grant management platform helping organizations find,
                apply for, and manage funding opportunities.
              </Text>
              <Text className="mb-[8px] text-center text-[12px] leading-[16px] text-[#6B7280]">
                <Link
                  href="https://grantedtech.ca"
                  className="text-[#3B82F6] no-underline"
                >
                  Visit GRANTED
                </Link>
                {" | "}
                <Link
                  href="https://grantedtech.ca/unsubscribe"
                  className="text-[#3B82F6] no-underline"
                >
                  Unsubscribe
                </Link>
              </Text>
              <Text className="m-0 text-center text-[12px] leading-[16px] text-[#6B7280]">
                © 2025 GRANTED. All rights reserved.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  )
}

PasswordResetAlert.PreviewProps = {
  resetUrl: "https://grantedtech.ca/reset-password?token=abc123def456",
  userEmail: "gideonaddoofori@gmail.com",
}

export default PasswordResetAlert
