import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bit, popcount } from "../src/bits.ts";
import { analyse, counterexample, InconsistentError, isProvable, provable } from "../src/check.ts";
import { compileClue } from "../src/clue.ts";
import type { Clue, Compiled, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";

const rect = parseMap(JSON.parse(readFileSync(new URL("../maps/rect-5x4.json", import.meta.url), "utf8")));
const roster: Roster = Array.from({ length: rect.size }, (_, i) => ({ name: `P${i}`, role: i % 2 ? "cook" : "maid" }));
const compile = (c: Clue): Compiled => compileClue(c, rect, roster);
const nb = (person: number, n: number): Clue => ({ kind: "countNeighbours", person, status: "guilty", n });
const none = { known: 0, guilty: 0 };

describe("provable", () => {
  it("is empty with no clues and nothing known", () => {
    expect(provable(analyse(rect.size, [], none))).toEqual([]);
  });

  it("proves the neighbours of a zero-count clue innocent", () => {
    const k = { known: bit(0), guilty: 0 };
    const an = analyse(rect.size, [compile(nb(0, 0))], k);
    const expected = [...Array(rect.size).keys()].filter((i) => (rect.neighbourMask[0]! >>> i) & 1);
    expect(expected).toHaveLength(3);
    expect(provable(an)).toEqual(expected.map((pos) => ({ pos, status: "innocent" })));
  });

  it("needs both clues to prove position 1", () => {
    // Marks: 9, 12, 13 innocent. A: two of {1,4,5} guilty. B: one of {4,5,9,12,13} guilty, so one of {4,5}.
    const k = { known: bit(9) | bit(12) | bit(13), guilty: 0 };
    const a = compile(nb(0, 2));
    const b = compile(nb(8, 1));
    expect(provable(analyse(rect.size, [a], k))).toEqual([]);
    expect(provable(analyse(rect.size, [b], k))).toEqual([]);
    expect(provable(analyse(rect.size, [a, b], k))).toEqual([{ pos: 1, status: "guilty" }]);
  });
});

describe("counterexample", () => {
  const clues = [compile(nb(0, 1))];
  const k = { known: bit(0), guilty: 0 };

  it("returns a consistent assignment with the opposite bit for a non-provable move", () => {
    const ce = counterexample(rect.size, clues, k, 1, "innocent")!;
    expect(ce).not.toBeNull();
    expect((ce >>> 1) & 1).toBe(1);
    expect(clues.every((c) => c.test(ce))).toBe(true);
  });

  it("returns null for a provable move", () => {
    const zero = [compile(nb(0, 0))];
    expect(isProvable(rect.size, zero, k, 1, "innocent")).toBe(true);
    expect(counterexample(rect.size, zero, k, 1, "innocent")).toBeNull();
  });

  it("returns null for already-known positions", () => {
    expect(isProvable(rect.size, clues, k, 0, "innocent")).toBeNull();
    expect(counterexample(rect.size, clues, k, 0, "guilty")).toBeNull();
  });
});

describe("inconsistent knowledge", () => {
  it("throws when a clue contradicts the marks", () => {
    const k = { known: rect.neighbourMask[0]!, guilty: 0 };
    expect(() => analyse(rect.size, [compile(nb(0, 1))], k)).toThrow(InconsistentError);
  });
});

describe("within", () => {
  it("only reports unknown positions inside within", () => {
    const within = (rect.neighbourMask[0]! | bit(0)) >>> 0;
    const an = analyse(rect.size, [compile(nb(0, 0))], none, within);
    expect(an.alwaysInnocent).toBe(rect.neighbourMask[0]);
  });
});

describe("soundness property", () => {
  it("provable statuses always match the hidden answer", () => {
    let seed = 12345;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
    for (let round = 0; round < 60; round++) {
      const answer = Math.floor(rnd() * 2 ** rect.size) >>> 0;
      const clues: Compiled[] = [];
      for (let p = 0; p < rect.size; p++) {
        if (rnd() < 0.5) continue;
        const n = popcount(answer & rect.neighbourMask[p]!);
        clues.push(compile(nb(p, n)));
      }
      let known = 0;
      for (let p = 0; p < rect.size; p++) if (rnd() < 0.3) known |= bit(p);
      known >>>= 0;
      const an = analyse(rect.size, clues, { known, guilty: (answer & known) >>> 0 });
      for (const { pos, status } of provable(an)) {
        expect(status).toBe(((answer >>> pos) & 1) === 1 ? "guilty" : "innocent");
      }
    }
  });
});

describe("invalid positions", () => {
  const k = { known: bit(1), guilty: 0 };
  const clues = [compile(nb(0, 1))];
  it.each([20, -1, 1.5])("isProvable throws RangeError for pos %s", (pos) => {
    expect(() => isProvable(rect.size, clues, k, pos, "innocent")).toThrow(RangeError);
    expect(() => isProvable(rect.size, clues, k, pos, "guilty")).toThrow(`invalid position ${pos} (map has 20 positions)`);
  });
  it.each([20, -1, 1.5])("counterexample throws RangeError for pos %s", (pos) => {
    expect(() => counterexample(rect.size, clues, k, pos, "guilty")).toThrow(RangeError);
    expect(() => counterexample(rect.size, clues, k, pos, "innocent")).toThrow(`invalid position ${pos} (map has 20 positions)`);
  });
  it.each([20, -1, 1.5])("Analysis.witness throws RangeError for pos %s", (pos) => {
    expect(() => analyse(rect.size, [], none).witness(pos, "guilty")).toThrow(RangeError);
  });
  it("still accepts the last valid position", () => {
    expect(isProvable(rect.size, [], none, 19, "guilty")).toBe(false);
  });
});
