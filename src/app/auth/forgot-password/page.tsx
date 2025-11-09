import type { Metadata } from "next";

import { Logo } from "@/components/logo";

import { ForgotPasswordForm } from "./client";

export const metadata: Metadata = {
  title: "Forgot Password",
  description: "Forgot Password ",
};

export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
      <div className="mb-8 flex flex-col items-center justify-center text-center">
        <Logo className="mb-3" />
        <h3 className="font-semibold text-gray-800 text-lg">
          Reset your password
        </h3>
        <p className="mt-2 text-gray-600 text-sm">
          Enter your email address and we&apos;ll send you a link to reset your
          password.
        </p>
      </div>
      <div className="w-full max-w-md p-4">
        <ForgotPasswordForm />
      </div>
    </div>
  );
}
