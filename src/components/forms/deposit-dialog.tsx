import { useEffect, useState } from "react";
import { toast } from "sonner";

import { fail, Field, FormDialog, MemberSelect, SimpleSelect, toOptions } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { newId, todayStr } from "@/lib/format";
import { useApp } from "@/lib/store";
import { PAYMENT_METHODS, type Deposit } from "@/lib/types";

/**
 * Add a deposit. Managers record it as approved straight away;
 * a member's own deposit goes in as a request that a manager must approve.
 */
export function DepositDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { currentUser, isManager, add, notify, money } = useApp();
  const [form, setForm] = useState<Deposit | null>(null);
  const [amount, setAmount] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm({
      id: newId("dep"),
      date: todayStr(),
      memberId: currentUser.id,
      amount: 0,
      method: "bKash",
      reference: "",
      status: "Pending",
    });
    setAmount("");
  }, [open, currentUser.id]);

  if (!form) return null;

  const save = () => {
    const value = Number(amount);
    if (!form.date) return fail("Choose a date");
    if (!(value > 0)) return fail("Enter an amount greater than 0");
    add("deposits", {
      ...form,
      amount: value,
      reference: form.reference.trim(),
      status: isManager ? "Approved" : "Pending",
    });
    if (isManager) {
      toast.success("Deposit added");
    } else {
      notify("Deposit request", `${currentUser.name} requested a deposit approval`, `${money(value)} via ${form.method} is waiting for approval.`, "/deposits");
      toast.success("Deposit request sent to the manager");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={isManager ? "Add deposit" : "Request deposit approval"}
      description={
        isManager
          ? "The deposit is added to the member's balance immediately."
          : "Your deposit counts towards your balance once a manager approves it."
      }
      submitLabel={isManager ? "Save" : "Send request"}
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {isManager ? (
          <Field label="Member">
            <MemberSelect value={form.memberId} onChange={(memberId) => setForm({ ...form, memberId })} />
          </Field>
        ) : null}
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
        <Field label="Payment method">
          <SimpleSelect
            value={form.method}
            onChange={(method) => setForm({ ...form, method })}
            options={toOptions(PAYMENT_METHODS)}
          />
        </Field>
        <Field label="Transaction reference" className="sm:col-span-2" hint="bKash / Nagad TrxID or bank slip number. Leave empty for cash.">
          <Input
            placeholder="e.g. BK7H2L9QX1"
            value={form.reference}
            onChange={(e) => setForm({ ...form, reference: e.target.value })}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
