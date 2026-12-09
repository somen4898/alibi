import { bit, indicesOf } from "./bits.ts";
import { candidateClues } from "./candidates.ts";
import { verifyCase } from "./case.ts";
import type { CaseFile } from "./case.ts";
import { analyse, provable } from "./check.ts";
import type { Knowledge } from "./check.ts";
import { compileClue } from "./clue.ts";
import type { Clue, Compiled, Roster } from "./clue.ts";
import { easiestStep } from "./ladder.ts";
import type { Step, VisibleClue } from "./ladder.ts";
import type { MapDef } from "./map.ts";
import { rate, replay } from "./rate.ts";
import type { Label } from "./rate.ts";
import { seeded } from "./rng.ts";
import type { Rng } from "./rng.ts";
import { renderClue } from "./text.ts";

export type GenerateOptions = {
  id: string;
  map: MapDef;
  target: Label;
  seed: string;
  names: string[];
  roles: string[];
  maxAttempts?: number;
};

export class GenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GenerationError";
  }
}

type Level = 1 | 2 | 3;

const MAX_LEVEL: Record<Label, Level> = { Easy: 1, Medium: 2, Hard: 2, Expert: 3, Fiendish: 3 };
/** Chance that a new clue must give its first step at exactly the target's max level. */
const PREFER_MAX: Record<Label, number> = { Easy: 0, Medium: 0.3, Hard: 0.8, Expert: 0.3, Fiendish: 0.8 };
/** Candidates tried per slot before settling for the first acceptable one. */
const SAMPLES_PER_SLOT = 200;

const FLAVOUR = [
  "I only came for the soup.",
  "Nobody ever listens to me at these dinners.",
  "I was admiring the wallpaper, if you must know.",
  "My shoes still pinch from the dancing.",
  "I have never liked that grandfather clock.",
  "Somebody keeps humming the same three notes.",
];

const hasProof = (size: number, clues: Compiled[], k: Knowledge, within?: number): boolean =>
  provable(analyse(size, clues, k, within)).length > 0;

/** `easiestStep`, but never searching above `max` (level 3 enumerates every unknown). */
function stepUpTo(size: number, visible: VisibleClue[], k: Knowledge, max: Level): Step | null {
  if (max === 3) return easiestStep(size, visible, k);
  const clues = [...visible].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const first = (level: Level, used: VisibleClue[], within: number): Step | null => {
    const p = provable(analyse(size, used.map((c) => c.compiled), k, within))[0];
    return p ? { level, clueIds: used.map((c) => c.id), ...p } : null;
  };
  for (const c of clues) {
    const s = first(1, [c], c.compiled.scope);
    if (s) return s;
  }
  if (max === 1) return null;
  for (let i = 0; i < clues.length; i++)
    for (let j = i + 1; j < clues.length; j++) {
      const a = clues[i]!;
      const b = clues[j]!;
      const s = first(2, [a, b], (a.compiled.scope | b.compiled.scope) >>> 0);
      if (s) return s;
    }
  return null;
}

/** Lowest level at which `cand` (with the visible clues) proves something new, up to `max`. */
function newLevel(size: number, visible: VisibleClue[], cand: Compiled, k: Knowledge, max: Level): Level | null {
  if (hasProof(size, [cand], k, cand.scope)) return 1;
  if (max >= 2)
    for (const v of visible)
      if (hasProof(size, [v.compiled, cand], k, (v.compiled.scope | cand.scope) >>> 0)) return 2;
  if (max >= 3 && hasProof(size, [...visible.map((v) => v.compiled), cand], k)) return 3;
  return null;
}

function attempt(o: GenerateOptions, rng: Rng): CaseFile | null {
  const { map, target } = o;
  const size = map.size;
  const max = MAX_LEVEL[target];
  const positions = [...Array(size).keys()];
  const full = ((1 << size) - 1) >>> 0;

  const names = rng.shuffle(o.names).slice(0, size);
  const roles = rng.shuffle(o.roles).slice(0, Math.max(2, Math.floor(size / 5)));
  const roster: Roster = names.map((name) => ({ name, role: "" }));
  rng.shuffle(positions).forEach((p, i) => (roster[p]!.role = roles[i % roles.length]!));

  const lo = Math.ceil(0.3 * size);
  const guiltyCount = lo + rng.int(Math.floor(0.6 * size) - lo + 1);
  const answer = rng.shuffle(positions).slice(0, guiltyCount).reduce((m, p) => m | bit(p), 0) >>> 0;
  const start = rng.int(size);

  const clues = new Map<number, Clue>();
  const visible: VisibleClue[] = [];
  let known = bit(start);
  while (known !== full) {
    const k = { known, guilty: (answer & known) >>> 0 };
    const step = stepUpTo(size, visible, k, max);
    if (step) {
      known = (known | bit(step.pos)) >>> 0;
      continue;
    }
    let attached = false;
    for (const slot of rng.shuffle(indicesOf(known).filter((p) => !clues.has(p)))) {
      const want = rng.next() < PREFER_MAX[target] ? max : null;
      let fallback: { clue: Clue; compiled: Compiled } | null = null;
      let chosen: { clue: Clue; compiled: Compiled } | null = null;
      let tried = 0;
      for (const clue of rng.shuffle(candidateClues(map, roster, answer, slot))) {
        const compiled = compileClue(clue, map, roster);
        if ((compiled.scope & ~known) === 0) continue;
        if (++tried > SAMPLES_PER_SLOT) break;
        const level = newLevel(size, visible, compiled, k, max);
        if (level === null) continue;
        if (want === null || level === want) {
          chosen = { clue, compiled };
          break;
        }
        fallback ??= { clue, compiled };
      }
      chosen ??= fallback;
      if (chosen) {
        clues.set(slot, chosen.clue);
        visible.push({ id: String(slot), compiled: chosen.compiled });
        attached = true;
        break;
      }
    }
    if (!attached) return null;
  }

  for (const p of positions)
    if (!clues.has(p) && rng.next() < 0.5) clues.set(p, { kind: "flavour", text: rng.pick(FLAVOUR) });

  const logic = new Map(visible.map((v) => [Number(v.id), v.compiled]));
  const r = replay({ size, answer, start: [start], clues: logic });
  if (!r.completed || rate(r.metrics) !== target) return null;

  const c: CaseFile = {
    id: o.id,
    version: 1,
    map: map.id,
    people: roster.map((p, pos) => ({ pos, name: p.name, role: p.role })),
    start: [start],
    clues: Object.fromEntries(
      [...clues.keys()]
        .sort((a, b) => a - b)
        .map((p) => {
          const clue = clues.get(p)!;
          const scope = indicesOf(compileClue(clue, map, roster).scope);
          return [String(p), { ...clue, text: renderClue(clue, map, roster, rng), scope }];
        }),
    ),
    answer,
    difficulty: { label: target, metrics: r.metrics },
  };
  return verifyCase(c, map).ok ? c : null;
}

export function generateCase(o: GenerateOptions): CaseFile {
  if (o.names.length < o.map.size)
    throw new GenerationError(`need ${o.map.size} names, got ${o.names.length}`);
  const maxAttempts = o.maxAttempts ?? 200;
  for (let i = 0; i < maxAttempts; i++) {
    const c = attempt(o, seeded(`${o.seed}#${i}`));
    if (c) return c;
  }
  throw new GenerationError(`no ${o.target} case on ${o.map.id} for seed "${o.seed}" in ${maxAttempts} attempts`);
}
