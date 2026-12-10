import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Clue, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";
import { seeded } from "../src/rng.ts";
import { renderClue } from "../src/text.ts";

const rect = parseMap(JSON.parse(readFileSync(new URL("../maps/rect-5x4.json", import.meta.url), "utf8")));
const names = [
  "Ada", "Bram", "Cleo", "Dev", "Edith", "Felix", "Gwen", "Hugo", "Iris", "Jonas",
  "Kit", "Lena", "Moses", "Nell", "Owen", "Priya", "Quentin", "Rosa", "Sid", "Tilly",
];
const roster: Roster = names.map((name, i) => ({ name, role: i % 2 ? "cook" : "maid" }));
const render = (c: Clue, seed: string): string => renderClue(c, rect, roster, seeded(seed));
const NUMBER_WORDS = [
  "no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve",
  "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty",
];
const seeds = Array.from({ length: 50 }, (_, i) => `seed-${i}`);

const samples: { clue: Clue; mentions: string[] }[] = [
  { clue: { kind: "countInGroup", group: "role:cook", status: "guilty", n: 3 }, mentions: ["the cooks", "exactly three", "guilty people"] },
  { clue: { kind: "countNeighbours", person: 2, status: "innocent", n: 2 }, mentions: ["Cleo", "exactly two", "innocent people"] },
  { clue: { kind: "memberOfCount", person: 4, group: "row 2", status: "guilty", n: 2 }, mentions: ["Edith", "row 2", "exactly two", "guilty"] },
  { clue: { kind: "compareGroups", a: "row 1", b: "neighbours:6", status: "guilty", relation: "more" }, mentions: ["row 1", "Gwen's neighbours"] },
  { clue: { kind: "compareGroups", a: "edges", b: "corners", status: "innocent", relation: "fewer" }, mentions: ["edges", "corners"] },
  { clue: { kind: "compareGroups", a: "column A", b: "column B", status: "guilty", relation: "same" }, mentions: ["column A", "column B"] },
  { clue: { kind: "parity", group: "corners", status: "innocent", parity: "odd" }, mentions: ["corners", "odd", "innocent"] },
  { clue: { kind: "parity", group: "corners", status: "guilty", parity: "even" }, mentions: ["corners", "even", "guilty"] },
  { clue: { kind: "between", line: "row 1 west to east", from: 0, to: 3, status: "guilty", n: 1 }, mentions: ["row 1 west to east", "Ada", "Dev", "exactly one"] },
];

describe("renderClue", () => {
  it("mentions every referenced name, group and number word", () => {
    for (const { clue, mentions } of samples)
      for (const seed of seeds) {
        const text = render(clue, seed);
        for (const m of mentions) expect(text.toLowerCase(), `${clue.kind}: ${text}`).toContain(m.toLowerCase());
      }
  });

  it("offers at least 3 distinct phrasings per kind", () => {
    for (const { clue } of samples) {
      const texts = new Set(seeds.map((s) => render(clue, s)));
      expect(texts.size, `${clue.kind}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("is deterministic for a fixed seed", () => {
    for (const { clue } of samples) expect(render(clue, "fixed")).toBe(render(clue, "fixed"));
  });

  it("uses exactly one rng draw per clue", () => {
    for (const { clue } of samples) {
      const a = seeded("draw");
      const b = seeded("draw");
      renderClue(clue, rect, roster, a);
      b.next();
      expect(a.next()).toBe(b.next());
    }
  });

  it("renders flavour text unchanged", () => {
    expect(render({ kind: "flavour", text: "The clock stopped at nine." }, "x")).toBe("The clock stopped at nine.");
  });

  it("starts every sentence with a capital and ends with a full stop", () => {
    for (const { clue } of samples)
      for (const seed of seeds) expect(render(clue, seed)).toMatch(/^[A-Z].*[.]$/);
  });

  it("says 'no' with a plural noun for zero, never 'zero'", () => {
    const zero: Clue[] = [
      { kind: "countInGroup", group: "corners", status: "guilty", n: 0 },
      { kind: "countNeighbours", person: 0, status: "innocent", n: 0 },
      { kind: "memberOfCount", person: 1, group: "row 1", status: "guilty", n: 0 },
      { kind: "between", line: "row 1 west to east", from: 0, to: 3, status: "guilty", n: 0 },
    ];
    for (const clue of zero)
      for (const seed of seeds) {
        const text = render(clue, seed);
        expect(text).not.toMatch(/zero|exactly no/i);
        expect(text).toMatch(/\bno (guilty|innocent) people\b/i);
      }
  });

  it("agrees grammatically for every n from 0 to 20", () => {
    for (let n = 0; n <= 20; n++)
      for (const status of ["guilty", "innocent"] as const)
        for (const seed of seeds) {
          const text = render({ kind: "countInGroup", group: "edges", status, n }, seed).toLowerCase();
          const count = n === 0 ? "no" : `exactly ${NUMBER_WORDS[n]}`;
          if (n === 1) {
            expect(text).toContain(`${count} ${status} person`);
            expect(text).not.toMatch(/people|\bare\b/);
          } else {
            expect(text).toContain(`${count} ${status} people`);
            expect(text).not.toMatch(/\bperson\b|\bis\b/);
          }
        }
  });

  it("says between excludes both endpoints in every phrasing", () => {
    const clue: Clue = { kind: "between", line: "row 1 west to east", from: 0, to: 3, status: "guilty", n: 2 };
    const texts = new Set(seeds.map((s) => render(clue, s)));
    expect(texts.size).toBeGreaterThanOrEqual(3);
    for (const t of texts) expect(t, t).toMatch(/not counting|leaving those two out/);
  });

  it("never says 'include' for neighbour counts", () => {
    const clue: Clue = { kind: "countNeighbours", person: 2, status: "guilty", n: 2 };
    for (const seed of seeds) expect(render(clue, seed)).not.toMatch(/include/i);
  });

  it("says the person is counted in every memberOfCount phrasing", () => {
    const clue: Clue = { kind: "memberOfCount", person: 4, group: "row 2", status: "guilty", n: 2 };
    const texts = new Set(seeds.map((s) => render(clue, s)));
    expect(texts.size).toBeGreaterThanOrEqual(3);
    for (const t of texts) expect(t, t).toMatch(/counting Edith|Edith included/);
  });

  it("pluralises role names", () => {
    const r: Roster = names.map((name) => ({ name, role: "x" }));
    const plural = (role: string): string => {
      const rr = r.map((p, i) => (i === 0 ? { ...p, role } : p));
      return renderClue({ kind: "countInGroup", group: `role:${role}`, status: "guilty", n: 1 }, rect, rr, seeded("p"));
    };
    expect(plural("witch")).toContain("the witches");
    expect(plural("lady")).toContain("the ladies");
    expect(plural("cook")).toContain("the cooks");
    expect(plural("boss")).toContain("the bosses");
    expect(plural("fox")).toContain("the foxes");
    expect(plural("day")).toContain("the days");
  });

  it("agrees grammatically for every n on neighbour, member and between clues", () => {
    for (let n = 0; n <= 20; n++)
      for (const status of ["guilty", "innocent"] as const)
        for (const seed of seeds) {
          const clues: Clue[] = [
            { kind: "countNeighbours", person: 2, status, n },
            { kind: "memberOfCount", person: 4, group: "row 2", status, n },
            { kind: "between", line: "row 1 west to east", from: 0, to: 3, status, n },
          ];
          for (const c of clues) {
            const text = render(c, seed).toLowerCase();
            const count = n === 0 ? "no" : `exactly ${NUMBER_WORDS[n]}`;
            if (n === 1) {
              expect(text, text).toContain(`${count} ${status} person`);
              expect(text, text).not.toMatch(/people|\bare\b/);
            } else {
              expect(text, text).toContain(`${count} ${status} people`);
              expect(text, text).not.toMatch(/\bperson\b|people is\b/);
            }
          }
        }
  });
});
