import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const FORBIDDEN: [RegExp, string][] = [
  [/from\s*["']node:/, 'from "node:'],
  [/^\s*import\s*["']node:/m, 'import "node:'],
  [/\bimport\s*\(\s*["']node:/, 'import("node:'],
  [/\brequire\s*\(/, "require("],
  [/\bprocess\./, "process."],
];

function offences(root: string): string[] {
  const found: string[] = [];
  for (const name of readdirSync(root, { recursive: true, encoding: "utf8" })) {
    if (!name.endsWith(".ts")) continue;
    const relPath = name.split(sep).join("/");
    const text = readFileSync(join(root, name), "utf8");
    for (const [pattern, label] of FORBIDDEN) {
      if (pattern.test(text)) {
        found.push(`${relPath} uses ${label}: engine/src must run in the browser; move Node-only code to cli/ or bench/`);
      }
    }
  }
  return found;
}

const SRC = fileURLToPath(new URL("../src/", import.meta.url));

describe("browser-safe engine/src", () => {
  it("engine/src uses no Node-only APIs", () => {
    expect(offences(SRC)).toEqual([]);
  });

  it("detects every forbidden form, including in subdirectories", () => {
    const dir = mkdtempSync(join(tmpdir(), "browser-safe-"));
    try {
      mkdirSync(join(dir, "sub"));
      writeFileSync(join(dir, "a.ts"), 'import { readFileSync } from "node:fs";\n');
      writeFileSync(join(dir, "b.ts"), 'import "node:process";\n');
      writeFileSync(join(dir, "sub", "c.ts"), 'const fs = await import("node:fs");\n');
      writeFileSync(join(dir, "d.ts"), 'const x = require("x");\n');
      writeFileSync(join(dir, "e.ts"), "const env = process.env;\n");
      writeFileSync(join(dir, "ok.ts"), 'import { bit } from "./bits.ts";\nconst subprocess = 1;\n');
      writeFileSync(join(dir, "f.js"), 'import "node:fs";\n'); // not .ts: ignored
      expect(offences(dir).sort()).toEqual([
        "a.ts uses from \"node:: engine/src must run in the browser; move Node-only code to cli/ or bench/",
        "b.ts uses import \"node:: engine/src must run in the browser; move Node-only code to cli/ or bench/",
        "d.ts uses require(: engine/src must run in the browser; move Node-only code to cli/ or bench/",
        "e.ts uses process.: engine/src must run in the browser; move Node-only code to cli/ or bench/",
        "sub/c.ts uses import(\"node:: engine/src must run in the browser; move Node-only code to cli/ or bench/",
      ]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
