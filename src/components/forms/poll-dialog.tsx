import { addDays, format, parseISO } from "date-fns";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { fail, Field, FormDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { newId } from "@/lib/format";
import { fileToDataUrl } from "@/lib/image";
import { useApp } from "@/lib/store";
import type { Poll, PollOption } from "@/lib/types";

/** Sample photos used automatically when an option has one of these names. */
const FOOD_PHOTOS: Record<string, string> = {
  "chicken biryani": "/images/chicken-biryani.jpg",
  "beef tehari": "/images/beef-tehari.jpg",
  "kacchi biryani": "/images/kacchi-biryani.jpg",
  "chicken roast & polao": "/images/roast-polao.jpg",
  "special khichuri": "/images/khichuri.jpg",
  khichuri: "/images/khichuri.jpg",
};

const LOCAL_FORMAT = "yyyy-MM-dd'T'HH:mm";

/** Create a weekend poll, or edit one when `poll` is given. */
export function PollDialog({
  open,
  onOpenChange,
  poll,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  poll: Poll | null;
}) {
  const { currentUser, add, update, notify } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [options, setOptions] = useState<PollOption[]>([]);

  useEffect(() => {
    if (!open) return;
    const blank = (): PollOption => ({ id: newId("opt"), name: "", image: null });
    setTitle(poll?.title ?? "");
    setDescription(poll?.description ?? "");
    setDeadline(
      format(poll ? parseISO(poll.deadline) : addDays(new Date(), 2), LOCAL_FORMAT),
    );
    setOptions(poll ? poll.options : [blank(), blank()]);
  }, [open, poll]);

  const setOption = (id: string, patch: Partial<PollOption>) =>
    setOptions((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  const pickPhoto = async (id: string, file: File | undefined) => {
    if (!file) return;
    try {
      setOption(id, { image: await fileToDataUrl(file, 480) });
    } catch {
      toast.error("That file could not be read as an image");
    }
  };

  const save = () => {
    const named = options
      .map((o) => ({ ...o, name: o.name.trim() }))
      .filter((o) => o.name)
      .map((o) => ({ ...o, image: o.image ?? FOOD_PHOTOS[o.name.toLowerCase()] ?? null }));
    if (!title.trim()) return fail("Give the poll a title");
    if (named.length < 2) return fail("Add at least two meal options");
    if (new Set(named.map((o) => o.name.toLowerCase())).size !== named.length) {
      return fail("Each meal option must be different");
    }
    if (!deadline) return fail("Set a voting deadline");
    const deadlineIso = new Date(deadline).toISOString();

    if (poll) {
      // Votes for options that were removed are dropped.
      const ids = new Set(named.map((o) => o.id));
      const votes = Object.fromEntries(Object.entries(poll.votes).filter(([, id]) => ids.has(id)));
      update("polls", poll.id, {
        title: title.trim(),
        description: description.trim(),
        deadline: deadlineIso,
        options: named,
        votes,
      });
      toast.success("Poll updated");
    } else {
      add("polls", {
        id: newId("poll"),
        title: title.trim(),
        description: description.trim(),
        createdBy: currentUser.id,
        deadline: deadlineIso,
        status: "Active",
        options: named,
        votes: {},
      });
      notify("Poll", "New weekend poll", title.trim(), "/polls");
      toast.success("Poll created");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={poll ? "Edit poll" : "Create weekend poll"}
      description="Members can vote for one meal and change their vote until the deadline."
      submitLabel={poll ? "Save" : "Create poll"}
      onSubmit={save}
    >
      <Field label="Poll title">
        <Input
          placeholder="What should we cook this Friday?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>
      <Field label="Description (optional)">
        <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Field label="Voting deadline">
        <Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
      </Field>

      <div className="grid gap-2">
        <p className="text-sm font-medium">Meal options</p>
        {options.map((option, index) => (
          <div key={option.id} className="flex items-center gap-2">
            <label className="flex size-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border bg-muted text-muted-foreground hover:bg-accent">
              {option.image ? (
                <img src={option.image} alt="" className="size-full object-cover" />
              ) : (
                <ImagePlus className="size-4" />
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                aria-label={`Photo for option ${index + 1}`}
                onChange={(e) => {
                  void pickPhoto(option.id, e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <Input
              aria-label={`Option ${index + 1}`}
              placeholder={`Option ${index + 1}, e.g. Chicken Biryani`}
              value={option.name}
              onChange={(e) => setOption(option.id, { name: e.target.value })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove option ${index + 1}`}
              disabled={options.length <= 2}
              onClick={() => setOptions((list) => list.filter((o) => o.id !== option.id))}
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          onClick={() => setOptions((list) => [...list, { id: newId("opt"), name: "", image: null }])}
        >
          <Plus /> Add option
        </Button>
        <p className="text-xs text-muted-foreground">
          Tap the square to add a photo. Well-known dishes get a photo automatically.
        </p>
      </div>
    </FormDialog>
  );
}
