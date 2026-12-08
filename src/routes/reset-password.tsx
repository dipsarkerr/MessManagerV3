import { createFileRoute } from "@tanstack/react-router";

import { ResetPasswordPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/reset-password")({
  head: () => pageHead("Reset password", "Choose a new password for your MessMate account."),
  component: ResetPasswordPage,
});
