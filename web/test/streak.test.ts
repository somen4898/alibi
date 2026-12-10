import { describe, expect, it } from "vitest";
import { streak, warmupDate, withResult, type Result } from "../src/lib/streak.ts";

function daily(date: string, solvedOn = date): Result {
  return { date, solvedOn, mode: "daily", seconds: 100, hints: 0, blocked: 0, maxHintLevel: 0 };
}
function book(...dates: string[]): Record<string, Result> {
  return Object.fromEntries(dates.map((d) => [d, daily(d)]));
}

describe("streak", () => {
  it("is zero with no results", () => {
    expect(streak({}, "2026-12-10")).toEqual({ count: 0, forgiven: [] });
  });
  it("counts only today", () => {
    expect(streak(book("2026-12-10"), "2026-12-10").count).toBe(1);
  });
  it("starts at yesterday when today is unsolved", () => {
    expect(streak(book("2026-12-09"), "2026-12-10").count).toBe(1);
  });
  it("counts consecutive dates", () => {
    expect(streak(book("2026-12-10", "2026-12-11", "2026-12-12"), "2026-12-12").count).toBe(3);
  });
  it("forgives one gap without counting it", () => {
    expect(streak(book("2026-12-07", "2026-12-09", "2026-12-10"), "2026-12-10")).toEqual({
      count: 3,
      forgiven: ["2026-12-08"],
    });
  });
  it("forgives yesterday when today is unsolved", () => {
    expect(streak(book("2026-12-07", "2026-12-08"), "2026-12-10")).toEqual({
      count: 2,
      forgiven: ["2026-12-09"],
    });
  });
  it("forgives across a year boundary", () => {
    expect(streak(book("2026-12-30", "2027-01-01"), "2027-01-01")).toEqual({
      count: 2,
      forgiven: ["2026-12-31"],
    });
  });
  it("a second gap in the same month breaks it", () => {
    expect(streak(book("2026-12-03", "2026-12-05", "2026-12-07"), "2026-12-07")).toEqual({
      count: 2,
      forgiven: ["2026-12-06"],
    });
  });
  it("forgives once per calendar month across a boundary", () => {
    expect(streak(book("2026-11-29", "2026-12-01", "2026-12-03"), "2026-12-03")).toEqual({
      count: 3,
      forgiven: ["2026-12-02", "2026-11-30"],
    });
  });
  it("two missing days in a row break it", () => {
    expect(streak(book("2026-12-01", "2026-12-04"), "2026-12-04").count).toBe(1);
  });
  it("counts a catch-up result by its date", () => {
    const results = { "2026-12-09": daily("2026-12-09", "2026-12-10"), ...book("2026-12-10") };
    expect(streak(results, "2026-12-10").count).toBe(2);
  });
  it("ignores warm-up results", () => {
    const results: Record<string, Result> = {
      "2026-12-09": { ...daily("2026-12-09"), mode: "warmup" },
    };
    expect(streak(results, "2026-12-10").count).toBe(0);
  });
});

describe("warmupDate", () => {
  it("offers the most recent Monday on a Hard day", () => {
    expect(warmupDate("2026-12-17", "Hard", {})).toBe("2026-12-14");
  });
  it("offers nothing on an easier day", () => {
    expect(warmupDate("2026-12-17", "Medium", {})).toBeNull();
  });
  it("offers nothing once any result exists", () => {
    expect(warmupDate("2026-12-17", "Hard", book("2026-12-16"))).toBeNull();
  });
  it("is strictly before today", () => {
    expect(warmupDate("2026-12-14", "Hard", {})).toBe("2026-12-07");
  });
  it("is the Monday before a Tuesday-dated Hard day", () => {
    expect(warmupDate("2026-12-15", "Hard", {})).toBe("2026-12-14");
  });
});

describe("withResult", () => {
  const daily: Result = { date: "2026-12-14", solvedOn: "2026-12-14", mode: "daily", seconds: 90, hints: 0, blocked: 0, maxHintLevel: 0 };
  it("adds a result for a date with none", () => {
    expect(withResult({}, daily)).toEqual({ "2026-12-14": daily });
  });
  it("never replaces an existing result: a warm-up replay leaves the daily one alone", () => {
    const warm: Result = { ...daily, solvedOn: "2026-12-17", mode: "warmup", seconds: 30 };
    const results = { "2026-12-14": daily };
    expect(withResult(results, warm)).toEqual({ "2026-12-14": daily });
  });
});
