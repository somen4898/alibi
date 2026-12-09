import rect from "../maps/rect-5x4.json" with { type: "json" };
import { bit } from "../src/bits.ts";
import { analyse } from "../src/check.ts";
import { compileClue } from "../src/clue.ts";
import { easiestStep } from "../src/ladder.ts";
import type { Clue, Compiled, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";

declare global {
  interface Window {
    __results?: { scenario: string; medianMs: number }[];
  }
}

const map = parseMap(rect);
const roster: Roster = Array.from({ length: map.size }, (_, i) => ({ name: `P${i}`, role: i % 2 ? "cook" : "maid" }));

// Fixed answer: 6 guilty of 20. Position 0 is the only known one (innocent).
const answer = (bit(3) | bit(6) | bit(9) | bit(12) | bit(14) | bit(17)) >>> 0;
const known = bit(0);

// Compile with the first n that makes the clue true for the answer.
const fit = (make: (n: number) => Clue): Compiled => {
  for (let n = 0; n <= map.size; n++) {
    const c = compileClue(make(n), map, roster);
    if (c.test(answer)) return c;
  }
  throw new Error("no n makes the clue true");
};

const clues: Compiled[] = [
  fit((n) => ({ kind: "countInGroup", group: "edges", status: "guilty", n })),
  compileClue({ kind: "parity", group: "column C", status: "guilty", parity: "even" }, map, roster),
  fit((n) => ({ kind: "countNeighbours", person: 9, status: "guilty", n })),
  fit((n) => ({ kind: "between", line: "column B north to south", from: 1, to: 17, status: "guilty", n })),
  compileClue({ kind: "compareGroups", a: "row 2", b: "row 5", status: "guilty", relation: "same" }, map, roster),
  fit((n) => ({ kind: "memberOfCount", person: 6, group: "row 2", status: "guilty", n })),
];

// Hint worst case: no clue alone and no pair proves anything (all 28 pairs run), so easiestStep
// falls through to the full level-3 enumeration.
const hintClues: Compiled[] = [
  fit((n) => ({ kind: "countInGroup", group: "edges", status: "guilty", n })),
  fit((n) => ({ kind: "countInGroup", group: "column D", status: "guilty", n })),
  compileClue({ kind: "parity", group: "row 3", status: "innocent", parity: "odd" }, map, roster),
  compileClue({ kind: "parity", group: "row 3", status: "guilty", parity: "odd" }, map, roster),
  fit((n) => ({ kind: "countInGroup", group: "row 5", status: "innocent", n })),
  fit((n) => ({ kind: "countNeighbours", person: 15, status: "guilty", n })),
  fit((n) => ({ kind: "countInGroup", group: "row 1", status: "guilty", n })),
  fit((n) => ({ kind: "countNeighbours", person: 12, status: "guilty", n })),
];
for (const c of [...clues, ...hintClues]) if (!c.test(answer)) throw new Error("bench clue is false for the answer");

const median = (xs: number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;

const time = (scenario: string, used: Compiled[]): { scenario: string; medianMs: number } => {
  analyse(map.size, used, { known, guilty: 0 }); // warm-up
  const samples: number[] = [];
  for (let i = 0; i < 20; i++) {
    const t0 = performance.now();
    analyse(map.size, used, { known, guilty: 0 });
    samples.push(performance.now() - t0);
  }
  return { scenario, medianMs: median(samples) };
};

const timeHint = (scenario: string, used: Compiled[]): { scenario: string; medianMs: number } => {
  const visible = used.map((compiled, i) => ({ id: String(i), compiled }));
  const run = () => easiestStep(map.size, visible, { known, guilty: 0 });
  const step = run(); // warm-up
  if (step !== null && step.level !== 3) throw new Error(`hint scenario no longer reaches level 3 (got level ${step.level})`);
  const samples: number[] = [];
  for (let i = 0; i < 20; i++) {
    const t0 = performance.now();
    run();
    samples.push(performance.now() - t0);
  }
  return { scenario, medianMs: median(samples) };
};

window.__results = [
  time("1 clue", clues.slice(0, 1)),
  time("3 clues", clues.slice(0, 3)),
  time("6 clues", clues.slice(0, 6)),
  timeHint("hint, 8 clues", hintClues),
];
