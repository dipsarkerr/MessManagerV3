import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { MemberDialog } from "@/components/forms/member-dialog";
import {
  ConfirmDialog,
  DetailRows,
  DetailsDialog,
  EmptyState,
  MemberAvatar,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  SortButton,
  sortRows,
  toOptions,
  type SortState,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { mealTotal, memberStatement, sum } from "@/lib/calc";
import { formatDate, formatMonth } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { ROLES, type Member, type Role } from "@/lib/types";

export const Route = createFileRoute("/members")({
  head: () => pageHead("Members", "Everyone in the mess: contact details, rooms, roles, balances and meal statistics."),
  component: MembersPage,
});

function MembersPage() {
  const { data, month, currentUser, isManager, update, setData, t, money } = useApp();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("all");
  const [sort, setSort] = useState<SortState<"name" | "balance">>({ key: "name", dir: "asc" });
  const [dialog, setDialog] = useState<{ member: Member | null } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Member | null>(null);

  const roomNumber = (member: Member) => data.rooms.find((r) => r.id === member.roomId)?.number ?? null;
  const balanceOf = (member: Member) => memberStatement(data, month, member.id).balance;

  const query = search.trim().toLowerCase();
  const filtered = data.members
    .filter((m) => role === "all" || m.role === role)
    .filter((m) => !query || `${m.name} ${m.phone} ${m.email}`.toLowerCase().includes(query));
  const sorted = sortRows(filtered, (m) => (sort.key === "name" ? m.name : balanceOf(m)), sort.dir);

  const viewing = data.members.find((m) => m.id === viewingId) ?? null;
  const admins = data.members.filter((m) => m.role === "Admin").length;

  const changeRole = (member: Member, next: Role) => {
    if (member.role === "Admin" && next !== "Admin" && admins <= 1) {
      toast.error("A mess needs at least one admin");
      return;
    }
    update("members", member.id, { role: next });
    toast.success(`${member.name} is now ${next === "Admin" ? "an admin" : `a ${next.toLowerCase()}`}`);
  };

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
      <PageHeader title={t("members")} description={`${data.members.length} members · balances for ${formatMonth(month)}`}>
        {isManager ? (
          <Button onClick={() => setDialog({ member: null })}>
            <Plus /> Add member
          </Button>
        ) : null}
      </PageHeader>

      <Panel>
        <div className="grid gap-2 border-b p-3 sm:grid-cols-[minmax(0,1fr)_11rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              aria-label="Search members"
              placeholder="Search by name, phone or email"
              className="bg-card pl-8"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <SimpleSelect
            label="Role"
            value={role}
            onChange={setRole}
            options={[{ value: "all", label: "All roles" }, ...toOptions(ROLES)]}
          />
        </div>

        {sorted.length === 0 ? (
          <EmptyState title="No members found" description="No one matches this search. Try a different name or role." />
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <SortButton label="Member" sortKey="name" sort={sort} onSort={setSort} />
                  </TableHead>
                  <TableHead className="hidden md:table-cell">Phone</TableHead>
                  <TableHead className="hidden sm:table-cell">Room</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">
                    <SortButton label="Balance" sortKey="balance" sort={sort} onSort={setSort} />
                  </TableHead>
                  <TableHead className="w-28" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {sorted.map((member) => {
                  const balance = balanceOf(member);
                  return (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <MemberAvatar name={member.name} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium whitespace-nowrap">
                              {member.name}
                              {member.id === currentUser.id ? <span className="ml-1 text-xs font-normal text-muted-foreground">(you)</span> : null}
                            </p>
                            <p className="text-xs text-muted-foreground md:hidden">{member.phone}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="hidden whitespace-nowrap md:table-cell">{member.phone}</TableCell>
                      <TableCell className="hidden sm:table-cell">{roomNumber(member) ?? <span className="text-muted-foreground">—</span>}</TableCell>
                      <TableCell>
                        {isManager ? (
                          <SimpleSelect
                            label={`Role of ${member.name}`}
                            className="h-8 w-28"
                            value={member.role}
                            onChange={(next) => changeRole(member, next)}
                            options={toOptions(ROLES)}
                          />
                        ) : (
                          <Pill tone={member.role === "Member" ? "grey" : "green"}>{member.role}</Pill>
                        )}
                      </TableCell>
                      <TableCell className={`text-right font-semibold whitespace-nowrap ${balance < 0 ? "text-destructive" : "text-success"}`}>
                        {money(balance)}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-0.5">
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`View ${member.name}`} onClick={() => setViewingId(member.id)}>
                            <Eye />
                          </Button>
                          {isManager ? (
                            <>
                              <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${member.name}`} onClick={() => setDialog({ member })}>
                                <Pencil />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                                aria-label={`Remove ${member.name}`}
                                disabled={member.id === currentUser.id}
                                onClick={() => setRemoving(member)}
                              >
                                <Trash2 />
                              </Button>
                            </>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <MemberDialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)} member={dialog?.member ?? null} />

      <DetailsDialog
        open={viewing !== null}
        onOpenChange={(open) => !open && setViewingId(null)}
        title={viewing?.name ?? ""}
        description={viewing ? `${viewing.role} · joined ${formatDate(viewing.joinDate)}` : ""}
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
          <p className="truncate text-muted-foreground">{member.email || "No email"}</p>
        </div>
      </div>
      <DetailRows
        rows={[
          ["Room", room ? `Room ${room.number} (${room.type})` : "Not assigned"],
          ["Meal status", member.mealOn ? "On" : "Off"],
          [`Meals in ${formatMonth(month)}`, `${statement.meals} (${days} days)`],
          ["Breakfast / lunch / dinner", `${sum(meals.map((m) => m.breakfast))} / ${sum(meals.map((m) => m.lunch))} / ${sum(meals.map((m) => m.dinner))}`],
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
