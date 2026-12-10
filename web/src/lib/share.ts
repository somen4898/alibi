import { UI } from "../copy/ui.ts";
import type { Label } from "./engine.ts";
import { caseNumber, weekdayName } from "./dates.ts";

type HintLevel = 0 | 1 | 2 | 3;

export function rank(r: { hints: number; maxHintLevel: HintLevel; blocked: number }): {
  name: "Paddler" | "Rock Pooler" | "Beachcomber" | "Pier Perfect";
  emoji: "🪣" | "🐚" | "🦀" | "🎡";
} {
  if (r.maxHintLevel === 3) return { name: "Paddler", emoji: "🪣" };
  if (r.hints > 0) return { name: "Rock Pooler", emoji: "🐚" };
  if (r.blocked > 0) return { name: "Beachcomber", emoji: "🦀" };
  return { name: "Pier Perfect", emoji: "🎡" };
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function shareText(s: {
  date: string;
  label: Label;
  seconds: number;
  hints: number;
  blocked: number;
  maxHintLevel: HintLevel;
  streak: number | null;
  catchUp: boolean;
}): string {
  const n = caseNumber(s.date);
  const head = [
    "Whelkwise",
    ...(n === null ? [] : [`Case ${n}`]),
    `${weekdayName(s.date)} (${s.label})`,
    ...(s.catchUp ? [UI.catchUp] : []),
  ].join(" · ");
  const r = rank(s);
  const lines = [
    head,
    `${r.emoji} ${r.name}`,
    `Sorted in ${formatDuration(s.seconds)} · ${s.hints} ${s.hints === 1 ? "hint" : "hints"} · ${s.blocked} not proven yet`,
  ];
  if (s.streak !== null) lines.push(UI.streakLine(s.streak));
  return lines.join("\n");
}

export async function shareOrCopy(
  text: string,
  nav: Pick<Navigator, "share" | "clipboard"> | undefined,
): Promise<"shared" | "copied" | "manual"> {
  if (nav?.share) {
    try {
      await nav.share({ text });
      return "shared";
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "shared";
    }
  }
  if (nav?.clipboard?.writeText) {
    try {
      await nav.clipboard.writeText(text);
      return "copied";
    } catch {
      return "manual";
    }
  }
  return "manual";
}
