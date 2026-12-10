import { indicesOf, maskOf } from "./bits.ts";
import { analyse } from "./check.ts";
import type { Knowledge } from "./check.ts";
import { ClueError, compileClue } from "./clue.ts";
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

/** Compiles a case's logic clues; throws a ClueError naming the first clue that does not compile. */
export function compileCase(
  c: CaseFile,
  map: MapDef,
): { roster: Roster; logic: Map<number, Compiled>; start: Knowledge } {
  const roster: Roster = [];
  for (const p of c.people) roster[p.pos] = { name: p.name, role: p.role };

  const logic = new Map<number, Compiled>();
  for (const id of Object.keys(c.clues).sort((a, b) => Number(a) - Number(b))) {
    const { text, scope, ...clue } = c.clues[id]!;
    void text;
    void scope;
    if (clue.kind === "flavour") continue;
    try {
      logic.set(Number(id), compileClue(clue as Clue, map, roster));
    } catch (e) {
      throw new ClueError(`clue ${id} does not compile: ${message(e)}`);
    }
  }

  const known = maskOf(c.start);
  return { roster, logic, start: { known, guilty: (c.answer & known) >>> 0 } };
}

/** Recompiles every clue from its stored data and re-checks the case from scratch. */
export function verifyCase(
  c: CaseFile,
  map: MapDef,
): { ok: boolean; problems: string[]; label: Label; metrics: Metrics } {
  let compiled: ReturnType<typeof compileCase>;
  try {
    compiled = compileCase(c, map);
  } catch (e) {
    return { ok: false, problems: [message(e)], label: c.difficulty.label, metrics: c.difficulty.metrics };
  }
  const { logic, start } = compiled;
  const problems: string[] = [];

  for (const [id, clue] of Object.entries(c.clues)) {
    const stored = [...clue.scope].sort((a, b) => a - b).join();
    if (clue.kind === "flavour") {
      if (stored !== "") problems.push(`clue ${id} stored scope differs from its compiled scope`);
      continue;
    }
    const k = logic.get(Number(id))!;
    if (!k.test(c.answer)) problems.push(`clue ${id} is false for the answer`);
    if (indicesOf(k.scope).join() !== stored)
      problems.push(`clue ${id} stored scope differs from its compiled scope`);
  }

  try {
    const count = analyse(map.size, [...logic.values()], start).count;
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
