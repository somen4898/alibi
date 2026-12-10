import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const m = parseMap(JSON.parse(readFileSync(new URL("../../maps/promenade-18.json", import.meta.url), "utf8")));
const degree = (id: string): number => popcount(m.neighbourMask[m.positionIds.indexOf(id)]!);

describe("promenade-18", () => {
  it("has the three-band shape", () => {
    expect(m.size).toBe(18);
    expect(m.links).toHaveLength(20);
    expect(degree("s3")).toBe(3);
    expect(degree("p2")).toBe(3);
    expect(degree("b0")).toBe(1);
    expect(popcount(m.groups["west"]!)).toBe(7);
    expect(popcount(m.groups["east"]!)).toBe(7);
  });
});
