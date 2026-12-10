import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { fromJSON, toJSON, verifyCase } from "../src/case.ts";
import { parseMap, type MapDef } from "../src/map.ts";
import { labelForWeekday } from "../src/rate.ts";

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
    if (/^\d{4}-\d{2}-\d{2}\.json$/.test(file)) expect(c.difficulty.label).toBe(labelForWeekday(c.id));
  });
  it.each(files)("%s round-trips byte-identically", (file) => {
    const s = readFileSync(new URL(file, casesDir), "utf8");
    expect(toJSON(fromJSON(s)) + "\n").toBe(s);
  });
});
