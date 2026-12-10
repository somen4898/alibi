// @vitest-environment node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { VOCAB, ROLES, compileCase, findBanned, parseMap } from "../src/lib/engine.ts";
import type { CaseFile } from "../src/lib/engine.ts";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const readJson = (p: string): unknown => JSON.parse(readFileSync(p, "utf8"));

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const importsEngineSrc = (file: string): boolean =>
  /(?:from\s+|import\s*\(\s*|import\s+)["'][^"']*engine\/src[^"']*["']/.test(readFileSync(file, "utf8"));

describe("engine boundary", () => {
  it("only lib/engine.ts imports the engine", () => {
    const self = join(webRoot, "test", "engine-boundary.test.ts");
    const allowed = join(webRoot, "src", "lib", "engine.ts");
    const files = ["src", "test", "e2e"]
      .map((d) => join(webRoot, d))
      .filter(existsSync)
      .flatMap(walk)
      .filter((f) => /\.(ts|svelte|js)$/.test(f) && f !== self && f !== allowed);
    const offenders = files.filter(importsEngineSrc).map((f) => relative(webRoot, f));
    expect(
      offenders,
      offenders.map((f) => `${f}: import from "src/lib/engine.ts" instead`).join("\n"),
    ).toEqual([]);
  });

  it("lib/engine.ts re-exports the public entry point only", () => {
    const src = readFileSync(join(webRoot, "src", "lib", "engine.ts"), "utf8");
    const specs = [...src.matchAll(/from\s+["']([^"']+)["']/g)].map((m) => m[1]);
    expect(specs).toEqual(["../../../engine/src/index.ts"]);
  });

  it("the shared interface is present", () => {
    const tiny = readJson(join(webRoot, "test/fixtures/cases/tiny.json")) as CaseFile;
    const tiny3 = readJson(join(webRoot, "test/fixtures/maps/tiny-3.json"));
    const c = compileCase(tiny, parseMap(tiny3 as never));
    expect(c.roster).toHaveLength(3);
    expect(c.start).toEqual({ known: 1, guilty: 0 });
    expect([...c.logic.keys()]).toEqual([0, 1]);
    expect(VOCAB.guilty.label).toBe("Fiddler");
    expect(ROLES).toHaveLength(8);
    expect(typeof findBanned).toBe("function");
  });

  it("content files exist", () => {
    for (const f of ["../engine/maps/tutorial-6.json", "../engine/maps/beach-huts-10.json", "../cases/2026-12-14.json"]) {
      expect(existsSync(join(webRoot, f)), f).toBe(true);
    }
    expect(() => parseMap(readJson(join(webRoot, "../engine/maps/tutorial-6.json")) as never)).not.toThrow();
  });
});
