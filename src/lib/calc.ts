// The money rules of the mess, in one place.
//
//   meal rate      = bazar + grocery spending / total meals
//   meal cost      = member's meals x meal rate
//   shared share   = all other expenses split equally between members
//   rent share     = room rent split equally between the room's occupants
//   balance        = approved deposits - meal cost - shared share - rent share

import type { AppData, Expense, ExpenseCategory, MealEntry } from "./types";

export const BAZAR_CATEGORIES: ExpenseCategory[] = ["Bazar", "Grocery"];

export function isBazar(expense: Expense): boolean {
  return BAZAR_CATEGORIES.includes(expense.category);
}

export function mealTotal(entry: MealEntry): number {
  return entry.breakfast + entry.lunch + entry.dinner + entry.guest;
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export interface MonthSummary {
  totalMeals: number;
  bazarTotal: number;
  otherTotal: number;
  depositTotal: number;
  mealRate: number;
  memberCount: number;
}

export function monthSummary(data: AppData, month: string): MonthSummary {
  const meals = data.meals.filter((m) => m.date.startsWith(month));
  const expenses = data.expenses.filter((e) => e.date.startsWith(month));
  const totalMeals = sum(meals.map(mealTotal));
  const bazarTotal = sum(expenses.filter(isBazar).map((e) => e.amount));
  const otherTotal = sum(expenses.filter((e) => !isBazar(e)).map((e) => e.amount));
  const depositTotal = sum(
    data.deposits
      .filter((d) => d.status === "Approved" && d.date.startsWith(month))
      .map((d) => d.amount),
  );
  return {
    totalMeals,
    bazarTotal,
    otherTotal,
    depositTotal,
    mealRate: totalMeals > 0 ? bazarTotal / totalMeals : 0,
    memberCount: data.members.length,
  };
}

/** A member's share of their room's monthly rent. */
export function rentShare(data: AppData, memberId: string): number {
  const member = data.members.find((m) => m.id === memberId);
  if (!member?.roomId) return 0;
  const room = data.rooms.find((r) => r.id === member.roomId);
  if (!room) return 0;
  const occupants = data.members.filter((m) => m.roomId === room.id).length;
  return occupants > 0 ? room.rent / occupants : 0;
}

export interface MemberStatement {
  memberId: string;
  meals: number;
  mealCost: number;
  sharedShare: number;
  rentShare: number;
  deposits: number;
  paidForMess: number;
  balance: number;
}

export function memberStatement(data: AppData, month: string, memberId: string): MemberStatement {
  const summary = monthSummary(data, month);
  const meals = sum(
    data.meals.filter((m) => m.memberId === memberId && m.date.startsWith(month)).map(mealTotal),
  );
  const deposits = sum(
    data.deposits
      .filter((d) => d.memberId === memberId && d.status === "Approved" && d.date.startsWith(month))
      .map((d) => d.amount),
  );
  const paidForMess = sum(
    data.expenses
      .filter((e) => e.paidBy === memberId && e.date.startsWith(month))
      .map((e) => e.amount),
  );
  const mealCost = meals * summary.mealRate;
  const sharedShare = summary.memberCount > 0 ? summary.otherTotal / summary.memberCount : 0;
  const rent = rentShare(data, memberId);
  return {
    memberId,
    meals,
    mealCost,
    sharedShare,
    rentShare: rent,
    deposits,
    paidForMess,
    balance: deposits - mealCost - sharedShare - rent,
  };
}

export function allStatements(data: AppData, month: string): MemberStatement[] {
  return data.members.map((m) => memberStatement(data, month, m.id));
}

/** Total spent per category in a month, largest first. */
export function categoryTotals(
  data: AppData,
  month: string,
): { category: ExpenseCategory; amount: number }[] {
  const totals = new Map<ExpenseCategory, number>();
  for (const e of data.expenses) {
    if (!e.date.startsWith(month)) continue;
    totals.set(e.category, (totals.get(e.category) ?? 0) + e.amount);
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

/** Every month that has any data, newest first, always including `current`. */
export function availableMonths(data: AppData, current: string): string[] {
  const months = new Set<string>([current]);
  for (const m of data.meals) months.add(m.date.slice(0, 7));
  for (const e of data.expenses) months.add(e.date.slice(0, 7));
  for (const d of data.deposits) months.add(d.date.slice(0, 7));
  return [...months].sort().reverse();
}
