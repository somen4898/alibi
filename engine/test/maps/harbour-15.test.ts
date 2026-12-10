import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const map = parseMap(JSON.parse(readFileSync(new URL("../../maps/harbour-15.json", import.meta.url), "utf8")));
const idx = (id: string): number => map.positionIds.indexOf(id);

describe("harbour-15", () => {
  it("has 15 positions and 15 links", () => {
    expect(map.size).toBe(15);
    expect(map.links).toHaveLength(15);
  });

  it("n5 has 1 neighbour, n3 has 3, u1 has 2", () => {
    expect(popcount(map.neighbourMask[idx("n5")]!)).toBe(1);
    expect(popcount(map.neighbourMask[idx("n3")]!)).toBe(3);
    expect(popcount(map.neighbourMask[idx("u1")]!)).toBe(2);
  });

  it("quay has 13 positions and punt has 4", () => {
    expect(map.lines["quay"]).toHaveLength(13);
    expect(map.lines["punt"]).toHaveLength(4);
  });
});
