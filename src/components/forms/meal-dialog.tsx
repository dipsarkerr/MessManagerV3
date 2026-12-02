import { useEffect, useState } from "react";
import { toast } from "sonner";

import { fail, Field, FormDialog, MemberSelect } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { newId, todayStr } from "@/lib/format";
import { useApp } from "@/lib/store";
import type { MealEntry } from "@/lib/types";

const MEAL_FIELDS = ["breakfast", "lunch", "dinner", "guest"] as const;

/** Add a meal entry, or edit one when `entry` is given. */
export function MealDialog({
  open,
  onOpenChange,
  entry,
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: MealEntry | null;
  defaultDate?: string;
}) {
  const { data, settings, currentUser, add, update } = useApp();
  const [form, setForm] = useState<MealEntry | null>(null);

  // Fill the form each time the dialog opens.
  useEffect(() => {
    if (!open) return;
    setForm(
      entry ?? {
        id: newId("meal"),
        date: defaultDate ?? todayStr(),
        memberId: currentUser.id,
        breakfast: settings.defaultMeals.breakfast ? 1 : 0,
        lunch: settings.defaultMeals.lunch ? 1 : 0,
        dinner: settings.defaultMeals.dinner ? 1 : 0,
        guest: 0,
      },
    );
  }, [open, entry, defaultDate, currentUser.id, settings.defaultMeals]);

  if (!form) return null;

  const save = () => {
    if (!form.date) return fail("Choose a date");
    if (entry) {
      update("meals", entry.id, form);
      toast.success("Meal entry updated");
    } else {
      // One entry per member per day: adding again replaces the existing one.
      const existing = data.meals.find((m) => m.date === form.date && m.memberId === form.memberId);
      if (existing) {
        update("meals", existing.id, { ...form, id: existing.id });
        toast.success("Existing entry for that day was updated");
      } else {
        add("meals", form);
        toast.success("Meal entry added");
      }
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={entry ? "Edit meal entry" : "Add meal entry"}
      description="Use 0.5 for a half meal. Guest meals are charged to the member."
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date">
          <Input
            type="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
          />
        </Field>
        <Field label="Member">
          <MemberSelect value={form.memberId} onChange={(memberId) => setForm({ ...form, memberId })} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {MEAL_FIELDS.map((field) => (
          <Field key={field} label={field[0]!.toUpperCase() + field.slice(1)}>
            <Input
              type="number"
              min={0}
              max={10}
              step={0.5}
              value={form[field]}
              onChange={(e) => setForm({ ...form, [field]: Math.max(0, Number(e.target.value) || 0) })}
            />
          </Field>
        ))}
      </div>
    </FormDialog>
  );
}
