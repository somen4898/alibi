import { bit, indicesOf } from "./bits.ts";
import { analyse } from "./check.ts";
import { compileClue } from "./clue.ts";
import type { Clue, Compiled, Roster } from "./clue.ts";
import type { MapDef } from "./map.ts";
import { rate, replay } from "./rate.ts";
import type { Label, Metrics } from "./rate.ts";

export type CaseFile = {
  id: string;
  version: 1;
  map: string;
  people: { pos: number; name: string; role: string }[];
  start: number[];
  clues: Record<string, Clue & { text: string; scope: number[] }>;
  answer: number;
  difficulty: { label: Label; metrics: Metrics };
};

const sortKeys = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (typeof v === "object" && v !== null)
    return Object.fromEntries(
      Object.keys(v)
        .sort()
        .map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]),
    );
  return v;
};

export function toJSON(c: CaseFile): string {
  return JSON.stringify(sortKeys(c), null, 2);
}

export function fromJSON(s: string): CaseFile {
  return JSON.parse(s) as CaseFile;
}

const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Recompiles every clue from its stored data and re-checks the case from scratch. */
export function verifyCase(
  c: CaseFile,
  map: MapDef,
): { ok: boolean; problems: string[]; label: Label; metrics: Metrics } {
  const problems: string[] = [];
  const roster: Roster = [];
  for (const p of c.people) roster[p.pos] = { name: p.name, role: p.role };

  const logic = new Map<number, Compiled>();
  for (const id of Object.keys(c.clues).sort((a, b) => Number(a) - Number(b))) {
    const { text, scope, ...clue } = c.clues[id]!;
    void text;
    let compiled: Compiled;
    try {
      compiled = compileClue(clue as Clue, map, roster);
    } catch (e) {
      problems.push(`clue ${id} does not compile: ${message(e)}`);
      continue;
    }
    if (!compiled.test(c.answer)) problems.push(`clue ${id} is false for the answer`);
    if (indicesOf(compiled.scope).join() !== [...scope].sort((a, b) => a - b).join())
      problems.push(`clue ${id} stored scope differs from its compiled scope`);
    if (clue.kind !== "flavour") logic.set(Number(id), compiled);
  }

  const known = c.start.reduce((m, p) => m | bit(p), 0) >>> 0;
  try {
    const count = analyse(map.size, [...logic.values()], { known, guilty: (c.answer & known) >>> 0 }).count;
    if (count !== 1) problems.push(`clues allow ${count} answers, not exactly one`);
  } catch (e) {
    problems.push(`clues are inconsistent with the start: ${message(e)}`);
  }

  let { label, metrics } = c.difficulty;
  try {
    const r = replay({ size: map.size, answer: c.answer, start: c.start, clues: logic });
    if (!r.completed) problems.push("replay does not reach everyone marked");
    metrics = r.metrics;
    label = rate(metrics);
    if (label !== c.difficulty.label)
      problems.push(`stored label ${c.difficulty.label} differs from recomputed ${label}`);
  } catch (e) {
    problems.push(`replay failed: ${message(e)}`);
  }

  return { ok: problems.length === 0, problems, label, metrics };
}
