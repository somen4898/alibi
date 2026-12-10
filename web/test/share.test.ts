import { describe, expect, it, vi } from "vitest";
import { formatDuration, rank, shareOrCopy, shareText } from "../src/lib/share.ts";

describe("rank", () => {
  it.each([
    [{ hints: 2, maxHintLevel: 3, blocked: 0 }, "Paddler", "🪣"],
    [{ hints: 1, maxHintLevel: 2, blocked: 5 }, "Rock Pooler", "🐚"],
    [{ hints: 0, maxHintLevel: 0, blocked: 1 }, "Beachcomber", "🦀"],
    [{ hints: 0, maxHintLevel: 0, blocked: 0 }, "Pier Perfect", "🎡"],
  ] as const)("%j", (r, name, emoji) => {
    expect(rank(r)).toEqual({ name, emoji });
  });
});

describe("formatDuration", () => {
  it.each([
    [7, "0:07"],
    [582, "9:42"],
    [3723, "1:02:03"],
  ])("%i s", (s, out) => expect(formatDuration(s)).toBe(out));
});

const base = {
  date: "2026-12-17",
  label: "Hard",
  seconds: 582,
  hints: 1,
  blocked: 0,
  maxHintLevel: 2,
  streak: 6,
  catchUp: false,
} as const;

describe("shareText", () => {
  it("matches the card exactly", () => {
    expect(shareText(base)).toBe(
      [
        "Whelkwise · Case 4 · Thursday (Hard)",
        "🐚 Rock Pooler",
        "Sorted in 9:42 · 1 hint · 0 not proven yet",
        "🔥 6-day streak",
      ].join("\n"),
    );
  });
  it("pluralises hints", () => {
    expect(shareText({ ...base, hints: 0, maxHintLevel: 0 })).toContain("· 0 hints ·");
    expect(shareText({ ...base, hints: 2 })).toContain("· 2 hints ·");
  });
  it("omits the streak line when null", () => {
    expect(shareText({ ...base, streak: null }).split("\n")).toHaveLength(3);
  });
  it("marks a catch-up", () => {
    expect(shareText({ ...base, catchUp: true }).split("\n")[0]).toMatch(/ · Catch-up$/);
  });
  it("has no case number before launch", () => {
    expect(shareText({ ...base, date: "2026-12-11" }).split("\n")[0]).toBe("Whelkwise · Friday (Hard)");
  });
  it("has no url", () => {
    expect(shareText(base)).not.toContain("http");
  });
});

describe("shareOrCopy", () => {
  it("shares when it can", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    expect(await shareOrCopy("x", { share } as never)).toBe("shared");
    expect(share).toHaveBeenCalledWith({ text: "x" });
  });
  it("copies when share is absent", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    expect(await shareOrCopy("x", { clipboard: { writeText } } as never)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith("x");
  });
  it("falls back to manual", async () => {
    expect(await shareOrCopy("x", {} as never)).toBe("manual");
    expect(await shareOrCopy("x", undefined)).toBe("manual");
  });
  it("treats a cancelled share as shared", async () => {
    const share = vi.fn().mockRejectedValue(new DOMException("no", "AbortError"));
    const writeText = vi.fn();
    expect(await shareOrCopy("x", { share, clipboard: { writeText } } as never)).toBe("shared");
    expect(writeText).not.toHaveBeenCalled();
  });
  it("is manual when the clipboard rejects", async () => {
    const writeText = vi.fn().mockRejectedValue(new Error("denied"));
    expect(await shareOrCopy("x", { clipboard: { writeText } } as never)).toBe("manual");
  });
});
