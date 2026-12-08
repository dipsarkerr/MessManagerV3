import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/auth-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/signup")({
  head: () => pageHead("Create an account", "Create a MessMate account to bring your mess's everyday details together."),
  component: () => <AuthPage mode="signup" />,
});
