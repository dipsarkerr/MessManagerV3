import { addDays, endOfMonth, format, parseISO, startOfMonth } from "date-fns";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** A simple month calendar. renderDay decides what goes inside each day's box. */
export function MonthGrid({
  month,
  weekStartsOn,
  today,
  onDayClick,
  renderDay,
}: {
  month: string;
  weekStartsOn: number;
  today: string;
  onDayClick: (date: string) => void;
  renderDay: (date: string) => ReactNode;
}) {
  const first = startOfMonth(parseISO(`${month}-01`));
  const dayCount = endOfMonth(first).getDate();
  const blanks = (first.getDay() - weekStartsOn + 7) % 7;
  const headings = Array.from({ length: 7 }, (_, i) => DAY_NAMES[(weekStartsOn + i) % 7]);

  return (
    <div>
      <div className="grid grid-cols-7 border-b text-center text-xs font-medium text-muted-foreground">
        {headings.map((name) => (
          <div key={name} className="py-2">
            {name}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {Array.from({ length: blanks }, (_, i) => (
          <div key={`blank-${i}`} className="min-h-16 border-r border-b bg-muted/40 sm:min-h-20" />
        ))}
        {Array.from({ length: dayCount }, (_, i) => {
          const date = format(addDays(first, i), "yyyy-MM-dd");
          return (
            <button
              key={date}
              type="button"
              onClick={() => onDayClick(date)}
              className="min-h-16 cursor-pointer overflow-hidden border-r border-b p-1 text-left align-top transition-colors hover:bg-accent/50 sm:min-h-20 sm:p-1.5"
            >
              <span
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-full text-xs",
                  date === today ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <div className="mt-0.5 text-[11px] leading-tight sm:text-xs">{renderDay(date)}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
