import { VOCAB } from "../lib/engine.ts";
import type { Status } from "../lib/engine.ts";

const list = new Intl.ListFormat("en-GB", { style: "long", type: "conjunction" });

export function listNames(names: string[]): string {
  return list.format(names);
}

function statusPhrase(s: Status): string {
  return s === "innocent" ? VOCAB.innocent.one : `a ${VOCAB.guilty.one}`;
}

export function hintLine1(names: string[]): string {
  if (names.length === 1) return `I'd start with ${names[0]}. Don't ask me why. Well, do, in a minute.`;
  if (names.length <= 3) return `Have a squint at what ${listNames(names)} said. Together, mind.`;
  return "Have a squint at everything said so far. Together, mind.";
}

export function hintLine2(names: string[], area: string | null): string {
  if (names.length === 1) {
    return area === null
      ? `${names[0]}'s clue settles somebody. Look hard at what it says.`
      : `Somebody in ${area} is sorted by ${names[0]}'s clue. Which one, though?`;
  }
  return area === null
    ? `Between them, ${listNames(names)} settle somebody. Look hard at what they said.`
    : `Between them, ${listNames(names)} settle somebody in ${area}.`;
}

export function hintLine3(name: string, status: Status, names: string[]): string {
  const head = `${name}'s ${statusPhrase(status)}.`;
  return names.length === 1
    ? `${head} ${names[0]}'s clue leaves no other way.`
    : `${head} Put ${listNames(names)}'s clues together and nothing else fits.`;
}

export function whyNot(name: string, couldBe: Status): string {
  return `${name} could still be ${statusPhrase(couldBe)}.`;
}

export function whyNotClues(name: string, any: boolean): string {
  return any ? `Here's what's been said about ${name}.` : `Nobody's said anything about ${name} yet.`;
}

export const useful = "Oh, that's useful.";

export const shrugLines: string[] = [
  "The clues aren't sure yet. Nor am I.",
  "Nothing says that yet. Try someone the clues have cornered.",
];

const SOLVED = [
  "Sorted. I'll put the kettle on.",
  "Every fiddler accounted for. Lovely work.",
  "New case with the morning tide.",
] as const;

export function solvedLine(caseId: string): string {
  let sum = 0;
  for (let i = 0; i < caseId.length; i++) sum += caseId.charCodeAt(i);
  return SOLVED[sum % SOLVED.length] as string;
}

export function replayLine(name: string, status: Status, names: string[]): string {
  const head = `${name}'s ${statusPhrase(status)}.`;
  return names.length === 1
    ? `${head} ${names[0]}'s clue settles it.`
    : `${head} ${listNames(names)} settle it between them.`;
}
