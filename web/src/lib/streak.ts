import { addDays, monthOf, weekdayName } from "./dates.ts";
import type { Label } from "./engine.ts";

export type Result = {
  date: string;
  solvedOn: string;
  mode: "daily" | "warmup";
  seconds: number;
  hints: number;
  blocked: number;
  maxHintLevel: 0 | 1 | 2 | 3;
};

export function streak(
  results: Record<string, Result>,
  today: string,
): { count: number; forgiven: string[] } {
  const counts = (date: string) => results[date]?.mode === "daily";
  const dailyDates = Object.keys(results).filter(counts);
  const forgiven: string[] = [];
  const usedMonths = new Set<string>();
  let count = 0;
  let date = counts(today) ? today : addDays(today, -1);

  for (;;) {
    if (counts(date)) {
      count++;
    } else if (!usedMonths.has(monthOf(date)) && dailyDates.some((d) => d < date)) {
      usedMonths.add(monthOf(date));
      forgiven.push(date);
    } else {
      break;
    }
    date = addDays(date, -1);
  }
  return { count, forgiven };
}

export function warmupDate(
  today: string,
  todayLabel: Label,
  results: Record<string, Result>,
): string | null {
  const hard = todayLabel === "Hard" || todayLabel === "Expert" || todayLabel === "Fiendish";
  if (!hard || Object.keys(results).length > 0) return null;
  let date = addDays(today, -1);
  while (weekdayName(date) !== "Monday") date = addDays(date, -1);
  return date;
}
