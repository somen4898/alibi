import { forEachSubmask, indicesOf } from "./bits.ts";
import type { Compiled, Status } from "./clue.ts";

export type Knowledge = { known: number; guilty: number };

export type Analysis = {
  count: number;
  alwaysGuilty: number;
  alwaysInnocent: number;
  witness: (pos: number, status: Status) => number | null;
};

export class InconsistentError extends Error {
  constructor(message = "No assignment is consistent with the marks and clues") {
    super(message);
    this.name = "InconsistentError";
  }
}

/**
 * Enumerates every assignment of the unknown positions inside `within` (default: all
 * positions) and keeps those where every clue passes. Unknown positions outside `within`
 * are held innocent during enumeration, so callers must only pass clues whose scope is a
 * subset of `within`; otherwise results are unsound. Throws InconsistentError if nothing
 * is consistent. `alwaysGuilty`/`alwaysInnocent` cover unknown positions inside `within` only.
 */
export function analyse(size: number, clues: Compiled[], k: Knowledge, within?: number): Analysis {
  const full = size >= 32 ? 0xffffffff : ((1 << size) - 1) >>> 0;
  const free = (~k.known & (within === undefined ? full : within) & full) >>> 0;
  const guiltyWit: number[] = new Array(size).fill(-1);
  const innocentWit: number[] = new Array(size).fill(-1);
  let count = 0;
  let and = 0xffffffff;
  let or = 0;
  let seenG = 0;
  let seenI = 0;

  forEachSubmask(free, (s) => {
    const a = (s | k.guilty) >>> 0;
    for (const c of clues) if (!c.test(a)) return;
    count++;
    and &= a;
    or |= a;
    const newG = (a & ~seenG) >>> 0;
    if (newG !== 0) {
      for (const i of indicesOf(newG)) guiltyWit[i] = a;
      seenG |= newG;
    }
    const newI = (~a & ~seenI & full) >>> 0;
    if (newI !== 0) {
      for (const i of indicesOf(newI)) innocentWit[i] = a;
      seenI |= newI;
    }
  });

  if (count === 0) throw new InconsistentError();
  return {
    count,
    alwaysGuilty: (and & free) >>> 0,
    alwaysInnocent: (~or & free) >>> 0,
    witness: (pos, status) => {
      checkPos(size, pos);
      const w = (status === "guilty" ? guiltyWit : innocentWit)[pos];
      return w === undefined || w < 0 ? null : w >>> 0;
    },
  };
}

function checkPos(size: number, pos: number): void {
  if (!Number.isInteger(pos) || pos < 0 || pos >= size)
    throw new RangeError(`invalid position ${pos} (map has ${size} positions)`);
}

export function provable(an: Analysis): { pos: number; status: Status }[] {
  const out: { pos: number; status: Status }[] = [];
  const g = new Set(indicesOf(an.alwaysGuilty));
  const i = new Set(indicesOf(an.alwaysInnocent));
  for (const pos of new Set([...g, ...i]).values()) {
    out.push({ pos, status: g.has(pos) ? "guilty" : "innocent" });
  }
  return out.sort((x, y) => x.pos - y.pos);
}

function isKnown(k: Knowledge, pos: number): boolean {
  return ((k.known >>> pos) & 1) === 1;
}

/** `null` if `pos` is already known. */
export function isProvable(
  size: number,
  clues: Compiled[],
  k: Knowledge,
  pos: number,
  status: Status,
): boolean | null {
  checkPos(size, pos);
  if (isKnown(k, pos)) return null;
  const an = analyse(size, clues, k);
  return an.witness(pos, status === "guilty" ? "innocent" : "guilty") === null;
}

/** A consistent assignment where `pos` has the other status; `null` if provable or already known. */
export function counterexample(
  size: number,
  clues: Compiled[],
  k: Knowledge,
  pos: number,
  status: Status,
): number | null {
  checkPos(size, pos);
  if (isKnown(k, pos)) return null;
  return analyse(size, clues, k).witness(pos, status === "guilty" ? "innocent" : "guilty");
}
