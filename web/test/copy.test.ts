import { describe, expect, it } from "vitest";
import { BANNED_EVERYWHERE, findBanned } from "../src/lib/engine.ts";
import * as clem from "../src/copy/clem.ts";
import { CAPTIONS, UI } from "../src/copy/ui.ts";

const NAME_SETS = [["Pearl"], ["Pearl", "Raj"], ["Pearl", "Raj", "Ivy", "Gus"]];
const AREAS = ["the back-row huts", null];
const STATUSES = ["innocent", "guilty"] as const;

function corpus(): string[] {
  const out: string[] = [];
  for (const v of Object.values(UI)) if (typeof v === "string") out.push(v);
  out.push(UI.personLabel("Mabel", "ice cream seller", null, true));
  for (const s of STATUSES) out.push(UI.personLabel("Mabel", "ice cream seller", s, false));
  out.push(UI.left(7), UI.warmupOffer("Hard"), UI.step(1, 3), UI.streakLine(4));
  out.push(...Object.values(CAPTIONS));
  out.push(clem.useful, ...clem.shrugLines, clem.solvedLine("case-1"));
  for (const names of NAME_SETS) {
    out.push(clem.hintLine1(names), clem.listNames(names));
    for (const a of AREAS) out.push(clem.hintLine2(names, a));
    for (const s of STATUSES) out.push(clem.hintLine3("Gus", s, names), clem.replayLine("Gus", s, names));
  }
  for (const s of STATUSES) out.push(clem.whyNot("Gus", s));
  out.push(clem.whyNotClues("Gus", true), clem.whyNotClues("Gus", false));
  out.push(UI.saidAbout("Gus"));
  return out;
}

describe("copy", () => {
  it("no banned word in any copy", () => {
    for (const text of corpus()) {
      expect(findBanned(text, BANNED_EVERYWHERE), `banned word in: ${text}`).toEqual([]);
    }
  });

  it("copy never says innocent or guilty", () => {
    for (const text of corpus()) expect(text, text).not.toMatch(/\b(innocent|guilty)\b/i);
  });

  it("hint lines match the exact copy", () => {
    expect(clem.hintLine1(["Kofi"])).toBe("I'd start with Kofi. Don't ask me why. Well, do, in a minute.");
    expect(clem.hintLine1(["Pearl", "Raj"])).toBe("Have a squint at what Pearl and Raj said. Together, mind.");
    expect(clem.hintLine1(["Pearl", "Raj", "Ivy"])).toBe(
      "Have a squint at what Pearl, Raj and Ivy said. Together, mind.",
    );
    expect(clem.hintLine1(["a", "b", "c", "d"])).toBe("Have a squint at everything said so far. Together, mind.");
    expect(clem.hintLine2(["Pearl", "Raj"], "the back-row huts")).toBe(
      "Between them, Pearl and Raj settle somebody in the back-row huts.",
    );
    expect(clem.hintLine2(["Kofi"], "the shady side")).toBe(
      "Somebody in the shady side is sorted by Kofi's clue. Which one, though?",
    );
    expect(clem.hintLine2(["Pearl", "Raj"], null)).toBe(
      "Between them, Pearl and Raj settle somebody. Look hard at what they said.",
    );
    expect(clem.hintLine2(["Kofi"], null)).toBe("Kofi's clue settles somebody. Look hard at what it says.");
    expect(clem.hintLine3("Gus", "guilty", ["Pearl", "Raj"])).toBe(
      "Gus's a fiddler. Put Pearl and Raj's clues together and nothing else fits.",
    );
    expect(clem.hintLine3("Ivy", "innocent", ["Pearl"])).toBe("Ivy's honest. Pearl's clue leaves no other way.");
  });

  it("other Clem lines match", () => {
    expect(clem.whyNot("Gus", "guilty")).toBe("Gus could still be a fiddler.");
    expect(clem.whyNot("Gus", "innocent")).toBe("Gus could still be honest.");
    expect(clem.whyNotClues("Gus", true)).toBe("Here's what's been said about Gus.");
    expect(clem.whyNotClues("Gus", false)).toBe("Nobody's said anything about Gus yet.");
    expect(clem.replayLine("Gus", "guilty", ["Pearl", "Raj"])).toBe(
      "Gus's a fiddler. Pearl and Raj settle it between them.",
    );
    expect(clem.replayLine("Gus", "innocent", ["Pearl"])).toBe("Gus's honest. Pearl's clue settles it.");
    expect(clem.useful).toBe("Oh, that's useful.");
    expect(clem.solvedLine("ab")).toBe(clem.solvedLine("ab"));
  });

  it("person labels", () => {
    expect(UI.personLabel("Mabel", "ice cream seller", null, false)).toBe("Mabel, ice cream seller, not yet marked");
    expect(UI.personLabel("Mabel", "ice cream seller", "innocent", false)).toBe("Mabel, ice cream seller, Honest");
    expect(UI.personLabel("Mabel", "ice cream seller", "guilty", true)).toBe(
      "Mabel, ice cream seller, Fiddler, in the highlighted clue",
    );
    expect(UI.left(7)).toBe("7 left to mark");
    expect(UI.streakLine(6)).toBe("🔥 6-day streak");
  });
});
