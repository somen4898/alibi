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

const countGuiltyNeighbours = (person: number, guilty: number[]): Compiled => {
  const n = guilty.filter((g) => ((rect.neighbourMask[person]! >>> g) & 1) === 1).length;
  return compileClue({ kind: "countNeighbours", person, status: "guilty", n }, rect, roster);
};
const without = (...unknown: number[]) => everyone.filter((p) => !unknown.includes(p));

describe("replay metrics", () => {
  it("counts a level-2 step and the one-move steps before the level-1 steps", () => {
    // Neighbours: 4 = {0,1,5,8,9}, 5 = {0,1,2,4,6,8,9,10}, 6 = {1,2,3,5,7,9,10,11}.
    // Unknown 0,1,2; the only guilty person is 1. Clues from the start people 4, 5, 6 each
    // say "1 guilty neighbour", i.e. exactly one guilty among {0,1}, {0,1,2}, {1,2}.
    // Initially the only consistent assignment is {1}, so 3 provable (not counted).
    // Step 1: no single clue proves anything; clues 4+5 prove 2 innocent -> level 2.
    // Step 2: provable now {0,1} (2 entries, not counted); clue 6 alone proves 1 guilty -> level 1.
    // Step 3: provable {0} (1 entry, counted); clue 4 alone proves 0 innocent -> level 1.
    const speakers = [4, 5, 6];
    const clues = new Map(speakers.map((s) => [s, countGuiltyNeighbours(s, [1])]));
    const r = replay({ size: rect.size, answer: bit(1), start: without(0, 1, 2), clues });
    expect(r.steps).toEqual([
      { level: 2, clueIds: ["4", "5"], pos: 2, status: "innocent" },
      { level: 1, clueIds: ["6"], pos: 1, status: "guilty" },
      { level: 1, clueIds: ["4"], pos: 0, status: "innocent" },
    ]);
    expect(r).toMatchObject({ completed: true });
    expect(r.metrics).toEqual({ steps: 3, maxLevel: 2, level2Steps: 1, level3Steps: 0, onlyOneMoveSteps: 1 });
  });

  it("counts one-move steps with knowledge from before each step, and shows start clues from the start", () => {
    // Unknown 0,1; guilty is 0. Only clue holders: 2 (start person) and 1 (revealed once 1 is marked).
    // Clue 2: neighbours {1,3,5,6,7} hold 0 guilty -> proves 1 innocent (level 1). It is visible
    // only because start people's clues count from the start.
    // Before step 1 provable = {1}: 1 entry, counted. After marking 1, clue 1 (neighbours
    // {0,2,4,5,6}, 1 guilty) becomes visible and proves 0 guilty (level 1). Before step 2 provable = {0}:
    // 1 entry, counted. Pre-step counting gives 2; counting after each step would give 1
    // (after step 1: {0}; after step 2: nothing).
    const clues = new Map([
      [2, countGuiltyNeighbours(2, [0])],
      [1, countGuiltyNeighbours(1, [0])],
    ]);
    const r = replay({ size: rect.size, answer: bit(0), start: without(0, 1), clues });
    expect(r.steps).toEqual([
      { level: 1, clueIds: ["2"], pos: 1, status: "innocent" },
      { level: 1, clueIds: ["1"], pos: 0, status: "guilty" },
    ]);
    expect(r.metrics).toEqual({ steps: 2, maxLevel: 1, level2Steps: 0, level3Steps: 0, onlyOneMoveSteps: 2 });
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
