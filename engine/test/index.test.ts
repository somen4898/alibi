import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type {
  CaseFile,
  Compiled,
  Hint,
  Knowledge,
  Label,
  MapDef,
  RawMap,
  Roster,
  Status,
  Step,
} from "../src/index.ts";
import { compileCase, easiestStep, isProvable, parseMap } from "../src/index.ts";

// Type-only checks: tsc (npx tsc -p .) is the assertion that all ten types resolve.
const _status: Status = "guilty";
const _label: Label = "Easy";
const _knowledge: Knowledge = { known: 0, guilty: 0 };
const _roster: Roster = [{ name: "Pearl", role: "lifeguard" }];
const _compiled: Compiled = { scope: 0, test: () => true };
const _step: Step = { level: 1, clueIds: [], pos: 0, status: "innocent" };
const _hint: Hint | null = null;
const _raw: RawMap | null = null;
const _map: MapDef | null = null;
const _case: CaseFile | null = null;
void [_status, _label, _knowledge, _roster, _compiled, _step, _hint, _raw, _map, _case];

describe("public entry point", () => {
  it("exports exactly the contract's values", async () => {
    expect(Object.keys(await import("../src/index.ts")).sort()).toEqual([
      "BANNED_EVERYWHERE",
      "BANNED_IN_FLAVOUR",
      "ROLES",
      "VOCAB",
      "analyse",
      "compileCase",
      "counterexample",
      "easiestStep",
      "findBanned",
      "hint",
      "isProvable",
      "labelForWeekday",
      "parseMap",
      "provable",
      "replay",
    ]);
  });

  it("solves a committed case through the entry point alone", () => {
    const c = JSON.parse(readFileSync(new URL("../../cases/2026-12-14.json", import.meta.url), "utf8")) as CaseFile;
    const map = parseMap(JSON.parse(readFileSync(new URL(`../maps/${c.map}.json`, import.meta.url), "utf8")));
    const { logic, start } = compileCase(c, map);
    const step = easiestStep(
      map.size,
      [...logic].map(([id, compiled]) => ({ id: String(id), compiled })),
      start,
    );
    expect(step).not.toBeNull();
    expect(isProvable(map.size, [...logic.values()], start, step!.pos, step!.status)).toBe(true);
  });
});
