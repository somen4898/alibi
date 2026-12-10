import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bit } from "../src/bits.ts";
import { candidateClues } from "../src/candidates.ts";
import { compileClue } from "../src/clue.ts";
import type { Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";

const load = (name: string) =>
  parseMap(JSON.parse(readFileSync(new URL(`../maps/${name}.json`, import.meta.url), "utf8")));
const maps = [load("rect-5x4"), load("round-table-10")];
const rosterFor = (size: number): Roster =>
  Array.from({ length: size }, (_, i) => ({ name: `P${i}`, role: ["cook", "maid", "butler"][i % 3]! }));
// A few answers per map: none guilty, alternating, and an irregular mix.
const answersFor = (size: number): number[] => [
  0,
  Array.from({ length: size }, (_, i) => i).filter((i) => i % 2 === 0).reduce((m, i) => m | bit(i), 0) >>> 0,
  [1, 2, 5, 7].reduce((m, i) => m | bit(i), 0) >>> 0,
];

describe("candidateClues", () => {
  for (const map of maps) {
    const roster = rosterFor(map.size);
    describe(map.id, () => {
      it("returns only clues true under the answer, never with an empty or speaker-only scope", () => {
        for (const answer of answersFor(map.size))
          for (const speaker of [0, map.size - 1]) {
            const cs = candidateClues(map, roster, answer, speaker);
            expect(cs.length).toBeGreaterThan(0);
            for (const c of cs) {
              const compiled = compileClue(c, map, roster);
              expect(compiled.test(answer), JSON.stringify(c)).toBe(true);
              expect(compiled.scope, JSON.stringify(c)).not.toBe(0);
              expect(compiled.scope, JSON.stringify(c)).not.toBe(bit(speaker));
            }
          }
      });

      it("covers every logical kind and never emits flavour", () => {
        const kinds = new Set(candidateClues(map, roster, answersFor(map.size)[2]!, 0).map((c) => c.kind));
        expect([...kinds].sort()).toEqual(
          ["between", "compareGroups", "countInGroup", "countNeighbours", "memberOfCount", "parity"],
        );
      });

      it("never emits between for positions adjacent on the line", () => {
        for (const answer of answersFor(map.size))
          for (const c of candidateClues(map, roster, answer, 0)) {
            if (c.kind !== "between") continue;
            const line = map.lines[c.line]!;
            expect(Math.abs(line.indexOf(c.from) - line.indexOf(c.to)), JSON.stringify(c)).toBeGreaterThan(1);
          }
      });

      it("uses role groups only for roles someone has", () => {
        const roles = new Set(roster.map((r) => r.role));
        for (const c of candidateClues(map, roster, 0, 0))
          for (const g of "group" in c ? [c.group] : c.kind === "compareGroups" ? [c.a, c.b] : [])
            if (g.startsWith("role:")) expect(roles.has(g.slice(5)), g).toBe(true);
      });
    });
  }
});
