import { popcount } from "./bits.ts";
import { analyse, provable } from "./check.ts";
import type { Knowledge } from "./check.ts";
import type { Compiled, Status } from "./clue.ts";
import type { MapDef } from "./map.ts";

export type VisibleClue = { id: string; compiled: Compiled };
export type Step = { level: 1 | 2 | 3; clueIds: string[]; pos: number; status: Status };
export type Hint =
  | { level: 1; clueIds: string[] }
  | { level: 2; clueIds: string[]; area: string | null }
  | { level: 3; clueIds: string[]; pos: number; status: Status };

const byId = (a: VisibleClue, b: VisibleClue): number => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Lowest-position proof from `used`, enumerating only unknowns inside `within`. */
function firstProof(
  size: number,
  used: VisibleClue[],
  k: Knowledge,
  within?: number,
): { pos: number; status: Status } | null {
  const proofs = provable(analyse(size, used.map((c) => c.compiled), k, within));
  return proofs[0] ?? null;
}

/** Returns `null` rather than searching above `maxLevel` (level 3 enumerates every unknown). */
export function easiestStep(
  size: number,
  visible: VisibleClue[],
  k: Knowledge,
  maxLevel: 1 | 2 | 3 = 3,
): Step | null {
  const clues = [...visible].sort(byId);
  const found = (level: 1 | 2 | 3, used: VisibleClue[], p: { pos: number; status: Status } | null): Step | null =>
    p === null ? null : { level, clueIds: used.map((c) => c.id), ...p };

  for (const c of clues) {
    const s = found(1, [c], firstProof(size, [c], k, c.compiled.scope));
    if (s) return s;
  }
  if (maxLevel === 1) return null;
  for (let i = 0; i < clues.length; i++) {
    for (let j = i + 1; j < clues.length; j++) {
      const pair = [clues[i]!, clues[j]!];
      const within = (pair[0]!.compiled.scope | pair[1]!.compiled.scope) >>> 0;
      const s = found(2, pair, firstProof(size, pair, k, within));
      if (s) return s;
    }
  }
  if (maxLevel === 2) return null;
  return found(3, clues, firstProof(size, clues, k));
}

function areaOf(map: MapDef, pos: number): string | null {
  let best: string | null = null;
  let bestSize = Infinity;
  for (const [name, mask] of Object.entries(map.groups)) {
    if (((mask >>> pos) & 1) === 0) continue;
    const n = popcount(mask);
    if (n < bestSize || (n === bestSize && best !== null && name < best)) {
      best = name;
      bestSize = n;
    }
  }
  return best;
}

export function hint(
  size: number,
  visible: VisibleClue[],
  k: Knowledge,
  depth: 1 | 2 | 3,
  map: MapDef,
): Hint | null {
  const step = easiestStep(size, visible, k);
  if (step === null) return null;
  if (depth === 1) return { level: 1, clueIds: step.clueIds };
  if (depth === 2) return { level: 2, clueIds: step.clueIds, area: areaOf(map, step.pos) };
  return { level: 3, clueIds: step.clueIds, pos: step.pos, status: step.status };
}
