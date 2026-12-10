import type { Clue, Roster, Status } from "./clue.ts";
import type { MapDef } from "./map.ts";
import type { Rng } from "./rng.ts";
import { ROLES, VOCAB } from "./whelk-bay.ts";

export const TEMPLATES = {
  countInGroup: ["There {is} {n} {who} among {group}.", "Among {group}, I make it {n} {who}.", "{n} {who} in {group}. I counted twice."],
  countNeighbours: ["Among {whose} neighbours there {is} {n} {who}.", "Count {whose} neighbours and you'll find {n} {who}.", "{whose} neighbours? {n} {who}, I'd swear to it."],
  memberOfCount: {
    one: ["{person} is the only {who} among {group}.", "There's just the one {who} among {group}, and it's {person}.", "Among {group}, {person} is the only {who}."],
    many: ["{person} is one of {n} {who} among {group}.", "Counting {person}, who's {adj}, there are {n} {who} among {group}.", "Among {group} there are {n} {who}, and {person} is one of them."],
  },
  memberOfCountSelf: {
    one: ["I'm the only {who} among {group}.", "There's just the one {who} among {group}, and it's me.", "Among {group}, I'm the only {who}."],
    many: ["I'm one of {n} {who} among {group}.", "Counting me, and I'm {adj}, there are {n} {who} among {group}.", "Among {group} there are {n} {who}, and I'm one of them."],
  },
  compareGroups: {
    more: ["{group} have more {whoPl} than {other}.", "There are more {whoPl} among {group} than among {other}.", "Fewer {whoPl} among {other} than among {group}."],
    fewer: ["{group} have fewer {whoPl} than {other}.", "There are fewer {whoPl} among {group} than among {other}.", "More {whoPl} among {other} than among {group}."],
    same: ["{group} and {other} have the same number of {whoPl}.", "Count the {whoPl} in {group}, then in {other}: it's a tie.", "Just as many {whoPl} among {group} as among {other}."],
  },
  parity: ["There's an {parity} number of {whoPl} among {group}.", "Count the {whoPl} among {group}: it comes out {parity}.", "Among {group}, the number of {whoPl} is {parity}, not {notParity}."],
  between: ["Along {line}, there {is} {n} {who} between {person} and {other}, not counting those two.", "Walk {line} and you'll pass {n} {who} between {person} and {other}. Don't count either of them.", "Between {person} and {other}, along {line}, I count {n} {who}, leaving those two out."],
  betweenSelf: ["Along {line}, there {is} {n} {who} between me and {other}, not counting the two of us.", "Walk {line} and you'll pass {n} {who} between me and {other}. Don't count either of us.", "Between me and {other}, along {line}, I count {n} {who}, leaving the two of us out."],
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

function groupName(map: MapDef, roster: Roster, id: string, speaker: number | undefined): string {
  if (id.startsWith("role:")) {
    const role = id.slice("role:".length);
    return `the ${ROLES.find((r) => r.id === role)?.many ?? pluralise(role)}`;
  }
  if (id.startsWith("neighbours:")) {
    const i = Number(id.slice("neighbours:".length));
    return i === speaker ? "my neighbours" : `${personName(roster, i)}'s neighbours`;
  }
  return map.groupLabels[id] ?? id;
}

const whose = (roster: Roster, person: number, speaker: number | undefined): string =>
  person === speaker ? "my" : `${personName(roster, person)}'s`;

/** Capitalises the first letter of the text and of every sentence that follows "?", "." or "!". */
const fill = (template: string, values: Record<string, string>): string => {
  const text = template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = values[key];
    if (v === undefined) throw new Error(`template placeholder {${key}} has no value`);
    return v;
  });
  return text.replace(/(^|[.?!] )([a-z])/g, (_, lead: string, c: string) => lead + c.toUpperCase());
};

const counted = (status: Status, n: number): Record<string, string> => ({
  n: numberWord(n),
  who: status === "guilty"
    ? n === 1 ? VOCAB.guilty.one : VOCAB.guilty.many
    : n === 1 ? `${VOCAB.innocent.one} person` : `${VOCAB.innocent.many} people`,
  whoPl: status === "guilty" ? VOCAB.guilty.many : `${VOCAB.innocent.many} people`,
  is: n === 1 ? "is" : "are",
  adj: status === "guilty" ? `a ${VOCAB.guilty.one}` : VOCAB.innocent.one,
});

export function renderClue(clue: Clue, map: MapDef, roster: Roster, rng: Rng, speaker?: number): string {
  const group = (id: string): string => groupName(map, roster, id, speaker);
  switch (clue.kind) {
    case "flavour":
      return clue.text;
    case "countInGroup":
      return fill(rng.pick(TEMPLATES.countInGroup), { ...counted(clue.status, clue.n), group: group(clue.group) });
    case "countNeighbours":
      return fill(rng.pick(TEMPLATES.countNeighbours), {
        ...counted(clue.status, clue.n),
        whose: whose(roster, clue.person, speaker),
      });
    case "memberOfCount": {
      const templates = clue.person === speaker ? TEMPLATES.memberOfCountSelf : TEMPLATES.memberOfCount;
      return fill(rng.pick(clue.n === 1 ? templates.one : templates.many), {
        ...counted(clue.status, clue.n),
        person: personName(roster, clue.person),
        group: group(clue.group),
      });
    }
    case "compareGroups":
      return fill(rng.pick(TEMPLATES.compareGroups[clue.relation]), {
        ...counted(clue.status, 2),
        group: group(clue.a),
        other: group(clue.b),
      });
    case "parity":
      return fill(rng.pick(TEMPLATES.parity), {
        ...counted(clue.status, 2),
        group: group(clue.group),
        parity: clue.parity,
        notParity: clue.parity === "odd" ? "even" : "odd",
      });
    case "between": {
      const line = map.lineLabels[clue.line] ?? clue.line;
      const values = { ...counted(clue.status, clue.n), line };
      if (clue.from === speaker || clue.to === speaker)
        return fill(rng.pick(TEMPLATES.betweenSelf), {
          ...values,
          other: personName(roster, clue.from === speaker ? clue.to : clue.from),
        });
      return fill(rng.pick(TEMPLATES.between), {
        ...values,
        person: personName(roster, clue.from),
        other: personName(roster, clue.to),
      });
    }
  }
}
