// Weekend poll rules: one vote per member, votes can change until the poll closes.

import type { Poll, PollStatus } from "./types";

/** An "Active" poll whose deadline has passed counts as closed. */
export function pollStatus(poll: Poll, now: Date): PollStatus {
  if (poll.status === "Active" && new Date(poll.deadline).getTime() <= now.getTime()) {
    return "Closed";
  }
  return poll.status;
}

/** Records (or changes) a member's vote. Returns the poll unchanged if voting is closed. */
export function castVote(poll: Poll, memberId: string, optionId: string, now: Date): Poll {
  if (pollStatus(poll, now) !== "Active") return poll;
  if (!poll.options.some((o) => o.id === optionId)) return poll;
  return { ...poll, votes: { ...poll.votes, [memberId]: optionId } };
}

export interface PollResult {
  optionId: string;
  votes: number;
  percent: number;
  isWinner: boolean;
}

export function pollResults(poll: Poll): { totalVotes: number; results: PollResult[] } {
  const validVotes = Object.values(poll.votes).filter((id) =>
    poll.options.some((o) => o.id === id),
  );
  const totalVotes = validVotes.length;
  const counts = poll.options.map((o) => validVotes.filter((id) => id === o.id).length);
  const top = Math.max(0, ...counts);
  return {
    totalVotes,
    results: poll.options.map((o, i) => {
      const votes = counts[i] ?? 0;
      return {
        optionId: o.id,
        votes,
        percent: totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0,
        isWinner: top > 0 && votes === top,
      };
    }),
  };
}
