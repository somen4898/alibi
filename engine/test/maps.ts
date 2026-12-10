import { readdirSync, readFileSync } from "node:fs";
import type { RawMap } from "../src/map.ts";

export const TEST_MAP_IDS = ["rect-5x4", "round-table-10"] as const;

const dir = new URL("../maps/", import.meta.url);

export function rawMaps(): RawMap[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(new URL(f, dir), "utf8")) as RawMap);
}

export function whelkBayMaps(): RawMap[] {
  return rawMaps().filter((m) => !(TEST_MAP_IDS as readonly string[]).includes(m.id));
}
