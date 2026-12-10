import { VOCAB } from "../lib/engine.ts";
import type { Status } from "../lib/engine.ts";

export const UI = {
  notProvenYet: "Not proven yet",
  whyNot: "Why not?",
  sorted: "Sorted!",
  askClem: "Ask Clem",
  catchUp: "Catch-up",
  catchUpLink: "Catch-up: yesterday's case",
  tomorrow: "Tomorrow's case lands at midnight UK time.",
  todayReady: "Today's case is ready",
  honest: VOCAB.innocent.label,
  fiddler: VOCAB.guilty.label,
  howToPlay: "How to play",
  settings: "Settings",
  warmup: "Warm-up",
  newCaseAt: "New case at midnight UK time",
  caseLine: (n: number | null, weekday: string, label: string) =>
    n === null ? `${weekday} · ${label}` : `Case ${n} · ${weekday} · ${label}`,
  countdown: (ms: number) => {
    const mins = Math.max(0, Math.ceil(ms / 60_000));
    return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m to go`;
  },
  loading: "Fetching the case…",
  noHint: "I've nothing to add just now. Have another look at the clues.",
  lookAgain: "Look again",
  saidAbout: (name: string) => `What's been said about ${name}`,
  noCaseCatchUp: "Yesterday's case is still open, if you fancy it.",
  devLatest: (id: string) => `Dev: play ${id}`,
  noCase: "Clem's still setting up today's case.",
  warmupOffer: (label: string) => `Today's case is ${label}. Fancy a warm-up first?`,
  warmupYes: "Warm up with Monday's case",
  warmupNo: "Go to today's case",
  skipTutorial: "Skip to today's case",
  playToday: "Play today's case",
  showMeHow: "Show me how",
  share: "Share",
  copied: "Copied",
  selectToCopy: "Select the text and copy it.",
  step: (i: number, n: number) => `Step ${i} of ${n}`,
  back: "Back",
  next: "Next",
  done: "Done",
  highContrast: "High contrast",
  reduceMotion: "Reduce motion",
  reduceMotionNote: "Also follows your device setting.",
  backup: "Back up my data",
  restore: "Restore from a backup",
  restored: "Restored.",
  notABackup: "That file isn't a Whelkwise backup. Nothing was changed.",
  exportEvents: "Export event log",
  reset: "Reset my data",
  resetConfirm: "This deletes your results, streak and saved games on this device. Delete everything?",
  resetYes: "Yes, delete everything",
  resetNo: "Keep my data",
  streakLine: (n: number) => `🔥 ${n}-day streak`,
  nextHint: "Next hint",
  close: "Close",
  clues: "Clues",
  clemStrip: "Clem",
  clemPointing: "Clem is pointing at this clue",
  about: (names: string[]) => `About: ${names.join(", ")}`,
  showAllClues: (n: number) => `Show all clues (${n})`,
  showFewerClues: "Show fewer clues",
  left: (n: number) => `${n} left to mark`,
  boardLabel: "Map of the people",
  personLabel(name: string, role: string, status: Status | null, highlighted: boolean): string {
    const state = status === null ? "not yet marked" : VOCAB[status].label;
    return `${name}, ${role}, ${state}${highlighted ? ", in the highlighted clue" : ""}`;
  },
} as const;

export const CAPTIONS: Record<"intro" | "firstClue" | "firstMark" | "firstBlocked" | "firstHint" | "done", string> = {
  intro:
    "Fiddlers are the culprits. Everyone else is honest. Everyone here tells the truth, even the fiddlers. Tap a clue to see who it's about.",
  firstClue:
    "Those are the people that clue is about. Neighbours are joined by a line on the map. When a clue settles someone, tap them and choose Honest or Fiddler.",
  firstMark: "Proven, so it sticks, and their clue is yours now. Keep going until everyone's marked.",
  firstBlocked:
    "Not proven yet means the clues don't settle it, and nothing's given away. Tap Why not? to see what's still open.",
  firstHint: "Each tap on Ask Clem gives a little more. Hints show on your share card.",
  done: "That's the lot. Today's case is waiting.",
};
