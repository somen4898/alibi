import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileCase, verifyCase } from "../src/case.ts";
import type { CaseFile } from "../src/case.ts";
import { maskOf } from "../src/bits.ts";
import { ClueError } from "../src/clue.ts";
import type { Clue } from "../src/clue.ts";
import { generateCase } from "../src/generate.ts";
import { parseMap } from "../src/map.ts";
import { PLACEHOLDER_NAMES, PLACEHOLDER_ROLES } from "../src/placeholder-cast.ts";

const map = parseMap(
  JSON.parse(readFileSync(new URL("../maps/round-table-10.json", import.meta.url), "utf8")),
);
const c = generateCase({
  id: "2026-12-14",
  map,
  target: "Easy",
  seed: "t",
  names: PLACEHOLDER_NAMES,
  roles: PLACEHOLDER_ROLES,
});
const logicIds = Object.keys(c.clues)
  .filter((id) => c.clues[id]!.kind !== "flavour")
  .map(Number)
  .sort((a, b) => a - b);

const withClue = (id: number, clue: Clue & { text: string; scope: number[] }): CaseFile => ({
  ...c,
  clues: { ...c.clues, [String(id)]: clue },
});

describe("compileCase", () => {
  it("builds the roster by position whatever the order of people", () => {
    const expected = c.people.map((p) => ({ name: p.name, role: p.role }));
    expect(compileCase(c, map).roster).toEqual(expected);
    const reversed = { ...c, people: [...c.people].reverse() };
    expect(compileCase(reversed, map).roster).toEqual(expected);
  });

  it("keys logic by ascending numeric id and leaves out flavour", () => {
    const { logic } = compileCase(c, map);
    expect([...logic.keys()]).toEqual(logicIds);
  });

  it("compiles each clue to its scope and a test true for the answer", () => {
    const { logic } = compileCase(c, map);
    for (const id of logicIds) {
      expect(logic.get(id)!.scope).toBe(maskOf(c.clues[String(id)]!.scope));
      expect(logic.get(id)!.test(c.answer)).toBe(true);
    }
  });

  it("starts from the known positions with the answer's guilty subset", () => {
    const { start } = compileCase(c, map);
    expect(start.known).toBe(maskOf(c.start));
    expect(start.guilty).toBe((c.answer & start.known) >>> 0);
  });

  const id = logicIds[0]!;
  const bad: [string, CaseFile, string][] = [
    [
      "unknown group",
      withClue(id, { kind: "countInGroup", group: "nope", status: "guilty", n: 0, text: "x", scope: [] }),
      "nope",
    ],
    [
      "person out of range",
      withClue(id, { kind: "countNeighbours", person: 99, status: "guilty", n: 0, text: "x", scope: [] }),
      "99",
    ],
  ];
  for (const [name, broken, detail] of bad)
    describe(name, () => {
      it("throws a ClueError naming the clue", () => {
        let err: unknown;
        try {
          compileCase(broken, map);
        } catch (e) {
          err = e;
        }
        expect(err).toBeInstanceOf(ClueError);
        expect((err as Error).message).toContain(`clue ${id} does not compile`);
        expect((err as Error).message).toContain(detail);
      });

      it("is reported by verifyCase without throwing", () => {
        const v = verifyCase(broken, map);
        expect(v.ok).toBe(false);
        expect(v.problems.some((p) => p.includes(`clue ${id} does not compile`))).toBe(true);
      });
    });
});
