import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const raw = JSON.parse(readFileSync(new URL("../../maps/crazy-golf-12.json", import.meta.url), "utf8"));
const m = parseMap(raw);
const deg = (id: string): number => popcount(m.neighbourMask[m.positionIds.indexOf(id)]!);

describe("crazy-golf-12", () => {
  it("has the course shape", () => {
    expect(m.size).toBe(12);
    expect(raw.neighbours).toHaveLength(13);
    expect(deg("h1")).toBe(1);
    for (const id of ["h2", "h6", "h7", "h11"]) expect(deg(id)).toBe(3);
    expect(popcount(m.groups["water"]!)).toBe(3);
    expect(m.lines["course"]).toHaveLength(12);
  });
});
