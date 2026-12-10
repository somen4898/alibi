export type Clock = { elapsedMs: number; since: number | null };

export function stoppedClock(elapsedMs = 0): Clock {
  return { elapsedMs, since: null };
}

export function readClock(c: Clock, now: number): number {
  if (c.since === null || !Number.isFinite(now) || !Number.isFinite(c.since)) return c.elapsedMs;
  return c.elapsedMs + Math.max(0, now - c.since);
}

export function startClock(c: Clock, now: number): Clock {
  return c.since === null || !Number.isFinite(now) || !Number.isFinite(c.since) ? { elapsedMs: c.elapsedMs, since: now } : c;
}

export function pauseClock(c: Clock, now: number): Clock {
  return { elapsedMs: readClock(c, now), since: null };
}
