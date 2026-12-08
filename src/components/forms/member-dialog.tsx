import { useEffect, useState } from "react";
import { toast } from "sonner";

import { fail, Field, FormDialog, SimpleSelect, toOptions, type Option } from "@/components/shared";
import { Input } from "@/components/ui/input";
import { newId, todayStr } from "@/lib/format";
import { useApp } from "@/lib/store";
import { ROLES, type Member } from "@/lib/types";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

/** Add (invite) a member, or edit one when `member` is given. */
export function MemberDialog({
  open,
  onOpenChange,
  member,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: Member | null;
}) {
  const { data, add, update } = useApp();
  const [form, setForm] = useState<Member | null>(null);

  useEffect(() => {
    if (!open) return;
    setForm(
      member ?? {
        id: newId("mem"),
        name: "",
        phone: "",
        email: "",
        joinDate: todayStr(),
        bloodGroup: "",
        roomId: null,
        role: "Member",
        mealOn: true,
      },
    );
  }, [open, member]);

  if (!form) return null;

  const roomOptions: Option[] = [
    { value: "none", label: "No room yet" },
    ...data.rooms.map((room) => {
      const others = data.members.filter((m) => m.roomId === room.id && m.id !== form.id).length;
      return { value: room.id, label: `Room ${room.number} (${others}/${room.capacity})` };
    }),
  ];

  const save = () => {
    const name = form.name.trim();
    if (!name) return fail("Enter the member's name");
    if (!/^[0-9+\-\s]{7,}$/.test(form.phone.trim())) return fail("Enter a valid phone number");
    if (form.email.trim() && !/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      return fail("Enter a valid email address");
    }
    const room = data.rooms.find((r) => r.id === form.roomId);
    if (room) {
      const others = data.members.filter((m) => m.roomId === room.id && m.id !== form.id).length;
      if (others >= room.capacity) return fail(`Room ${room.number} is already full`);
    }
    const saved = { ...form, name, phone: form.phone.trim(), email: form.email.trim() };
    if (member) {
      update("members", member.id, saved);
      toast.success("Member updated");
    } else {
      // New members go to the end of the list.
      add("members", saved);
      toast.success(`${name} was added to the mess`);
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={member ? "Edit member" : "Invite member"}
      description={member ? "Update this member's details." : "Add a new member to this mess."}
      submitLabel={member ? "Save" : "Add member"}
      onSubmit={save}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Full name" className="sm:col-span-2">
          <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </Field>
        <Field label="Phone number">
          <Input
            type="tel"
            placeholder="01XXX-XXXXXX"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
        </Field>
        <Field label="Email (optional)">
          <Input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </Field>
        <Field label="Join date">
          <Input
            type="date"
            value={form.joinDate}
            onChange={(e) => setForm({ ...form, joinDate: e.target.value })}
          />
        </Field>
        <Field label="Blood group">
          <SimpleSelect
            value={form.bloodGroup || "unknown"}
            onChange={(bloodGroup) =>
              setForm({ ...form, bloodGroup: bloodGroup === "unknown" ? "" : bloodGroup })
            }
            options={[{ value: "unknown", label: "Not specified" }, ...toOptions(BLOOD_GROUPS)]}
          />
        </Field>
        <Field label="Role">
          <SimpleSelect
            value={form.role}
            onChange={(role) => setForm({ ...form, role })}
            options={toOptions(ROLES)}
          />
        </Field>
        <Field label="Room" className="sm:col-span-2">
          <SimpleSelect
            value={form.roomId ?? "none"}
            onChange={(roomId) => setForm({ ...form, roomId: roomId === "none" ? null : roomId })}
            options={roomOptions}
          />
        </Field>
      </div>
    </FormDialog>
  );
}
