import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../src/bits.ts";
import { MapError, parseMap, validateMap } from "../src/map.ts";

const load = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const rect = parseMap(load("../maps/rect-5x4.json"));
const round = parseMap(load("../maps/round-table-10.json"));

describe("shipped maps", () => {
  it("load with the expected size", () => {
    expect(rect.size).toBe(20);
    expect(round.size).toBe(10);
  });

  it("rect corner has 3 neighbours, interior cell has 8", () => {
    expect(popcount(rect.neighbourMask[0]!)).toBe(3);
    const interior = rect.positionIds.indexOf("r3c2");
    expect(popcount(rect.neighbourMask[interior]!)).toBe(8);
  });

  it("round table seat has 3 neighbours", () => {
    expect(popcount(round.neighbourMask[0]!)).toBe(3);
  });

  it("neighbour masks are symmetric", () => {
    for (const m of [rect, round]) {
      for (let i = 0; i < m.size; i++)
        for (let j = 0; j < m.size; j++)
          expect((m.neighbourMask[i]! >>> j) & 1).toBe((m.neighbourMask[j]! >>> i) & 1);
    }
  });

  it("groups and lines resolve to masks and indices", () => {
    expect(popcount(rect.groups["edges"]!)).toBe(14);
    expect(popcount(rect.groups["corners"]!)).toBe(4);
    expect(rect.lines["row 1 west to east"]).toEqual([0, 1, 2, 3]);
    expect(round.lines["clockwise from s0"]).toHaveLength(10);
  });
});

describe("rejection rules", () => {
  const cases: [string, string][] = [
    ["twenty-one", "more than 20 positions"],
    ["disconnected", "disconnected"],
    ["unknown-neighbour", "unknown position"],
    ["empty-group", "empty"],
    ["duplicate-in-group", "duplicate"],
    ["line-not-path", "not a path"],
    ["reserved-group-name", "reserved"],
    ["duplicate-position-id", "duplicate position"],
  ];
  for (const [name, text] of cases) {
    it(`${name} is rejected (${text})`, () => {
      const raw = load(`./fixtures/maps/${name}.json`);
      const problems = validateMap(raw);
      expect(problems.some((p) => p.includes(text))).toBe(true);
      expect(() => parseMap(raw)).toThrow(MapError);
    });
  }

  it("MapError carries the problems", () => {
    try {
      parseMap(load("./fixtures/maps/disconnected.json"));
      expect.unreachable();
    } catch (e) {
      expect((e as MapError).problems.length).toBeGreaterThan(0);
    }
  });

  it("shipped maps have no problems", () => {
    expect(validateMap(load("../maps/rect-5x4.json"))).toEqual([]);
    expect(validateMap(load("../maps/round-table-10.json"))).toEqual([]);
  });

  it("non-object input is a problem, not a crash", () => {
    expect(validateMap(null)).not.toEqual([]);
  });
});
