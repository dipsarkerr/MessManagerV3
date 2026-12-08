import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DepositDialog } from "@/components/forms/deposit-dialog";
import {
  ConfirmDialog,
  EmptyState,
  MemberSelect,
  MonthPicker,
  PageHeader,
  Pager,
  Panel,
  Pill,
  SimpleSelect,
  SortButton,
  sortRows,
  StatCard,
  usePaged,
  type SortState,
  type Tone,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { allStatements, memberStatement, monthSummary } from "@/lib/calc";
import { formatDate, formatMonth } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import type { Deposit, DepositStatus } from "@/lib/types";

export const Route = createFileRoute("/deposits")({
  head: () => pageHead("Deposits", "Member deposits, approval requests, balances and account statements."),
  component: DepositsPage,
});

const STATUS_TONE: Record<DepositStatus, Tone> = { Approved: "green", Pending: "amber", Rejected: "red" };

function DepositsPage() {
  const { data, month, currentUser, isManager, update, remove, t, money, memberName } = useApp();
  const [open, setOpen] = useState(false);
  const [memberId, setMemberId] = useState("all");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<SortState<"date" | "amount">>({ key: "date", dir: "desc" });
  const [deleting, setDeleting] = useState<Deposit | null>(null);
  const [statementFor, setStatementFor] = useState(currentUser.id);

  const summary = monthSummary(data, month);
  const pending = data.deposits.filter((d) => d.status === "Pending");
  const statements = allStatements(data, month);
  const totalDue = statements.filter((s) => s.balance < 0).reduce((total, s) => total - s.balance, 0);
  const membersWithDue = statements.filter((s) => s.balance < 0).length;
  const myStatement = memberStatement(data, month, currentUser.id);

  const filtered = data.deposits
    .filter((d) => d.date.startsWith(month))
    .filter((d) => memberId === "all" || d.memberId === memberId)
    .filter((d) => status === "all" || d.status === status);
  const sorted = sortRows(filtered, (d) => (sort.key === "date" ? d.date : d.amount), sort.dir);
  const paged = usePaged(sorted, 10);

  const decide = (deposit: Deposit, next: DepositStatus) => {
    update("deposits", deposit.id, { status: next });
    toast.success(`${memberName(deposit.memberId)}'s deposit ${next.toLowerCase()}`);
  };

  // The selected member might have been removed; fall back to the current user.
  const statementMember = data.members.find((m) => m.id === statementFor) ?? currentUser;
  const statement = memberStatement(data, month, statementMember.id);

  return (
    <>
      <PageHeader title={t("deposits")} description="Approved deposits count toward each member's balance.">
        <MonthPicker />
        <Button onClick={() => setOpen(true)}>
          <Plus /> {isManager ? "Add deposit" : "Request deposit"}
        </Button>
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total deposits" value={money(summary.depositTotal)} hint={formatMonth(month)} />
        <StatCard label="Pending requests" value={String(pending.length)} hint={money(pending.reduce((total, deposit) => total + deposit.amount, 0))} />
        <StatCard
          label="My balance"
          value={money(myStatement.balance)}
          tone={myStatement.balance < 0 ? "bad" : "good"}
        />
        <StatCard label="Members with a due" value={String(membersWithDue)} hint={`${money(totalDue)} due in total`} tone="bad" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-2">
          <Panel title={`Pending requests (${pending.length})`}>
            {pending.length === 0 ? (
              <EmptyState title="No pending requests" description="When a member reports a deposit it waits here for a manager." />
            ) : (
              <ul className="divide-y">
                {pending.map((d) => (
                  <li key={d.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{memberName(d.memberId)} · {money(d.amount)}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {d.method} · {d.reference || "no reference"} · {formatDate(d.date)}
                      </p>
                    </div>
                    {isManager ? (
                      <div className="flex gap-1">
                        <Button size="sm" onClick={() => decide(d, "Approved")}><Check className="size-4" /> Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => decide(d, "Rejected")}><X className="size-4" /> Reject</Button>
                      </div>
                    ) : <Pill tone="amber">Pending</Pill>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel
            title="Deposit history"
            action={
              <div className="flex flex-wrap gap-2">
                <MemberSelect value={memberId} onChange={setMemberId} allLabel="All members" label="Member" className="h-8 w-40" />
                <SimpleSelect
                  label="Status"
                  value={status}
                  onChange={setStatus}
                  className="h-8 w-36"
                  options={[
                    { value: "all", label: "All statuses" },
                    { value: "Approved", label: "Approved" },
                    { value: "Pending", label: "Pending" },
                    { value: "Rejected", label: "Rejected" },
                  ]}
                />
              </div>
            }
          >
            {sorted.length === 0 ? (
              <EmptyState title="No deposits this month" description="No deposits match the selected member and status." />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead><SortButton label="Date" sortKey="date" sort={sort} onSort={setSort} /></TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead className="hidden md:table-cell">Method</TableHead>
                        <TableHead className="hidden md:table-cell">Reference</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right"><SortButton label="Amount" sortKey="amount" sort={sort} onSort={setSort} /></TableHead>
                        {isManager ? <TableHead className="w-12" /> : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paged.rows.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="whitespace-nowrap">{formatDate(d.date)}</TableCell>
                          <TableCell className="whitespace-nowrap font-medium">{memberName(d.memberId)}</TableCell>
                          <TableCell className="hidden md:table-cell">{d.method}</TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">{d.reference || "—"}</TableCell>
                          <TableCell><Pill tone={STATUS_TONE[d.status]}>{d.status}</Pill></TableCell>
                          <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">{money(d.amount)}</TableCell>
                          {isManager ? (
                            <TableCell>
                              <Button variant="ghost" size="icon" className="size-8" aria-label="Delete deposit" onClick={() => setDeleting(d)}>
                                <Trash2 />
                              </Button>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <div className="border-t"><Pager {...paged} /></div>
              </>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel
            title="Account statement"
            action={<MemberSelect value={statementMember.id} onChange={setStatementFor} label="Statement for" className="h-8 w-40" />}
          >
            <dl className="flex flex-col gap-2 p-4 text-sm">
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Total deposits</dt><dd>{money(statement.deposits)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Meal cost ({statement.meals} × {money(summary.mealRate)})</dt><dd>− {money(statement.mealCost)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Shared expenses (equal split)</dt><dd>− {money(statement.sharedShare)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Room rent share</dt><dd>− {money(statement.rentShare)}</dd></div>
              <div className="mt-1 flex justify-between gap-3 border-t pt-3 font-semibold">
                <dt>{statement.balance >= 0 ? "Remaining balance" : "Amount due"}</dt>
                <dd className={statement.balance >= 0 ? "text-primary" : "text-destructive"}>{money(Math.abs(statement.balance))}</dd>
              </div>
            </dl>
          </Panel>

          <Panel title="All balances">
            {statements.length === 0 ? (
              <EmptyState title="No members yet" description="Add members to see their balances here." />
            ) : (
              <ul className="flex flex-col gap-2 p-4 text-sm">
                {statements.map((s) => (
                  <li key={s.memberId}>
                    <button
                      type="button"
                      className="flex w-full justify-between gap-2 rounded px-1 py-0.5 text-left hover:bg-muted"
                      onClick={() => setStatementFor(s.memberId)}
                    >
                      <span className="truncate">{memberName(s.memberId)}</span>
                      <span className={`whitespace-nowrap tabular-nums ${s.balance >= 0 ? "text-primary" : "text-destructive"}`}>
                        {money(s.balance)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <DepositDialog open={open} onOpenChange={setOpen} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this deposit?"
        description={deleting ? `${memberName(deleting.memberId)}'s deposit of ${money(deleting.amount)} will be removed from the records.` : ""}
        onConfirm={() => {
          if (deleting) remove("deposits", deleting.id);
          toast.success("Deposit deleted");
        }}
      />
    </>
  );
}
