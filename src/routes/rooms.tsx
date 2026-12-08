import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { sum } from "@/lib/calc";
import { newId } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { ROOM_TYPES, type Room, type RoomType } from "@/lib/types";

export const Route = createFileRoute("/rooms")({
  head: () =>
    pageHead("Rooms & Rent", "Rooms, monthly rent, who lives where and which seats are vacant."),
  component: RoomsPage,
});

function RoomsPage() {
  const { data, isManager, update, setData, t, money } = useApp();
  const [dialog, setDialog] = useState<{ room: Room | null } | null>(null);
  const [deleting, setDeleting] = useState<Room | null>(null);
  const [roomType, setRoomType] = useState<"all" | RoomType>("all");

  const rooms = data.rooms.filter((room) => roomType === "all" || room.type === roomType);
  const occupantsOf = (room: Room) => data.members.filter((m) => m.roomId === room.id);
  const occupiedRooms = data.rooms.filter((room) => occupantsOf(room).length > 0).length;
  const unassigned = data.members.filter((member) => !member.roomId);
  const totalRent = sum(data.rooms.map((room) => room.rent));

  return (
    <>
      <PageHeader
        title={t("rooms")}
        description="Assign members to rooms. Rent is split equally between a room's occupants."
      >
        {isManager ? (
          <Button onClick={() => setDialog({ room: null })}>
            <Plus /> Add room
          </Button>
        ) : null}
      </PageHeader>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Rooms" value={String(data.rooms.length)} />
        <StatCard label="Occupied" value={`${occupiedRooms} / ${data.rooms.length}`} />
        <StatCard label="Unassigned members" value={String(unassigned.length)} />
        <StatCard label="Total rent" value={money(totalRent)} hint="House total" />
      </div>

      <div className="mb-4">
        <SimpleSelect
          label="Room type filter"
          value={roomType}
          onChange={setRoomType}
          className="w-40"
          options={[{ value: "all", label: "All types" }, ...toOptions(ROOM_TYPES)]}
        />
      </div>

      {rooms.length === 0 ? (
        <EmptyState
          title="No rooms of this type"
          description="Change the room type filter or add a room."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room) => {
            const occupants = occupantsOf(room);
            const free = Math.max(0, room.capacity - occupants.length);
            const share = occupants.length ? room.rent / occupants.length : room.rent;
            return (
              <Panel
                key={room.id}
                title={`Room ${room.number}`}
                action={
                  <div className="flex items-center gap-1">
                    <Pill>{room.type}</Pill>
                    {free === 0 ? (
                      <Pill tone="amber">Full</Pill>
                    ) : (
                      <Pill tone="green">{free} free</Pill>
                    )}
                    {isManager ? (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Edit room ${room.number}`}
                          onClick={() => setDialog({ room })}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8"
                          aria-label={`Delete room ${room.number}`}
                          onClick={() => setDeleting(room)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </>
                    ) : null}
                  </div>
                }
              >
                <div className="mb-3 flex justify-between px-4 pt-3 text-sm">
                  <span className="text-muted-foreground">Monthly rent</span>
                  <span className="font-medium tabular-nums">{money(room.rent)}</span>
                </div>
                <div className="mb-4 flex justify-between px-4 text-sm">
                  <span className="text-muted-foreground">Share per occupant</span>
                  <span className="tabular-nums">{money(share)}</span>
                </div>
                <ul className="flex flex-col gap-2 px-4 pb-4">
                  {occupants.map((m) => (
                    <li key={m.id} className="flex items-center gap-2">
                      <MemberAvatar name={m.name} className="size-8" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm">{m.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {m.mealOn ? "Meals on" : "Meals off"}
                        </div>
                      </div>
                      {isManager ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            update("members", m.id, { roomId: null });
                            toast.success(`${m.name} was removed from room ${room.number}`);
                          }}
                        >
                          Remove
                        </Button>
                      ) : null}
                    </li>
                  ))}
                  {occupants.length === 0 ? (
                    <li className="text-sm text-muted-foreground">No occupants yet.</li>
                  ) : null}
                </ul>
                {isManager && free > 0 && unassigned.length > 0 ? (
                  <div className="px-4 pb-4">
                    <SimpleSelect
                      label={`Assign member to room ${room.number}`}
                      value="none"
                      onChange={(memberId) => {
                        const member = data.members.find((m) => m.id === memberId);
                        if (!member) return;
                        update("members", member.id, { roomId: room.id });
                        toast.success(`${member.name} moved to room ${room.number}`);
                      }}
                      options={[
                        { value: "none", label: "Assign a member…" },
                        ...unassigned.map((m) => ({ value: m.id, label: m.name })),
                      ]}
                    />
                  </div>
                ) : null}
              </Panel>
            );
          })}
        </div>
      )}

      <RoomDialog
        open={dialog !== null}
        onOpenChange={(open) => !open && setDialog(null)}
        room={dialog?.room ?? null}
      />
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

function RoomDialog({
  open,
  onOpenChange,
  room,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: Room | null;
}) {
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
    if (data.rooms.some((r) => r.number === number.trim() && r.id !== room?.id))
      return fail("That room number already exists");
    if (!(Number(rent) > 0)) return fail("Enter the monthly rent");
    if (!Number.isInteger(seats) || seats < 1) return fail("Capacity must be 1 or more");
    const living = room ? data.members.filter((m) => m.roomId === room.id).length : 0;
    if (seats < living)
      return fail(`${living} members live here. Remove someone before lowering the capacity.`);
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
          <Input
            type="number"
            min={0}
            inputMode="numeric"
            value={rent}
            onChange={(e) => setRent(e.target.value)}
          />
        </Field>
        <Field label="Capacity (seats)">
          <Input
            type="number"
            min={1}
            max={12}
            inputMode="numeric"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
