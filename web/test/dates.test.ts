import { describe, expect, it } from "vitest";
import {
  LAUNCH_DATE,
  addDays,
  caseNumber,
  isIsoDate,
  monthOf,
  namespaceFor,
  nextUkMidnight,
  resolveToday,
  ukDate,
  weekdayName,
} from "../src/lib/dates.ts";

const d = (s: string) => new Date(s);

describe("ukDate", () => {
  it.each([
    ["2027-03-27T23:30:00Z", "2027-03-27"],
    ["2027-03-28T23:30:00Z", "2027-03-29"],
    ["2027-10-30T23:30:00Z", "2027-10-31"],
    ["2027-10-31T23:30:00Z", "2027-10-31"],
    ["2026-12-31T23:59:00Z", "2026-12-31"],
  ])("%s -> %s", (iso, want) => {
    expect(ukDate(d(iso))).toBe(want);
  });
});

describe("addDays", () => {
  it("crosses year and month boundaries", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
  });
  it("is unaffected by BST", () => {
    expect(addDays("2027-03-27", 1)).toBe("2027-03-28");
    expect(addDays("2027-03-28", 1)).toBe("2027-03-29");
    expect(addDays("2027-03-29", -2)).toBe("2027-03-27");
  });
});

describe("weekdayName / monthOf / caseNumber", () => {
  it("names weekdays", () => {
    expect(weekdayName("2026-12-14")).toBe("Monday");
    expect(weekdayName("2026-12-17")).toBe("Thursday");
  });
  it("monthOf", () => {
    expect(monthOf("2026-12-14")).toBe("2026-12");
  });
  it("numbers cases from launch", () => {
    expect(LAUNCH_DATE).toBe("2026-12-14");
    expect(caseNumber("2026-12-14")).toBe(1);
    expect(caseNumber("2026-12-17")).toBe(4);
    expect(caseNumber("2026-12-13")).toBeNull();
  });
});

describe("nextUkMidnight", () => {
  it.each([
    ["2027-03-27T12:00:00Z", "2027-03-28T00:00:00Z"],
    ["2027-03-28T12:00:00Z", "2027-03-28T23:00:00Z"],
    ["2027-10-30T12:00:00Z", "2027-10-30T23:00:00Z"],
    ["2027-10-31T12:00:00Z", "2027-11-01T00:00:00Z"],
  ])("%s -> %s", (iso, want) => {
    expect(nextUkMidnight(d(iso)).toISOString()).toBe(d(want).toISOString());
  });
});

describe("resolveToday", () => {
  const now = d("2026-12-12T10:00:00Z");
  it("honours the override in dev", () => {
    expect(resolveToday({ now, search: "?date=2026-12-16", dev: true })).toEqual({
      today: "2026-12-16",
      override: true,
    });
  });
  it("ignores the override outside dev", () => {
    expect(resolveToday({ now, search: "?date=2026-12-16", dev: false })).toEqual({
      today: "2026-12-12",
      override: false,
    });
  });
  it.each(["?date=2026-13-01", "?date=junk"])("ignores invalid %s", (search) => {
    expect(resolveToday({ now, search, dev: true })).toEqual({
      today: "2026-12-12",
      override: false,
    });
  });
});

describe("namespaceFor / isIsoDate", () => {
  it("namespaces", () => {
    expect(namespaceFor(true)).toBe("whelkwise-dev");
    expect(namespaceFor(false)).toBe("whelkwise");
  });
  it("validates real dates", () => {
    expect(isIsoDate("2027-02-30")).toBe(false);
    expect(isIsoDate("2027-02-28")).toBe(true);
    expect(isIsoDate("junk")).toBe(false);
  });
});
