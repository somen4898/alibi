import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { bit, maskOf } from "../src/bits.ts";
import { ClueError, compileClue, resolveGroup } from "../src/clue.ts";
import type { Clue, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";

const load = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const rect = parseMap(load("../maps/rect-5x4.json"));
const round = parseMap(load("../maps/round-table-10.json"));
const roster = (n: number): Roster =>
  Array.from({ length: n }, (_, i) => ({ name: `P${i}`, role: i % 2 ? "cook" : "maid" }));
const rectRoster = roster(20);
const roundRoster = roster(10);
const FULL = 0xfffff;

describe("countInGroup", () => {
  const corners = rect.groups["corners"]!;
  const clue = (n: number): Clue => ({ kind: "countInGroup", group: "corners", status: "guilty", n });
  it("n=0 true when no corner is guilty, false otherwise", () => {
    const c = compileClue(clue(0), rect, rectRoster);
    expect(c.scope).toBe(corners);
    expect(c.test(0)).toBe(true);
    expect(c.test(corners)).toBe(false);
  });
  it("n=4 true when all corners guilty", () => {
    const c = compileClue(clue(4), rect, rectRoster);
    expect(c.test(corners)).toBe(true);
    expect(c.test(0)).toBe(false);
  });
  it("innocent counts unset bits", () => {
    const c = compileClue({ kind: "countInGroup", group: "corners", status: "innocent", n: 4 }, rect, rectRoster);
    expect(c.test(0)).toBe(true);
    expect(c.test(corners)).toBe(false);
  });
  it("accepts role: and neighbours: groups", () => {
    const c = compileClue({ kind: "countInGroup", group: "neighbours:0", status: "guilty", n: 1 }, rect, rectRoster);
    expect(c.scope).toBe(rect.neighbourMask[0]);
    const r = compileClue({ kind: "countInGroup", group: "role:cook", status: "guilty", n: 0 }, rect, rectRoster);
    expect(r.test(bit(0))).toBe(true);
    expect(r.test(bit(1))).toBe(false);
  });
});

describe("countNeighbours", () => {
  it("person 0 has 3 neighbours, n=0..3", () => {
    const nb = rect.neighbourMask[0]!;
    for (let n = 0; n <= 3; n++) {
      const c = compileClue({ kind: "countNeighbours", person: 0, status: "guilty", n }, rect, rectRoster);
      expect(c.scope).toBe((nb | bit(0)) >>> 0);
      let a = 0;
      let k = 0;
      for (let i = 0; i < 20 && k < n; i++) if ((nb >>> i) & 1) { a |= bit(i); k++; }
      expect(c.test(a >>> 0)).toBe(true);
      expect(c.test(nb)).toBe(n === 3);
    }
  });
});

describe("memberOfCount", () => {
  const row1 = rect.groups["row 1"]!;
  const clue: Clue = { kind: "memberOfCount", person: 0, group: "row 1", status: "guilty", n: 2 };
  it("true when person has status, is in group, and count matches", () => {
    const c = compileClue(clue, rect, rectRoster);
    expect(c.scope).toBe(row1);
    expect(c.test((bit(0) | bit(1)) >>> 0)).toBe(true);
    expect(c.test(bit(1))).toBe(false); // person not guilty
    expect(c.test(bit(0))).toBe(false); // wrong count
  });
  it("false when the person is not in the group", () => {
    const c = compileClue({ ...clue, person: 19, n: 0 }, rect, rectRoster);
    expect(c.scope & bit(19)).toBe(bit(19));
    expect(c.test(bit(19))).toBe(false);
    expect(c.test(0)).toBe(false);
  });
});

describe("compareGroups", () => {
  it("same with both counts 0", () => {
    const c = compileClue({ kind: "compareGroups", a: "row 1", b: "row 2", status: "guilty", relation: "same" }, rect, rectRoster);
    expect(c.scope).toBe((rect.groups["row 1"]! | rect.groups["row 2"]!) >>> 0);
    expect(c.test(0)).toBe(true);
    expect(c.test(rect.groups["row 1"]!)).toBe(false);
  });
  it("more / fewer", () => {
    const r1 = rect.groups["row 1"]!;
    const more = compileClue({ kind: "compareGroups", a: "row 1", b: "row 2", status: "guilty", relation: "more" }, rect, rectRoster);
    const fewer = compileClue({ kind: "compareGroups", a: "row 1", b: "row 2", status: "guilty", relation: "fewer" }, rect, rectRoster);
    expect(more.test(r1)).toBe(true);
    expect(fewer.test(r1)).toBe(false);
    expect(fewer.test(rect.groups["row 2"]!)).toBe(true);
  });
});

describe("parity", () => {
  it("odd", () => {
    const c = compileClue({ kind: "parity", group: "corners", status: "guilty", parity: "odd" }, rect, rectRoster);
    expect(c.test(bit(0))).toBe(true);
    expect(c.test(0)).toBe(false);
    expect(c.test(rect.groups["corners"]!)).toBe(false);
  });
});

describe("between", () => {
  const mk = (from: number, to: number, n: number): Clue => ({ kind: "between", line: "clockwise from s0", from, to, status: "guilty", n });
  it("2 to 6 covers s3-s5, 6 to 2 the same", () => {
    const a = compileClue(mk(2, 6, 1), round, roundRoster);
    const b = compileClue(mk(6, 2, 1), round, roundRoster);
    expect(a.scope).toBe(maskOf([3, 4, 5]));
    expect(b.scope).toBe(a.scope);
    expect(a.test(bit(4))).toBe(true);
    expect(a.test(0)).toBe(false);
  });
});

describe("flavour", () => {
  it("has empty scope and is always true", () => {
    const c = compileClue({ kind: "flavour", text: "The lights flickered." }, rect, rectRoster);
    expect(c.scope).toBe(0);
    expect(c.test(0)).toBe(true);
    expect(c.test(FULL)).toBe(true);
  });
});

describe("bad references", () => {
  it("resolveGroup throws naming the id", () => {
    expect(() => resolveGroup(rect, rectRoster, "nope")).toThrow(ClueError);
    expect(() => resolveGroup(rect, rectRoster, "nope")).toThrow(/nope/);
  });
  it("unknown role and bad neighbours index throw", () => {
    expect(() => resolveGroup(rect, rectRoster, "role:butler")).toThrow(/butler/);
    expect(() => resolveGroup(rect, rectRoster, "neighbours:99")).toThrow(/99/);
  });
  it.each(["neighbours:", "neighbours: 2", "neighbours:0x2", "neighbours:1e0", "neighbours:20", "neighbours:-1"])(
    "rejects malformed or out-of-range neighbours id %j",
    (id) => {
      expect(() => resolveGroup(rect, rectRoster, id)).toThrow(ClueError);
      expect(() => resolveGroup(rect, rectRoster, id)).toThrow(`unknown group "${id}"`);
    },
  );
  it("accepts the last valid neighbours index", () => {
    expect(resolveGroup(rect, rectRoster, "neighbours:19")).toBe(rect.neighbourMask[19]);
  });
  it("resolves role and neighbours", () => {
    expect(resolveGroup(rect, rectRoster, "neighbours:0")).toBe(rect.neighbourMask[0]);
    expect(resolveGroup(rect, rectRoster, "role:maid")).toBe(maskOf([...Array(10).keys()].map((i) => i * 2)));
  });
  it("missing line throws naming it", () => {
    expect(() => compileClue({ kind: "between", line: "missing", from: 0, to: 2, status: "guilty", n: 0 }, round, roundRoster)).toThrow(/missing/);
  });
  it("between with a position not on the line throws", () => {
    expect(() => compileClue({ kind: "between", line: "clockwise from s0", from: 0, to: 12, status: "guilty", n: 0 }, round, roundRoster)).toThrow(ClueError);
  });
  it("person out of range throws", () => {
    expect(() => compileClue({ kind: "countNeighbours", person: 25, status: "guilty", n: 0 }, rect, rectRoster)).toThrow(/25/);
    expect(() => compileClue({ kind: "memberOfCount", person: -1, group: "row 1", status: "guilty", n: 0 }, rect, rectRoster)).toThrow(ClueError);
  });
});

describe("scope property", () => {
  it("bits outside the scope never change the result", () => {
    let seed = 12345;
    const rnd = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed & FULL;
    };
    const clues: Clue[] = [
      { kind: "countInGroup", group: "corners", status: "guilty", n: 2 },
      { kind: "countNeighbours", person: 7, status: "innocent", n: 4 },
      { kind: "memberOfCount", person: 1, group: "row 1", status: "innocent", n: 2 },
      { kind: "compareGroups", a: "row 1", b: "column A", status: "guilty", relation: "more" },
      { kind: "parity", group: "edges", status: "guilty", parity: "even" },
      { kind: "between", line: "row 2 west to east", from: 4, to: 7, status: "guilty", n: 1 },
    ];
    for (const clue of clues) {
      const c = compileClue(clue, rect, rectRoster);
      for (let i = 0; i < 300; i++) {
        const a = rnd();
        const b = (((a & c.scope) | (rnd() & ~c.scope)) & FULL) >>> 0;
        expect(c.test(a)).toBe(c.test(b));
      }
    }
  });
});
