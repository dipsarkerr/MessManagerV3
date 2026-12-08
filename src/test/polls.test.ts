import { describe, expect, it } from "vitest";

import { castVote, pollResults, pollStatus } from "@/lib/polls";
import type { Poll } from "@/lib/types";

const now = new Date("2026-12-02T10:00:00Z");
const poll: Poll = {
  id: "p1",
  title: "What should we cook this Friday?",
  description: "",
  createdBy: "m1",
  deadline: "2026-12-03T14:00:00Z",
  status: "Active",
  options: [
    { id: "biryani", name: "Chicken Biryani", image: null },
    { id: "tehari", name: "Beef Tehari", image: null },
  ],
  votes: {},
};

describe("weekend polls", () => {
  it("counts one vote per member, even if they vote twice", () => {
    const voted = castVote(castVote(poll, "m1", "biryani", now), "m1", "biryani", now);
    expect(pollResults(voted).totalVotes).toBe(1);
  });

  it("lets a member change their vote before the deadline", () => {
    const changed = castVote(castVote(poll, "m1", "biryani", now), "m1", "tehari", now);
    expect(changed.votes).toEqual({ m1: "tehari" });
    expect(pollResults(changed).totalVotes).toBe(1);
  });

  it("refuses votes after the deadline or once the poll is closed", () => {
    const late = new Date("2026-12-03T14:00:01Z");
    expect(pollStatus(poll, late)).toBe("Closed");
    expect(castVote(poll, "m1", "biryani", late).votes).toEqual({});
    expect(castVote({ ...poll, status: "Closed" }, "m1", "biryani", now).votes).toEqual({});
  });

  it("shows vote counts, percentages and the winning meal", () => {
    const voted = { ...poll, votes: { m1: "biryani", m2: "biryani", m3: "tehari", m4: "biryani" } };
    const { totalVotes, results } = pollResults(voted);
    expect(totalVotes).toBe(4);
    expect(results).toEqual([
      { optionId: "biryani", votes: 3, percent: 75, isWinner: true },
      { optionId: "tehari", votes: 1, percent: 25, isWinner: false },
    ]);
  });
});
