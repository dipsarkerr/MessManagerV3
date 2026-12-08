import { createFileRoute } from "@tanstack/react-router";

import { ForgotPasswordPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/forgot-password")({
  head: () =>
    pageHead("Forgot password", "Request a password reset link for your MessMate account."),
  component: ForgotPasswordPage,
});
