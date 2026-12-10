import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const m = parseMap(JSON.parse(readFileSync(new URL("../../maps/pier-14.json", import.meta.url), "utf8")));
const degree = (id: string): number => popcount(m.neighbourMask[m.positionIds.indexOf(id)]!);

describe("pier-14", () => {
  it("has the two-sided pier shape", () => {
    expect(m.size).toBe(14);
    expect(m.links).toHaveLength(19);
    expect(degree("w1")).toBe(2);
    expect(degree("w3")).toBe(3);
    expect(degree("p1")).toBe(2);
    expect(popcount(m.groups["shady"]!)).toBe(6);
    expect(m.lines["shady-walk"]).toHaveLength(7);
    expect(m.lines["sunny-walk"]).toHaveLength(7);
  });
});
