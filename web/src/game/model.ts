import {
  ROLES,
  analyse,
  compileCase,
  hint,
  isProvable,
  provable,
  replay,
  type Compiled,
  type Knowledge,
  type Status,
} from "../lib/engine.ts";
import type { Loaded } from "../lib/load.ts";

export type Person = { pos: number; name: string; role: string; emoji: string; place: string | null };
export type ClueView = { speaker: number; text: string; scope: number[]; logic: boolean };
export type Mark = { pos: number; status: Status };
export type GameState = {
  caseId: string;
  marks: Mark[];
  blocked: number;
  hints: number;
  maxHintLevel: 0 | 1 | 2 | 3;
  hintDepth: 0 | 1 | 2 | 3;
  elapsedMs: number;
  saidUseful: boolean;
};
export type Game = { id: string; file: Loaded["file"]; map: Loaded["map"]; people: Person[]; size: number };
export type WhyNot = { pos: number; couldBe: Status; clueSpeakers: number[] };
export type Outcome =
  | { kind: "marked"; clue: ClueView; useful: boolean }
  | { kind: "blocked"; whyNot: WhyNot }
  | { kind: "ignored" };
export type HintView = {
  level: 1 | 2 | 3;
  speakers: number[];
  area: { label: string; positions: number[] } | null;
  pos: number | null;
  status: Status | null;
};

const compiledByGame = new WeakMap<Game, Map<number, Compiled>>();

const other = (s: Status): Status => (s === "guilty" ? "innocent" : "guilty");
const bitsOf = (mask: number): number[] => {
  const out: number[] = [];
  for (let i = 0; i < 32; i++) if (((mask >>> i) & 1) === 1) out.push(i);
  return out;
};
const maskOf = (positions: number[]): number => positions.reduce((m, p) => (m | (1 << p)) >>> 0, 0);

export function createGame(l: Loaded): Game {
  const people = l.file.people.map((p): Person => {
    const role = ROLES.find((r) => r.id === p.role);
    return { pos: p.pos, name: p.name, role: role?.one ?? p.role, emoji: role?.emoji ?? "", place: l.map.layout[p.pos]?.label ?? null };
  });
  const game: Game = { id: l.file.id, file: l.file, map: l.map, people, size: l.map.size };
  compiledByGame.set(game, compileCase(l.file, l.map).logic);
  return game;
}

/** Where a game is saved: a warm-up replay of a past case never shares the daily game's save. */
export function saveKey(caseId: string, mode: "daily" | "warmup" | "tutorial"): string {
  return mode === "warmup" ? `warmup:${caseId}` : caseId;
}

export function newState(g: Game): GameState {
  return { caseId: g.id, marks: [], blocked: 0, hints: 0, maxHintLevel: 0, hintDepth: 0, elapsedMs: 0, saidUseful: false };
}

const answerStatus = (g: Game, pos: number): Status => (((g.file.answer >>> pos) & 1) === 1 ? "guilty" : "innocent");

export function statusOf(g: Game, s: GameState, pos: number): Status | null {
  if (g.file.start.includes(pos)) return answerStatus(g, pos);
  return s.marks.find((m) => m.pos === pos)?.status ?? null;
}

function clueView(g: Game, pos: number): ClueView | null {
  const c = g.file.clues[String(pos)];
  return c ? { speaker: pos, text: c.text, scope: c.scope, logic: c.kind !== "flavour" } : null;
}

export function visibleClues(g: Game, s: GameState): ClueView[] {
  const order = [...g.file.start, ...s.marks.map((m) => m.pos)];
  return order.flatMap((p) => clueView(g, p) ?? []);
}

export function remaining(g: Game, s: GameState): number {
  return g.size - g.file.start.length - s.marks.length;
}

export function isSolved(g: Game, s: GameState): boolean {
  return remaining(g, s) === 0;
}

function engineView(g: Game, marks: Mark[]): { visible: { id: string; compiled: Compiled }[]; k: Knowledge } {
  const logic = compiledByGame.get(g)!;
  const positions = [...g.file.start, ...marks.map((m) => m.pos)];
  const visible = positions.flatMap((p) => {
    const compiled = logic.get(p);
    return compiled ? [{ id: String(p), compiled }] : [];
  });
  const known = maskOf(positions);
  const guilty = maskOf([
    ...g.file.start.filter((p) => answerStatus(g, p) === "guilty"),
    ...marks.filter((m) => m.status === "guilty").map((m) => m.pos),
  ]);
  return { visible, k: { known, guilty } };
}

export function attempt(g: Game, s: GameState, pos: number, status: Status): { state: GameState; outcome: Outcome } {
  const { visible, k } = engineView(g, s.marks);
  const proved = isProvable(g.size, visible.map((v) => v.compiled), k, pos, status);
  if (proved === null) return { state: s, outcome: { kind: "ignored" } };

  if (!proved) {
    const clueSpeakers = visibleClues(g, s)
      .filter((c) => c.logic && c.scope.includes(pos))
      .map((c) => c.speaker);
    return {
      state: { ...s, blocked: s.blocked + 1 },
      outcome: { kind: "blocked", whyNot: { pos, couldBe: other(status), clueSpeakers } },
    };
  }

  const marks = [...s.marks, { pos, status }];
  const clue = clueView(g, pos) ?? { speaker: pos, text: "", scope: [], logic: false };
  let useful = false;
  if (!s.saidUseful && clue.logic) {
    const after = engineView(g, marks);
    const without = after.visible.filter((v) => v.id !== String(pos));
    const gain = (vis: typeof without) => provable(analyse(g.size, vis.map((v) => v.compiled), after.k));
    const before = gain(without);
    useful = gain(after.visible).some((m) => !before.some((b) => b.pos === m.pos && b.status === m.status));
  }
  return {
    state: { ...s, marks, hintDepth: 0, saidUseful: s.saidUseful || useful },
    outcome: { kind: "marked", clue, useful },
  };
}

export function askHint(g: Game, s: GameState): { state: GameState; hint: HintView | null } {
  const { visible, k } = engineView(g, s.marks);
  const depth = Math.min(s.hintDepth + 1, 3) as 1 | 2 | 3;
  const h = hint(g.size, visible, k, depth, g.map);
  if (h === null) return { state: s, hint: null };
  const view: HintView = { level: h.level, speakers: h.clueIds.map(Number), area: null, pos: null, status: null };
  if (h.level === 2 && h.area !== null) {
    const label = g.map.groupLabels[h.area];
    if (label) view.area = { label, positions: bitsOf(g.map.groups[h.area] ?? 0) };
  }
  if (h.level === 3) {
    view.pos = h.pos;
    view.status = h.status;
  }
  if (s.hintDepth === 3) return { state: s, hint: view };
  return {
    state: {
      ...s,
      hints: s.hints + 1,
      hintDepth: depth,
      maxHintLevel: Math.max(s.maxHintLevel, depth) as 1 | 2 | 3,
    },
    hint: view,
  };
}

export function replaySteps(g: Game): { pos: number; status: Status; speakers: number[] }[] {
  const logic = compiledByGame.get(g)!;
  const { steps } = replay({ size: g.size, answer: g.file.answer, start: g.file.start, clues: logic });
  return steps.map((st) => ({ pos: st.pos, status: st.status, speakers: st.clueIds.map(Number) }));
}

const isCount = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;
const isLevel = (v: unknown): v is 0 | 1 | 2 | 3 => isCount(v) && v <= 3;

export function restoreState(g: Game, saved: unknown): GameState | null {
  if (typeof saved !== "object" || saved === null) return null;
  const o = saved as Record<string, unknown>;
  if (o.caseId !== g.id || !Array.isArray(o.marks)) return null;
  const seen = new Set<number>(g.file.start);
  const marks: Mark[] = [];
  for (const m of o.marks as unknown[]) {
    if (typeof m !== "object" || m === null) return null;
    const { pos, status } = m as Record<string, unknown>;
    if (!isCount(pos) || pos >= g.size || seen.has(pos)) return null;
    if (status !== "innocent" && status !== "guilty") return null;
    if (status !== answerStatus(g, pos)) return null;
    seen.add(pos);
    marks.push({ pos, status });
  }
  if (!isCount(o.blocked) || !isCount(o.hints) || !isLevel(o.maxHintLevel) || !isLevel(o.hintDepth)) return null;
  if (typeof o.elapsedMs !== "number" || !Number.isFinite(o.elapsedMs) || o.elapsedMs < 0) return null;
  if (typeof o.saidUseful !== "boolean") return null;
  if (!(o.hintDepth <= o.maxHintLevel && o.maxHintLevel <= o.hints)) return null;
  let replayed = newState(g);
  for (const m of marks) {
    const r = attempt(g, replayed, m.pos, m.status);
    if (r.outcome.kind !== "marked") return null;
    replayed = r.state;
  }
  return {
    caseId: g.id,
    marks,
    blocked: o.blocked,
    hints: o.hints,
    maxHintLevel: o.maxHintLevel,
    hintDepth: o.hintDepth,
    elapsedMs: o.elapsedMs,
    saidUseful: o.saidUseful,
  };
}
