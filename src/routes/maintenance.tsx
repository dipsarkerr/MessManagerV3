import { createFileRoute } from "@tanstack/react-router";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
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
  StatCard,
  toOptions,
  type Tone,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, newId, todayStr } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import {
  MAINTENANCE_CATEGORIES,
  MAINTENANCE_STATUSES,
  PRIORITIES,
  type MaintenanceCategory,
  type MaintenanceRequest,
  type MaintenanceStatus,
  type Priority,
} from "@/lib/types";

export const Route = createFileRoute("/maintenance")({
  head: () => pageHead("Maintenance", "Report problems in the mess and follow them until they are resolved."),
  component: MaintenancePage,
});

const STATUS_TONE: Record<MaintenanceStatus, Tone> = { Pending: "amber", "In Progress": "grey", Resolved: "green" };
const PRIORITY_TONE: Record<Priority, Tone> = { Low: "grey", Medium: "amber", High: "red" };

function MaintenancePage() {
  const { data, currentUser, isManager, update, remove, notify, t, memberName } = useApp();
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [dialog, setDialog] = useState<{ request: MaintenanceRequest | null } | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MaintenanceRequest | null>(null);
  const [response, setResponse] = useState("");

  const count = (s: MaintenanceStatus) => data.maintenance.filter((r) => r.status === s).length;
  const list = data.maintenance
    .filter((r) => status === "all" || r.status === status)
    .filter((r) => category === "all" || r.category === category)
    .sort((a, b) => b.date.localeCompare(a.date));
  const viewing = data.maintenance.find((r) => r.id === viewingId) ?? null;
  const isOwnPending = (r: MaintenanceRequest) => r.memberId === currentUser.id && r.status === "Pending";

  const open = (request: MaintenanceRequest) => {
    setResponse(request.response);
    setViewingId(request.id);
  };

  return (
    <>
      <PageHeader title={t("maintenance")} description="Complaints and repair requests for the mess.">
        <Button onClick={() => setDialog({ request: null })}>
          <Plus /> New request
        </Button>
      </PageHeader>

      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Pending" value={String(count("Pending"))} />
        <StatCard label="In progress" value={String(count("In Progress"))} />
        <StatCard label="Resolved" value={String(count("Resolved"))} />
      </div>

      <Panel className="mt-4">
        <div className="grid gap-2 border-b p-3 sm:grid-cols-[11rem_11rem]">
          <SimpleSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[{ value: "all", label: "All statuses" }, ...toOptions(MAINTENANCE_STATUSES)]}
          />
          <SimpleSelect
            label="Category"
            value={category}
            onChange={setCategory}
            options={[{ value: "all", label: "All categories" }, ...toOptions(MAINTENANCE_CATEGORIES)]}
          />
        </div>
        {list.length === 0 ? (
          <EmptyState title="No requests" description="Nothing matches these filters. Report a problem with New request." />
        ) : (
          <ul className="divide-y">
            {list.map((r) => (
              <li key={r.id} className="grid gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="text-sm font-medium">{r.title}</p>
                    <Pill tone={STATUS_TONE[r.status]}>{r.status}</Pill>
                    <Pill tone={PRIORITY_TONE[r.priority]}>{r.priority} priority</Pill>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">{r.description}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {r.category} · {memberName(r.memberId)} · {formatDate(r.date)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {isManager ? (
                    <SimpleSelect
                      label={`Status of ${r.title}`}
                      className="h-8 w-32"
                      value={r.status}
                      onChange={(next) => {
                        update("maintenance", r.id, { status: next });
                        notify("Maintenance", `${r.title}: ${next.toLowerCase()}`, r.response || "Status updated by the manager.", "/maintenance");
                        toast.success(`Marked as ${next.toLowerCase()}`);
                      }}
                      options={toOptions(MAINTENANCE_STATUSES)}
                    />
                  ) : null}
                  <Button variant="ghost" size="icon" className="size-8" aria-label={`View ${r.title}`} onClick={() => open(r)}>
                    <Eye />
                  </Button>
                  {isOwnPending(r) ? (
                    <>
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Edit ${r.title}`} onClick={() => setDialog({ request: r })}>
                        <Pencil />
                      </Button>
                      <Button variant="ghost" size="icon" className="size-8" aria-label={`Delete ${r.title}`} onClick={() => setDeleting(r)}>
                        <Trash2 />
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <RequestDialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)} request={dialog?.request ?? null} />

      <DetailsDialog
        open={viewing !== null}
        onOpenChange={(o) => !o && setViewingId(null)}
        title={viewing?.title ?? ""}
        description={viewing ? `Reported by ${memberName(viewing.memberId)} on ${formatDate(viewing.date)}` : ""}
      >
        {viewing ? (
          <div className="grid gap-3">
            <p className="text-sm">{viewing.description}</p>
            {viewing.image ? <img src={viewing.image} alt="Attached to the request" className="max-h-64 w-full rounded-md border object-cover" /> : null}
            <DetailRows
              rows={[
                ["Category", viewing.category],
                ["Priority", <Pill key="p" tone={PRIORITY_TONE[viewing.priority]}>{viewing.priority}</Pill>],
                ["Status", <Pill key="s" tone={STATUS_TONE[viewing.status]}>{viewing.status}</Pill>],
              ]}
            />
            {isManager ? (
              <div className="grid gap-2">
                <Field label="Manager response">
                  <Textarea rows={2} value={response} onChange={(e) => setResponse(e.target.value)} />
                </Field>
                <Button
                  size="sm"
                  className="w-fit"
                  disabled={response.trim() === viewing.response}
                  onClick={() => {
                    update("maintenance", viewing.id, { response: response.trim() });
                    toast.success("Response saved");
                  }}
                >
                  Save response
                </Button>
              </div>
            ) : (
              <div className="rounded-md bg-muted px-3 py-2 text-sm">
                <p className="text-xs font-medium text-muted-foreground">Manager response</p>
                <p className="mt-0.5">{viewing.response || "No response yet."}</p>
              </div>
            )}
          </div>
        ) : null}
      </DetailsDialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Delete this request?"
        description={deleting ? `"${deleting.title}" will be removed.` : ""}
        onConfirm={() => {
          if (deleting) remove("maintenance", deleting.id);
          toast.success("Request deleted");
        }}
      />
    </>
  );
}

function RequestDialog({
  open,
  onOpenChange,
  request,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  request: MaintenanceRequest | null;
}) {
  const { currentUser, add, update, notify } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<MaintenanceCategory>("Electricity");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [image, setImage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle(request?.title ?? "");
    setDescription(request?.description ?? "");
    setCategory(request?.category ?? "Electricity");
    setPriority(request?.priority ?? "Medium");
    setImage(request?.image ?? null);
  }, [open, request]);

  const save = () => {
    if (!title.trim()) return fail("Give the request a title");
    if (!description.trim()) return fail("Describe the problem");
    const fields = { title: title.trim(), description: description.trim(), category, priority, image };
    if (request) {
      update("maintenance", request.id, fields);
      toast.success("Request updated");
    } else {
      add("maintenance", { id: newId("mnt"), ...fields, status: "Pending", date: todayStr(), memberId: currentUser.id, response: "" });
      notify("Maintenance", `New request: ${fields.title}`, `${currentUser.name} reported a ${category.toLowerCase()} problem.`, "/maintenance");
      toast.success("Request submitted");
    }
    onOpenChange(false);
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={request ? "Edit request" : "New maintenance request"}
      description="Describe the problem so the manager can arrange a fix."
      submitLabel={request ? "Save" : "Submit"}
      onSubmit={save}
    >
      <Field label="Title">
        <Input placeholder="e.g. Kitchen tap is leaking" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Description">
        <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Category">
          <SimpleSelect value={category} onChange={setCategory} options={toOptions(MAINTENANCE_CATEGORIES)} />
        </Field>
        <Field label="Priority">
          <SimpleSelect value={priority} onChange={setPriority} options={toOptions(PRIORITIES)} />
        </Field>
      </div>
      <ImagePicker label="Photo (optional)" value={image} onChange={setImage} />
    </FormDialog>
  );
}
