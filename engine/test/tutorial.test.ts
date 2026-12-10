import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileCase, fromJSON, verifyCase } from "../src/case.ts";
import type { Clue } from "../src/clue.ts";
import { parseMap } from "../src/map.ts";
import { seeded } from "../src/rng.ts";
import { renderClue } from "../src/text.ts";
import { FLAVOUR } from "../src/whelk-bay.ts";

const map = parseMap(JSON.parse(readFileSync(new URL("../maps/tutorial-6.json", import.meta.url), "utf8")));
const c = fromJSON(readFileSync(new URL("../../cases/tutorial.json", import.meta.url), "utf8"));

describe("tutorial case", () => {
  it("verifies as Easy with its stored metrics", () => {
    expect(c.map).toBe("tutorial-6");
    const v = verifyCase(c, map);
    expect(v.problems).toEqual([]);
    expect(v.ok).toBe(true);
    expect(v.label).toBe("Easy");
    expect(v.metrics).toEqual(c.difficulty.metrics);
  });

  it("has six people and starts from position 0", () => {
    expect(c.people).toHaveLength(6);
    expect(c.start).toEqual([0]);
  });

  it("keeps every logic clue's text in sync with the templates", () => {
    const { roster } = compileCase(c, map);
    for (const [id, { text, scope, ...clue }] of Object.entries(c.clues)) {
      void scope;
      if (clue.kind === "flavour") continue;
      const texts = new Set<string>();
      for (let s = 0; s < 50; s++)
        texts.add(renderClue(clue as Clue, map, roster, seeded(`seed-${s}`), Number(id)));
      expect(texts, `clue ${id}: ${text}`).toContain(text);
    }
  });

  it("uses only known flavour lines", () => {
    for (const [id, clue] of Object.entries(c.clues))
      if (clue.kind === "flavour") expect(FLAVOUR, `clue ${id}`).toContain(clue.text);
  });
});
