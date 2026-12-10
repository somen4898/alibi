import { beforeEach, describe, expect, it } from "vitest";
import { createStore, type GameEvent } from "../src/lib/storage.ts";
import type { Result } from "../src/lib/streak.ts";

function result(date: string, seconds = 100): Result {
  return { date, solvedOn: date, mode: "daily", seconds, hints: 0, blocked: 0, maxHintLevel: 0 };
}
function open(i: number): GameEvent {
  return { at: i, caseId: "c", elapsedMs: i, type: "open" };
}
function exported(results: Record<string, Result>, tutorialSeen = false): string {
  return JSON.stringify({
    app: "whelkwise",
    version: 1,
    data: {
      version: 1,
      results,
      settings: { highContrast: true, reduceMotion: true },
      tutorialSeen,
    },
  });
}

beforeEach(() => localStorage.clear());

describe("store", () => {
  it("defaults", () => {
    expect(createStore("whelkwise", localStorage).data()).toEqual({
      version: 1,
      results: {},
      settings: { highContrast: false, reduceMotion: false },
      tutorialSeen: false,
    });
  });
  it("update persists", () => {
    createStore("whelkwise", localStorage).update((d) => ({
      ...d,
      results: { "2026-12-10": result("2026-12-10") },
    }));
    expect(createStore("whelkwise", localStorage).data().results["2026-12-10"]?.seconds).toBe(100);
  });
  it("namespaces are separate", () => {
    const main = createStore("whelkwise", localStorage);
    const dev = createStore("whelkwise-dev", localStorage);
    main.update((d) => ({ ...d, tutorialSeen: true }));
    dev.update((d) => ({ ...d, results: { "2026-12-10": result("2026-12-10") } }));
    dev.saveGame("c", { a: 1 });
    expect(main.data().results).toEqual({});
    expect(dev.data().tutorialSeen).toBe(false);
    dev.reset();
    expect(localStorage.getItem("whelkwise:v1:data")).not.toBeNull();
    expect(createStore("whelkwise", localStorage).data().tutorialSeen).toBe(true);
    expect(localStorage.getItem("whelkwise-dev:v1:data")).toBeNull();
    expect(localStorage.getItem("whelkwise-dev:v1:game:c")).toBeNull();
  });
  it("games round-trip", () => {
    const s = createStore("whelkwise", localStorage);
    s.saveGame("c1", { marks: [1, 2], x: "y" });
    expect(s.loadGame("c1")).toEqual({ marks: [1, 2], x: "y" });
    s.clearGame("c1");
    expect(s.loadGame("c1")).toBeNull();
  });
  it("event log caps at 5000, keeping the newest", () => {
    const s = createStore("whelkwise", localStorage);
    for (let i = 0; i < 5003; i++) s.logEvent(open(i));
    const ev = s.events();
    expect(ev).toHaveLength(5000);
    expect(ev[0]?.at).toBe(3);
    expect(ev[4999]?.at).toBe(5002);
  });
  it("export then import into an empty store restores results", () => {
    const a = createStore("whelkwise", localStorage);
    a.update((d) => ({ ...d, results: { "2026-12-10": result("2026-12-10") }, tutorialSeen: true }));
    const text = a.exportData();
    expect(JSON.parse(text).app).toBe("whelkwise");
    localStorage.clear();
    const b = createStore("whelkwise", localStorage);
    expect(b.importData(text)).toBe(true);
    expect(b.data().results["2026-12-10"]?.seconds).toBe(100);
    expect(b.data().tutorialSeen).toBe(true);
  });
  it("import merges and keeps existing results on clash", () => {
    const s = createStore("whelkwise", localStorage);
    s.update((d) => ({ ...d, results: { "2026-12-10": result("2026-12-10", 100) } }));
    const ok = s.importData(
      exported({ "2026-12-10": result("2026-12-10", 999), "2026-12-09": result("2026-12-09", 50) }, true),
    );
    expect(ok).toBe(true);
    const d = s.data();
    expect(d.results["2026-12-10"]?.seconds).toBe(100);
    expect(d.results["2026-12-09"]?.seconds).toBe(50);
    expect(d.tutorialSeen).toBe(true);
    expect(d.settings).toEqual({ highContrast: false, reduceMotion: false });
  });
  it("import rejects foreign or malformed files", () => {
    const s = createStore("whelkwise", localStorage);
    s.update((d) => ({ ...d, results: { "2026-12-10": result("2026-12-10") } }));
    const before = structuredClone(s.data());
    const bad = [
      "not json",
      "{}",
      JSON.stringify({ app: "other", version: 1, data: before }),
      exported({ "2026-12-11": result("2026-12-10") }),
      exported({ "2026-12-09": { ...result("2026-12-09"), seconds: Number.POSITIVE_INFINITY } }),
      exported({ "2026-12-09": { ...result("2026-12-09"), seconds: null as unknown as number } }),
    ];
    for (const text of bad) {
      expect(s.importData(text)).toBe(false);
      expect(s.data()).toEqual(before);
    }
  });
  it("store survives a throwing backing storage", () => {
    const throwing = {
      getItem() {
        throw new Error("no");
      },
      setItem() {
        throw new Error("no");
      },
      removeItem() {
        throw new Error("no");
      },
    } as unknown as Storage;
    for (const backing of [throwing, null]) {
      const s = createStore("whelkwise", backing);
      expect(s.data().results).toEqual({});
      s.update((d) => ({ ...d, tutorialSeen: true }));
      expect(s.data().tutorialSeen).toBe(true);
      s.saveGame("c", { a: 1 });
      expect(s.loadGame("c")).toEqual({ a: 1 });
      s.logEvent(open(1));
      expect(s.events()).toHaveLength(1);
    }
  });
  it("corrupt data is preserved and defaults returned", () => {
    localStorage.setItem("whelkwise:v1:data", "{oops");
    const s = createStore("whelkwise", localStorage);
    expect(s.data().results).toEqual({});
    expect(s.data().tutorialSeen).toBe(false);
    expect(localStorage.getItem("whelkwise:v1:data.corrupt")).toBe("{oops");
  });

  it("session writes shadow stale backing data when only writes fail", () => {
    const stale = {
      getItem: (k: string) => (k === "whelkwise:v1:game:c" ? '{"old":true}' : null),
      setItem() {
        throw new Error("quota");
      },
      removeItem() {
        throw new Error("quota");
      },
      key: () => null,
      length: 0,
    } as unknown as Storage;
    const s = createStore("whelkwise", stale);
    s.update((d) => ({ ...d, tutorialSeen: true }));
    expect(s.data().tutorialSeen).toBe(true);
    s.saveGame("c", { new: true });
    expect(s.loadGame("c")).toEqual({ new: true });
    s.clearGame("c");
    expect(s.loadGame("c")).toBeNull();
  });
  it("salvages valid results and keeps the first corrupt backup", () => {
    const blob = {
      version: 1,
      results: { "2026-12-09": result("2026-12-09"), "2026-12-10": { date: "x" } },
      settings: { highContrast: true, reduceMotion: false },
      tutorialSeen: true,
    };
    localStorage.setItem("whelkwise:v1:data", JSON.stringify(blob));
    const s = createStore("whelkwise", localStorage);
    const d = s.data();
    expect(Object.keys(d.results)).toEqual(["2026-12-09"]);
    expect(d.settings.highContrast).toBe(true);
    expect(d.tutorialSeen).toBe(true);
    const first = localStorage.getItem("whelkwise:v1:data.corrupt");
    expect(first).toBe(JSON.stringify(blob));
    localStorage.setItem("whelkwise:v1:data", "{oops");
    s.data();
    expect(localStorage.getItem("whelkwise:v1:data.corrupt")).toBe(first);
  });
  it("import returns false when the backing write fails", () => {
    const failing = {
      getItem: () => null,
      setItem() {
        throw new Error("quota");
      },
      removeItem() {},
      key: () => null,
      length: 0,
    } as unknown as Storage;
    const s = createStore("whelkwise", failing);
    expect(s.importData(exported({ "2026-12-09": result("2026-12-09") }))).toBe(false);
    expect(s.data().results).toEqual({});
  });
  it("import succeeds in memory-only mode", () => {
    const s = createStore("whelkwise", null);
    expect(s.importData(exported({ "2026-12-09": result("2026-12-09") }))).toBe(true);
    expect(s.data().results["2026-12-09"]?.seconds).toBe(100);
  });
});
