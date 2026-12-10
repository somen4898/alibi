import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bit } from "../src/bits.ts";
import { compileClue } from "../src/clue.ts";
import type { Clue, Roster } from "../src/clue.ts";
import { easiestStep, hint } from "../src/ladder.ts";
import type { VisibleClue } from "../src/ladder.ts";
import { parseMap } from "../src/map.ts";

const rect = parseMap(JSON.parse(readFileSync(new URL("../maps/rect-5x4.json", import.meta.url), "utf8")));
const roster: Roster = Array.from({ length: rect.size }, (_, i) => ({ name: `P${i}`, role: i % 2 ? "cook" : "maid" }));
const nb = (person: number, n: number): VisibleClue => {
  const clue: Clue = { kind: "countNeighbours", person, status: "guilty", n };
  return { id: String(person), compiled: compileClue(clue, rect, roster) };
};
const marked = (...ps: number[]) => ({ known: ps.reduce((m, p) => m | bit(p), 0) >>> 0, guilty: 0 });
const all = (except: number[]) => marked(...[...Array(rect.size).keys()].filter((i) => !except.includes(i)));

describe("easiestStep", () => {
  it("level 1: one clue alone proves someone", () => {
    expect(easiestStep(rect.size, [nb(1, 0)], marked())).toEqual({
      level: 1,
      clueIds: ["1"],
      pos: 0,
      status: "innocent",
    });
  });

  it("level 2: two clues are needed together", () => {
    const k = marked(9, 12, 13);
    expect(easiestStep(rect.size, [nb(8, 1), nb(0, 2)], k)).toEqual({
      level: 2,
      clueIds: ["0", "8"],
      pos: 1,
      status: "guilty",
    });
  });

  it("level 3: a three-clue chain where no pair proves anything", () => {
    // Everything but 0, 1, 4, 5, 8 is marked innocent. Neighbours of 0: {1,4,5}; of 1: {0,4,5}; of 4: {0,1,5,8}; each has one guilty.
    const k = all([0, 1, 4, 5, 8]);
    const [a, b, c] = [nb(0, 1), nb(1, 1), nb(4, 1)] as [VisibleClue, VisibleClue, VisibleClue];
    for (const pair of [[a, b], [a, c], [b, c]]) expect(easiestStep(rect.size, pair, k)).toBeNull();
    for (const one of [a, b, c]) expect(easiestStep(rect.size, [one], k)).toBeNull();
    expect(easiestStep(rect.size, [c, a, b], k)).toEqual({
      level: 3,
      clueIds: ["0", "1", "4"],
      pos: 0,
      status: "innocent",
    });
  });

  it("returns null when nothing is provable", () => {
    expect(easiestStep(rect.size, [nb(0, 1)], marked(0))).toBeNull();
  });

  it("proves with a clue whose scope includes known positions", () => {
    // Position 0 is marked guilty; nb(1, 1) has scope containing it, so its other cells must be innocent.
    const step = easiestStep(rect.size, [nb(1, 1)], { known: bit(0), guilty: bit(0) });
    expect(step).toMatchObject({ level: 1, pos: 2, status: "innocent" });
  });

  it("maxLevel caps the search: null when the easiest step needs a higher level", () => {
    const k2 = marked(9, 12, 13);
    const level2 = [nb(8, 1), nb(0, 2)];
    expect(easiestStep(rect.size, level2, k2, 1)).toBeNull();
    expect(easiestStep(rect.size, level2, k2, 2)).toEqual(easiestStep(rect.size, level2, k2));
    expect(easiestStep(rect.size, level2, k2, 2)).toMatchObject({ level: 2, pos: 1, status: "guilty" });

    const k3 = all([0, 1, 4, 5, 8]);
    const level3 = [nb(0, 1), nb(1, 1), nb(4, 1)];
    expect(easiestStep(rect.size, level3, k3, 2)).toBeNull();
    expect(easiestStep(rect.size, level3, k3, 3)).toMatchObject({ level: 3, pos: 0, status: "innocent" });
    expect(easiestStep(rect.size, [nb(1, 0)], marked(), 1)).toMatchObject({ level: 1, pos: 0 });
  });

  it("takes under 200 ms with 8 visible clues", () => {
    const visible = [0, 3, 6, 9, 10, 13, 16, 19].map((p) => nb(p, 1));
    const t0 = performance.now();
    easiestStep(rect.size, visible, marked(2));
    expect(performance.now() - t0).toBeLessThan(200);
  });
});

describe("hint", () => {
  const k = all([0, 1, 4, 5, 8]);
  const visible = [nb(0, 1), nb(1, 1), nb(4, 1)];

  it("depth 3 matches easiestStep", () => {
    const step = easiestStep(rect.size, visible, k)!;
    expect(hint(rect.size, visible, k, 3, rect)).toEqual({
      level: 3,
      clueIds: step.clueIds,
      pos: step.pos,
      status: step.status,
    });
  });

  it("depth 2 names the smallest group, ties by name", () => {
    // Position 0 is a corner; "corners" (4) ties with "row 1" (4) and wins by name.
    expect(hint(rect.size, [nb(1, 0)], marked(), 2, rect)).toEqual({ level: 2, clueIds: ["1"], area: "corners" });
  });

  it("depth 1 gives only the clue ids", () => {
    expect(hint(rect.size, [nb(1, 0)], marked(), 1, rect)).toEqual({ level: 1, clueIds: ["1"] });
  });

  it("returns null when nothing is provable", () => {
    expect(hint(rect.size, [nb(0, 1)], marked(0), 3, rect)).toBeNull();
  });
});
