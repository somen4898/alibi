import { describe, expect, it } from "vitest";
import {
  BANNED_EVERYWHERE,
  BANNED_IN_FLAVOUR,
  FLAVOUR,
  NAMES,
  ROLES,
  SCHEDULE,
  VOCAB,
  findBanned,
} from "../src/whelk-bay.ts";
import { rawMaps, whelkBayMaps } from "./maps.ts";

describe("VOCAB", () => {
  it("names the two statuses for players", () => {
    expect(VOCAB).toEqual({
      innocent: { one: "honest", many: "honest", label: "Honest" },
      guilty: { one: "fiddler", many: "fiddlers", label: "Fiddler" },
    });
  });
});

describe("ROLES", () => {
  it("has eight well-formed roles", () => {
    expect(ROLES).toHaveLength(8);
    expect(new Set(ROLES.map((r) => r.id)).size).toBe(8);
    for (const r of ROLES) {
      expect(r.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
      expect(r.one).toBe(r.id.replaceAll("-", " "));
      expect(r.many).toBe(r.one + "s");
      expect(r.emoji.length).toBeGreaterThan(0);
    }
  });
});

describe("NAMES", () => {
  it("is a clean list", () => {
    expect(NAMES.length).toBeGreaterThanOrEqual(60);
    expect(new Set(NAMES).size).toBe(NAMES.length);
    expect(new Set(NAMES.map((n) => n.slice(0, 3).toLowerCase())).size).toBe(NAMES.length);
    for (const n of NAMES) expect(n).toMatch(/^[A-Z][a-z]{1,6}$/);
    for (const bad of ["Sam", "Honest", "Rock", "Crab"]) expect(NAMES).not.toContain(bad);
  });
});

describe("FLAVOUR", () => {
  it("has no banned words or digits", () => {
    expect(FLAVOUR.length).toBeGreaterThanOrEqual(40);
    expect(new Set(FLAVOUR).size).toBe(FLAVOUR.length);
    for (const line of FLAVOUR) {
      expect(findBanned(line, BANNED_IN_FLAVOUR), line).toEqual([]);
      expect(line).not.toMatch(/\d/);
    }
  });
});

describe("BANNED_IN_FLAVOUR", () => {
  it("includes the everywhere list, names and roles", () => {
    for (const w of BANNED_EVERYWHERE) expect(BANNED_IN_FLAVOUR).toContain(w);
    for (const n of NAMES) expect(BANNED_IN_FLAVOUR).toContain(n);
    for (const r of ROLES) {
      expect(BANNED_IN_FLAVOUR).toContain(r.one);
      expect(BANNED_IN_FLAVOUR).toContain(r.many);
    }
  });

  it("includes every map position label and group noun", () => {
    const stop = new Set("the a an of by on in at to from under and".split(" "));
    const banned = new Set(BANNED_IN_FLAVOUR.map((w) => w.toLowerCase()));
    for (const map of whelkBayMaps()) {
      const words = new Set<string>();
      for (const p of map.positions) {
        if (p.label) words.add(p.label.toLowerCase().replace(/^the /, ""));
      }
      for (const labels of [map.groupLabels, map.lineLabels]) {
        for (const v of Object.values(labels ?? {})) {
          for (const w of v.toLowerCase().split(" ")) if (w && !stop.has(w)) words.add(w);
        }
      }
      const missing = [...words].filter((w) => !banned.has(w));
      expect(missing, map.id).toEqual([]);
    }
  });
});

describe("findBanned", () => {
  it.each([
    ["Mind the café", ["café"], ["café"]],
    ["Wits' End is shut", ["wits' end"], ["wits' end"]],
    ["the B&B", ["b&b"], ["b&b"]],
    ["the front-row huts", ["row"], ["row"]],
    ["Row, row", ["row"], ["row"]],
    ["borrow a bucket", ["row"], []],
    ["Pearl's hat", ["Pearl"], ["Pearl"]],
    ["Pearly", ["Pearl"], []],
    ["a.b", ["a+b"], []],
  ])("%s", (text, words, expected) => {
    expect(findBanned(text, words)).toEqual(expected);
  });
});

describe("SCHEDULE", () => {
  it("covers Mon to Sun", () => {
    expect(Object.keys(SCHEDULE)).toEqual(["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  });
  it("names only maps that exist", () => {
    const ids = rawMaps().map((m) => m.id);
    for (const id of Object.values(SCHEDULE)) expect(ids).toContain(id);
  });
});
