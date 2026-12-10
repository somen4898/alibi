import { readFileSync } from "node:fs";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { fromJSON, toJSON, verifyCase } from "../src/case.ts";
import { compileClue } from "../src/clue.ts";
import { generateCase } from "../src/generate.ts";
import type { GenerateOptions } from "../src/generate.ts";
import { parseMap } from "../src/map.ts";
import { FLAVOUR, NAMES, ROLES } from "../src/whelk-bay.ts";
import { replay } from "../src/rate.ts";
import type { Label } from "../src/rate.ts";

const load = (name: string) =>
  parseMap(JSON.parse(readFileSync(new URL(`../maps/${name}.json`, import.meta.url), "utf8")));
const rect = load("rect-5x4");
const round = load("round-table-10");
const TIMEOUT = 60_000;

const options = (map: typeof rect, target: Label, seed = "t"): GenerateOptions => ({
  id: "2026-12-14",
  map,
  target,
  seed,
  names: NAMES,
  roles: ROLES.map((r) => r.id),
  flavour: FLAVOUR,
});

describe("generateCase", () => {
  for (const map of [rect, round])
    for (const target of ["Easy", "Medium", "Hard"] as const)
      it(`generates a verified ${target} case on ${map.id}`, { timeout: TIMEOUT }, () => {
        const c = generateCase(options(map, target));
        const v = verifyCase(c, map);
        expect(v.problems).toEqual([]);
        expect(v.ok).toBe(true);
        expect(v.label).toBe(target);
        expect(c.difficulty.label).toBe(target);
        expect(c.map).toBe(map.id);
        expect(c.people.map((p) => p.pos)).toEqual([...Array(map.size).keys()]);
        expect(new Set(c.people.map((p) => p.name)).size).toBe(map.size);
        expect(c.start).toHaveLength(1);
      });

  it("is deterministic for the same options", { timeout: TIMEOUT }, () => {
    expect(toJSON(generateCase(options(rect, "Medium")))).toBe(toJSON(generateCase(options(rect, "Medium"))));
  });

  it("gives different cases for different seeds", { timeout: TIMEOUT }, () => {
    expect(toJSON(generateCase(options(round, "Easy", "a")))).not.toBe(
      toJSON(generateCase(options(round, "Easy", "b"))),
    );
  });

  it("never repeats a flavour line within a case, over random seeds", { timeout: TIMEOUT }, () => {
    const lines = FLAVOUR.slice(0, 10);
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 12 }), (seed) => {
        const c = generateCase({ ...options(round, "Easy", seed), flavour: lines });
        const texts = Object.values(c.clues)
          .filter((x) => x.kind === "flavour")
          .map((x) => x.text);
        expect(new Set(texts).size).toBe(texts.length);
        for (const t of texts) expect(lines).toContain(t);
      }),
      { numRuns: 20 },
    );
  });

  it("throws GenerationError up front when there are fewer flavour lines than positions", () => {
    let calls = 0;
    try {
      generateCase({ ...options(round, "Easy"), flavour: FLAVOUR.slice(0, 9), onAttempt: () => calls++ });
      expect.unreachable();
    } catch (e) {
      expect((e as Error).name).toBe("GenerationError");
      expect((e as Error).message).toContain("flavour");
    }
    expect(calls).toBe(0);
  });

  it("throws GenerationError when no attempt is accepted", () => {
    expect(() => generateCase({ ...options(round, "Fiendish"), maxAttempts: 1 })).toThrow(
      expect.objectContaining({ name: "GenerationError" }),
    );
  });

  it("every generated rect-5x4 Medium case verifies, over random seeds", { timeout: TIMEOUT }, () => {
    fc.assert(
      fc.property(fc.string({ minLength: 1, maxLength: 12 }), (seed) => {
        const c = generateCase(options(rect, "Medium", seed));
        const v = verifyCase(c, rect);
        expect(v.problems).toEqual([]);
        expect(v.label).toBe("Medium");
      }),
      { numRuns: 25 },
    );
  });
});

describe("case JSON", () => {
  it("round-trips toJSON -> fromJSON -> toJSON identically, with 2-space indent", { timeout: TIMEOUT }, () => {
    const s = toJSON(generateCase(options(round, "Medium")));
    expect(toJSON(fromJSON(s))).toBe(s);
    expect(s.split("\n")[1]).toMatch(/^ {2}"/);
  });

  it("stores clues keyed by position with text and scope, flavour scope empty", { timeout: TIMEOUT }, () => {
    const c = generateCase(options(rect, "Easy"));
    for (const [id, clue] of Object.entries(c.clues)) {
      expect(Number(id)).toBeGreaterThanOrEqual(0);
      expect(Number(id)).toBeLessThan(rect.size);
      expect(clue.text.length).toBeGreaterThan(0);
      if (clue.kind === "flavour") expect(clue.scope).toEqual([]);
      else expect(clue.scope.length).toBeGreaterThan(0);
    }
  });
});

describe("verifyCase catches tampering", () => {
  const base = () => generateCase(options(rect, "Medium"));

  it("a flipped answer bit", { timeout: TIMEOUT }, () => {
    const c = base();
    const pos = [...Array(rect.size).keys()].find((p) => !c.start.includes(p))!;
    const v = verifyCase({ ...c, answer: (c.answer ^ (1 << pos)) >>> 0 }, rect);
    expect(v.ok).toBe(false);
    expect(v.problems.length).toBeGreaterThan(0);
  });

  it("a stored scope that differs from the compiled clue", { timeout: TIMEOUT }, () => {
    const c = base();
    const [id, clue] = Object.entries(c.clues).find(([, x]) => x.kind !== "flavour")!;
    const v = verifyCase({ ...c, clues: { ...c.clues, [id]: { ...clue, scope: clue.scope.slice(1) } } }, rect);
    expect(v.ok).toBe(false);
    expect(v.problems.join(" ")).toContain(id);
  });

  it("a stored label that differs from the recomputed one", { timeout: TIMEOUT }, () => {
    const c = base();
    const v = verifyCase({ ...c, difficulty: { ...c.difficulty, label: "Fiendish" } }, rect);
    expect(v.ok).toBe(false);
    expect(v.label).toBe("Medium");
  });

  it("a removed clue that leaves the case unsolvable", { timeout: TIMEOUT }, () => {
    const c = base();
    const clues = Object.fromEntries(Object.entries(c.clues).filter(([id]) => !c.start.includes(Number(id))));
    const v = verifyCase({ ...c, clues }, rect);
    expect(v.ok).toBe(false);
  });
});

// Independent oracle: plain loops over all 2^10 assignments, no analyse or forEachSubmask.
describe("fairness oracle (brute force on round-table-10)", () => {
  const ALL = 1 << round.size;
  const consistent = (tests: ((a: number) => boolean)[], known: number, answer: number): number[] => {
    const out: number[] = [];
    for (let a = 0; a < ALL; a++) {
      if (((a ^ answer) & known) !== 0) continue;
      if (tests.every((t) => t(a))) out.push(a);
    }
    return out;
  };

  for (const seed of ["t", "a", "b", "oracle"])
    for (const target of ["Easy", "Medium", "Hard"] as const)
      it(`${target} seed "${seed}": exactly one solution and every replay step is forced`, () => {
        const c = generateCase(options(round, target, seed));
        const roster = c.people.map((p) => ({ name: p.name, role: p.role }));
        const logic = new Map(
          Object.entries(c.clues)
            .filter(([, x]) => x.kind !== "flavour")
            .map(([id, x]) => [Number(id), compileClue(x, round, roster)]),
        );
        const startMask = c.start.reduce((m, p) => m | (1 << p), 0);

        expect(consistent([...logic.values()].map((x) => x.test), startMask, c.answer)).toEqual([c.answer]);

        let known = startMask;
        const visible = new Set(c.start.filter((p) => logic.has(p)));
        const { steps, completed } = replay({ size: round.size, answer: c.answer, start: c.start, clues: logic });
        expect(completed).toBe(true);
        for (const s of steps) {
          const tests = [...visible].map((p) => logic.get(p)!.test);
          const want = s.status === "guilty" ? 1 : 0;
          for (const a of consistent(tests, known, c.answer)) expect((a >> s.pos) & 1).toBe(want);
          expect((c.answer >> s.pos) & 1).toBe(want);
          known |= 1 << s.pos;
          if (logic.has(s.pos)) visible.add(s.pos);
        }
        expect(known).toBe(ALL - 1);
      });
});
