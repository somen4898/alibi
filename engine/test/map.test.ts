import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { popcount } from "../src/bits.ts";
import { MapError, parseMap, validateMap } from "../src/map.ts";
import { rawMaps, whelkBayMaps } from "./maps.ts";

const load = (path: string): unknown =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const rect = parseMap(load("../maps/rect-5x4.json"));
const round = parseMap(load("../maps/round-table-10.json"));

describe("shipped maps", () => {
  it("load with the expected size", () => {
    expect(rect.size).toBe(20);
    expect(round.size).toBe(10);
  });

  it("rect corner has 3 neighbours, interior cell has 8", () => {
    expect(popcount(rect.neighbourMask[0]!)).toBe(3);
    const interior = rect.positionIds.indexOf("r3c2");
    expect(popcount(rect.neighbourMask[interior]!)).toBe(8);
  });

  it("round table seat has 3 neighbours", () => {
    expect(popcount(round.neighbourMask[0]!)).toBe(3);
  });

  it("neighbour masks are symmetric", () => {
    for (const m of [rect, round]) {
      for (let i = 0; i < m.size; i++)
        for (let j = 0; j < m.size; j++)
          expect((m.neighbourMask[i]! >>> j) & 1).toBe((m.neighbourMask[j]! >>> i) & 1);
    }
  });

  it("groups and lines resolve to masks and indices", () => {
    expect(popcount(rect.groups["edges"]!)).toBe(14);
    expect(popcount(rect.groups["corners"]!)).toBe(4);
    expect(rect.lines["row 1 west to east"]).toEqual([0, 1, 2, 3]);
    expect(round.lines["clockwise from s0"]).toHaveLength(10);
  });
});

describe("layout, links and labels", () => {
  const labelled = parseMap(load("./fixtures/maps/labelled.json"));

  it("layout keeps a label only where the file gives one", () => {
    expect(labelled.layout).toEqual([
      { id: "a", x: 0, y: 0, label: "Shellsea" },
      { id: "b", x: 1, y: 0 },
      { id: "c", x: 2, y: 0 },
    ]);
    expect("label" in labelled.layout[1]!).toBe(false);
  });

  it("links lists each link once, lower index first", () => {
    expect(labelled.links).toEqual([
      [0, 1],
      [1, 2],
    ]);
  });

  it("labels come from the file, falling back to the key", () => {
    expect(labelled.groupLabels).toEqual({ ends: "the end huts", mid: "mid" });
    expect(labelled.lineLabels).toEqual({ walk: "the walk from the slipway to the café" });
    expect(rect.groupLabels["row 1"]).toBe("row 1");
  });

  it("shipped map links are unique, ordered and sorted", () => {
    expect(rect.links).toHaveLength(55);
    expect(round.links).toHaveLength(15);
    for (const m of [rect, round]) {
      for (const [a, b] of m.links) expect(a).toBeLessThan(b);
      expect(new Set(m.links.map(([a, b]) => `${a},${b}`)).size).toBe(m.links.length);
      expect(m.links).toEqual([...m.links].sort((x, y) => x[0] - y[0] || x[1] - y[1]));
    }
  });
});

describe("rejection rules", () => {
  const cases: [string, string][] = [
    ["twenty-one", "more than 20 positions"],
    ["disconnected", "disconnected"],
    ["unknown-neighbour", "unknown position"],
    ["empty-group", "empty"],
    ["duplicate-in-group", "duplicate"],
    ["line-not-path", "not a path"],
    ["reserved-group-name", "reserved"],
    ["duplicate-position-id", "duplicate position"],
    ["label-unknown-key", "unknown group"],
    ["label-bad-group", 'must be "the "'],
    ["label-bad-line", "line label"],
    ["position-no-coords", "numeric x and y"],
  ];
  for (const [name, text] of cases) {
    it(`${name} is rejected (${text})`, () => {
      const raw = load(`./fixtures/maps/${name}.json`);
      const problems = validateMap(raw);
      expect(problems.some((p) => p.includes(text))).toBe(true);
      expect(() => parseMap(raw)).toThrow(MapError);
    });
  }

  it("MapError carries the problems", () => {
    try {
      parseMap(load("./fixtures/maps/disconnected.json"));
      expect.unreachable();
    } catch (e) {
      expect((e as MapError).problems.length).toBeGreaterThan(0);
    }
  });

  it("shipped maps have no problems", () => {
    expect(validateMap(load("../maps/rect-5x4.json"))).toEqual([]);
    expect(validateMap(load("../maps/round-table-10.json"))).toEqual([]);
  });

  it("non-object input is a problem, not a crash", () => {
    expect(validateMap(null)).not.toEqual([]);
  });
});

describe("every shipped map file", () => {
  it("validates with no problems", () => {
    for (const raw of rawMaps()) expect(validateMap(raw), raw.id).toEqual([]);
  });

  it("is named <id>.json", () => {
    const files = readdirSync(new URL("../maps/", import.meta.url)).filter((f) => f.endsWith(".json"));
    expect(files.sort()).toEqual(rawMaps().map((raw) => `${raw.id}.json`).sort());
  });

  it("Whelk Bay maps label every group and line", () => {
    for (const raw of whelkBayMaps()) {
      expect(Object.keys(raw.groupLabels ?? {}).sort(), raw.id).toEqual(Object.keys(raw.groups).sort());
      expect(Object.keys(raw.lineLabels ?? {}).sort(), raw.id).toEqual(Object.keys(raw.lines).sort());
    }
  });
});

// Clue templates say "{group} have ...", so a group label's head noun must be plural.
const headNounIsPlural = (label: string): boolean => {
  const phrase = label.replace(/^the /, "").split(/ (?:by|near|at|in|on|from|under|beside|behind|below|above|past|along|with|outside) /)[0]!;
  return /s$/.test(phrase.trim().split(/\s+/).at(-1)!);
};

describe("group label grammar", () => {
  it("rejects a singular head noun and accepts plural ones", () => {
    expect(headNounIsPlural("the middle hut")).toBe(false);
    expect(headNounIsPlural("the huts by the café")).toBe(true);
    expect(headNounIsPlural("the pitches under the big wheel")).toBe(true);
    expect(headNounIsPlural("the front-row huts")).toBe(true);
  });

  it("every group label in every map file has a plural head noun", () => {
    for (const raw of rawMaps())
      for (const [key, label] of Object.entries(raw.groupLabels ?? {}))
        expect(headNounIsPlural(label), `${raw.id}: ${key} -> "${label}"`).toBe(true);
  });
});

describe("beach-huts-10", () => {
  const m = parseMap(load("../maps/beach-huts-10.json"));

  it("has the shared-wall shape", () => {
    expect(m.size).toBe(10);
    expect(m.links).toHaveLength(12);
    for (const id of ["f1", "f6"])
      expect(popcount(m.neighbourMask[m.positionIds.indexOf(id)]!)).toBe(1);
  });

  it("carries display names and art labels", () => {
    expect(m.groupLabels["striped"]).toBe("the striped huts");
    expect(m.lineLabels["front-row"]).toBe("the front row");
    expect(m.layout[6]).toEqual({ id: "b1", x: 1, y: 1, label: "Shellsea" });
  });
});

describe("tutorial-6", () => {
  const m = parseMap(load("../maps/tutorial-6.json"));

  it("has the small tutorial shape", () => {
    expect(m.size).toBe(6);
    expect(m.links).toHaveLength(6);
    for (const id of ["f2", "f3"])
      expect(popcount(m.neighbourMask[m.positionIds.indexOf(id)]!)).toBe(3);
    expect(popcount(m.groups["front"]!)).toBe(4);
    expect(popcount(m.groups["back"]!)).toBe(2);
    expect(m.lines["front-row"]).toEqual([0, 1, 2, 3]);
  });
});
