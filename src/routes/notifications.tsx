import { createFileRoute, Link } from "@tanstack/react-router";
import { Check, CheckCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  Panel,
  Pill,
  SimpleSelect,
  toOptions,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { useApp } from "@/lib/store";
import { NOTIFICATION_TYPES, type AppNotification } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/notifications")({
  head: () =>
    pageHead(
      "Notifications",
      "Meal reminders, deposit requests, announcements, polls and maintenance updates.",
    ),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { data, update, remove, setData, t } = useApp();
  const [type, setType] = useState("all");
  const [show, setShow] = useState("all");
  const [deleting, setDeleting] = useState<AppNotification | null>(null);

  const unread = data.notifications.filter((n) => !n.read).length;
  const list = data.notifications
    .filter((n) => type === "all" || n.type === type)
    .filter((n) => show === "all" || !n.read)
    .sort((a, b) => b.time.localeCompare(a.time));

  return (
    <>
      <PageHeader
        title={t("notifications")}
        description={unread > 0 ? `${unread} unread` : "You're all caught up"}
      >
        <Button
          variant="outline"
          disabled={unread === 0}
          onClick={() => {
            setData((d) => ({
              ...d,
              notifications: d.notifications.map((n) => ({ ...n, read: true })),
            }));
            toast.success("All notifications marked as read");
          }}
        >
          <CheckCheck /> Mark all as read
        </Button>
      </PageHeader>

      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
          <Tabs value={show} onValueChange={setShow}>
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="unread">Unread</TabsTrigger>
            </TabsList>
          </Tabs>
          <SimpleSelect
            label="Type"
            className="w-48"
            value={type}
            onChange={setType}
            options={[{ value: "all", label: "All types" }, ...toOptions(NOTIFICATION_TYPES)]}
          />
        </div>

        {list.length === 0 ? (
          <EmptyState
            title="No notifications"
            description="Nothing matches this filter right now."
          />
        ) : (
          <ul className="divide-y">
            {list.map((n) => (
              <li
                key={n.id}
                className={cn(
                  "group relative grid gap-2 px-4 py-3 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center",
                  !n.read && "bg-accent/40",
                )}
              >
                <Link
                  to={n.link}
                  aria-label={`Open notification: ${n.title}`}
                  className="absolute inset-0 z-0 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  onClick={() => {
                    if (!n.read) update("notifications", n.id, { read: true });
                  }}
                />
                <div className="pointer-events-none relative z-10 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {!n.read ? (
                      <span
                        className="size-2 shrink-0 rounded-full bg-primary"
                        aria-label="Unread"
                      />
                    ) : null}
                    <p className="text-sm font-medium">{n.title}</p>
                    <Pill tone="grey">{n.type}</Pill>
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.time)}</p>
                </div>
                <div className="relative z-10 flex gap-1">
                  {!n.read ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Mark as read"
                      onClick={() => update("notifications", n.id, { read: true })}
                    >
                      <Check />
                    </Button>
                  ) : null}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    aria-label="Delete notification"
                    onClick={() => setDeleting(n)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this notification?"
        description={deleting ? `"${deleting.title}" will be removed from your list.` : ""}
        onConfirm={() => {
          if (deleting) remove("notifications", deleting.id);
          toast.success("Notification deleted");
        }}
      />
    </>
  );
}
