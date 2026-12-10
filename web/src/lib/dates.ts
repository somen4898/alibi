export const LAUNCH_DATE = "2026-12-14";

const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const ukFormat = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" });

function noonUtc(date: string): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return Date.UTC(y, m - 1, d, 12);
}

export function isIsoDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return new Date(noonUtc(s)).toISOString().slice(0, 10) === s;
}

export function ukDate(now: Date): string {
  return ukFormat.format(now);
}

export function addDays(date: string, n: number): string {
  return new Date(noonUtc(date) + n * DAY_MS).toISOString().slice(0, 10);
}

export function weekdayName(date: string): (typeof WEEKDAYS)[number] {
  return WEEKDAYS[new Date(noonUtc(date)).getUTCDay()] as (typeof WEEKDAYS)[number];
}

export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function caseNumber(date: string): number | null {
  const n = Math.round((noonUtc(date) - noonUtc(LAUNCH_DATE)) / DAY_MS) + 1;
  return n >= 1 ? n : null;
}

export function nextUkMidnight(now: Date): Date {
  const today = ukDate(now);
  const next = addDays(today, 1);
  const utcMidnight = new Date(noonUtc(next) - 12 * 3_600_000);
  const candidates = [utcMidnight, new Date(utcMidnight.getTime() - 3_600_000)];
  const hit = candidates.find(
    (c) => ukDate(c) === next && ukDate(new Date(c.getTime() - 60_000)) === today,
  );
  return hit ?? utcMidnight;
}

export function resolveToday(o: { now: Date; search: string; dev: boolean }): {
  today: string;
  override: boolean;
} {
  // `import.meta.env.DEV` is a literal `false` in production builds, so Vite drops this branch there.
  if (import.meta.env.DEV && o.dev) {
    const requested = new URLSearchParams(o.search).get("date");
    if (requested !== null && isIsoDate(requested)) return { today: requested, override: true };
  }
  return { today: ukDate(o.now), override: false };
}

export function namespaceFor(override: boolean): "whelkwise" | "whelkwise-dev" {
  return override ? "whelkwise-dev" : "whelkwise";
}
