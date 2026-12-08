import { createFileRoute } from "@tanstack/react-router";
import { addDays } from "date-fns";
import { Check, Lock, MoreHorizontal, Pencil, Plus, RotateCcw, Trash2, Trophy, UtensilsCrossed } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PollDialog } from "@/components/forms/poll-dialog";
import { ConfirmDialog, EmptyState, PageHeader, Panel, Pill, type Tone } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDateTime } from "@/lib/format";
import { pageHead } from "@/lib/head";
import { castVote, pollResults, pollStatus } from "@/lib/polls";
import { useApp } from "@/lib/store";
import type { Poll, PollStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/polls")({
  head: () => pageHead("Weekend Polls", "Vote for the special meal your mess will cook this weekend."),
  component: PollsPage,
});

const STATUS_TONE: Record<PollStatus, Tone> = { Active: "green", Closed: "amber", Completed: "grey" };

function PollsPage() {
  const { data, isManager, remove, t } = useApp();
  const [filter, setFilter] = useState("all");
  const [dialog, setDialog] = useState<{ poll: Poll | null } | null>(null);
  const [deleting, setDeleting] = useState<Poll | null>(null);

  // Re-check deadlines every 30 seconds so a poll closes on its own while the page is open.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const polls = data.polls.filter((p) => filter === "all" || pollStatus(p, now) === filter);

  return (
    <>
      <PageHeader title={t("polls")} description="Vote for the weekend's special meal. One vote each, changeable until the deadline.">
        {isManager ? (
          <Button onClick={() => setDialog({ poll: null })}>
            <Plus /> Create poll
          </Button>
        ) : null}
      </PageHeader>

      {data.polls.length === 0 ? (
        <Panel>
          <EmptyState
            title="No polls yet"
            description={isManager ? "Create the first poll and let everyone pick this weekend's special meal." : "When a manager creates a poll, you can vote here."}
            action={
              isManager ? (
                <Button size="sm" onClick={() => setDialog({ poll: null })}>
                  <Plus /> Create poll
                </Button>
              ) : undefined
            }
          />
        </Panel>
      ) : (
        <>
          <Tabs value={filter} onValueChange={setFilter} className="mb-4">
            <TabsList>
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="Active">Active</TabsTrigger>
              <TabsTrigger value="Closed">Closed</TabsTrigger>
              <TabsTrigger value="Completed">Completed</TabsTrigger>
            </TabsList>
          </Tabs>
          {polls.length === 0 ? (
            <Panel>
              <EmptyState title={`No ${filter.toLowerCase()} polls`} description="Choose another tab to see the other polls." />
            </Panel>
          ) : (
            <div className="grid gap-4 xl:grid-cols-2">
              {polls.map((poll) => (
                <PollCard key={poll.id} poll={poll} now={now} onEdit={() => setDialog({ poll })} onDelete={() => setDeleting(poll)} />
              ))}
            </div>
          )}
        </>
      )}

      <PollDialog open={dialog !== null} onOpenChange={(open) => !open && setDialog(null)} poll={dialog?.poll ?? null} />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete this poll?"
        description={deleting ? `"${deleting.title}" and all of its votes will be removed.` : ""}
        onConfirm={() => {
          if (deleting) remove("polls", deleting.id);
          toast.success("Poll deleted");
        }}
      />
    </>
  );
}

function PollCard({ poll, now, onEdit, onDelete }: { poll: Poll; now: Date; onEdit: () => void; onDelete: () => void }) {
  const { data, currentUser, isManager, update, memberName } = useApp();
  const status = pollStatus(poll, now);
  const active = status === "Active";
  const myVote = poll.votes[currentUser.id];
  const [selected, setSelected] = useState(myVote ?? "");
  const { totalVotes, results } = pollResults(poll);
  const winners = poll.options.filter((o) => results.find((r) => r.optionId === o.id)?.isWinner);

  // When "View as" switches to another member, show that member's vote.
  useEffect(() => {
    setSelected(myVote ?? "");
  }, [myVote, currentUser.id]);

  const submit = () => {
    const option = poll.options.find((o) => o.id === selected);
    if (!option) return;
    const next = castVote(poll, currentUser.id, option.id, new Date());
    if (next === poll) {
      toast.error("Voting has closed for this poll");
      return;
    }
    update("polls", poll.id, { votes: next.votes });
    toast.success(myVote ? `Vote changed to ${option.name}` : `You voted for ${option.name}`);
  };

  const reopen = () => {
    // A poll whose deadline has passed gets two more days.
    const expired = new Date(poll.deadline).getTime() <= Date.now();
    update("polls", poll.id, {
      status: "Active",
      ...(expired ? { deadline: addDays(new Date(), 2).toISOString() } : {}),
    });
    toast.success(expired ? "Poll reopened for two more days" : "Poll reopened");
  };

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold">{poll.title}</h2>
            <Pill tone={STATUS_TONE[status]}>{status}</Pill>
          </div>
          {poll.description ? <p className="mt-1 text-sm text-muted-foreground">{poll.description}</p> : null}
          <p className="mt-1.5 text-xs text-muted-foreground">
            By {memberName(poll.createdBy)} · {active ? "Voting ends" : "Ended"} {formatDateTime(poll.deadline)} · {totalVotes} of{" "}
            {data.members.length} voted
          </p>
        </div>
        {isManager ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 shrink-0" aria-label={`Manage poll: ${poll.title}`}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {active ? (
                <>
                  <DropdownMenuItem onSelect={onEdit}>
                    <Pencil /> Edit poll
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onSelect={() => {
                      update("polls", poll.id, { status: "Closed" });
                      toast.success("Poll closed");
                    }}
                  >
                    <Lock /> Close poll
                  </DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem onSelect={reopen}>
                    <RotateCcw /> Reopen poll
                  </DropdownMenuItem>
                  {status === "Closed" ? (
                    <DropdownMenuItem
                      onSelect={() => {
                        update("polls", poll.id, { status: "Completed" });
                        toast.success("Marked as cooked");
                      }}
                    >
                      <UtensilsCrossed /> Mark as cooked
                    </DropdownMenuItem>
                  ) : null}
                </>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onDelete}>
                <Trash2 /> Delete poll
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      {!active && winners.length > 0 ? (
        <div className="flex items-center gap-2 border-b bg-accent/60 px-4 py-2.5 text-sm font-medium text-accent-foreground">
          <Trophy className="size-4 shrink-0" />
          {winners.length === 1 ? `Winner: ${winners[0]?.name}` : `Tie: ${winners.map((w) => w.name).join(" and ")}`}
        </div>
      ) : null}
      {!active && totalVotes === 0 ? (
        <p className="border-b px-4 py-2.5 text-sm text-muted-foreground">This poll ended without any votes.</p>
      ) : null}

      <div role={active ? "radiogroup" : "list"} aria-label={poll.title} className="grid gap-2 p-3">
        {poll.options.map((option) => {
          const result = results.find((r) => r.optionId === option.id);
          const votes = result?.votes ?? 0;
          const percent = result?.percent ?? 0;
          const isWinner = !active && result?.isWinner === true;
          const isSelected = selected === option.id;
          const body = (
            <>
              {option.image ? (
                <img src={option.image} alt="" loading="lazy" width={64} height={48} className="h-12 w-16 shrink-0 rounded object-cover" />
              ) : (
                <span className="flex h-12 w-16 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                  <UtensilsCrossed className="size-4" />
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex min-w-0 items-center gap-1.5 font-medium">
                    <span className="truncate">{option.name}</span>
                    {myVote === option.id ? <Pill tone="green">Your vote</Pill> : null}
                    {isWinner ? <Trophy className="size-3.5 shrink-0 text-primary" aria-label="Winner" /> : null}
                  </span>
                  <span className="shrink-0 text-muted-foreground">
                    {votes} {votes === 1 ? "vote" : "votes"} · {percent}%
                  </span>
                </span>
                <span className="mt-1.5 block h-1.5 rounded-full bg-muted">
                  <span
                    className={cn("block h-full rounded-full transition-all duration-300", isWinner || active ? "bg-primary" : "bg-muted-foreground/40")}
                    style={{ width: `${percent}%` }}
                  />
                </span>
              </span>
            </>
          );
          const boxClass = cn(
            "flex w-full items-center gap-3 rounded-md border p-2 text-left",
            isWinner && "border-primary bg-accent/40",
          );
          return active ? (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-label={option.name}
              onClick={() => setSelected(option.id)}
              className={cn(boxClass, "cursor-pointer transition-colors hover:bg-accent/40", isSelected && "border-primary ring-1 ring-primary")}
            >
              <span
                className={cn(
                  "flex size-4 shrink-0 items-center justify-center rounded-full border",
                  isSelected ? "border-primary bg-primary text-primary-foreground" : "border-input",
                )}
              >
                {isSelected ? <Check className="size-3" /> : null}
              </span>
              {body}
            </button>
          ) : (
            <div key={option.id} role="listitem" className={boxClass}>
              {body}
            </div>
          );
        })}
      </div>

      {active ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
          <p className="text-sm text-muted-foreground">
            {myVote ? "You have voted. You can change it until the deadline." : "Pick one meal and submit your vote."}
          </p>
          <Button size="sm" disabled={!selected || selected === myVote} onClick={submit}>
            {myVote ? "Change vote" : "Submit vote"}
          </Button>
        </div>
      ) : null}
    </Panel>
  );
}
