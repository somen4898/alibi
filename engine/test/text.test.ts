import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Clue, Roster } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";
import { seeded } from "../src/rng.ts";
import { renderClue } from "../src/text.ts";
import { BANNED_EVERYWHERE, NAMES, findBanned } from "../src/whelk-bay.ts";

const load = (file: string) => parseMap(JSON.parse(readFileSync(new URL(`../maps/${file}`, import.meta.url), "utf8")));
const huts = load("beach-huts-10.json");
const rect = load("rect-5x4.json");
const names = NAMES.slice(0, 10);
const roster: Roster = names.map((name, i) => ({ name, role: i % 2 ? "ice-cream-seller" : "lifeguard" }));
const render = (c: Clue, seed: string, speaker?: number): string =>
  renderClue(c, huts, roster, seeded(seed), speaker);
const NUMBER_WORDS = [
  "no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten",
];
const seeds = Array.from({ length: 50 }, (_, i) => `seed-${i}`);
const name = (i: number): string => names[i]!;

const samples: { clue: Clue; mentions: string[] }[] = [
  { clue: { kind: "countInGroup", group: "role:ice-cream-seller", status: "guilty", n: 3 }, mentions: ["the ice cream sellers", "exactly three", "fiddlers"] },
  { clue: { kind: "countInGroup", group: "striped", status: "innocent", n: 2 }, mentions: ["the striped huts", "exactly two", "honest people"] },
  { clue: { kind: "countNeighbours", person: 2, status: "innocent", n: 2 }, mentions: [name(2), "exactly two", "honest people"] },
  { clue: { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 2 }, mentions: [name(4), "the front-row huts", "exactly two", "fiddlers"] },
  { clue: { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 1 }, mentions: [name(4), "the front-row huts", "fiddler"] },
  { clue: { kind: "compareGroups", a: "front", b: "neighbours:6", status: "guilty", relation: "more" }, mentions: ["the front-row huts", `${name(6)}'s neighbours`] },
  { clue: { kind: "compareGroups", a: "slipway-end", b: "cafe-end", status: "innocent", relation: "fewer" }, mentions: ["the huts by the slipway", "the huts by the café"] },
  { clue: { kind: "compareGroups", a: "front", b: "back", status: "guilty", relation: "same" }, mentions: ["the front-row huts", "the back-row huts"] },
  { clue: { kind: "parity", group: "striped", status: "innocent", parity: "odd" }, mentions: ["the striped huts", "odd", "honest"] },
  { clue: { kind: "parity", group: "back", status: "guilty", parity: "even" }, mentions: ["the back-row huts", "even", "fiddlers"] },
  { clue: { kind: "between", line: "front-row", from: 0, to: 3, status: "guilty", n: 1 }, mentions: ["the front row from the slipway to the café", name(0), name(3), "exactly one"] },
];

const kinds = (status: "innocent" | "guilty", n: number): Clue[] => [
  { kind: "countInGroup", group: "striped", status, n },
  { kind: "countNeighbours", person: 2, status, n },
  ...(n >= 1 ? [{ kind: "memberOfCount", person: 4, group: "front", status, n } as Clue] : []),
  { kind: "compareGroups", a: "front", b: "back", status, relation: "more" },
  { kind: "compareGroups", a: "front", b: "back", status, relation: "fewer" },
  { kind: "compareGroups", a: "front", b: "back", status, relation: "same" },
  { kind: "parity", group: "back", status, parity: "odd" },
  { kind: "between", line: "front-row", from: 0, to: 3, status, n },
];

describe("renderClue", () => {
  it("mentions every referenced name, group, line and number word", () => {
    for (const { clue, mentions } of samples)
      for (const seed of seeds) {
        const text = render(clue, seed);
        for (const m of mentions) expect(text.toLowerCase(), `${clue.kind}: ${text}`).toContain(m.toLowerCase());
      }
  });

  it("uses 'the only' or 'just the one' instead of a number word for memberOfCount at n = 1", () => {
    const clue: Clue = { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 1 };
    for (const seed of seeds) expect(render(clue, seed)).toMatch(/the only|just the one/);
  });

  it("pins the third-person countInGroup copy", () => {
    const clue: Clue = { kind: "countInGroup", group: "back", status: "guilty", n: 1 };
    expect(new Set(seeds.map((s) => render(clue, s)))).toEqual(
      new Set([
        "There is exactly one fiddler among the back-row huts.",
        "Among the back-row huts, I make it exactly one fiddler.",
        "Exactly one fiddler in the back-row huts. I counted twice.",
      ]),
    );
  });

  it("pins the first-person between copy", () => {
    const clue: Clue = { kind: "between", line: "front-row", from: 1, to: 3, status: "guilty", n: 0 };
    const line = "the front row from the slipway to the café";
    const expected = new Set([
      `Along ${line}, there are no fiddlers between me and ${name(3)}, not counting the two of us.`,
      `Walk ${line} and you'll pass no fiddlers between me and ${name(3)}. Don't count either of us.`,
      `Between me and ${name(3)}, along ${line}, I count no fiddlers, leaving the two of us out.`,
    ]);
    expect(new Set(seeds.map((s) => render(clue, s, 1)))).toEqual(expected);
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

  it("uses exactly one rng draw per clue, with or without a speaker", () => {
    for (const { clue } of samples)
      for (const speaker of [undefined, 4, 0]) {
        const a = seeded("draw");
        const b = seeded("draw");
        renderClue(clue, huts, roster, a, speaker);
        b.next();
        expect(a.next()).toBe(b.next());
      }
  });

  it("renders flavour text unchanged", () => {
    expect(render({ kind: "flavour", text: "The clock stopped at nine." }, "x")).toBe("The clock stopped at nine.");
  });

  it("starts with a capital, ends with a full stop and capitalises after ? . !", () => {
    for (const status of ["guilty", "innocent"] as const)
      for (const n of [0, 1, 2, 3])
        for (const speaker of [undefined, 2, 4, 0, 3, 6])
          for (const clue of [
            ...kinds(status, n),
            { kind: "compareGroups", a: "neighbours:6", b: "front", status, relation: "more" } as Clue,
          ])
            for (const seed of seeds) {
              const text = render(clue, seed, speaker);
              expect(text, text).toMatch(/^[A-Z].*[.]$/);
              expect(text, text).not.toMatch(/[.?!] [a-z]/);
            }
  });

  it("says 'no' with a plural noun for zero, never 'zero' or 'exactly no'", () => {
    for (const status of ["guilty", "innocent"] as const)
      for (const clue of [
        { kind: "countInGroup", group: "striped", status, n: 0 },
        { kind: "countNeighbours", person: 0, status, n: 0 },
        { kind: "between", line: "front-row", from: 0, to: 3, status, n: 0 },
      ] as Clue[])
        for (const seed of seeds) {
          const text = render(clue, seed);
          expect(text).not.toMatch(/zero|exactly no/i);
          expect(text).toMatch(status === "guilty" ? /\bno fiddlers\b/i : /\bno honest people\b/i);
        }
  });

  it("agrees grammatically for every n from 0 to 10", () => {
    for (let n = 0; n <= 10; n++)
      for (const status of ["guilty", "innocent"] as const)
        for (const seed of seeds) {
          const clues: Clue[] = [
            { kind: "countInGroup", group: "striped", status, n },
            { kind: "countNeighbours", person: 2, status, n },
            { kind: "between", line: "front-row", from: 0, to: 3, status, n },
            ...(n >= 1 ? [{ kind: "memberOfCount", person: 4, group: "front", status, n } as Clue] : []),
          ];
          for (const c of clues) {
            const text = render(c, seed).toLowerCase();
            const count = n === 0 ? "no" : `exactly ${NUMBER_WORDS[n]}`;
            const one = status === "guilty" ? "fiddler" : "honest person";
            const many = status === "guilty" ? "fiddlers" : "honest people";
            if (n === 1) {
              if (c.kind === "memberOfCount") expect(text, text).toMatch(/the only|just the one/);
              else expect(text, text).toContain(`${count} ${one}`);
              expect(text, text).not.toMatch(/people|\bare\b/);
            } else {
              expect(text, text).toContain(`${count} ${many}`);
              expect(text, text).not.toMatch(/\bperson\b|people is\b|fiddler is\b/);
            }
          }
        }
  });

  it("says between excludes both endpoints in every phrasing", () => {
    const clue: Clue = { kind: "between", line: "front-row", from: 0, to: 3, status: "guilty", n: 2 };
    for (const speaker of [undefined, 0, 3]) {
      const texts = new Set(seeds.map((s) => render(clue, s, speaker)));
      expect(texts.size).toBeGreaterThanOrEqual(3);
      for (const t of texts) expect(t, t).toMatch(/not counting|don't count|leaving/i);
    }
  });

  it("says the person is counted in every memberOfCount phrasing", () => {
    const clue: Clue = { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 2 };
    for (const speaker of [undefined, 4]) {
      const texts = new Set(seeds.map((s) => render(clue, s, speaker)));
      expect(texts.size).toBeGreaterThanOrEqual(3);
      for (const t of texts) expect(t, t).toMatch(/one of|Counting/);
    }
  });

  it("pluralises role names", () => {
    const r: Roster = names.map((n) => ({ name: n, role: "x" }));
    const plural = (role: string): string => {
      const rr = r.map((p, i) => (i === 0 ? { ...p, role } : p));
      return renderClue({ kind: "countInGroup", group: `role:${role}`, status: "guilty", n: 1 }, huts, rr, seeded("p"));
    };
    expect(plural("witch")).toContain("the witches");
    expect(plural("lady")).toContain("the ladies");
    expect(plural("cook")).toContain("the cooks");
    expect(plural("boss")).toContain("the bosses");
    expect(plural("fox")).toContain("the foxes");
    expect(plural("day")).toContain("the days");
  });

  it("speaks in the first person for countNeighbours about the speaker", () => {
    const clue: Clue = { kind: "countNeighbours", person: 2, status: "guilty", n: 2 };
    for (const seed of seeds) {
      const text = render(clue, seed, 2);
      expect(text.toLowerCase(), text).toContain("my neighbours");
      expect(text, text).not.toContain(name(2));
    }
  });

  it("renders neighbours:<speaker> as 'my neighbours' in every group kind, capitalised at the start", () => {
    const me = "neighbours:3";
    const clues: Clue[] = [
      { kind: "countInGroup", group: me, status: "guilty", n: 1 },
      { kind: "parity", group: me, status: "innocent", parity: "odd" },
      { kind: "compareGroups", a: me, b: "back", status: "guilty", relation: "more" },
      { kind: "compareGroups", a: "back", b: me, status: "guilty", relation: "more" },
      { kind: "compareGroups", a: me, b: "back", status: "guilty", relation: "fewer" },
      { kind: "compareGroups", a: "back", b: me, status: "guilty", relation: "same" },
      { kind: "memberOfCount", person: 5, group: me, status: "guilty", n: 2 },
    ];
    const starts = new Set<string>();
    for (const clue of clues)
      for (const seed of seeds) {
        const text = render(clue, seed, 3);
        expect(text.toLowerCase(), text).toContain("my neighbours");
        expect(text, text).not.toContain(`${name(3)}'s`);
        if (/^my neighbours/i.test(text)) starts.add(text.slice(0, 13));
      }
    expect([...starts]).toEqual(["My neighbours"]);
  });

  it("uses the speaker's name, not 'my neighbours', for someone else's neighbours", () => {
    const clue: Clue = { kind: "countInGroup", group: "neighbours:3", status: "guilty", n: 1 };
    for (const speaker of [undefined, 5])
      for (const seed of seeds) {
        const text = render(clue, seed, speaker);
        expect(text).not.toMatch(/my neighbours/i);
        expect(text).toContain(`${name(3)}'s neighbours`);
      }
  });

  it("speaks in the first person for memberOfCount about the speaker", () => {
    for (const n of [1, 2])
      for (const seed of seeds) {
        const text = render({ kind: "memberOfCount", person: 4, group: "front", status: "guilty", n }, seed, 4);
        expect(text, text).toMatch(/\bI'm\b|\bme\b/);
        expect(text, text).not.toContain(name(4));
      }
  });

  it("says 'between me and <other>' whichever end the speaker is", () => {
    const clue: Clue = { kind: "between", line: "front-row", from: 0, to: 3, status: "guilty", n: 1 };
    for (const seed of seeds) {
      expect(render(clue, seed, 3), "to").toContain(`me and ${name(0)}`);
      expect(render(clue, seed, 0), "from").toContain(`me and ${name(3)}`);
    }
  });

  it("stays third person with no speaker or an unrelated speaker", () => {
    const clues: Clue[] = [
      { kind: "countNeighbours", person: 2, status: "guilty", n: 1 },
      { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 2 },
      { kind: "memberOfCount", person: 4, group: "front", status: "guilty", n: 1 },
      { kind: "countInGroup", group: "neighbours:2", status: "guilty", n: 1 },
      { kind: "between", line: "front-row", from: 0, to: 3, status: "guilty", n: 1 },
    ];
    for (const clue of clues)
      for (const speaker of [undefined, 9])
        for (const seed of seeds) {
          const text = render(clue, seed, speaker);
          expect(text, text).not.toMatch(/my neighbours|me and|\bI'm\b|\bme\b/i);
        }
  });

  it("never uses status words or banned words, whoever speaks", () => {
    for (const status of ["guilty", "innocent"] as const)
      for (const n of [0, 1, 2])
        for (const speaker of [undefined, 0, 2, 3, 4, 6])
          for (const clue of [
            ...kinds(status, n),
            { kind: "countInGroup", group: `neighbours:${speaker ?? 2}`, status, n } as Clue,
            { kind: "countNeighbours", person: speaker ?? 2, status, n } as Clue,
            ...(n >= 1 ? [{ kind: "memberOfCount", person: speaker ?? 4, group: "front", status, n } as Clue] : []),
          ])
            for (const seed of seeds) {
              const text = render(clue, seed, speaker);
              expect(findBanned(text, BANNED_EVERYWHERE), text).toEqual([]);
              expect(text, text).not.toMatch(/innocent|guilty|straight/i);
            }
  });

  it("falls back to the raw group id on a map without labels", () => {
    const text = renderClue({ kind: "parity", group: "corners", status: "guilty", parity: "odd" }, rect, roster, seeded("a"));
    expect(text).toMatch(/corners/i);
  });
});
