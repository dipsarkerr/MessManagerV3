import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Receipt, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { ExpenseDialog } from "@/components/forms/expense-dialog";
import {
  ConfirmDialog,
  DetailsDialog,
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
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { categoryTotals, isBazar, monthSummary } from "@/lib/calc";
import { formatDate, formatMonth } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { EXPENSE_CATEGORIES, type Expense } from "@/lib/types";

export const Route = createFileRoute("/expenses")({
  head: () => pageHead("Bazar & Expenses", "Track bazar, grocery, utility bills and other shared expenses of the mess."),
  component: ExpensesPage,
});

type Kind = "all" | "bazar" | "shared";

function ExpensesPage() {
  const { data, month, currentUser, isManager, remove, t, money, memberName } = useApp();
  const [kind, setKind] = useState<Kind>("all");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [paidBy, setPaidBy] = useState("all");
  const [sort, setSort] = useState<SortState<"date" | "amount">>({ key: "date", dir: "desc" });
  const [dialog, setDialog] = useState<{ expense: Expense | null } | null>(null);
  const [deleting, setDeleting] = useState<Expense | null>(null);
  const [receipt, setReceipt] = useState<Expense | null>(null);

  const summary = monthSummary(data, month);
  const breakdown = categoryTotals(data, month);
  const total = summary.bazarTotal + summary.otherTotal;

  const query = search.trim().toLowerCase();
  const filtered = data.expenses
    .filter((e) => e.date.startsWith(month))
    .filter((e) => kind === "all" || (kind === "bazar") === isBazar(e))
    .filter((e) => category === "all" || e.category === category)
    .filter((e) => paidBy === "all" || e.paidBy === paidBy)
    .filter((e) => !query || `${e.description} ${e.category} ${memberName(e.paidBy)}`.toLowerCase().includes(query));
  const sorted = sortRows(filtered, (e) => (sort.key === "date" ? e.date : e.amount), sort.dir);
  const paged = usePaged(sorted, 10);
  const canChange = (e: Expense) => isManager || e.paidBy === currentUser.id;

  return (
    <>
      <PageHeader title={t("expenses")} description="Bazar counts towards the meal rate. Other expenses are shared equally.">
        <MonthPicker />
        <Button onClick={() => setDialog({ expense: null })}>
          <Plus /> Add expense
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Bazar & grocery" value={money(summary.bazarTotal)} hint="Counts towards meal rate" />
        <StatCard label="Other shared expenses" value={money(summary.otherTotal)} hint={`${money(summary.memberCount ? summary.otherTotal / summary.memberCount : 0)} per member`} />
        <StatCard label="Total spent" value={money(total)} hint={formatMonth(month)} />
        <StatCard label="Meal rate" value={money(summary.mealRate)} hint={`${summary.totalMeals} meals`} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Panel>
          <div className="grid gap-2 border-b p-3">
            <Tabs value={kind} onValueChange={(value) => setKind(value as Kind)}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="bazar">Bazar</TabsTrigger>
                <TabsTrigger value="shared">Shared expenses</TabsTrigger>
              </TabsList>
            </Tabs>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_11rem_11rem]">
              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
                <Input
                  aria-label="Search expenses"
                  placeholder="Search expenses"
                  className="bg-card pl-8"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <SimpleSelect
                label="Category"
                value={category}
                onChange={setCategory}
                options={[{ value: "all", label: "All categories" }, ...EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))]}
              />
              <MemberSelect value={paidBy} onChange={setPaidBy} allLabel="Paid by anyone" label="Paid by" />
            </div>
          </div>

          {sorted.length === 0 ? (
            <EmptyState
              title="No expenses found"
              description="Try another month or clear the filters, or add the first expense."
              action={
                <Button size="sm" onClick={() => setDialog({ expense: null })}>
                  <Plus /> Add expense
                </Button>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>
                        <SortButton label="Date" sortKey="date" sort={sort} onSort={setSort} />
                      </TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="hidden sm:table-cell">Paid by</TableHead>
                      <TableHead className="text-right">
                        <SortButton label="Amount" sortKey="amount" sort={sort} onSort={setSort} />
                      </TableHead>
                      <TableHead className="w-24" />
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paged.rows.map((e) => (
                      <TableRow key={e.id}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(e.date)}</TableCell>
                        <TableCell>
                          <p className="font-medium">{e.description}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <Pill tone={isBazar(e) ? "green" : "amber"}>{e.category}</Pill>
                            <span className="text-xs text-muted-foreground sm:hidden">{memberName(e.paidBy)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap sm:table-cell">{memberName(e.paidBy)}</TableCell>
                        <TableCell className="text-right font-semibold whitespace-nowrap">{money(e.amount)}</TableCell>
                        <TableCell>
                          <div className="flex justify-end gap-0.5">
                            {e.receipt ? (
                              <Button variant="ghost" size="icon" className="size-8" aria-label="View receipt" onClick={() => setReceipt(e)}>
                                <Receipt />
                              </Button>
                            ) : null}
                            {canChange(e) ? (
                              <>
                                <Button variant="ghost" size="icon" className="size-8" aria-label="Edit expense" onClick={() => setDialog({ expense: e })}>
                                  <Pencil />
                                </Button>
                                <Button variant="ghost" size="icon" className="size-8" aria-label="Delete expense" onClick={() => setDeleting(e)}>
                                  <Trash2 />
                                </Button>
                              </>
                            ) : null}
                          </div>
                        </TableCell>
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

        <Panel title="By category" className="h-fit">
          {breakdown.length === 0 ? (
            <EmptyState title="Nothing spent" description="No expenses in this month." />
          ) : (
            <ul className="grid gap-3 p-4">
              {breakdown.map((row) => (
                <li key={row.category}>
                  <div className="flex justify-between gap-2 text-sm">
                    <span>{row.category}</span>
                    <span className="font-medium">{money(row.amount)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${total > 0 ? Math.max(2, (row.amount / total) * 100) : 0}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <ExpenseDialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)} expense={dialog?.expense ?? null} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this expense?"
        description={deleting ? `"${deleting.description}" (${money(deleting.amount)}) will be removed and the meal rate recalculated.` : ""}
        onConfirm={() => {
          if (deleting) remove("expenses", deleting.id);
          toast.success("Expense deleted");
        }}
      />
      <DetailsDialog
        open={receipt !== null}
        onOpenChange={(open) => !open && setReceipt(null)}
        title="Receipt"
        description={receipt ? `${receipt.description} · ${money(receipt.amount)}` : ""}
      >
        {receipt?.receipt ? <img src={receipt.receipt} alt="Receipt" className="w-full rounded-md border" /> : null}
      </DetailsDialog>
    </>
  );
}
