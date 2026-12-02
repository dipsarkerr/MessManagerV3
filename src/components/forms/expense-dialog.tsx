import { useEffect, useState } from "react";
import { toast } from "sonner";

import { fail, Field, FormDialog, ImagePicker, MemberSelect, SimpleSelect, toOptions } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newId, todayStr } from "@/lib/format";
import { useApp } from "@/lib/store";
import { EXPENSE_CATEGORIES, type Expense } from "@/lib/types";

/** Add an expense, or edit one when `expense` is given. */
export function ExpenseDialog({
  open,
  onOpenChange,
  expense,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense: Expense | null;
}) {
  const { currentUser, add, update, notify, money } = useApp();
  const [form, setForm] = useState<Expense | null>(null);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(
      expense ?? {
        id: newId("exp"),
        date: todayStr(),
        amount: 0,
        paidBy: currentUser.id,
        category: "Bazar",
        description: "",
        receipt: null,
      },
    );
    setAmount(expense ? String(expense.amount) : "");
  }, [open, expense, currentUser.id]);

  if (!form) return null;

  const save = () => {
    const value = Number(amount);
    if (!form.date) return fail("Choose a date");
    if (!(value > 0)) return fail("Enter an amount greater than 0");
    if (!form.description.trim()) return fail("Add a short description");
    const saved = { ...form, amount: value, description: form.description.trim() };
    if (expense) {
      update("expenses", expense.id, saved);
      toast.success("Expense updated");
    } else {
      add("expenses", saved);
      notify("Bazar entry", `${currentUser.name} added ${saved.category.toLowerCase()}`, `${saved.description} · ${money(value)}`, "/expenses");
      toast.success("Expense added");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={expense ? "Edit expense" : "Add expense"}
      description="Bazar and grocery count towards the meal rate. Everything else is shared equally."
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date">
          <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        </Field>
        <Field label="Amount (BDT)">
          <Input
            type="number"
            min={0}
            step="any"
            inputMode="decimal"
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Category">
          <SimpleSelect
            value={form.category}
            onChange={(category) => setForm({ ...form, category })}
            options={toOptions(EXPENSE_CATEGORIES)}
          />
        </Field>
        <Field label="Paid by">
          <MemberSelect value={form.paidBy} onChange={(paidBy) => setForm({ ...form, paidBy })} />
        </Field>
      </div>
      <Field label="Description">
        <Textarea
          rows={2}
          placeholder="e.g. Chicken, potato, onion"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </Field>
      <ImagePicker
        label="Receipt photo (optional)"
        value={form.receipt}
        onChange={(receipt) => setForm({ ...form, receipt })}
      />
    </FormDialog>
  );
}
