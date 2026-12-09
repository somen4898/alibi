import type { Clue, Roster, Status } from "./clue.ts";
import type { MapDef } from "./map.ts";
import type { Rng } from "./rng.ts";

export const TEMPLATES = {
  countInGroup: [
    "There {is} {n} {status} among {group}.",
    "Go through {group} and you will find {n} {status}.",
    "{n} {status} {is} to be found in {group}.",
    "Somebody has counted {group}: {n} {status}.",
  ],
  countNeighbours: [
    "{person} has {n} {status} among their neighbours.",
    "Look at {person}'s neighbours: {n} {status} {is} there.",
    "Among the neighbours of {person}, {n} {status} {is} to be found.",
    "{person}'s neighbours contain {n} {status}.",
  ],
  memberOfCount: [
    "{person} is {adj}, and across {group} there {is} {n} {status} in total, counting {person}.",
    "{person} belongs to {group} and is {adj}; in all, {n} {status} {is} in that group, {person} included.",
    "{person} is {adj}. Look at {group}, which {person} is part of, and you will find {n} {status}, counting {person}.",
  ],
  compareGroups: {
    more: [
      "There are more {people} among {group} than among {other}.",
      "Among {other} you will find fewer {people} than among {group}.",
      "Count the {people} in {group} and in {other}; the count is higher in {group}.",
    ],
    fewer: [
      "There are fewer {people} among {group} than among {other}.",
      "Among {other} you will find more {people} than among {group}.",
      "Count the {people} in {group} and in {other}; the count is lower in {group}.",
    ],
    same: [
      "{group} and {other} hold the same number of {people}.",
      "There are just as many {people} among {group} as among {other}.",
      "Count the {people} in {group} and in {other}; the two counts match.",
    ],
  },
  parity: [
    "The number of {people} among {group} is {parity}.",
    "There is an {parity} number of {people} among {group}.",
    "Count the {people} in {group} and the total is {parity}, not {notParity}.",
  ],
  between: [
    "Between {person} and {other} along {group}, not counting either of them, there {is} {n} {status}.",
    "Looking along {group}, {n} {status} {is} in between {person} and {other}, leaving those two out.",
    "Along {group}, {person} and {other} have {n} {status} between them, not counting the two of them.",
  ],
} as const;

const NUMBER_WORDS = [
  "no", "exactly one", "exactly two", "exactly three", "exactly four", "exactly five", "exactly six",
  "exactly seven", "exactly eight", "exactly nine", "exactly ten", "exactly eleven", "exactly twelve",
  "exactly thirteen", "exactly fourteen", "exactly fifteen", "exactly sixteen", "exactly seventeen",
  "exactly eighteen", "exactly nineteen", "exactly twenty",
];

const numberWord = (n: number): string => NUMBER_WORDS[n] ?? `exactly ${n}`;

const personName = (roster: Roster, i: number): string => roster[i]?.name ?? `position ${i}`;

const pluralise = (word: string): string =>
  /(s|x|z|ch|sh)$/.test(word) ? `${word}es` : /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : `${word}s`;

function groupName(roster: Roster, id: string): string {
  if (id.startsWith("role:")) return `the ${pluralise(id.slice("role:".length))}`;
  if (id.startsWith("neighbours:")) return `${personName(roster, Number(id.slice("neighbours:".length)))}'s neighbours`;
  return id;
}

const fill = (template: string, values: Record<string, string>): string => {
  const text = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = values[key];
    if (v === undefined) throw new Error(`template placeholder {${key}} has no value`);
    return v;
  });
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const counted = (status: Status, n: number): Record<string, string> => ({
  n: numberWord(n),
  status: `${status} ${n === 1 ? "person" : "people"}`,
  is: n === 1 ? "is" : "are",
  adj: status,
  people: `${status} people`,
});

export function renderClue(clue: Clue, map: MapDef, roster: Roster, rng: Rng): string {
  void map;
  switch (clue.kind) {
    case "flavour":
      return clue.text;
    case "countInGroup":
      return fill(rng.pick(TEMPLATES.countInGroup), {
        ...counted(clue.status, clue.n),
        group: groupName(roster, clue.group),
      });
    case "countNeighbours":
      return fill(rng.pick(TEMPLATES.countNeighbours), {
        ...counted(clue.status, clue.n),
        person: personName(roster, clue.person),
      });
    case "memberOfCount":
      return fill(rng.pick(TEMPLATES.memberOfCount), {
        ...counted(clue.status, clue.n),
        person: personName(roster, clue.person),
        group: groupName(roster, clue.group),
      });
    case "compareGroups":
      return fill(rng.pick(TEMPLATES.compareGroups[clue.relation]), {
        ...counted(clue.status, 2),
        group: groupName(roster, clue.a),
        other: groupName(roster, clue.b),
      });
    case "parity":
      return fill(rng.pick(TEMPLATES.parity), {
        ...counted(clue.status, 2),
        group: groupName(roster, clue.group),
        parity: clue.parity,
        notParity: clue.parity === "odd" ? "even" : "odd",
      });
    case "between":
      return fill(rng.pick(TEMPLATES.between), {
        ...counted(clue.status, clue.n),
        group: clue.line,
        person: personName(roster, clue.from),
        other: personName(roster, clue.to),
      });
  }
}
