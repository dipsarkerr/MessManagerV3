import type { FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, CircleDollarSign, ShoppingBasket, Soup, Users } from "lucide-react";
import { toast } from "sonner";

import { PublicBrand } from "@/components/public-brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthMode = "login" | "signup";

export function AuthPage({ mode }: { mode: AuthMode }) {
  const isSignUp = mode === "signup";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (isSignUp && form.get("password") !== form.get("confirmPassword")) {
      toast.error("Those passwords don't match yet.");
      return;
    }

    toast.info("Account access isn't connected yet. Your details were not sent or saved.");
  }

  return (
    <main className="min-h-screen bg-background text-foreground lg:p-5">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[0.92fr_1.08fr] lg:overflow-hidden lg:rounded-3xl lg:border lg:border-border lg:bg-card lg:shadow-xl lg:shadow-primary/5">
        <aside className="relative overflow-hidden bg-primary px-6 py-7 text-primary-foreground sm:px-10 sm:py-9 lg:px-12 lg:py-12">
          <div aria-hidden="true" className="absolute -right-28 -top-24 size-80 rounded-full border border-primary-foreground/10" />
          <div aria-hidden="true" className="absolute -right-12 -top-8 size-48 rounded-full border border-primary-foreground/10" />
          <div className="relative flex h-full flex-col">
            <Link to="/" className="inline-flex w-fit items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground">
              <img src="/favicon.svg" alt="" width={36} height={36} className="size-9 rounded-lg bg-primary-foreground/10 p-1" />
              <span className="text-xl font-semibold tracking-tight">MessMate</span>
            </Link>
            <div className="my-12 max-w-md sm:my-16 lg:my-auto lg:py-16">
              <p className="text-sm font-medium text-primary-foreground/70">A better rhythm for shared living</p>
              <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">Everything your mess runs on, in one place.</h1>
              <p className="mt-5 leading-7 text-primary-foreground/75">Keep meals, bazar, deposits, and the people behind them connected.</p>
              <div className="mt-8 space-y-4">
                {[
                  { icon: Soup, text: "Clear daily meal records" },
                  { icon: ShoppingBasket, text: "Shared bazar and expenses" },
                  { icon: CircleDollarSign, text: "A simple monthly picture" },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex items-center gap-3 text-sm text-primary-foreground/90">
                    <span className="grid size-8 place-items-center rounded-lg bg-primary-foreground/10"><Icon className="size-4" /></span>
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
            <Link to="/" className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              <ArrowLeft className="size-4" /> Back to home
            </Link>
            <p className="text-sm font-semibold text-primary">{isSignUp ? "GET STARTED" : "WELCOME BACK"}</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">{isSignUp ? "Create your account" : "Sign in to MessMate"}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {isSignUp ? "Start bringing your mess's everyday details together." : "Pick up where your mess left off."}
            </p>

            <div className="mt-6 rounded-xl border border-warning/30 bg-warning/10 p-3.5 text-sm leading-5 text-foreground" role="note">
              <span className="font-semibold">Preview only.</span> Account access is not connected yet. Forms won’t send or save your details.
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isSignUp ? (
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full name</Label>
                  <Input id="fullName" name="fullName" autoComplete="name" placeholder="Your name" required />
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" autoComplete={isSignUp ? "new-password" : "current-password"} placeholder="At least 8 characters" minLength={8} required />
              </div>
              {isSignUp ? (
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirm password</Label>
                  <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Enter your password again" minLength={8} required />
                </div>
              ) : null}
              <Button type="submit" size="lg" className="mt-2 h-11 w-full rounded-lg">
                {isSignUp ? "Create account" : "Sign in"} <ArrowRight />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {isSignUp ? "Already have an account?" : "New to MessMate?"}{" "}
              <Link to={isSignUp ? "/login" : "/signup"} className="font-semibold text-primary hover:underline">
                {isSignUp ? "Sign in" : "Create an account"}
              </Link>
            </p>
            <div className="mt-8 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Check className="size-3.5 text-primary" /> Your mess details stay in one organized space.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
