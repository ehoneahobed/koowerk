import type * as React from "react";
import { Resend } from "resend";
import { env } from "@/lib/env";

const resend = new Resend(env.RESEND_API_KEY);

type SendEmailProps = {
  from?: string;
  to: string | string[];
  replyTo?: string;
  subject: string;
  react?: React.ReactElement;
  text?: string;
};

export async function sendEmail({
  from,
  to,
  replyTo,
  subject,
  react,
  text,
}: SendEmailProps) {
  const data = await resend.emails.send({
    // Sender email address. To include a friendly name, use the format "Your Name <sender@domain.com>"
    from: from ?? env.SENDER_EMAIL_ADDRESS,
    to,
    replyTo,
    subject,
    react,
    text,
  });

  return data;
}
