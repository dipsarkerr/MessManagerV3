import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  EmptyState,
  fail,
  Field,
  FormDialog,
  MemberAvatar,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  StatCard,
  toOptions,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { rentShare, sum } from "@/lib/calc";
import { newId } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { ROOM_TYPES, type Room, type RoomType } from "@/lib/types";

export const Route = createFileRoute("/rooms")({
  head: () => pageHead("Rooms & Rent", "Rooms, monthly rent, who lives where and which seats are vacant."),
  component: RoomsPage,
});

function RoomsPage() {
  const { data, isManager, update, setData, t, money } = useApp();
  const [dialog, setDialog] = useState<{ room: Room | null } | null>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);

  const occupantsOf = (room: Room) => data.members.filter((m) => m.roomId === room.id);
  const capacity = sum(data.rooms.map((r) => r.capacity));
  const occupied = data.members.filter((m) => data.rooms.some((r) => r.id === m.roomId)).length;
  const unassigned = data.members.filter((m) => !data.rooms.some((r) => r.id === m.roomId));

  return (
    <>
      <PageHeader title={t("rooms")} description="Assign members to rooms. Rent is split equally between a room's occupants.">
        {isManager ? (
          <Button onClick={() => setDialog({ room: null })}>
            <Plus /> Add room
          </Button>
        ) : null}
      </PageHeader>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Rooms" value={String(data.rooms.length)} hint={`${capacity} seats in total`} />
        <StatCard label="Occupied seats" value={String(occupied)} hint={`${unassigned.length} members without a room`} />
        <StatCard label="Vacant seats" value={String(capacity - occupied)} hint={`${data.rooms.filter((r) => occupantsOf(r).length === 0).length} empty rooms`} />
        <StatCard label="Monthly rent" value={money(sum(data.rooms.map((r) => r.rent)))} hint="All rooms" />
      </div>

      {data.rooms.length === 0 ? (
        <Panel className="mt-4">
          <EmptyState title="No rooms yet" description="Add the rooms of your mess to assign members and split rent." />
        </Panel>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.rooms.map((room) => {
            const occupants = occupantsOf(room);
            const free = room.capacity - occupants.length;
            const candidates = data.members.filter((m) => m.roomId !== room.id);
            return (
              <Panel key={room.id}>
                <div className="flex items-start justify-between gap-2 border-b px-4 py-3">
                  <div>
                    <h2 className="text-base font-semibold">Room {room.number}</h2>
                    <p className="text-xs text-muted-foreground">
                      {room.type} · {money(room.rent)} / month
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <Pill tone={free <= 0 ? "grey" : occupants.length === 0 ? "amber" : "green"}>
                      {free <= 0 ? "Full" : occupants.length === 0 ? "Vacant" : `${free} seat${free > 1 ? "s" : ""} free`}
                    </Pill>
                    {isManager ? (
                      <>
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit room ${room.number}`} onClick={() => setDialog({ room })}>
                          <Pencil />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8" aria-label={`Delete room ${room.number}`} onClick={() => setDeleting(room)}>
                          <Trash2 />
                        </Button>
                      </>
                    ) : null}
                  </div>
                </div>
                <ul className="divide-y">
                  {occupants.map((m) => (
                    <li key={m.id} className="flex items-center gap-2.5 px-4 py-2">
                      <MemberAvatar name={m.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm">{m.name}</span>
                      <span className="text-xs text-muted-foreground">{money(room.rent / occupants.length)}</span>
                      {isManager ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={`Remove ${m.name} from room ${room.number}`}
                          onClick={() => {
                            update("members", m.id, { roomId: null });
                            toast.success(`${m.name} was removed from room ${room.number}`);
                          }}
                        >
                          <X />
                        </Button>
                      ) : null}
                    </li>
                  ))}
                  {occupants.length === 0 ? <li className="px-4 py-3 text-sm text-muted-foreground">No one lives here yet.</li> : null}
                </ul>
                {isManager && free > 0 && candidates.length > 0 ? (
                  <div className="border-t p-3">
                    <SimpleSelect
                      label={`Assign member to room ${room.number}`}
                      value="none"
                      onChange={(memberId) => {
                        const member = data.members.find((m) => m.id === memberId);
                        if (!member) return;
                        update("members", member.id, { roomId: room.id });
                        toast.success(`${member.name} moved to room ${room.number}`);
                      }}
                      options={[{ value: "none", label: "Assign a member…" }, ...candidates.map((m) => ({ value: m.id, label: m.name }))]}
                    />
                  </div>
                ) : null}
              </Panel>
            );
          })}
        </div>
      )}

      <Panel title="Rent overview" className="mt-4">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Member</TableHead>
                <TableHead>Room</TableHead>
                <TableHead className="text-right">Rent share / month</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.members.map((m) => {
                const room = data.rooms.find((r) => r.id === m.roomId);
                return (
                  <TableRow key={m.id}>
                    <TableCell className="font-medium whitespace-nowrap">{m.name}</TableCell>
                    <TableCell>{room ? `${room.number} · ${room.type}` : <span className="text-muted-foreground">Not assigned</span>}</TableCell>
                    <TableCell className="text-right font-medium">{money(rentShare(data, m.id))}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </Panel>

      <RoomDialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)} room={dialog?.room ?? null} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Delete room ${deleting?.number ?? ""}?`}
        description="Its occupants will be left without a room until you assign them again."
        onConfirm={() => {
          if (!deleting) return;
          setData((d) => ({
            ...d,
            rooms: d.rooms.filter((r) => r.id !== deleting.id),
            members: d.members.map((m) => (m.roomId === deleting.id ? { ...m, roomId: null } : m)),
          }));
          toast.success(`Room ${deleting.number} deleted`);
        }}
      />
    </>
  );
}

function RoomDialog({ open, onOpenChange, room }: { open: boolean; onOpenChange: (open: boolean) => void; room: Room | null }) {
  const { data, add, update } = useApp();
  const [number, setNumber] = useState("");
  const [type, setType] = useState<RoomType>("Single");
  const [rent, setRent] = useState("");
  const [capacity, setCapacity] = useState("1");

  useEffect(() => {
    if (!open) return;
    setNumber(room?.number ?? "");
    setType(room?.type ?? "Single");
    setRent(room ? String(room.rent) : "");
    setCapacity(room ? String(room.capacity) : "1");
  }, [open, room]);

  const save = () => {
    const seats = Number(capacity);
    if (!number.trim()) return fail("Enter a room number");
    if (data.rooms.some((r) => r.number === number.trim() && r.id !== room?.id)) return fail("That room number already exists");
    if (!(Number(rent) > 0)) return fail("Enter the monthly rent");
    if (!Number.isInteger(seats) || seats < 1) return fail("Capacity must be 1 or more");
    const living = room ? data.members.filter((m) => m.roomId === room.id).length : 0;
    if (seats < living) return fail(`${living} members live here. Remove someone before lowering the capacity.`);
    const saved = { number: number.trim(), type, rent: Number(rent), capacity: seats };
    if (room) {
      update("rooms", room.id, saved);
      toast.success("Room updated");
    } else {
      add("rooms", { id: newId("room"), ...saved });
      toast.success(`Room ${saved.number} added`);
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={room ? `Edit room ${room.number}` : "Add room"}
      description="Rent is split equally between the members living in the room."
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Room number">
          <Input value={number} onChange={(e) => setNumber(e.target.value)} />
        </Field>
        <Field label="Room type">
          <SimpleSelect value={type} onChange={setType} options={toOptions(ROOM_TYPES)} />
        </Field>
        <Field label="Monthly rent (BDT)">
          <Input type="number" min={0} inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value)} />
        </Field>
        <Field label="Capacity (seats)">
          <Input type="number" min={1} max={12} inputMode="numeric" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
        </Field>
      </div>
    </FormDialog>
  );
}
