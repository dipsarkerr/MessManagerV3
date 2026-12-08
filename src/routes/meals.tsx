import { createFileRoute } from "@tanstack/react-router";
import { addDays, format, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight, Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MonthGrid } from "@/components/month-grid";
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
  StatCard,
  usePaged,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mealTotal, monthSummary, sum } from "@/lib/calc";
import { formatDate, formatDay, formatMonth, newId, todayStr } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import type { MealEntry } from "@/lib/types";

export const Route = createFileRoute("/meals")({
  head: () => pageHead("Meals", "Record breakfast, lunch, dinner and guest meals for every member, day by day."),
  component: MealsPage,
});

const MEAL_FIELDS = ["breakfast", "lunch", "dinner", "guest"] as const;
type MealField = (typeof MEAL_FIELDS)[number];
const LABELS: Record<MealField, string> = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", guest: "Guest" };

function MealsPage() {
  const { data, setData, t, month, setMonth, money } = useApp();
  const [tab, setTab] = useState("daily");
  const [date, setDate] = useState(todayStr());
  const [drafts, setDrafts] = useState<Record<string, MealEntry[]>>({});
  const summary = monthSummary(data, month);
  const monthMeals = data.meals.filter((meal) => meal.date.startsWith(month));
  const daysWithMeals = new Set(monthMeals.filter((meal) => mealTotal(meal) > 0).map((meal) => meal.date)).size;
  const averageMealsPerDay = daysWithMeals > 0 ? summary.totalMeals / daysWithMeals : 0;
  const guestMeals = sum(monthMeals.map((meal) => meal.guest));

  const selectDate = (next: string) => {
    setDate(next);
    if (!next.startsWith(month)) setMonth(next.slice(0, 7));
  };

  const saveMeals = () => {
    const currentDayEntries = drafts[date] ?? data.meals.filter((meal) => meal.date === date);
    const allMemberEntries = data.members.map((member) =>
      currentDayEntries.find((meal) => meal.memberId === member.id) ?? {
        id: newId("meal"),
        date,
        memberId: member.id,
        breakfast: 0,
        lunch: 0,
        dinner: 0,
        guest: 0,
      },
    );

    setData((current) => ({
      ...current,
      meals: [...current.meals.filter((meal) => meal.date !== date), ...allMemberEntries],
    }));
    setDrafts((current) => {
      const next = { ...current };
      delete next[date];
      return next;
    });
    toast.success(`All member meals saved for ${formatDate(date)}`);
  };

  const editDate = (entry: MealEntry) => {
    selectDate(entry.date);
    setTab("daily");
  };

  return (
    <>
      <PageHeader title={t("meals")} description="Daily meal records, monthly summary and meal on/off.">
        <MonthPicker />
        <Button onClick={saveMeals}>
          <Plus /> Add meal
        </Button>
      </PageHeader>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Total meals" value={summary.totalMeals.toLocaleString("en-IN")} />
        <StatCard label="Meal rate" value={money(summary.mealRate)} />
        <StatCard
          label="Average meal per day"
          value={averageMealsPerDay.toLocaleString("en-IN", { maximumFractionDigits: 1 })}
        />
        <StatCard label="Guest meals" value={guestMeals.toLocaleString("en-IN")} />
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <div className="overflow-x-auto pb-1">
          <TabsList>
            <TabsTrigger value="daily">Daily</TabsTrigger>
            <TabsTrigger value="calendar">Calendar</TabsTrigger>
            <TabsTrigger value="summary">Summary</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="onoff">Meal on/off</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="daily">
          <DailyTab
            date={date}
            setDate={selectDate}
            entries={drafts[date] ?? data.meals.filter((meal) => meal.date === date)}
            setEntries={(entries) => setDrafts((current) => ({ ...current, [date]: entries }))}
          />
        </TabsContent>
        <TabsContent value="calendar">
          <CalendarTab
            onPickDay={(day) => {
              selectDate(day);
              setTab("daily");
            }}
          />
        </TabsContent>
        <TabsContent value="summary">
          <SummaryTab />
        </TabsContent>
        <TabsContent value="history">
          <HistoryTab onEdit={editDate} />
        </TabsContent>
        <TabsContent value="onoff">
          <OnOffTab />
        </TabsContent>
      </Tabs>

    </>
  );
}

/** One day: edit every member's meals in a draft, then save them together. */
function DailyTab({
  date,
  setDate,
  entries,
  setEntries,
}: {
  date: string;
  setDate: (date: string) => void;
  entries: MealEntry[];
  setEntries: (entries: MealEntry[]) => void;
}) {
  const { data } = useApp();
  const entryOf = (memberId: string) => entries.find((m) => m.memberId === memberId);
  const shift = (by: number) => setDate(format(addDays(parseISO(date), by), "yyyy-MM-dd"));

  const change = (memberId: string, field: MealField, by: number) => {
    const existing = entryOf(memberId);
    const blank: MealEntry = existing ?? {
      id: newId("meal"),
      date,
      memberId,
      breakfast: 0,
      lunch: 0,
      dinner: 0,
      guest: 0,
    };
    const updated = { ...blank, [field]: Math.max(0, blank[field] + by) };
    setEntries([...entries.filter((meal) => meal.memberId !== memberId), updated]);
  };

  const fillDefaults = () => {
    const missing = data.members.filter((m) => m.mealOn && !entryOf(m.id));
    if (missing.length === 0) return void toast.info("Every member with meals on already has an entry");
    setEntries([
      ...entries,
      ...missing.map((member) => ({
        id: newId("meal"),
        date,
        memberId: member.id,
        breakfast: 0,
        lunch: 1,
        dinner: 1,
        guest: 0,
      })),
    ]);
    toast.success(`Prepared lunch and dinner for ${missing.length} members. Click Add meal to save.`);
  };

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="Previous day" onClick={() => shift(-1)}>
            <ChevronLeft />
          </Button>
          <Input
            type="date"
            aria-label="Date"
            className="w-40 bg-card"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
          />
          <Button variant="outline" size="icon" aria-label="Next day" onClick={() => shift(1)}>
            <ChevronRight />
          </Button>
          <span className="ml-1 hidden text-sm text-muted-foreground sm:inline">{formatDay(date)}</span>
        </div>
        <Button variant="outline" size="sm" onClick={fillDefaults}>
          Fill default meals
        </Button>
      </div>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Member</TableHead>
              {MEAL_FIELDS.map((f) => (
                <TableHead key={f} className="text-center">
                  {LABELS[f]}
                </TableHead>
              ))}
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.members.map((member) => {
              const entry = entryOf(member.id);
              return (
                <TableRow key={member.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <MemberAvatar name={member.name} size="sm" />
                      <span className="whitespace-nowrap font-medium">{member.name}</span>
                      {!member.mealOn ? <Pill tone="grey">Off</Pill> : null}
                    </div>
                  </TableCell>
                  {MEAL_FIELDS.map((field) => (
                    <TableCell key={field}>
                      <div className="flex items-center justify-center gap-1">
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-7"
                          aria-label={`Less ${field} for ${member.name}`}
                          disabled={!entry || entry[field] <= 0}
                          onClick={() => change(member.id, field, -0.5)}
                        >
                          <Minus />
                        </Button>
                        <span className="w-7 text-center text-sm font-medium">{entry?.[field] ?? 0}</span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="size-7"
                          aria-label={`More ${field} for ${member.name}`}
                          onClick={() => change(member.id, field, 0.5)}
                        >
                          <Plus />
                        </Button>
                      </div>
                    </TableCell>
                  ))}
                  <TableCell className="text-right font-semibold">{entry ? mealTotal(entry) : 0}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="font-medium">Day total</TableCell>
              {MEAL_FIELDS.map((f) => (
                <TableCell key={f} className="text-center font-medium">
                  {sum(entries.map((e) => e[f]))}
                </TableCell>
              ))}
              <TableCell className="text-right font-semibold">{sum(entries.map(mealTotal))}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
    </Panel>
  );
}

function CalendarTab({ onPickDay }: { onPickDay: (date: string) => void }) {
  const { data, month, settings } = useApp();
  const [memberId, setMemberId] = useState("all");
  const totalOn = (date: string) =>
    sum(data.meals.filter((m) => m.date === date && (memberId === "all" || m.memberId === memberId)).map(mealTotal));

  return (
    <Panel>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <p className="text-sm text-muted-foreground">Meals per day in {formatMonth(month)}. Tap a day to edit it.</p>
        <MemberSelect value={memberId} onChange={setMemberId} allLabel="All members" label="Member" className="w-48" />
      </div>
      <MonthGrid
        month={month}
        weekStartsOn={settings.weekStartsOn}
        today={todayStr()}
        onDayClick={onPickDay}
        renderDay={(date) => {
          const total = totalOn(date);
          return total > 0 ? (
            <span className="font-medium text-foreground">
              {total} <span className="hidden font-normal text-muted-foreground sm:inline">meals</span>
            </span>
          ) : (
            <span className="text-muted-foreground">–</span>
          );
        }}
      />
    </Panel>
  );
}

function SummaryTab() {
  const { data, month, money } = useApp();
  const summary = monthSummary(data, month);
  const monthMeals = data.meals.filter((m) => m.date.startsWith(month));

  return (
    <div className="grid gap-4">
      <Panel title="Member breakdown">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                {MEAL_FIELDS.map((f) => (
                  <TableHead key={f} className="text-right">
                    {LABELS[f]}
                  </TableHead>
                ))}
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Meal cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.members.map((member) => {
                const mine = monthMeals.filter((m) => m.memberId === member.id);
                const total = sum(mine.map(mealTotal));
                return (
                  <TableRow key={member.id}>
                    <TableCell className="whitespace-nowrap font-medium">{member.name}</TableCell>
                    {MEAL_FIELDS.map((f) => (
                      <TableCell key={f} className="text-right">
                        {sum(mine.map((m) => m[f]))}
                      </TableCell>
                    ))}
                    <TableCell className="text-right font-semibold">{total}</TableCell>
                    <TableCell className="text-right">{money(total * summary.mealRate)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Panel>
    </div>
  );
}

function HistoryTab({ onEdit }: { onEdit: (entry: MealEntry) => void }) {
  const { data, month, remove, memberName } = useApp();
  const [memberId, setMemberId] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [deleting, setDeleting] = useState<MealEntry | null>(null);

  const filtered = data.meals
    .filter((m) => m.date.startsWith(month))
    .filter((m) => memberId === "all" || m.memberId === memberId)
    .filter((m) => (!from || m.date >= from) && (!to || m.date <= to))
    .sort((a, b) => b.date.localeCompare(a.date) || memberName(a.memberId).localeCompare(memberName(b.memberId)));
  const paged = usePaged(filtered, 12);

  return (
    <Panel>
      <div className="grid gap-2 border-b p-3 sm:grid-cols-[12rem_10rem_10rem_auto] sm:items-center">
        <MemberSelect value={memberId} onChange={setMemberId} allLabel="All members" label="Member" />
        <Input type="date" aria-label="From date" className="bg-card" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input type="date" aria-label="To date" className="bg-card" value={to} onChange={(e) => setTo(e.target.value)} />
        {from || to || memberId !== "all" ? (
          <Button
            variant="ghost"
            size="sm"
            className="w-fit"
            onClick={() => {
              setFrom("");
              setTo("");
              setMemberId("all");
            }}
          >
            Clear filters
          </Button>
        ) : null}
      </div>
      {filtered.length === 0 ? (
        <EmptyState title="No meal entries" description="No entries match these filters in the selected month." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Member</TableHead>
                  <TableHead className="text-right">B</TableHead>
                  <TableHead className="text-right">L</TableHead>
                  <TableHead className="text-right">D</TableHead>
                  <TableHead className="text-right">Guest</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="w-20" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.rows.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="whitespace-nowrap">{formatDate(m.date)}</TableCell>
                    <TableCell className="whitespace-nowrap font-medium">{memberName(m.memberId)}</TableCell>
                    <TableCell className="text-right">{m.breakfast}</TableCell>
                    <TableCell className="text-right">{m.lunch}</TableCell>
                    <TableCell className="text-right">{m.dinner}</TableCell>
                    <TableCell className="text-right">{m.guest}</TableCell>
                    <TableCell className="text-right font-semibold">{mealTotal(m)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Edit meals for ${formatDate(m.date)}`}
                          onClick={() => onEdit(m)}
                        >
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8" aria-label="Delete entry" onClick={() => setDeleting(m)}>
                          <Trash2 />
                        </Button>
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
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this meal entry?"
        description={deleting ? `${memberName(deleting.memberId)}'s meals on ${formatDate(deleting.date)} will be removed.` : ""}
        onConfirm={() => {
          if (deleting) remove("meals", deleting.id);
          toast.success("Meal entry deleted");
        }}
      />
    </Panel>
  );
}

function OnOffTab() {
  const { data, currentUser, isManager, update } = useApp();
  return (
    <Panel title="Meal on/off">
      <p className="border-b px-4 py-3 text-sm text-muted-foreground">
        Turn your meal off when you are away. Members with meals off are skipped by "Fill default meals".
        {isManager ? "" : " You can change your own switch; managers can change anyone's."}
      </p>
      <ul className="divide-y">
        {data.members.map((member) => (
          <li key={member.id} className="flex items-center gap-3 px-4 py-2.5">
            <MemberAvatar name={member.name} size="sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{member.name}</span>
            <Pill tone={member.mealOn ? "green" : "grey"}>{member.mealOn ? "Meal on" : "Meal off"}</Pill>
            <Switch
              aria-label={`Meals for ${member.name}`}
              checked={member.mealOn}
              disabled={!isManager && member.id !== currentUser.id}
              onCheckedChange={(mealOn) => {
                update("members", member.id, { mealOn });
                toast.success(`${member.name}'s meal is now ${mealOn ? "on" : "off"}`);
              }}
            />
          </li>
        ))}
      </ul>
    </Panel>
  );
}
