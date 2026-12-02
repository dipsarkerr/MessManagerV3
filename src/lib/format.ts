import { format, parseISO } from "date-fns";
import type { CurrencyStyle } from "./types";

/** Formats an amount of taka, e.g. ৳1,25,000 (Bangladeshi digit grouping). */
export function formatMoney(amount: number, style: CurrencyStyle = "symbol"): string {
  const rounded = Math.round(amount * 100) / 100;
  const number = Math.abs(rounded).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const sign = rounded < 0 ? "-" : "";
  if (style === "code") return `${sign}BDT ${number}`;
  if (style === "tk") return `${sign}Tk ${number}`;
  return `${sign}৳${number}`;
}

/** Today's date as "yyyy-MM-dd". Only call this in the browser (effects, handlers, client pages). */
export function todayStr(): string {
  return format(new Date(), "yyyy-MM-dd");
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

/** "2026-12-02" -> "2 Dec 2026" */
export function formatDate(date: string): string {
  return format(parseISO(date), "d MMM yyyy");
}

/** "2026-12-02" -> "Wed, 2 Dec" */
export function formatDay(date: string): string {
  return format(parseISO(date), "EEE, d MMM");
}

/** "2026-12" -> "December 2026" */
export function formatMonth(month: string): string {
  return format(parseISO(`${month}-01`), "MMMM yyyy");
}

export function formatTime(iso: string): string {
  return format(parseISO(iso), "h:mm a");
}

export function formatDateTime(iso: string): string {
  return format(parseISO(iso), "d MMM, h:mm a");
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase() || "?";
}

/** Short unique id for new records. Only called from event handlers. */
export function newId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}
