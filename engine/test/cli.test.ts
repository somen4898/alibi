import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const run = (...args: string[]) => {
  const r = spawnSync("node", ["cli/alibi.ts", ...args], { cwd: import.meta.dirname + "/..", encoding: "utf8" });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

describe("check-map", () => {
  it("accepts a valid map", () => {
    const r = run("check-map", "maps/round-table-10.json");
    expect(r.code).toBe(0);
    expect(r.out.trim()).toBe("ok");
  });

  it("reports problems for a bad map", () => {
    const r = run("check-map", "test/fixtures/maps/disconnected.json");
    expect(r.code).toBe(1);
    expect(r.out).toContain("disconnected");
  });
});

describe("generate and check", () => {
  const out = mkdtempSync(join(tmpdir(), "alibi-cli-"));
  const gen = run("generate", "--from", "2026-12-14", "--days", "2", "--map", "maps/round-table-10.json", "--out", out);

  it("writes one file per day and prints date, label, attempts", () => {
    expect(gen.code).toBe(0);
    expect(readdirSync(out).sort()).toEqual(["2026-12-14.json", "2026-12-15.json"]);
    const lines = gen.out.trim().split("\n");
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatch(/^2026-12-14\s+Easy\s+\d+$/);
    expect(lines[1]).toMatch(/^2026-12-15\s+Medium\s+\d+$/);
  });

  it("check accepts each generated file", () => {
    for (const f of readdirSync(out)) {
      const r = run("check", join(out, f), "--maps", "maps");
      expect(r.code).toBe(0);
    }
  });

  it("check prints label and metrics", () => {
    const r = run("check", join(out, "2026-12-14.json"), "--maps", "maps");
    expect(r.out).toContain("Easy");
    expect(r.out).toContain("maxLevel");
  });

  it("check rejects a tampered file", () => {
    const file = join(out, "2026-12-14.json");
    const c = JSON.parse(readFileSync(file, "utf8"));
    c.answer = c.answer ^ 1;
    const bad = join(out, "tampered.json");
    writeFileSync(bad, JSON.stringify(c));
    const r = run("check", bad, "--maps", "maps");
    expect(r.code).toBe(1);
    expect(r.out.trim().length).toBeGreaterThan(0);
  });

  it("check fails clearly on an unknown map id", () => {
    const file = join(out, "2026-12-14.json");
    const c = JSON.parse(readFileSync(file, "utf8"));
    c.map = "nope";
    const bad = join(out, "unknown-map.json");
    writeFileSync(bad, JSON.stringify(c));
    const r = run("check", bad, "--maps", "maps");
    expect(r.code).toBe(1);
    expect(r.out + r.err).toContain("nope");
  });
});

describe("generate --maps", () => {
  it("picks each date's map from the weekday schedule", () => {
    const out = mkdtempSync(join(tmpdir(), "alibi-cli-"));
    const r = run("generate", "--from", "2026-12-14", "--days", "2", "--maps", "maps", "--out", out);
    expect(r.code).toBe(0);
    const map = (f: string) => JSON.parse(readFileSync(join(out, f), "utf8")).map;
    expect(map("2026-12-14.json")).toBe("beach-huts-10");
    expect(map("2026-12-15.json")).toBe("crazy-golf-12");
  });

  it("needs exactly one of --map and --maps", () => {
    const base = ["generate", "--from", "2026-12-14", "--days", "1", "--out", "/tmp/alibi-unused"];
    expect(run(...base, "--map", "maps/round-table-10.json", "--maps", "maps").code).toBe(2);
    expect(run(...base).code).toBe(2);
  });

  it("fails clearly when a scheduled map is missing from the directory", () => {
    const out = mkdtempSync(join(tmpdir(), "alibi-cli-"));
    const r = run("generate", "--from", "2026-12-14", "--days", "1", "--maps", "test/fixtures/maps", "--out", out);
    expect(r.code).toBe(1);
    expect(r.out).toContain('unknown map "beach-huts-10"');
  });
});

describe("usage errors", () => {
  it("unknown command exits 2 with usage on stderr", () => {
    const r = run("frobnicate");
    expect(r.code).toBe(2);
    expect(r.err).toContain("Usage");
  });

  it("missing required flag exits 2", () => {
    expect(run("check", "x.json").code).toBe(2);
    expect(run("generate", "--from", "2026-12-14").code).toBe(2);
    expect(run("check-map").code).toBe(2);
  });
});

describe("accept-map", () => {
  it("accepts a map that reaches every weekday target", () => {
    const r = run("accept-map", "maps/beach-huts-10.json", "--weekday", "Mon");
    const lines = r.out.trim().split("\n");
    expect(r.code).toBe(0);
    expect(lines).toHaveLength(9);
    expect(lines[0]).toMatch(/^2026-12-14 Easy \d+ \d+ms$/);
    expect(lines[8]).toMatch(/^accepted [78]\/8, slowest \d+ms$/);
  }, 300_000);

  it("rejects a map too small for the target", () => {
    const r = run("accept-map", "maps/tutorial-6.json", "--weekday", "Sun");
    const lines = r.out.trim().split("\n");
    expect(r.code).toBe(1);
    expect(lines.at(-1)).toMatch(/^rejected \d\/8/);
    expect(lines.some((l) => l.includes("FAIL"))).toBe(true);
  }, 300_000);

  it("--max-ms rejects successes slower than the limit", () => {
    const r = run("accept-map", "maps/beach-huts-10.json", "--weekday", "Mon", "--max-ms", "1");
    expect(r.code).toBe(1);
    expect(r.out.trim().split("\n").at(-1)).toMatch(/^rejected 8\/8, slowest \d+ms$/);
  }, 300_000);

  it("bad --max-ms exits 2", () => {
    for (const v of ["abc", "0", "-5"])
      expect(run("accept-map", "maps/beach-huts-10.json", "--weekday", "Mon", "--max-ms", v).code).toBe(2);
  });

  it("bad weekday exits 2", () => {
    expect(run("accept-map", "maps/beach-huts-10.json", "--weekday", "Funday").code).toBe(2);
    expect(run("accept-map", "maps/beach-huts-10.json").code).toBe(2);
  });
});
