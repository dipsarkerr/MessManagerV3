import { createFileRoute } from "@tanstack/react-router";
import { addDays, format } from "date-fns";
import { Check, Pencil, Plus, Repeat, Trash2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { MonthGrid } from "@/components/month-grid";
import {
  ConfirmDialog,
  EmptyState,
  fail,
  Field,
  FormDialog,
  MemberAvatar,
  MemberSelect,
  MonthPicker,
  PageHeader,
  Panel,
  Pill,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDay, formatMonth, newId, todayStr } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import type { BazarAssignment } from "@/lib/types";

export const Route = createFileRoute("/schedule")({
  head: () => pageHead("Bazar Schedule", "Who goes to the bazar and when: monthly calendar, weekly list and member rotation."),
  component: SchedulePage,
});

type DialogState = { assignment: BazarAssignment | null; date: string } | null;

function SchedulePage() {
  const { data, month, settings, update, remove, setData, t, memberName } = useApp();
  const [dialog, setDialog] = useState<DialogState>(null);
  const [deleting, setDeleting] = useState<BazarAssignment | null>(null);
  const today = todayStr();

  const byDate = [...data.schedule].sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = byDate.filter((s) => !s.done && s.date >= today);
  const thisWeek = upcoming.filter((s) => s.date <= format(addDays(new Date(), 6), "yyyy-MM-dd"));
  const overdue = byDate.filter((s) => !s.done && s.date < today);
  const completed = byDate.filter((s) => s.done).reverse();
  const dutiesThisMonth = (memberId: string) =>
    data.schedule.filter((s) => s.memberId === memberId && s.date.startsWith(month)).length;

  /** Fills every second free day of the next two weeks, continuing the member rotation. */
  const autoAssign = () => {
    if (data.members.length === 0) return fail("Add members first");
    const last = byDate[byDate.length - 1];
    let index = last ? data.members.findIndex((m) => m.id === last.memberId) + 1 : 0;
    const created: BazarAssignment[] = [];
    for (let i = 1; i <= 14; i += 2) {
      const date = format(addDays(new Date(), i), "yyyy-MM-dd");
      if (data.schedule.some((s) => s.date === date)) continue;
      const member = data.members[index % data.members.length]!;
      created.push({ id: newId("duty"), date, memberId: member.id, note: "", done: false });
      index++;
    }
    if (created.length === 0) return void toast.info("The next two weeks are already planned");
    setData((d) => ({ ...d, schedule: [...d.schedule, ...created] }));
    toast.success(`Assigned ${created.length} bazar days in rotation`);
  };

  const row = (s: BazarAssignment) => (
    <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-4 py-2.5">
      <div className="flex min-w-0 items-center gap-3">
        <MemberAvatar name={memberName(s.memberId)} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{memberName(s.memberId)}</p>
          <p className="truncate text-xs text-muted-foreground">
            {formatDay(s.date)}
            {s.note ? ` · ${s.note}` : ""}
          </p>
        </div>
        {s.date === today && !s.done ? <Pill tone="green">Today</Pill> : null}
        {s.date < today && !s.done ? <Pill tone="amber">Missed</Pill> : null}
      </div>
      <div className="flex gap-0.5">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          aria-label={s.done ? "Mark as not done" : "Mark as done"}
          onClick={() => {
            update("schedule", s.id, { done: !s.done });
            toast.success(s.done ? "Moved back to upcoming" : "Marked as done");
          }}
        >
          {s.done ? <Undo2 /> : <Check />}
        </Button>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Edit assignment" onClick={() => setDialog({ assignment: s, date: s.date })}>
          <Pencil />
        </Button>
        <Button variant="ghost" size="icon" className="size-8" aria-label="Remove assignment" onClick={() => setDeleting(s)}>
          <Trash2 />
        </Button>
      </div>
    </li>
  );

  return (
    <>
      <PageHeader title={t("schedule")} description="Plan who does the bazar. Tap a day on the calendar to assign or change it.">
        <MonthPicker />
        <Button variant="outline" onClick={autoAssign}>
          <Repeat /> Auto-assign 2 weeks
        </Button>
        <Button onClick={() => setDialog({ assignment: null, date: today })}>
          <Plus /> Add assignment
        </Button>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Tabs defaultValue="calendar">
          <TabsList>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
          </TabsList>

          <TabsContent value="calendar">
            <Panel>
              <MonthGrid
                month={month}
                weekStartsOn={settings.weekStartsOn}
                today={today}
                onDayClick={(date) =>
                  setDialog({ assignment: data.schedule.find((s) => s.date === date) ?? null, date })
                }
                renderDay={(date) =>
                  data.schedule
                    .filter((s) => s.date === date)
                    .map((s) => (
                      <span
                        key={s.id}
                        className={`block truncate rounded px-1 py-0.5 font-medium ${s.done ? "bg-muted text-muted-foreground line-through" : "bg-accent text-accent-foreground"}`}
                      >
                        {memberName(s.memberId).split(" ")[0]}
                      </span>
                    ))
                }
              />
            </Panel>
          </TabsContent>

          <TabsContent value="list" className="grid gap-4">
            <Panel title="This week">
              {thisWeek.length === 0 ? (
                <EmptyState title="Nothing this week" description="No bazar duty is planned for the next 7 days." />
              ) : (
                <ul className="divide-y">{thisWeek.map(row)}</ul>
              )}
            </Panel>
            <Panel title={`Upcoming (${upcoming.length})`}>
              {upcoming.length === 0 ? (
                <EmptyState title="No upcoming assignments" description="Add one or use auto-assign to plan the next two weeks." />
              ) : (
                <ul className="divide-y">{upcoming.map(row)}</ul>
              )}
            </Panel>
            {overdue.length > 0 ? (
              <Panel title={`Missed (${overdue.length})`}>
                <ul className="divide-y">{overdue.map(row)}</ul>
              </Panel>
            ) : null}
            <Panel title={`Completed (${completed.length})`}>
              {completed.length === 0 ? (
                <EmptyState title="Nothing completed yet" description="Assignments you mark as done appear here." />
              ) : (
                <ul className="divide-y">{completed.slice(0, 12).map(row)}</ul>
              )}
            </Panel>
          </TabsContent>
        </Tabs>

        <Panel title="Member rotation" className="h-fit">
          <p className="border-b px-4 py-2.5 text-xs text-muted-foreground">Bazar days in {formatMonth(month)}</p>
          <ul className="divide-y">
            {data.members.map((m) => (
              <li key={m.id} className="flex items-center gap-2.5 px-4 py-2">
                <MemberAvatar name={m.name} size="sm" />
                <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
                {upcoming[0]?.memberId === m.id ? <Pill tone="green">Next</Pill> : null}
                <span className="w-6 text-right text-sm font-semibold">{dutiesThisMonth(m.id)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <AssignmentDialog state={dialog} onClose={() => setDialog(null)} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Remove this assignment?"
        description={deleting ? `${memberName(deleting.memberId)} will no longer be assigned on ${formatDay(deleting.date)}.` : ""}
        confirmLabel="Remove"
        onConfirm={() => {
          if (deleting) remove("schedule", deleting.id);
          toast.success("Assignment removed");
        }}
      />
    </>
  );
}

function AssignmentDialog({ state, onClose }: { state: DialogState; onClose: () => void }) {
  const { currentUser, add, update } = useApp();
  const [date, setDate] = useState("");
  const [memberId, setMemberId] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!state) return;
    setDate(state.assignment?.date ?? state.date);
    setMemberId(state.assignment?.memberId ?? currentUser.id);
    setNote(state.assignment?.note ?? "");
  }, [state, currentUser.id]);

  const save = () => {
    if (!date) return fail("Choose a date");
    if (state?.assignment) {
      update("schedule", state.assignment.id, { date, memberId, note: note.trim() });
      toast.success("Assignment updated");
    } else {
      add("schedule", { id: newId("duty"), date, memberId, note: note.trim(), done: false });
      toast.success("Bazar duty assigned");
    }
    onClose();
  };

  return (
    <FormDialog
      open={state !== null}
      onOpenChange={(open) => !open && onClose()}
      title={state?.assignment ? "Edit assignment" : "Add assignment"}
      description="Choose the day and the member responsible for the bazar."
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Responsible member">
          <MemberSelect value={memberId} onChange={setMemberId} />
        </Field>
      </div>
      <Field label="Note (optional)">
        <Input placeholder="e.g. Fish day" value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
    </FormDialog>
  );
}
