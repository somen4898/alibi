import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fromJSON, toJSON, verifyCase } from "../src/case.ts";
import { parseMap, type MapDef } from "../src/map.ts";
import { labelForWeekday } from "../src/rate.ts";
import { BANNED_EVERYWHERE, FLAVOUR, NAMES, ROLES, SCHEDULE, findBanned } from "../src/whelk-bay.ts";

const casesDir = new URL("../../cases/", import.meta.url);
const mapsDir = new URL("../maps/", import.meta.url);

const maps = new Map<string, MapDef>();
for (const f of readdirSync(mapsDir).filter((f) => f.endsWith(".json"))) {
  const m = parseMap(JSON.parse(readFileSync(new URL(f, mapsDir), "utf8")));
  maps.set(m.id, m);
}

const files = readdirSync(casesDir)
  .filter((f) => f.endsWith(".json"))
  .sort();

describe("committed cases", () => {
  it("cases/ contains at least one case", () => {
    expect(files, `no case files found in ${fileURLToPath(casesDir)}`).not.toHaveLength(0);
  });
  it.each(files)("%s verifies, and dated cases have their weekday label", (file) => {
    const c = fromJSON(readFileSync(new URL(file, casesDir), "utf8"));
    const map = maps.get(c.map);
    expect(map, `case ${file} uses unknown map "${c.map}"`).toBeDefined();
    const v = verifyCase(c, map!);
    expect(v.problems).toEqual([]);
    expect(v.ok).toBe(true);
    if (/^\d{4}-\d{2}-\d{2}\.json$/.test(file)) {
      expect(c.difficulty.label).toBe(labelForWeekday(c.id));
      const weekday = new Date(`${c.id}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
      expect(c.map).toBe(SCHEDULE[weekday as keyof typeof SCHEDULE]);
    }
  });
  it.each(files)("%s round-trips byte-identically", (file) => {
    const s = readFileSync(new URL(file, casesDir), "utf8");
    expect(toJSON(fromJSON(s)) + "\n").toBe(s);
  });
  it.each(files)("%s uses Whelk Bay text, names and roles", (file) => {
    const c = fromJSON(readFileSync(new URL(file, casesDir), "utf8"));
    const flavour: string[] = [];
    for (const [id, clue] of Object.entries(c.clues)) {
      expect(findBanned(clue.text, BANNED_EVERYWHERE), `clue ${id}: ${clue.text}`).toEqual([]);
      if (clue.kind === "flavour") {
        expect(FLAVOUR, `clue ${id}`).toContain(clue.text);
        flavour.push(clue.text);
      }
    }
    expect(new Set(flavour).size, "flavour lines repeat").toBe(flavour.length);
    for (const p of c.people) {
      expect(NAMES, `name ${p.name}`).toContain(p.name);
      expect(ROLES.map((r) => r.id), `role ${p.role}`).toContain(p.role);
    }
  });
});
