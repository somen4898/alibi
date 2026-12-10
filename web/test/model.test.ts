import { beforeAll, describe, expect, it } from "vitest";
import {
  askHint,
  attempt,
  createGame,
  isSolved,
  newState,
  remaining,
  replaySteps,
  restoreState,
  statusOf,
  visibleClues,
  type Game,
  type GameState,
} from "../src/game/model.ts";
import { loadFromDisk } from "./helpers.ts";

let g: Game;
beforeAll(async () => {
  g = createGame(await loadFromDisk("tiny"));
});

const must = <T>(v: T | null | undefined): T => {
  if (v === null || v === undefined) throw new Error("unexpected null");
  return v;
};

describe("tiny", () => {
  it("newState shows the start person", () => {
    const s = newState(g);
    expect(remaining(g, s)).toBe(2);
    expect(statusOf(g, s, 0)).toBe("innocent");
    expect(statusOf(g, s, 1)).toBeNull();
    expect(visibleClues(g, s).map((c) => c.speaker)).toEqual([0]);
  });

  it("people carry role display name, emoji and place", () => {
    const p = g.people[1]!;
    expect(p.name).toBe("Raj");
    expect(p.role).toBe("shrimper");
    expect(p.emoji).not.toBe("");
    expect(p.place).toBe("Sea View");
  });

  it("blocks an unproven mark and says only what it could be", () => {
    const { state, outcome } = attempt(g, newState(g), 1, "innocent");
    expect(outcome).toEqual({ kind: "blocked", whyNot: { pos: 1, couldBe: "guilty", clueSpeakers: [0] } });
    expect(state.blocked).toBe(1);
    expect(state.marks).toEqual([]);
  });

  it("blocks a guess with no clue about the person", () => {
    const { outcome } = attempt(g, newState(g), 2, "guilty");
    expect(outcome).toEqual({ kind: "blocked", whyNot: { pos: 2, couldBe: "innocent", clueSpeakers: [] } });
  });

  it("accepts proven marks, flags usefulness once, and solves", () => {
    const a = attempt(g, newState(g), 1, "guilty");
    expect(a.outcome.kind).toBe("marked");
    if (a.outcome.kind !== "marked") return;
    expect(a.outcome.clue.speaker).toBe(1);
    expect(a.outcome.useful).toBe(true);
    expect(a.state.saidUseful).toBe(true);
    const b = attempt(g, a.state, 2, "innocent");
    if (b.outcome.kind !== "marked") throw new Error("expected marked");
    expect(b.outcome.clue.logic).toBe(false);
    expect(b.outcome.useful).toBe(false);
    expect(isSolved(g, b.state)).toBe(true);
    expect(visibleClues(g, b.state).map((c) => c.speaker)).toEqual([0, 1, 2]);
  });

  it("attempt on a known person is ignored", () => {
    const s0 = newState(g);
    const r0 = attempt(g, s0, 0, "innocent");
    expect(r0.outcome).toEqual({ kind: "ignored" });
    expect(r0.state).toEqual(s0);
    const s1 = attempt(g, s0, 1, "guilty").state;
    const r1 = attempt(g, s1, 1, "guilty");
    expect(r1.outcome).toEqual({ kind: "ignored" });
    expect(r1.state).toEqual(s1);
    expect(attempt(g, s1, 1, "innocent").state).toEqual(s1);
  });

  it("hints escalate, count once each, and stop counting at level 3", () => {
    let s = newState(g);
    const h1 = askHint(g, s);
    expect(h1.hint).toMatchObject({ level: 1, speakers: [0] });
    const h2 = askHint(g, h1.state);
    expect(h2.hint).toMatchObject({ level: 2, area: { label: "the middle hut", positions: [1] } });
    const h3 = askHint(g, h2.state);
    expect(h3.hint).toMatchObject({ level: 3, pos: 1, status: "guilty" });
    expect(h3.state.hints).toBe(3);
    expect(h3.state.maxHintLevel).toBe(3);
    const h4 = askHint(g, h3.state);
    expect(h4.hint).toMatchObject({ level: 3, pos: 1, status: "guilty" });
    expect(h4.state.hints).toBe(3);
    s = attempt(g, h4.state, 1, "guilty").state;
    expect(s.hintDepth).toBe(0);
    expect(s.hints).toBe(3);
  });

  it("a hint reveals nothing about a blocked move and blocked moves do not alter hints", () => {
    const s = attempt(g, newState(g), 2, "guilty").state;
    expect(s.hintDepth).toBe(0);
    expect(askHint(g, s).state.hints).toBe(1);
  });

  it("replaySteps lists the engine's solution path", () => {
    expect(replaySteps(g)).toEqual([
      { pos: 1, status: "guilty", speakers: [0] },
      { pos: 2, status: "innocent", speakers: [1] },
    ]);
  });
});

describe("restoreState", () => {
  it("round-trips a mid-game state", () => {
    let s = attempt(g, newState(g), 1, "guilty").state;
    s = { ...s, elapsedMs: 4200, hints: 1, maxHintLevel: 1 };
    expect(restoreState(g, JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it("restoreState rejects marks that contradict the answer", () => {
    const ok = newState(g);
    const bad = (marks: unknown, extra: object = {}) => restoreState(g, { ...ok, marks, ...extra });
    expect(bad([{ pos: 1, status: "innocent" }])).toBeNull();
    expect(bad([], { caseId: "other" })).toBeNull();
    expect(bad([{ pos: 0, status: "innocent" }])).toBeNull();
    expect(bad([{ pos: 1, status: "guilty" }, { pos: 1, status: "guilty" }])).toBeNull();
    expect(bad([{ pos: 9, status: "guilty" }])).toBeNull();
    expect(bad([], { blocked: -1 })).toBeNull();
    expect(bad([], { hints: 1.5 })).toBeNull();
    expect(bad([], { maxHintLevel: 4 })).toBeNull();
    expect(bad([{ pos: 2, status: "innocent" }])).toBeNull(); // correct but not yet proven
    expect(bad([{ pos: 2, status: "innocent" }, { pos: 1, status: "guilty" }])).toBeNull(); // unprovable order
    expect(bad([{ pos: 1, status: "guilty" }, { pos: 2, status: "innocent" }])).not.toBeNull();
    expect(restoreState(g, "junk")).toBeNull();
    expect(restoreState(g, null)).toBeNull();
    expect(restoreState(g, ok)).toEqual(ok);
  });
});

describe("restoreState hint counters", () => {
  it("rejects a give-away hint that was never counted", () => {
    const ok = newState(g);
    expect(restoreState(g, { ...ok, hintDepth: 3, hints: 0, maxHintLevel: 0 })).toBeNull();
    expect(restoreState(g, { ...ok, hintDepth: 2, hints: 3, maxHintLevel: 1 })).toBeNull();
    expect(restoreState(g, { ...ok, maxHintLevel: 3, hints: 2 })).toBeNull();
    expect(restoreState(g, { ...ok, hintDepth: 1, hints: 3, maxHintLevel: 3 })).not.toBeNull();
  });
});

describe("hint level 2 without a group label", () => {
  it("falls back to clues only", async () => {
    const l = await loadFromDisk("tiny");
    const game = createGame({ ...l, map: { ...l.map, groupLabels: {} } });
    let s = newState(game);
    s = askHint(game, s).state;
    expect(askHint(game, s).hint).toMatchObject({ level: 2, area: null });
  });
});

describe.each(["tutorial", "2026-12-14"])("committed case %s", (id) => {
  it("is fully playable along replaySteps, with blocked opposites and one useful", async () => {
    const game = createGame(await loadFromDisk(id));
    let s: GameState = newState(game);
    let useful = 0;
    for (const step of replaySteps(game)) {
      const opposite = step.status === "guilty" ? "innocent" : "guilty";
      const blocked = attempt(game, s, step.pos, opposite);
      expect(blocked.outcome.kind).toBe("blocked");
      expect(blocked.state.marks).toEqual(s.marks);
      const r = attempt(game, s, step.pos, step.status);
      expect(r.outcome.kind).toBe("marked");
      if (r.outcome.kind === "marked" && r.outcome.useful) useful++;
      s = r.state;
    }
    expect(isSolved(game, s)).toBe(true);
    expect(remaining(game, s)).toBe(0);
    expect(useful).toBeLessThanOrEqual(1);
    expect(must(restoreState(game, JSON.parse(JSON.stringify(s))))).toEqual(s);
  });
});
