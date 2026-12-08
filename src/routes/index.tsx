import { createFileRoute } from "@tanstack/react-router";

import { LandingPage } from "@/components/landing-page";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/")({
  head: () => pageHead("Mess management, made simpler", "Keep meals, bazar, deposits, and monthly mess accounts together with MessMate."),
  component: LandingPage,
});
