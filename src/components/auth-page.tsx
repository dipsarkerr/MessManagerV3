import type { FormEvent, ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDollarSign,
  ShoppingBasket,
  Soup,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PublicBrand } from "@/components/public-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase, supabaseConfigured, useAuth } from "@/lib/auth";

type AuthMode = "login" | "signup";

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === "signup";
  const navigate = useNavigate();
  const { user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);

  useEffect(() => {
    if (user) void navigate({ to: "/dashboard", replace: true });
  }, [navigate, user]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");

    if (isSignUp && password !== form.get("confirmPassword")) {
      toast.error("Those passwords don't match yet.");
      return;
    }

    if (!supabase) {
      toast.error(
        "Supabase is not configured yet. Add the project URL and publishable key to .env.local.",
      );
      return;
    }

    setSubmitting(true);
    setConfirmationPending(false);
    setAlreadyRegistered(false);
    try {
      if (isSignUp) {
        const fullName = String(form.get("fullName") ?? "").trim();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });
        if (error) {
          if (/already registered|already exists/i.test(error.message)) {
            setAlreadyRegistered(true);
            return;
          }
          throw error;
        }

        // Supabase masks duplicate signups when email confirmation is enabled.
        if (data.user?.identities?.length === 0) {
          setAlreadyRegistered(true);
          return;
        }

        if (data.session) {
          toast.success("Your account is ready");
          await navigate({ to: "/dashboard" });
        } else {
          setConfirmationPending(true);
          toast.success("Check your email to confirm your account");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Signed in successfully");
        await navigate({ to: "/dashboard" });
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Account access failed. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-background text-foreground lg:p-5">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[0.92fr_1.08fr] lg:overflow-hidden lg:rounded-3xl lg:border lg:border-border lg:bg-card lg:shadow-xl lg:shadow-primary/5">
        <aside className="relative overflow-hidden bg-primary px-6 py-7 text-primary-foreground sm:px-10 sm:py-9 lg:px-12 lg:py-12">
          <div
            aria-hidden="true"
            className="absolute -right-28 -top-24 size-80 rounded-full border border-primary-foreground/10"
          />
          <div
            aria-hidden="true"
            className="absolute -right-12 -top-8 size-48 rounded-full border border-primary-foreground/10"
          />
          <div className="relative flex h-full flex-col">
            <Link
              to="/"
              className="inline-flex w-fit items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground"
            >
              <img
                src="/favicon.svg"
                alt=""
                width={36}
                height={36}
                className="size-9 rounded-lg bg-primary-foreground/10 p-1"
              />
              <span className="text-xl font-semibold tracking-tight">MessMate</span>
            </Link>
            <div className="my-12 max-w-md sm:my-16 lg:my-auto lg:py-16">
              <p className="text-sm font-medium text-primary-foreground/70">
                A better rhythm for shared living
              </p>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                Everything your mess runs on, in one place.
              </h1>
              <p className="mt-5 leading-7 text-primary-foreground/75">
                Keep meals, bazar, deposits, and the people behind them connected.
              </p>
              <div className="mt-8 space-y-4">
                {[
                  { icon: Soup, text: "Clear daily meal records" },
                  { icon: ShoppingBasket, text: "Shared bazar and expenses" },
                  { icon: CircleDollarSign, text: "A simple monthly picture" },
                ].map(({ icon: Icon, text }) => (
                  <div
                    key={text}
                    className="flex items-center gap-3 text-sm text-primary-foreground/90"
                  >
                    <span className="grid size-8 place-items-center rounded-lg bg-primary-foreground/10">
                      <Icon className="size-4" />
                    </span>
                    {text}
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden items-center gap-3 border-t border-primary-foreground/15 pt-5 text-xs text-primary-foreground/70 sm:flex">
              <Users className="size-4" /> Made for the people who share a home.
            </div>
          </div>
        </aside>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10 sm:py-14 lg:px-12">
          <div className="w-full max-w-md">
            <Link
              to="/"
              className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-4" /> Back to home
            </Link>
            <p className="text-sm font-semibold text-primary">
              {isSignUp ? "GET STARTED" : "WELCOME BACK"}
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              {isSignUp ? "Create your account" : "Sign in to MessMate"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {isSignUp
                ? "Start bringing your mess's everyday details together."
                : "Pick up where your mess left off."}
            </p>

            {!supabaseConfigured ? (
              <div
                className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-sm leading-5 text-foreground"
                role="note"
              >
                <span className="font-semibold">Setup needed.</span> Add your Supabase project URL
                and publishable key to the local <code>.env.local</code> file to enable accounts.
              </div>
            ) : confirmationPending ? (
              <div
                className="mt-6 rounded-xl border border-primary/20 bg-accent p-3.5 text-sm leading-5 text-foreground"
                role="status"
              >
                Your account was created. Open the confirmation link in your email, then return here
                to sign in.
              </div>
            ) : null}

            <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
              {isSignUp ? (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input
                    id="fullName"
                    name="fullName"
                    autoComplete="name"
                    placeholder="Your name"
                    required
                  />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="password">Password</Label>
                  {!isSignUp ? (
                    <Link
                      to="/forgot-password"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </Link>
                  ) : null}
                </div>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                />
              </div>
              {isSignUp ? (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    minLength={8}
                    required
                  />
                </div>
              ) : null}
              {alreadyRegistered ? (
                <div
                  className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm leading-5"
                  role="alert"
                >
                  This email is already registered.{" "}
                  <Link to="/login" className="font-semibold text-primary hover:underline">
                    Sign in
                  </Link>{" "}
                  or{" "}
                  <Link
                    to="/forgot-password"
                    className="font-semibold text-primary hover:underline"
                  >
                    reset your password
                  </Link>
                  .
                </div>
              ) : null}
              <Button
                type="submit"
                size="lg"
                className="mt-2 h-11 w-full rounded-lg"
                disabled={submitting || !supabaseConfigured}
              >
                {submitting ? "Please wait…" : isSignUp ? "Create account" : "Sign in"}{" "}
                <ArrowRight />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {isSignUp ? "Already have an account?" : "New to MessMate?"}{" "}
              <Link
                to={isSignUp ? "/login" : "/signup"}
                className="font-semibold text-primary hover:underline"
              >
                {isSignUp ? "Sign in" : "Create an account"}
              </Link>
            </p>
            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Check className="size-3.5 text-primary" /> Your mess details stay in one organized
              space.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) {
      toast.error("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setSent(true);
      toast.success("If an account exists for that email, a reset link is on its way.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send the reset email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <RecoveryCard
      eyebrow="ACCOUNT RECOVERY"
      title="Forgot your password?"
      description="Enter the email address for your MessMate account and we’ll send a password reset link."
    >
      {!supabaseConfigured ? (
        <AuthSetupNotice />
      ) : sent ? (
        <div
          className="rounded-xl border border-primary/20 bg-accent p-4 text-sm leading-6"
          role="status"
        >
          If an account exists for <span className="font-medium">{email}</span>, a reset link is on
          its way. Check your inbox and spam folder.
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="recoveryEmail">Email address</Label>
            <Input
              id="recoveryEmail"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>
          <Button type="submit" size="lg" className="h-11 w-full rounded-lg" disabled={submitting}>
            {submitting ? "Sending link…" : "Send reset link"}
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Remembered it?{" "}
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </RecoveryCard>
  );
}

export function ResetPasswordPage() {
  const { user, loading } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    if (password !== form.get("confirmPassword")) {
      toast.error("Those passwords don't match yet.");
      return;
    }
    if (!supabase) {
      toast.error("Supabase is not configured yet.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setUpdated(true);
      toast.success("Your password has been updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your password.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <RecoveryCard
      eyebrow="SECURE YOUR ACCOUNT"
      title="Choose a new password"
      description="Use at least 8 characters for your new password."
    >
      {loading ? (
        <p className="mt-6 text-sm text-muted-foreground" role="status">
          Checking your reset link…
        </p>
      ) : !user ? (
        <div
          className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm leading-6"
          role="alert"
        >
          This reset link is invalid or expired.{" "}
          <Link to="/forgot-password" className="font-semibold text-primary hover:underline">
            Request a new one
          </Link>
          .
        </div>
      ) : updated ? (
        <div
          className="mt-6 rounded-xl border border-primary/20 bg-accent p-4 text-sm leading-6"
          role="status"
        >
          Your password has been updated.{" "}
          <Link to="/dashboard" className="font-semibold text-primary hover:underline">
            Continue to MessMate
          </Link>
          .
        </div>
      ) : (
        <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirmNewPassword">Confirm new password</Label>
            <Input
              id="confirmNewPassword"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>
          <Button type="submit" size="lg" className="h-11 w-full rounded-lg" disabled={submitting}>
            {submitting ? "Updating password…" : "Update password"}
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-semibold text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </RecoveryCard>
  );
}

function AuthSetupNotice() {
  return (
    <div
      className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-sm leading-5 text-foreground"
      role="note"
    >
      <span className="font-semibold">Setup needed.</span> Add your Supabase project URL and
      publishable key to the local <code>.env.local</code> file to enable account access.
    </div>
  );
}

function RecoveryCard({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-5 py-10 text-foreground">
      <div className="w-full max-w-md">
        <PublicBrand />
        <section className="mt-7 rounded-2xl border border-border bg-card p-6 shadow-xl shadow-primary/5 sm:p-8">
          <Link
            to="/"
            className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to home
          </Link>
          <p className="text-sm font-semibold text-primary">{eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          {children}
        </section>
      </div>
    </main>
  );
}
