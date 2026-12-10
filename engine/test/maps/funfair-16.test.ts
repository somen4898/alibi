import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const raw = JSON.parse(readFileSync(new URL("../../maps/funfair-16.json", import.meta.url), "utf8"));
const map = parseMap(raw);
const nb = (id: string): number => popcount(map.neighbourMask[map.positionIds.indexOf(id)]!);

describe("funfair-16", () => {
  it("has 16 positions and 19 links", () => {
    expect(map.size).toBe(16);
    expect(map.links.length).toBe(19);
  });

  it("W, r0 and r6 have 4 neighbours, G has 1", () => {
    expect(nb("W")).toBe(4);
    expect(nb("r0")).toBe(4);
    expect(nb("r6")).toBe(4);
    expect(nb("G")).toBe(1);
  });

  it("midway has 4 positions and bunting 8", () => {
    expect(map.lines["midway"]).toHaveLength(4);
    expect(map.lines["bunting"]).toHaveLength(8);
  });
});
