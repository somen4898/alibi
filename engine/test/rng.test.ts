import { describe, expect, it } from "vitest";
import { seeded } from "../src/rng.ts";

const firstFive = (seed: string): number[] => {
  const r = seeded(seed);
  return Array.from({ length: 5 }, () => r.next());
};

describe("seeded rng", () => {
  it("repeats for the same seed", () => {
    expect(firstFive("2026-12-14")).toEqual(firstFive("2026-12-14"));
  });

  it("differs for a different seed", () => {
    expect(firstFive("2026-12-15")).not.toEqual(firstFive("2026-12-14"));
  });

  it("next stays within [0, 1)", () => {
    const r = seeded("range");
    for (let i = 0; i < 1000; i++) {
      const v = r.next();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it("int stays within [0, max)", () => {
    const r = seeded("int");
    const seen = new Set<number>();
    for (let i = 0; i < 500; i++) seen.add(r.int(4));
    expect([...seen].sort()).toEqual([0, 1, 2, 3]);
  });

  it("pick returns an element of the list", () => {
    const r = seeded("pick");
    const xs = ["a", "b", "c"];
    for (let i = 0; i < 50; i++) expect(xs).toContain(r.pick(xs));
  });

  it("shuffle returns a permutation and leaves the input alone", () => {
    const r = seeded("shuffle");
    const xs = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = r.shuffle(xs);
    expect([...out].sort((a, b) => a - b)).toEqual(xs);
    expect(xs).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
