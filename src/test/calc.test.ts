import { describe, expect, it } from "vitest";

import { memberStatement, monthSummary } from "@/lib/calc";
import { createSeedData } from "@/lib/seed";
import type { AppData } from "@/lib/types";

const empty = createSeedData("shantinibash", new Date("2026-12-02T06:00:00"));
const member = (id: string, roomId: string | null) => ({
  id, name: id, phone: "", email: "", joinDate: "2026-01-01", roomId, role: "Member" as const, mealOn: true,
});

// Two members sharing one ৳6,000 room; A ate 30 meals, B ate 10.
const data: AppData = {
  ...empty,
  members: [member("a", "r1"), member("b", "r1")],
  rooms: [{ id: "r1", number: "1", type: "Double", rent: 6000, capacity: 2 }],
  meals: [
    { id: "1", date: "2026-12-01", memberId: "a", breakfast: 10, lunch: 10, dinner: 10, guest: 0 },
    { id: "2", date: "2026-12-01", memberId: "b", breakfast: 0, lunch: 5, dinner: 4.5, guest: 0.5 },
  ],
  expenses: [
    { id: "1", date: "2026-12-01", amount: 1600, paidBy: "a", category: "Bazar", description: "", receipt: null },
    { id: "2", date: "2026-12-02", amount: 400, paidBy: "b", category: "Grocery", description: "", receipt: null },
    { id: "3", date: "2026-12-02", amount: 1000, paidBy: "a", category: "Internet", description: "", receipt: null },
    { id: "4", date: "2026-11-30", amount: 9999, paidBy: "a", category: "Bazar", description: "", receipt: null },
  ],
  deposits: [
    { id: "1", date: "2026-12-01", memberId: "a", amount: 5000, method: "Cash", reference: "", status: "Approved" },
    { id: "2", date: "2026-12-01", memberId: "a", amount: 3000, method: "Cash", reference: "", status: "Pending" },
  ],
};

describe("mess accounts", () => {
  it("meal rate is bazar and grocery spending divided by total meals", () => {
    const summary = monthSummary(data, "2026-12");
    expect(summary.totalMeals).toBe(40);
    expect(summary.bazarTotal).toBe(2000);
    expect(summary.otherTotal).toBe(1000);
    expect(summary.mealRate).toBe(50);
  });

  it("balance is approved deposits minus meal cost, shared expenses and rent share", () => {
    const a = memberStatement(data, "2026-12", "a");
    expect(a.deposits).toBe(5000); // the pending deposit does not count
    expect(a.mealCost).toBe(1500);
    expect(a.sharedShare).toBe(500);
    expect(a.rentShare).toBe(3000);
    expect(a.balance).toBe(0);
    expect(memberStatement(data, "2026-12", "b").balance).toBe(-4000);
  });
});
