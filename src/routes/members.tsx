import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MemberDialog } from "@/components/forms/member-dialog";
import {
  ConfirmDialog,
  DetailRows,
  DetailsDialog,
  EmptyState,
  MemberAvatar,
  MonthPicker,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  StatCard,
  toOptions,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { mealTotal, memberStatement, sum } from "@/lib/calc";
import { formatDate, formatMonth } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { ROLES, type Member, type Role } from "@/lib/types";

export const Route = createFileRoute("/members")({
  head: () =>
    pageHead(
      "Members",
      "Everyone in the mess: contact details, rooms, roles, balances and meal statistics.",
    ),
  component: MembersPage,
});

function MembersPage() {
  const { data, month, currentUser, isManager, update, setData, t, money } = useApp();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<"all" | Role>("all");
  const [mealFilter, setMealFilter] = useState<"all" | "on" | "off">("all");
  const [dialog, setDialog] = useState<{ member: Member | null } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);

  const balanceOf = (member: Member) => memberStatement(data, month, member.id).balance;

  const query = search.trim().toLowerCase();
  const filtered = data.members
    .filter((m) => role === "all" || m.role === role)
    .filter((m) => mealFilter === "all" || (mealFilter === "on" ? m.mealOn : !m.mealOn))
    .filter((m) => !query || `${m.name} ${m.phone} ${m.email}`.toLowerCase().includes(query));
  const sorted = [...filtered].sort((a, b) => a.name.localeCompare(b.name));

  const viewing = data.members.find((m) => m.id === viewingId) ?? null;
  const mealsOn = data.members.filter((m) => m.mealOn).length;
  const mealsOff = data.members.length - mealsOn;
  const managers = data.members.filter((m) => m.role !== "Member").length;

  const removeMember = (member: Member) => {
    // Remove the member and their bazar duties; their past meals and payments stay in the records.
    setData((d) => ({
      ...d,
      members: d.members.filter((m) => m.id !== member.id),
      schedule: d.schedule.filter((s) => s.memberId !== member.id || s.done),
    }));
    toast.success(`${member.name} was removed from the mess`);
  };

  return (
    <>
      <PageHeader
        title={t("members")}
        description="Add, edit or remove members. Meal on/off is saved with the rest of the demo data."
      >
        <MonthPicker />
        {isManager ? (
          <Button onClick={() => setDialog({ member: null })}>
            <Plus /> Add member
          </Button>
        ) : null}
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total members" value={String(data.members.length)} />
        <StatCard label="Meals on" value={String(mealsOn)} tone="good" />
        <StatCard label="Meals off" value={String(mealsOff)} />
        <StatCard label="Managers" value={String(managers)} />
      </div>

      <Panel
        title={`${sorted.length} members`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                aria-label="Search members"
                placeholder="Search name, phone, email"
                className="h-8 w-48 bg-card pl-8"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <SimpleSelect
              label="Role filter"
              value={role}
              onChange={setRole}
              className="h-8 w-32"
              options={[{ value: "all", label: "All roles" }, ...toOptions(ROLES)]}
            />
            <SimpleSelect
              label="Meal filter"
              value={mealFilter}
              onChange={setMealFilter}
              className="h-8 w-32"
              options={[
                { value: "all", label: "All meals" },
                { value: "on", label: "Meals on" },
                { value: "off", label: "Meals off" },
              ]}
            />
            {search || role !== "all" || mealFilter !== "all" ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearch("");
                  setRole("all");
                  setMealFilter("all");
                }}
              >
                <X className="size-4" /> Clear
              </Button>
            ) : null}
          </div>
        }
      >
        {sorted.length === 0 ? (
          <EmptyState title="No members match the filters" />
        ) : (
          <ul className="grid gap-3 p-3 sm:grid-cols-2 xl:grid-cols-3">
            {sorted.map((member) => {
              const balance = balanceOf(member);
              const room = data.rooms.find((r) => r.id === member.roomId);
              const monthMeals = sum(
                data.meals
                  .filter((m) => m.memberId === member.id && m.date.startsWith(month))
                  .map(mealTotal),
              );

              return (
                <li key={member.id} className="rounded-lg border p-4">
                  <div className="flex items-start gap-3">
                    <MemberAvatar name={member.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium">
                          {member.name}
                          {member.id === currentUser.id ? (
                            <span className="ml-1 text-xs font-normal text-muted-foreground">
                              (you)
                            </span>
                          ) : null}
                        </p>
                        <Pill tone={member.role === "Member" ? "grey" : "green"}>
                          {member.role}
                        </Pill>
                      </div>
                      <p className="mt-1 truncate text-xs text-muted-foreground">
                        {member.phone || "No phone"}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {room ? `Room ${room.number}` : "No room"}
                      </p>
                    </div>
                    {isManager ? (
                      <div className="flex">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Edit ${member.name}`}
                          onClick={() => setDialog({ member })}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Remove ${member.name}`}
                          disabled={member.id === currentUser.id}
                          onClick={() => setRemoving(member)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    ) : null}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-md bg-muted/60 px-3 py-2">
                    <div className="text-xs">
                      <div className="font-medium">{monthMeals} meals this month</div>
                      <div className="text-muted-foreground">Balance {money(balance)}</div>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      {member.mealOn ? <Pill tone="green">On</Pill> : <Pill>Off</Pill>}
                      <Switch
                        aria-label={`Meal on for ${member.name}`}
                        checked={member.mealOn}
                        disabled={!isManager && member.id !== currentUser.id}
                        onCheckedChange={(mealOn) => {
                          update("members", member.id, { mealOn });
                          toast.success(`Meals turned ${mealOn ? "on" : "off"} for ${member.name}`);
                        }}
                      />
                    </label>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="mt-2 w-full"
                    onClick={() => setViewingId(member.id)}
                  >
                    <Eye className="size-4" /> View extra info
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <MemberDialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
        member={dialog?.member ?? null}
      />

      <DetailsDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing?.name ?? ""}
        description={viewing ? viewing.role : ""}
      >
        {viewing ? <MemberProfile member={viewing} /> : null}
      </DetailsDialog>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Remove ${removing?.name ?? "member"}?`}
        description="They will leave the member list and their room. Past meals, deposits and expenses stay in the records."
        confirmLabel="Remove"
        onConfirm={() => removing && removeMember(removing)}
      />
    </>
  );
}

function MemberProfile({ member }: { member: Member }) {
  const { data, month, money } = useApp();
  const statement = memberStatement(data, month, member.id);
  const meals = data.meals.filter((m) => m.memberId === member.id && m.date.startsWith(month));
  const days = meals.filter((m) => mealTotal(m) > 0).length;
  const room = data.rooms.find((r) => r.id === member.roomId);

  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-3">
        <MemberAvatar name={member.name} size="lg" />
        <div className="min-w-0 text-sm">
          <p className="truncate">{member.phone}</p>
        </div>
      </div>
      <DetailRows
        rows={[
          ["Gmail", member.email || "Not provided"],
          ["Join date", formatDate(member.joinDate)],
          ["Blood group", member.bloodGroup || "Not provided"],
          ["Room", room ? `Room ${room.number} (${room.type})` : "Not assigned"],
          ["Meal status", member.mealOn ? "On" : "Off"],
          [`Meals in ${formatMonth(month)}`, `${statement.meals} (${days} days)`],
          [
            "Breakfast / lunch / dinner",
            `${sum(meals.map((m) => m.breakfast))} / ${sum(meals.map((m) => m.lunch))} / ${sum(meals.map((m) => m.dinner))}`,
          ],
          ["Guest meals", String(sum(meals.map((m) => m.guest)))],
          ["Deposits", money(statement.deposits)],
          ["Meal cost", money(statement.mealCost)],
          ["Shared expenses + rent", money(statement.sharedShare + statement.rentShare)],
          [
            "Current balance",
            <span key="b" className={statement.balance < 0 ? "text-destructive" : "text-success"}>
              {money(statement.balance)}
            </span>,
          ],
        ]}
      />
    </div>
  );
}
