import { createFileRoute, Link } from "@tanstack/react-router";
import { addDays, endOfMonth, format, parseISO } from "date-fns";
import { Megaphone, Plus, ShoppingBasket, Soup, UserPlus, Vote, Wallet } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { DepositDialog } from "@/components/forms/deposit-dialog";
import { ExpenseDialog } from "@/components/forms/expense-dialog";
import { MealDialog } from "@/components/forms/meal-dialog";
import { MemberDialog } from "@/components/forms/member-dialog";
import { PollDialog } from "@/components/forms/poll-dialog";
import {
  EmptyState,
  fail,
  Field,
  FormDialog,
  MemberAvatar,
  MonthPicker,
  PageHeader,
  Panel,
  Pill,
  StatCard,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CHART_TOOLTIP } from "@/lib/chart";
import { isBazar, mealTotal, memberStatement, monthSummary } from "@/lib/calc";
import { formatDate, formatDay, formatMonth, newId, todayStr } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/dashboard")({
  head: () => pageHead("Dashboard", "Overview of your mess: meal rate, bazar, deposits, balances and what needs attention."),
  component: DashboardPage,
});

type QuickAction = "meal" | "expense" | "deposit" | "member" | "announcement" | "poll" | null;

function DashboardPage() {
  const { data, mess, month, currentUser, isManager, settings, update, t, money, memberName } = useApp();
  const [action, setAction] = useState<QuickAction>(null);
  const today = todayStr();

  const summary = monthSummary(data, month);
  const mine = memberStatement(data, month, currentUser.id);

  // One row per day of the month for the two charts.
  const monthStart = parseISO(`${month}-01`);
  const daily = Array.from({ length: endOfMonth(monthStart).getDate() }, (_, i) => {
    const date = format(addDays(monthStart, i), "yyyy-MM-dd");
    const expenses = data.expenses.filter((e) => e.date === date);
    return {
      day: String(i + 1),
      Bazar: expenses.filter(isBazar).reduce((total, e) => total + e.amount, 0),
      Other: expenses.filter((e) => !isBazar(e)).reduce((total, e) => total + e.amount, 0),
      Meals: data.meals.filter((m) => m.date === date).reduce((total, m) => total + mealTotal(m), 0),
    };
  });
  const transactions = [
    ...data.expenses.map((e) => ({
      id: e.id,
      date: e.date,
      title: e.description,
      detail: `${e.category} · paid by ${memberName(e.paidBy)}`,
      amount: -e.amount,
    })),
    ...data.deposits
      .filter((d) => d.status === "Approved")
      .map((d) => ({
        id: d.id,
        date: d.date,
        title: `Deposit from ${memberName(d.memberId)}`,
        detail: d.method,
        amount: d.amount,
      })),
  ]
    .filter((row) => row.date.startsWith(month))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 6);

  const upcoming = data.schedule
    .filter((s) => s.date >= today && !s.done)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);
  const announcements = [...data.announcements].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const pending = data.deposits.filter((d) => d.status === "Pending");

  const quickActions: { key: Exclude<QuickAction, null>; label: string; icon: typeof Plus; managerOnly: boolean }[] = [
    { key: "meal", label: "Add meal", icon: Soup, managerOnly: false },
    { key: "expense", label: "Add bazar expense", icon: ShoppingBasket, managerOnly: false },
    { key: "deposit", label: "Add deposit", icon: Wallet, managerOnly: false },
    { key: "member", label: "Invite member", icon: UserPlus, managerOnly: true },
    { key: "announcement", label: "Create announcement", icon: Megaphone, managerOnly: true },
    { key: "poll", label: "Create weekend poll", icon: Vote, managerOnly: true },
  ];
  const close = (open: boolean) => {
    if (!open) setAction(null);
  };

  return (
    <>
      <PageHeader
        title={`${t("welcome")}, ${currentUser.name.split(" ")[0]}`}
        description={`${mess.name} · ${formatDay(today)}`}
      >
        <MonthPicker />
      </PageHeader>

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {quickActions
          .filter((action) => isManager || !action.managerOnly)
          .map((action) => (
            <button
              key={action.key}
              type="button"
              onClick={() => setAction(action.key)}
              className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 text-left text-sm transition-colors hover:border-primary/40 hover:bg-accent/40"
            >
              <action.icon className="size-4 shrink-0 text-primary" />
              <span className="truncate">{action.label}</span>
            </button>
          ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label={t("myBalance")}
          value={settings.hideBalance ? "Hidden" : money(mine.balance)}
          tone={settings.hideBalance ? "default" : mine.balance < 0 ? "bad" : "good"}
        />
        <StatCard label={t("mealRate")} value={money(summary.mealRate)} />
        <StatCard label={t("totalMeals")} value={summary.totalMeals.toLocaleString("en-IN")} />
        <StatCard label={t("totalMembers")} value={String(summary.memberCount)} />
        <StatCard label={t("totalBazar")} value={money(summary.bazarTotal)} />
        <StatCard label={t("otherExpenses")} value={money(summary.otherTotal)} />
        <StatCard label={t("totalDeposits")} value={money(summary.depositTotal)} />
        <StatCard
          label="Cash in hand"
          value={money(summary.depositTotal - summary.bazarTotal - summary.otherTotal)}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Daily expenses">
          <div className="h-64 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 4, right: 4, left: -8, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} interval={2} stroke="var(--muted-foreground)" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip {...CHART_TOOLTIP} cursor={{ fill: "var(--muted)" }} formatter={(value: number) => money(value)} labelFormatter={(day) => `Day ${day}`} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Bazar" stackId="a" fill="var(--chart-1)" />
                <Bar dataKey="Other" stackId="a" fill="var(--chart-3)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel title="Meals per day">
          <div className="h-64 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} interval={2} stroke="var(--muted-foreground)" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip {...CHART_TOOLTIP} labelFormatter={(day) => `Day ${day}`} />
                <Line type="monotone" dataKey="Meals" stroke="var(--chart-1)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Panel
          title={t("recentTransactions")}
          className="lg:col-span-2"
          action={
            <Link to="/expenses" className="text-xs font-medium text-primary hover:underline">
              {t("viewAll")}
            </Link>
          }
        >
          {transactions.length === 0 ? (
            <EmptyState title="No transactions yet" description={`Nothing was recorded in ${formatMonth(month)}.`} />
          ) : (
            <ul className="divide-y">
              {transactions.map((row) => (
                <li key={row.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{row.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDate(row.date)} · {row.detail}
                    </p>
                  </div>
                  <span className={row.amount > 0 ? "text-sm font-medium text-success" : "text-sm font-medium"}>
                    {row.amount > 0 ? "+" : ""}
                    {money(row.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t("pendingApprovals")}
          action={
            <Link to="/deposits" className="text-xs font-medium text-primary hover:underline">
              {t("deposits")}
            </Link>
          }
        >
          {pending.length === 0 ? (
            <EmptyState title="Nothing is waiting" description="New deposit requests will show up here." />
          ) : (
            <ul className="flex flex-col gap-3 p-4">
              {pending.map((d) => (
                <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <MemberAvatar name={memberName(d.memberId)} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {memberName(d.memberId)} · {money(d.amount)}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {d.method} · {formatDate(d.date)}
                      </p>
                    </div>
                  </div>
                  {isManager ? (
                    <div className="flex gap-1.5">
                      <Button
                        size="sm"
                        onClick={() => {
                          update("deposits", d.id, { status: "Approved" });
                          toast.success("Deposit approved");
                        }}
                      >
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          update("deposits", d.id, { status: "Rejected" });
                          toast.success("Deposit rejected");
                        }}
                      >
                        Reject
                      </Button>
                    </div>
                  ) : (
                    <Pill tone="amber">Pending</Pill>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={t("upcomingBazar")}
          action={
            <Link to="/schedule" className="text-xs font-medium text-primary hover:underline">
              {t("schedule")}
            </Link>
          }
        >
          {upcoming.length === 0 ? (
            <EmptyState title="No bazar duty planned" description="Assign members on the Bazar Schedule page." />
          ) : (
            <ul className="flex flex-col gap-3 p-4">
              {upcoming.map((s) => (
                <li key={s.id} className="flex items-center gap-3">
                  <MemberAvatar name={memberName(s.memberId)} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{memberName(s.memberId)}</p>
                    <p className="truncate text-xs text-muted-foreground">{s.note || "Regular bazar"}</p>
                  </div>
                  {s.date === today ? <Pill tone="green">Today</Pill> : <span className="text-xs text-muted-foreground">{formatDay(s.date)}</span>}
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={t("announcements")} className="lg:col-span-2">
          {announcements.length === 0 ? (
            <EmptyState title="No announcements" description="Managers can post notices for the whole mess." />
          ) : (
            <ul className="divide-y">
              {announcements.map((a) => (
                <li key={a.id} className="px-4 py-3">
                  <p className="text-sm font-medium">{a.title}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">{a.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {memberName(a.authorId)} · {formatDate(a.date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <MealDialog open={action === "meal"} onOpenChange={close} entry={null} />
      <ExpenseDialog open={action === "expense"} onOpenChange={close} expense={null} />
      <DepositDialog open={action === "deposit"} onOpenChange={close} />
      <MemberDialog open={action === "member"} onOpenChange={close} member={null} />
      <PollDialog open={action === "poll"} onOpenChange={close} poll={null} />
      <AnnouncementDialog open={action === "announcement"} onOpenChange={close} />
    </>
  );
}

function AnnouncementDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { currentUser, add, notify } = useApp();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");

  const save = () => {
    if (!title.trim()) return fail("Give the announcement a title");
    if (!body.trim()) return fail("Write the announcement");
    add("announcements", { id: newId("ann"), title: title.trim(), body: body.trim(), date: todayStr(), authorId: currentUser.id });
    notify("Announcement", title.trim(), body.trim(), "/dashboard");
    toast.success("Announcement posted");
    setTitle("");
    setBody("");
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Create announcement"
      description="Everyone in the mess sees it on their dashboard and in notifications."
      submitLabel="Post"
      onSubmit={save}
    >
      <Field label="Title">
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Message">
        <Textarea rows={3} value={body} onChange={(e) => setBody(e.target.value)} />
      </Field>
    </FormDialog>
  );
}
