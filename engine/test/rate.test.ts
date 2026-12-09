import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bit } from "../src/bits.ts";
import { compileClue } from "../src/clue.ts";
import type { Clue, Compiled, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";
import { labelForWeekday, rate, replay } from "../src/rate.ts";
import type { Metrics, Puzzle } from "../src/rate.ts";

const rect = parseMap(JSON.parse(readFileSync(new URL("../maps/rect-5x4.json", import.meta.url), "utf8")));
const roster: Roster = Array.from({ length: rect.size }, (_, i) => ({ name: `P${i}`, role: i % 2 ? "cook" : "maid" }));
const answer = [1, 6, 7, 12, 17].reduce((m, p) => m | bit(p), 0) >>> 0;

// Every person says how many guilty neighbours they have; all true for `answer`.
const trueClue = (person: number): Compiled => {
  const nb = rect.neighbourMask[person]!;
  let n = 0;
  for (let i = 0; i < rect.size; i++) if (((nb >>> i) & 1) === 1 && ((answer >>> i) & 1) === 1) n++;
  const clue: Clue = { kind: "countNeighbours", person, status: "guilty", n };
  return compileClue(clue, rect, roster);
};
const puzzle = (start: number[], speakers: number[]): Puzzle => ({
  size: rect.size,
  answer,
  start,
  clues: new Map(speakers.map((p) => [p, trueClue(p)])),
});
const everyone = [...Array(rect.size).keys()];

describe("replay", () => {
  it("solves a puzzle with every clue available, one step per unknown", () => {
    const p = puzzle([0, 1, 2, 3], everyone);
    const r = replay(p);
    expect(r.completed).toBe(true);
    expect(r.steps.length).toBe(p.size - p.start.length);
    expect(r.metrics.steps).toBe(r.steps.length);
  });

  it("gets stuck when one needed clue is missing", () => {
    const r = replay(puzzle([0, 1, 2, 3], everyone.filter((p) => p !== 10)));
    expect(r.completed).toBe(false);
    expect(r.steps.length).toBeLessThan(16);
  });

  it("gets stuck when there are no clues", () => {
    const r = replay(puzzle([0, 1, 2, 3], []));
    expect(r.completed).toBe(false);
    expect(r.steps).toEqual([]);
    expect(r.metrics).toEqual({ steps: 0, maxLevel: 1, level2Steps: 0, level3Steps: 0, onlyOneMoveSteps: 0 });
  });

  it("is complete with zero steps when everyone starts known", () => {
    const r = replay(puzzle(everyone, []));
    expect(r).toMatchObject({ completed: true, steps: [] });
    expect(r.metrics.maxLevel).toBe(1);
  });
});

const m = (o: Partial<Metrics>): Metrics => ({
  steps: 0, maxLevel: 1, level2Steps: 0, level3Steps: 0, onlyOneMoveSteps: 0, ...o,
});

describe("rate", () => {
  it.each([
    [m({ maxLevel: 1 }), "Easy"],
    [m({ maxLevel: 2, level2Steps: 3 }), "Medium"],
    [m({ maxLevel: 2, level2Steps: 4 }), "Hard"],
    [m({ maxLevel: 3, level3Steps: 2 }), "Expert"],
    [m({ maxLevel: 3, level3Steps: 3 }), "Fiendish"],
  ])("%j -> %s", (metrics, label) => {
    expect(rate(metrics)).toBe(label);
  });
});

describe("labelForWeekday", () => {
  it.each([
    ["2026-12-14", "Easy"],
    ["2026-12-15", "Medium"],
    ["2026-12-16", "Medium"],
    ["2026-12-17", "Hard"],
    ["2026-12-18", "Hard"],
    ["2026-12-19", "Expert"],
    ["2026-12-20", "Fiendish"],
  ])("%s -> %s", (d, label) => {
    expect(labelForWeekday(d)).toBe(label);
  });
});
