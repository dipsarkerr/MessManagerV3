import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  CalendarDays,
  Check,
  CircleDollarSign,
  ClipboardList,
  HandCoins,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShoppingBasket,
  Soup,
  Users,
  Wallet,
} from "lucide-react";

import { PublicBrand } from "@/components/public-brand";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Soup,
    title: "Meals, made clear",
    description: "Keep daily meal counts in one place and see how the monthly meal rate is calculated.",
  },
  {
    icon: ShoppingBasket,
    title: "Bazar without guesswork",
    description: "Record shared expenses, see who paid, and keep the whole mess up to date.",
  },
  {
    icon: Wallet,
    title: "Know every balance",
    description: "Bring deposits, expenses, and member balances together in a simple monthly view.",
  },
  {
    icon: Users,
    title: "Keep everyone in sync",
    description: "Share announcements, coordinate schedules, and make mess decisions together.",
  },
];

const chartBars = [36, 54, 42, 76, 60, 88, 66, 96, 70, 82, 58, 100, 72, 91];

export function LandingPage() {
  const currentYear = new Date().getFullYear();

  return (
    <main className="min-h-screen overflow-hidden bg-background text-foreground">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-5 px-5 py-5 sm:px-8 lg:px-10">
        <PublicBrand />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm font-medium text-muted-foreground md:flex">
          <a href="#features" className="transition-colors hover:text-foreground">Features</a>
          <a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link to="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link to="/signup">Get started <ArrowRight /></Link>
          </Button>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-12 px-5 pb-20 pt-12 sm:px-8 sm:pb-24 sm:pt-16 lg:grid-cols-[0.94fr_1.06fr] lg:gap-14 lg:px-10 lg:pb-28 lg:pt-20">
        <div className="relative z-10 max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/15 bg-accent px-3.5 py-1.5 text-xs font-semibold text-accent-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            A simpler way to manage your mess
          </div>
          <h1 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
            Mess life, a little more <span className="text-primary">organized.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Meals, bazar, deposits, and monthly accounts—together in one calm, clear place for your mess.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="h-11 rounded-lg px-6">
              <Link to="/signup">Get started <ArrowRight /></Link>
            </Button>
            <Button asChild variant="outline" size="lg" className="h-11 rounded-lg px-6">
              <Link to="/dashboard">Preview dashboard</Link>
            </Button>
          </div>
          <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> Easy monthly overview</span>
            <span className="inline-flex items-center gap-1.5"><Check className="size-4 text-primary" /> Built for shared living</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-2xl lg:ml-auto">
          <div aria-hidden="true" className="absolute -right-16 -top-16 size-56 rounded-full bg-accent/80 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-16 -left-12 size-48 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative rounded-2xl border border-border/80 bg-card p-3 shadow-2xl shadow-primary/10 sm:rounded-3xl sm:p-5">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="grid size-10 place-items-center rounded-xl bg-accent text-primary"><Menu className="size-5" /></div>
                <div>
                  <p className="text-sm font-semibold">Green View Mess</p>
                  <p className="text-xs text-muted-foreground">Monthly overview · December</p>
                </div>
              </div>
              <span className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-foreground">All caught up</span>
            </div>

            <div className="grid grid-cols-2 gap-3 py-4 sm:gap-4 sm:py-5">
              <div className="rounded-xl border border-border bg-background p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-muted-foreground"><span className="text-xs">Meal rate</span><Soup className="size-4 text-primary" /></div>
                <p className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">৳54.20</p>
                <p className="mt-1 text-xs text-muted-foreground">per meal this month</p>
              </div>
              <div className="rounded-xl border border-border bg-background p-3.5 sm:p-4">
                <div className="flex items-center justify-between text-muted-foreground"><span className="text-xs">Bazar total</span><ShoppingBasket className="size-4 text-primary" /></div>
                <p className="mt-3 text-xl font-semibold tracking-tight sm:text-2xl">৳18,450</p>
                <p className="mt-1 text-xs text-muted-foreground">shared expenses</p>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-background p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Mess activity</p>
                  <p className="mt-1 text-xs text-muted-foreground">Meals and bazar, at a glance</p>
                </div>
                <div className="flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground"><CalendarDays className="size-3.5" /> This month</div>
              </div>
              <div className="mt-5 flex h-24 items-end gap-1.5 sm:gap-2" aria-label="Sample monthly activity chart">
                {chartBars.map((height, index) => (
                  <div key={index} className="flex h-full flex-1 items-end">
                    <div className={`w-full rounded-t-sm ${index === 11 ? "bg-primary" : "bg-primary/20"}`} style={{ height: `${height}%` }} />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between text-[10px] text-muted-foreground"><span>Dec 1</span><span>Dec 15</span><span>Dec 31</span></div>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-3 sm:mt-4 sm:gap-4">
              <div className="flex items-center gap-3 rounded-xl bg-accent/70 p-3.5">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-card text-primary"><Users className="size-4" /></div>
                <div><p className="text-sm font-semibold">12 members</p><p className="text-xs text-muted-foreground">in your mess</p></div>
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-accent/70 p-3.5">
                <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-card text-primary"><HandCoins className="size-4" /></div>
                <div><p className="text-sm font-semibold">৳2,400</p><p className="text-xs text-muted-foreground">deposits recorded</p></div>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-6 -left-5 hidden items-center gap-3 rounded-xl border border-border bg-card p-3.5 shadow-lg sm:flex">
            <div className="grid size-10 place-items-center rounded-full bg-accent text-primary"><CircleDollarSign className="size-5" /></div>
            <div><p className="text-xs text-muted-foreground">Your month, organized</p><p className="text-sm font-semibold">One shared picture</p></div>
          </div>
        </div>
      </section>

      <section id="features" className="border-y border-border/70 bg-card/60">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Everything in one place</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">The everyday details, made easier.</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Less time sorting through messages. More clarity for everyone sharing a home.</p>
          </div>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-border bg-background p-5 transition-shadow hover:shadow-lg hover:shadow-primary/5 sm:p-6">
                <div className="grid size-11 place-items-center rounded-xl bg-accent text-primary"><Icon className="size-5" /></div>
                <h3 className="mt-5 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <div className="max-w-lg">
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Simple to start</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">A smoother month starts with one shared space.</h2>
            <p className="mt-4 leading-7 text-muted-foreground">Bring the little jobs that keep a mess running into a routine everyone can follow.</p>
            <Button asChild className="mt-7 rounded-lg">
              <Link to="/signup">Get started <ArrowRight /></Link>
            </Button>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { icon: ClipboardList, number: "01", title: "Set up your mess", text: "Create a shared home for your monthly activity." },
              { icon: Users, number: "02", title: "Bring in members", text: "Keep housemates on the same page." },
              { icon: BarChart3, number: "03", title: "See the full picture", text: "Follow meals, spending, and balances together." },
            ].map(({ icon: Icon, number, title, text }) => (
              <article key={number} className="rounded-2xl border border-border bg-card p-5 sm:p-6">
                <div className="flex items-center justify-between"><span className="text-xs font-semibold tracking-widest text-primary">{number}</span><Icon className="size-5 text-primary" /></div>
                <h3 className="mt-8 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-primary px-6 py-12 text-primary-foreground sm:px-12 sm:py-16 lg:px-16">
          <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-primary-foreground/75">MessMate</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Make room for a more organized mess.</h2>
              <p className="mt-4 max-w-xl leading-7 text-primary-foreground/80">Bring your daily records and monthly overview together.</p>
            </div>
            <Button asChild variant="secondary" size="lg" className="h-11 shrink-0 rounded-lg px-6">
              <Link to="/signup">Create your account <ArrowRight /></Link>
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-card/60">
        <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-14 lg:px-10">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.8fr_0.8fr_1.1fr]">
            <div className="max-w-sm">
              <PublicBrand />
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                Meals, bazar, deposits, and monthly accounts—together in one clear place for your mess.
              </p>
              <p className="mt-4 text-xs font-medium text-primary">Made for shared living in Bangladesh.</p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">Explore</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li><a href="#features" className="text-muted-foreground transition-colors hover:text-primary">Features</a></li>
                <li><a href="#how-it-works" className="text-muted-foreground transition-colors hover:text-primary">How it works</a></li>
                <li><Link to="/dashboard" className="text-muted-foreground transition-colors hover:text-primary">Preview dashboard</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">Your account</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li><Link to="/login" className="text-muted-foreground transition-colors hover:text-primary">Sign in</Link></li>
                <li><Link to="/signup" className="text-muted-foreground transition-colors hover:text-primary">Create an account</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-foreground">Contact</h3>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                <li className="flex items-center gap-2.5">
                  <Mail className="size-4 shrink-0 text-primary" />
                  <a href="mailto:hello@messmate.example" className="transition-colors hover:text-primary">hello@messmate.example</a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="size-4 shrink-0 text-primary" />
                  <span>+880 1XXX-XXXXXX</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <MapPin className="size-4 shrink-0 text-primary" />
                  <span>Dhaka, Bangladesh</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-2 border-t border-border pt-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <p>© {currentYear} MessMate. All rights reserved.</p>
            <p>Contact details are sample placeholders and can be replaced.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
