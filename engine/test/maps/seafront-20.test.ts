import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../../src/bits.ts";
import { parseMap } from "../../src/map.ts";

const map = parseMap(JSON.parse(readFileSync(new URL("../../maps/seafront-20.json", import.meta.url), "utf8")));
const degree = (id: string): number => popcount(map.neighbourMask[map.positionIds.indexOf(id)]!);

describe("seafront-20", () => {
  it("has the expected shape", () => {
    expect(map.size).toBe(20);
    expect(map.links.length).toBe(23);
    expect(degree("q1")).toBe(3);
    expect(degree("p2")).toBe(4);
    expect(degree("f0")).toBe(3);
    expect(degree("c4")).toBe(2);
    expect(map.lines["tram-line"]).toHaveLength(3);
  });
});
