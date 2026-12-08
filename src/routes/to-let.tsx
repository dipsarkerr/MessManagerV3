import { createFileRoute } from "@tanstack/react-router";
import { Home, MapPin, Pencil, Phone, Plus, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  DetailRows,
  DetailsDialog,
  EmptyState,
  fail,
  Field,
  FormDialog,
  ImagePicker,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  toOptions,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, newId, todayStr } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { ROOM_TYPES, type ToLetListing } from "@/lib/types";

export const Route = createFileRoute("/to-let")({
  head: () => pageHead("To-let Marketplace", "Rooms and seats available for rent, shared between mess members."),
  component: ToLetPage,
});

const LISTING_TYPES = [...ROOM_TYPES, "Seat"] as const;
const RENT_RANGES = [
  { value: "all", label: "Any rent" },
  { value: "5000", label: "Up to ৳5,000" },
  { value: "8000", label: "Up to ৳8,000" },
  { value: "12000", label: "Up to ৳12,000" },
];

function ToLetPage() {
  const { data, currentUser, isManager, remove, t, money } = useApp();
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [maxRent, setMaxRent] = useState("all");
  const [dialog, setDialog] = useState<{ listing: ToLetListing | null } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ToLetListing | null>(null);

  const query = search.trim().toLowerCase();
  const list = data.tolet
    .filter((l) => type === "all" || l.roomType === type)
    .filter((l) => maxRent === "all" || l.rent <= Number(maxRent))
    .filter((l) => !query || `${l.title} ${l.location} ${l.description}`.toLowerCase().includes(query));
  const viewing = data.tolet.find((l) => l.id === viewingId) ?? null;
  const canChange = (l: ToLetListing) => isManager || l.postedBy === currentUser.id;

  return (
    <>
      <PageHeader title={t("tolet")} description="Rooms and seats that members know are available.">
        <Button onClick={() => setDialog({ listing: null })}>
          <Plus /> Add listing
        </Button>
      </PageHeader>

      <div className="mb-4 grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_11rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input aria-label="Search listings" placeholder="Search by area or title" className="bg-card pl-8" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <SimpleSelect label="Room type" value={type} onChange={setType} options={[{ value: "all", label: "All types" }, ...toOptions(LISTING_TYPES)]} />
        <SimpleSelect label="Rent" value={maxRent} onChange={setMaxRent} options={RENT_RANGES} />
      </div>

      {list.length === 0 ? (
        <Panel>
          <EmptyState title="No listings found" description="Try a different search, or add a room or seat you know about." />
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((l) => (
            <Panel key={l.id} className="overflow-hidden">
              <button type="button" className="block w-full cursor-pointer text-left" onClick={() => setViewingId(l.id)} aria-label={`View ${l.title}`}>
                {l.image ? (
                  <img src={l.image} alt={l.title} loading="lazy" width={800} height={600} className="aspect-[4/3] w-full object-cover" />
                ) : (
                  <span className="flex aspect-[4/3] w-full items-center justify-center bg-muted text-muted-foreground">
                    <Home className="size-8" />
                  </span>
                )}
                <span className="block p-4 pb-2">
                  <span className="flex items-start justify-between gap-2">
                    <span className="font-semibold">{l.title}</span>
                    <Pill tone="green">{l.roomType}</Pill>
                  </span>
                  <span className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="size-3.5 shrink-0" /> <span className="truncate">{l.location}</span>
                  </span>
                  <span className="mt-2 block text-lg font-semibold">
                    {money(l.rent)} <span className="text-sm font-normal text-muted-foreground">/ month</span>
                  </span>
                  <span className="block text-xs text-muted-foreground">Available from {formatDate(l.availableFrom)}</span>
                </span>
              </button>
              <div className="flex items-center justify-between gap-2 px-4 pb-3">
                <Button variant="outline" size="sm" onClick={() => setViewingId(l.id)}>
                  View details
                </Button>
                {canChange(l) ? (
                  <div className="flex gap-0.5">
                    <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${l.title}`} onClick={() => setDialog({ listing: l })}>
                      <Pencil />
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" aria-label={`Delete ${l.title}`} onClick={() => setDeleting(l)}>
                      <Trash2 />
                    </Button>
                  </div>
                ) : null}
              </div>
            </Panel>
          ))}
        </div>
      )}

      <ListingDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} listing={dialog?.listing ?? null} />

      <DetailsDialog open={viewing !== null} onOpenChange={(o) => !o && setViewingId(null)} title={viewing?.title ?? ""} description={viewing?.location ?? ""}>
        {viewing ? (
          <div className="grid gap-3">
            {viewing.image ? <img src={viewing.image} alt={viewing.title} className="aspect-[4/3] w-full rounded-md border object-cover" /> : null}
            <p className="text-sm">{viewing.description}</p>
            <DetailRows
              rows={[
                ["Monthly rent", money(viewing.rent)],
                ["Room type", viewing.roomType],
                ["Available from", formatDate(viewing.availableFrom)],
                ["Contact", viewing.contactName],
                ["Phone", viewing.contactPhone],
              ]}
            />
            <Button asChild className="w-fit">
              <a href={`tel:${viewing.contactPhone.replace(/[^0-9+]/g, "")}`}>
                <Phone /> Call {viewing.contactName.split(" ")[0]}
              </a>
            </Button>
          </div>
        ) : null}
      </DetailsDialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this listing?"
        description={deleting ? `"${deleting.title}" will be removed from the to-let list.` : ""}
        onConfirm={() => {
          if (deleting) remove("tolet", deleting.id);
          toast.success("Listing deleted");
        }}
      />
    </>
  );
}

function ListingDialog({ open, onOpenChange, listing }: { open: boolean; onOpenChange: (open: boolean) => void; listing: ToLetListing | null }) {
  const { currentUser, add, update } = useApp();
  const [form, setForm] = useState<ToLetListing | null>(null);
  const [rent, setRent] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(
      listing ?? {
        id: newId("let"),
        title: "",
        location: "",
        rent: 0,
        availableFrom: todayStr(),
        roomType: "Single",
        contactName: currentUser.name,
        contactPhone: currentUser.phone,
        description: "",
        image: null,
        postedBy: currentUser.id,
      },
    );
    setRent(listing ? String(listing.rent) : "");
  }, [open, listing, currentUser]);

  if (!form) return null;

  const save = () => {
    if (!form.title.trim()) return fail("Give the listing a title");
    if (!form.location.trim()) return fail("Enter the location");
    if (!(Number(rent) > 0)) return fail("Enter the monthly rent");
    if (!form.availableFrom) return fail("Choose the available date");
    if (!form.contactPhone.trim()) return fail("Enter a contact phone number");
    const saved = { ...form, title: form.title.trim(), location: form.location.trim(), rent: Number(rent) };
    if (listing) {
      update("tolet", listing.id, saved);
      toast.success("Listing updated");
    } else {
      add("tolet", saved);
      toast.success("Listing added");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={listing ? "Edit listing" : "Add to-let listing"}
      description="Share a room or seat that is available for rent."
      onSubmit={save}
    >
      <Field label="Title">
        <Input placeholder="e.g. Single room with attached bath" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Location">
          <Input placeholder="Area, road" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
        </Field>
        <Field label="Room type">
          <SimpleSelect value={form.roomType} onChange={(roomType) => setForm({ ...form, roomType })} options={toOptions(LISTING_TYPES)} />
        </Field>
        <Field label="Monthly rent (BDT)">
          <Input type="number" min={0} inputMode="numeric" value={rent} onChange={(e) => setRent(e.target.value)} />
        </Field>
        <Field label="Available from">
          <Input type="date" value={form.availableFrom} onChange={(e) => setForm({ ...form, availableFrom: e.target.value })} />
        </Field>
        <Field label="Contact name">
          <Input value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
        </Field>
        <Field label="Contact phone">
          <Input type="tel" value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} />
        </Field>
      </div>
      <Field label="Description">
        <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </Field>
      <ImagePicker label="Photo (optional)" value={form.image} onChange={(image) => setForm({ ...form, image })} />
    </FormDialog>
  );
}
