import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/login")({
  head: () => pageHead("Sign in", "Sign in to MessMate to keep your mess organized."),
  component: () => <AuthPage mode="login" />,
});
