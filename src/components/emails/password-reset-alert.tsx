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
} from "@react-email/components";

export function PasswordResetAlert(props: {
  resetUrl: string;
  userEmail: string;
}) {
  const { resetUrl, userEmail } = props;

  return (
    <Html dir="ltr" lang="en">
      <Tailwind>
        <Head />
        <Preview>Password reset requested for your GRANTED account</Preview>
        <Body className="bg-[#F6F8FA] py-[40px] font-sans">
          <Container className="mx-auto max-w-[600px] rounded-[8px] bg-[#FFFFFF] px-[32px] py-[40px] shadow-sm">
            {/* Logo */}
            <Section className="mb-[32px] text-center">
              <Img
                alt="GRANTED"
                className="mx-auto h-auto w-full max-w-[200px] object-cover"
                src="https://grantedtech.ca/assets/images/granted-logo.png"
              />
            </Section>

            {/* Main Content */}
            <Section>
              <Heading className="mb-[24px] text-center font-bold text-[#020304] text-[24px]">
                Password Reset Requested
              </Heading>

              <Text className="mb-[16px] text-[#020304] text-[16px] leading-[24px]">
                Hello,
              </Text>

              <Text className="mb-[16px] text-[#020304] text-[16px] leading-[24px]">
                We received a request to reset the password for your GRANTED
                account associated with <strong>{userEmail}</strong>.
              </Text>

              <Text className="mb-[24px] text-[#020304] text-[16px] leading-[24px]">
                If you initiated this request, please click the button below to
                complete your password reset. This link will expire in 24 hours
                for security purposes.
              </Text>

              {/* Reset Button */}
              <Section className="mb-[32px] text-center">
                <Button
                  className="box-border inline-block rounded-[6px] bg-[#3B82F6] px-[32px] py-[12px] font-medium text-[16px] text-white no-underline"
                  href={resetUrl}
                >
                  Reset Your Password
                </Button>
              </Section>

              <Text className="mb-[16px] text-[#020304] text-[16px] leading-[24px]">
                If the button above doesn&apos;t work, you can copy and paste
                this link into your browser:
              </Text>

              <Text className="mb-[24px] break-all text-[#3B82F6] text-[14px] leading-[20px]">
                <Link className="text-[#3B82F6] no-underline" href={resetUrl}>
                  {resetUrl}
                </Link>
              </Text>

              {/* Security Notice */}
              <Section className="mb-[24px] rounded-[6px] bg-[#F6F8FA] p-[16px]">
                <Text className="mb-[8px] font-medium text-[#020304] text-[14px] leading-[20px]">
                  Security Notice:
                </Text>
                <Text className="m-0 text-[#020304] text-[14px] leading-[20px]">
                  If you did not request this password reset, please ignore this
                  email. Your account remains secure and no changes have been
                  made.
                </Text>
              </Section>

              <Text className="mb-[8px] text-[#020304] text-[16px] leading-[24px]">
                Need help? Contact our support team at{" "}
                <Link
                  className="text-[#3B82F6] no-underline"
                  href="mailto:support@grantedtech.ca"
                >
                  support@grantedtech.ca
                </Link>
              </Text>

              <Text className="text-[#020304] text-[16px] leading-[24px]">
                Best regards,
                <br />
                The GRANTED Team
              </Text>
            </Section>

            {/* Footer */}
            <Section className="mt-[32px] border-[#E5E7EB] border-t border-solid pt-[24px]">
              <Text className="mb-[8px] text-center text-[#6B7280] text-[12px] leading-[16px]">
                AI-powered grant management platform helping organizations find,
                apply for, and manage funding opportunities.
              </Text>
              <Text className="mb-[8px] text-center text-[#6B7280] text-[12px] leading-[16px]">
                <Link
                  className="text-[#3B82F6] no-underline"
                  href="https://grantedtech.ca"
                >
                  Visit GRANTED
                </Link>
                {" | "}
                <Link
                  className="text-[#3B82F6] no-underline"
                  href="https://grantedtech.ca/unsubscribe"
                >
                  Unsubscribe
                </Link>
              </Text>
              <Text className="m-0 text-center text-[#6B7280] text-[12px] leading-[16px]">
                © 2025 GRANTED. All rights reserved.
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}

PasswordResetAlert.PreviewProps = {
  resetUrl: "https://grantedtech.ca/reset-password?token=abc123def456",
  userEmail: "gideonaddoofori@gmail.com",
};

export default PasswordResetAlert;
