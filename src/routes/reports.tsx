import { createFileRoute } from "@tanstack/react-router";
import { FileDown, Printer, Search } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import {
  EmptyState,
  MemberSelect,
  MonthPicker,
  PageHeader,
  Panel,
  SortButton,
  sortRows,
  StatCard,
  type SortState,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { allStatements, availableMonths, categoryTotals, monthSummary, sum } from "@/lib/calc";
import { CHART_TOOLTIP } from "@/lib/chart";
import { formatMoney, formatMonth } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/reports")({
  head: () => pageHead("Financial Reports", "Monthly accounts of the mess: meal rate, expenses, deposits and each member's balance."),
  component: ReportsPage,
});

type SortKey = "name" | "meals" | "balance";

function ReportsPage() {
  const { data, mess, month, setMonth, t, money, memberName } = useApp();
  const [memberId, setMemberId] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortState<SortKey>>({ key: "name", dir: "asc" });

  const summary = monthSummary(data, month);
  const statements = allStatements(data, month);
  const categories = categoryTotals(data, month);
  const net = summary.depositTotal - summary.bazarTotal - summary.otherTotal;

  const query = search.trim().toLowerCase();
  const filtered = statements
    .filter((s) => memberId === "all" || s.memberId === memberId)
    .filter((s) => !query || memberName(s.memberId).toLowerCase().includes(query));
  const rows = sortRows(
    filtered,
    (s) => (sort.key === "name" ? memberName(s.memberId) : sort.key === "meals" ? s.meals : s.balance),
    sort.dir,
  );

  // Oldest month first, for the trend chart and the history table.
  const months = availableMonths(data, month).slice(0, 6).reverse();
  const history = months.map((m) => ({ month: m, ...monthSummary(data, m) }));
  const trend = history.map((h) => ({
    name: formatMonth(h.month).slice(0, 3),
    Bazar: h.bazarTotal,
    Other: h.otherTotal,
    Deposits: h.depositTotal,
  }));

  const exportPdf = async () => {
    // Loaded only when needed, so the PDF library is not part of the first page load.
    const { jsPDF } = await import("jspdf");
    const { default: autoTable } = await import("jspdf-autotable");
    const bdt = (amount: number) => formatMoney(amount, "code");
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`${mess.name} - Financial Report`, 14, 18);
    doc.setFontSize(10);
    doc.text(`${formatMonth(month)}  |  ${mess.address}`, 14, 25);
    autoTable(doc, {
      startY: 31,
      head: [["Summary", "Amount"]],
      body: [
        ["Total deposits", bdt(summary.depositTotal)],
        ["Bazar & grocery", bdt(summary.bazarTotal)],
        ["Other expenses", bdt(summary.otherTotal)],
        ["Cash in hand", bdt(net)],
        ["Total meals", String(summary.totalMeals)],
        ["Meal rate", bdt(summary.mealRate)],
      ],
      headStyles: { fillColor: [47, 107, 79] },
      styles: { fontSize: 9 },
    });
    autoTable(doc, {
      head: [["Member", "Meals", "Meal cost", "Shared", "Rent", "Deposits", "Balance"]],
      body: rows.map((s) => [
        memberName(s.memberId),
        String(s.meals),
        bdt(s.mealCost),
        bdt(s.sharedShare),
        bdt(s.rentShare),
        bdt(s.deposits),
        bdt(s.balance),
      ]),
      headStyles: { fillColor: [47, 107, 79] },
      styles: { fontSize: 9 },
    });
    autoTable(doc, {
      head: [["Expense category", "Amount"]],
      body: categories.map((c) => [c.category, bdt(c.amount)]),
      headStyles: { fillColor: [47, 107, 79] },
      styles: { fontSize: 9 },
    });
    doc.save(`messmate-report-${month}.pdf`);
    toast.success("Report downloaded as PDF");
  };

  return (
    <>
      <PageHeader title={t("reports")} description={`${mess.name} · ${formatMonth(month)}`}>
        <MonthPicker />
        <Button variant="outline" onClick={() => window.print()}>
          <Printer /> Print
        </Button>
        <Button onClick={() => void exportPdf()}>
          <FileDown /> Export PDF
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatCard label="Total deposits (income)" value={money(summary.depositTotal)} />
        <StatCard label="Bazar expense" value={money(summary.bazarTotal)} />
        <StatCard label="Other expenses" value={money(summary.otherTotal)} />
        <StatCard label="Total meals" value={String(summary.totalMeals)} />
        <StatCard label="Meal rate" value={money(summary.mealRate)} />
        <StatCard label="Cash in hand" value={money(net)} tone={net < 0 ? "bad" : "good"} />
      </div>

      <Panel title="Member balances" className="mt-4">
        <div className="no-print grid gap-2 border-b p-3 sm:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Search members"
              placeholder="Search members"
              className="bg-card pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <MemberSelect value={memberId} onChange={setMemberId} allLabel="All members" label="Member" />
        </div>
        {rows.length === 0 ? (
          <EmptyState title="No members found" description="No member matches this search." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortButton label="Member" sortKey="name" sort={sort} onSort={setSort} />
                  </TableHead>
                  <TableHead className="text-right">
                    <SortButton label="Meals" sortKey="meals" sort={sort} onSort={setSort} />
                  </TableHead>
                  <TableHead className="text-right">Meal cost</TableHead>
                  <TableHead className="text-right">Shared</TableHead>
                  <TableHead className="text-right">Rent</TableHead>
                  <TableHead className="text-right">Deposits</TableHead>
                  <TableHead className="text-right">Paid for mess</TableHead>
                  <TableHead className="text-right">
                    <SortButton label="Balance" sortKey="balance" sort={sort} onSort={setSort} />
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((s) => (
                  <TableRow key={s.memberId}>
                    <TableCell className="font-medium whitespace-nowrap">{memberName(s.memberId)}</TableCell>
                    <TableCell className="text-right">{s.meals}</TableCell>
                    <TableCell className="text-right">{money(s.mealCost)}</TableCell>
                    <TableCell className="text-right">{money(s.sharedShare)}</TableCell>
                    <TableCell className="text-right">{money(s.rentShare)}</TableCell>
                    <TableCell className="text-right">{money(s.deposits)}</TableCell>
                    <TableCell className="text-right">{money(s.paidForMess)}</TableCell>
                    <TableCell className={`text-right font-semibold whitespace-nowrap ${s.balance < 0 ? "text-destructive" : "text-success"}`}>
                      {money(s.balance)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell className="font-medium">Total</TableCell>
                  <TableCell className="text-right font-medium">{sum(rows.map((s) => s.meals))}</TableCell>
                  <TableCell className="text-right font-medium">{money(sum(rows.map((s) => s.mealCost)))}</TableCell>
                  <TableCell className="text-right font-medium">{money(sum(rows.map((s) => s.sharedShare)))}</TableCell>
                  <TableCell className="text-right font-medium">{money(sum(rows.map((s) => s.rentShare)))}</TableCell>
                  <TableCell className="text-right font-medium">{money(sum(rows.map((s) => s.deposits)))}</TableCell>
                  <TableCell className="text-right font-medium">{money(sum(rows.map((s) => s.paidForMess)))}</TableCell>
                  <TableCell className="text-right font-semibold">{money(sum(rows.map((s) => s.balance)))}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </div>
        )}
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Panel title="Monthly trend">
          <div className="h-64 p-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <YAxis tickLine={false} axisLine={false} fontSize={11} stroke="var(--muted-foreground)" />
                <Tooltip {...CHART_TOOLTIP} cursor={{ fill: "var(--muted)" }} formatter={(value: number) => money(value)} />
                <Legend iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Bazar" fill="var(--chart-1)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Other" fill="var(--chart-3)" radius={[2, 2, 0, 0]} />
                <Bar dataKey="Deposits" fill="var(--chart-2)" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Expenses by category">
          {categories.length === 0 ? (
            <EmptyState title="Nothing spent" description="No expenses were recorded in this month." />
          ) : (
            <Table>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.category}>
                    <TableCell>{c.category}</TableCell>
                    <TableCell className="text-right font-medium">{money(c.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
      </div>

      <Panel title="Month history" className="mt-4">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Month</TableHead>
                <TableHead className="text-right">Meals</TableHead>
                <TableHead className="text-right">Meal rate</TableHead>
                <TableHead className="text-right">Bazar</TableHead>
                <TableHead className="text-right">Other</TableHead>
                <TableHead className="text-right">Deposits</TableHead>
                <TableHead className="no-print w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...history].reverse().map((h) => (
                <TableRow key={h.month} className={h.month === month ? "bg-accent/40" : ""}>
                  <TableCell className="font-medium whitespace-nowrap">{formatMonth(h.month)}</TableCell>
                  <TableCell className="text-right">{h.totalMeals}</TableCell>
                  <TableCell className="text-right">{money(h.mealRate)}</TableCell>
                  <TableCell className="text-right">{money(h.bazarTotal)}</TableCell>
                  <TableCell className="text-right">{money(h.otherTotal)}</TableCell>
                  <TableCell className="text-right">{money(h.depositTotal)}</TableCell>
                  <TableCell className="no-print text-right">
                    <Button variant="ghost" size="sm" disabled={h.month === month} onClick={() => setMonth(h.month)}>
                      {h.month === month ? "Showing" : "View"}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </>
  );
}
