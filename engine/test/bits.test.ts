import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { forEachSubmask, indicesOf, maskOf, popcount } from "../src/bits.ts";

describe("bits", () => {
  it("popcount counts set bits", () => {
    expect(popcount(0b1011)).toBe(3);
    expect(popcount(0)).toBe(0);
  });

  it("maskOf handles bit 19", () => {
    expect(maskOf([0, 19])).toBe(1 | (1 << 19));
  });

  it("indicesOf inverts maskOf", () => {
    expect(indicesOf(maskOf([2, 5, 19]))).toEqual([2, 5, 19]);
  });

  it("forEachSubmask visits every submask", () => {
    const seen: number[] = [];
    forEachSubmask(0b101, (s) => seen.push(s));
    expect(new Set(seen)).toEqual(new Set([0, 1, 4, 5]));
    expect(seen).toHaveLength(4);
  });

  it("visits 2^popcount submasks", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 2 ** 20 - 1 }), (mask) => {
        let n = 0;
        forEachSubmask(mask, () => n++);
        return n === 2 ** popcount(mask);
      }),
    );
  });
});
