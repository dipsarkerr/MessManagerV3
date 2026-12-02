import { createFileRoute } from "@tanstack/react-router";
import { Check, Plus, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { DepositDialog } from "@/components/forms/deposit-dialog";
import {
  ConfirmDialog,
  EmptyState,
  MemberAvatar,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  const memberDeposits = data.deposits
    .filter((d) => d.memberId === statementMember.id && d.status === "Approved" && d.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <>
      <PageHeader title={t("deposits")} description="Deposits, approval requests and every member's balance.">
        <MonthPicker />
        <Button onClick={() => setOpen(true)}>
          <Plus /> {isManager ? "Add deposit" : "Request deposit"}
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total deposits" value={money(summary.depositTotal)} hint={formatMonth(month)} />
        <StatCard label="Pending requests" value={String(pending.length)} hint={pending.length ? "Waiting for approval" : "All clear"} />
        <StatCard label="Members with a due" value={String(statements.filter((s) => s.balance < 0).length)} hint={`${money(totalDue)} due in total`} />
        <StatCard
          label="My balance"
          value={money(memberStatement(data, month, currentUser.id).balance)}
          tone={memberStatement(data, month, currentUser.id).balance < 0 ? "bad" : "good"}
        />
      </div>

      <Tabs defaultValue="history" className="mt-4">
        <div className="overflow-x-auto pb-1">
          <TabsList>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="requests">Requests{pending.length ? ` (${pending.length})` : ""}</TabsTrigger>
            <TabsTrigger value="balances">Balances</TabsTrigger>
            <TabsTrigger value="statement">Statement</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="history">
          <Panel>
            <div className="grid gap-2 border-b p-3 sm:grid-cols-[12rem_11rem]">
              <MemberSelect value={memberId} onChange={setMemberId} allLabel="All members" label="Member" />
              <SimpleSelect
                label="Status"
                value={status}
                onChange={setStatus}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Approved", label: "Approved" },
                  { value: "Pending", label: "Pending" },
                  { value: "Rejected", label: "Rejected" },
                ]}
              />
            </div>
            {sorted.length === 0 ? (
              <EmptyState title="No deposits found" description="No deposits match these filters in the selected month." />
            ) : (
              <>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>
                          <SortButton label="Date" sortKey="date" sort={sort} onSort={setSort} />
                        </TableHead>
                        <TableHead>Member</TableHead>
                        <TableHead className="hidden md:table-cell">Method</TableHead>
                        <TableHead className="hidden md:table-cell">Reference</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">
                          <SortButton label="Amount" sortKey="amount" sort={sort} onSort={setSort} />
                        </TableHead>
                        {isManager ? <TableHead className="w-12" /> : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paged.rows.map((d) => (
                        <TableRow key={d.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(d.date)}</TableCell>
                          <TableCell>
                            <p className="font-medium whitespace-nowrap">{memberName(d.memberId)}</p>
                            <p className="text-xs text-muted-foreground md:hidden">{d.method}</p>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">{d.method}</TableCell>
                          <TableCell className="hidden text-muted-foreground md:table-cell">{d.reference || "—"}</TableCell>
                          <TableCell>
                            <Pill tone={STATUS_TONE[d.status]}>{d.status}</Pill>
                          </TableCell>
                          <TableCell className="text-right font-semibold whitespace-nowrap">{money(d.amount)}</TableCell>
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
                <div className="border-t">
                  <Pager {...paged} />
                </div>
              </>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="requests">
          <Panel title="Pending deposit requests">
            {pending.length === 0 ? (
              <EmptyState title="No pending requests" description="When a member reports a deposit it waits here for a manager." />
            ) : (
              <ul className="divide-y">
                {pending.map((d) => (
                  <li key={d.id} className="grid gap-3 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="flex min-w-0 items-center gap-3">
                      <MemberAvatar name={memberName(d.memberId)} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {memberName(d.memberId)} · {money(d.amount)}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {d.method}
                          {d.reference ? ` · ${d.reference}` : ""} · {formatDate(d.date)}
                        </p>
                      </div>
                    </div>
                    {isManager ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => decide(d, "Approved")}>
                          <Check /> Approve
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => decide(d, "Rejected")}>
                          <X /> Reject
                        </Button>
                      </div>
                    ) : (
                      <Pill tone="amber">Waiting for a manager</Pill>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="balances">
          <Panel title={`Member balances · ${formatMonth(month)}`}>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead className="text-right">Deposits</TableHead>
                    <TableHead className="text-right">Meal cost</TableHead>
                    <TableHead className="text-right">Shared</TableHead>
                    <TableHead className="text-right">Rent</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statements.map((s) => (
                    <TableRow key={s.memberId}>
                      <TableCell className="font-medium whitespace-nowrap">{memberName(s.memberId)}</TableCell>
                      <TableCell className="text-right">{money(s.deposits)}</TableCell>
                      <TableCell className="text-right">{money(s.mealCost)}</TableCell>
                      <TableCell className="text-right">{money(s.sharedShare)}</TableCell>
                      <TableCell className="text-right">{money(s.rentShare)}</TableCell>
                      <TableCell className={`text-right font-semibold whitespace-nowrap ${s.balance < 0 ? "text-destructive" : "text-success"}`}>
                        {money(s.balance)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="statement">
          <Panel
            title={`Account statement · ${formatMonth(month)}`}
            action={<MemberSelect value={statementMember.id} onChange={setStatementFor} label="Statement for" className="h-8 w-44" />}
          >
            <div className="grid gap-4 p-4 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground uppercase">Deposits received</p>
                {memberDeposits.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No approved deposits this month.</p>
                ) : (
                  <ul className="divide-y rounded-md border text-sm">
                    {memberDeposits.map((d) => (
                      <li key={d.id} className="flex justify-between gap-3 px-3 py-2">
                        <span className="text-muted-foreground">
                          {formatDate(d.date)} · {d.method}
                        </span>
                        <span className="font-medium">{money(d.amount)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="mb-2 text-xs font-medium text-muted-foreground uppercase">Summary</p>
                <dl className="divide-y rounded-md border text-sm">
                  {(
                    [
                      ["Total deposits", money(statement.deposits)],
                      [`Meal cost (${statement.meals} meals × ${money(summary.mealRate)})`, `- ${money(statement.mealCost)}`],
                      ["Shared expenses", `- ${money(statement.sharedShare)}`],
                      ["Room rent (individual charge)", `- ${money(statement.rentShare)}`],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3 px-3 py-2">
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-medium whitespace-nowrap">{value}</dd>
                    </div>
                  ))}
                  <div className="flex justify-between gap-3 bg-muted/60 px-3 py-2.5">
                    <dt className="font-semibold">{statement.balance < 0 ? "Due" : "Remaining balance"}</dt>
                    <dd className={`font-semibold ${statement.balance < 0 ? "text-destructive" : "text-success"}`}>
                      {money(Math.abs(statement.balance))}
                    </dd>
                  </div>
                </dl>
                <p className="mt-2 text-xs text-muted-foreground">
                  {statementMember.name} also paid {money(statement.paidForMess)} for mess expenses from pocket this month.
                </p>
              </div>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>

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
