import { bit, maskOf, popcount } from "./bits.ts";
import type { MapDef } from "./map.ts";

export type Status = "innocent" | "guilty";
export type Roster = { name: string; role: string }[];

export type Clue =
  | { kind: "countInGroup"; group: string; status: Status; n: number }
  | { kind: "countNeighbours"; person: number; status: Status; n: number }
  | { kind: "memberOfCount"; person: number; group: string; status: Status; n: number }
  | { kind: "compareGroups"; a: string; b: string; status: Status; relation: "more" | "fewer" | "same" }
  | { kind: "parity"; group: string; status: Status; parity: "odd" | "even" }
  | { kind: "between"; line: string; from: number; to: number; status: Status; n: number }
  | { kind: "flavour"; text: string };

export type Compiled = { scope: number; test: (a: number) => boolean };

export class ClueError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ClueError";
  }
}

const checkPerson = (map: MapDef, person: number): void => {
  if (!Number.isInteger(person) || person < 0 || person >= map.size)
    throw new ClueError(`unknown person ${person} (map has ${map.size} positions)`);
};

export function resolveGroup(map: MapDef, roster: Roster, id: string): number {
  if (id.startsWith("role:")) {
    const role = id.slice("role:".length);
    const members: number[] = [];
    roster.forEach((r, i) => {
      if (r.role === role) members.push(i);
    });
    if (members.length === 0) throw new ClueError(`unknown group "${id}": no one has role "${role}"`);
    return maskOf(members);
  }
  if (id.startsWith("neighbours:")) {
    const rest = id.slice("neighbours:".length);
    if (!/^\d+$/.test(rest) || Number(rest) >= map.size) throw new ClueError(`unknown group "${id}"`);
    return map.neighbourMask[Number(rest)]!;
  }
  const mask = Object.hasOwn(map.groups, id) ? map.groups[id] : undefined;
  if (mask === undefined) throw new ClueError(`unknown group "${id}"`);
  return mask;
}

const counter = (status: Status) => (mask: number) => (a: number): number =>
  popcount(status === "guilty" ? a & mask : ~a & mask);

export function compileClue(clue: Clue, map: MapDef, roster: Roster): Compiled {
  switch (clue.kind) {
    case "flavour":
      return { scope: 0, test: () => true };
    case "countInGroup": {
      const scope = resolveGroup(map, roster, clue.group);
      const count = counter(clue.status)(scope);
      return { scope, test: (a) => count(a) === clue.n };
    }
    case "countNeighbours": {
      checkPerson(map, clue.person);
      const nb = map.neighbourMask[clue.person]!;
      const count = counter(clue.status)(nb);
      return { scope: (nb | bit(clue.person)) >>> 0, test: (a) => count(a) === clue.n };
    }
    case "memberOfCount": {
      checkPerson(map, clue.person);
      const group = resolveGroup(map, roster, clue.group);
      const p = bit(clue.person);
      const count = counter(clue.status)(group);
      const inGroup = (group & p) !== 0;
      const guilty = clue.status === "guilty";
      return {
        scope: (group | p) >>> 0,
        test: (a) => inGroup && ((a & p) !== 0) === guilty && count(a) === clue.n,
      };
    }
    case "compareGroups": {
      const ma = resolveGroup(map, roster, clue.a);
      const mb = resolveGroup(map, roster, clue.b);
      const ca = counter(clue.status)(ma);
      const cb = counter(clue.status)(mb);
      const { relation } = clue;
      return {
        scope: (ma | mb) >>> 0,
        test: (a) => {
          const x = ca(a);
          const y = cb(a);
          return relation === "more" ? x > y : relation === "fewer" ? x < y : x === y;
        },
      };
    }
    case "parity": {
      const scope = resolveGroup(map, roster, clue.group);
      const count = counter(clue.status)(scope);
      const want = clue.parity === "odd" ? 1 : 0;
      return { scope, test: (a) => count(a) % 2 === want };
    }
    case "between": {
      const line = Object.hasOwn(map.lines, clue.line) ? map.lines[clue.line] : undefined;
      if (line === undefined) throw new ClueError(`unknown line "${clue.line}"`);
      checkPerson(map, clue.from);
      checkPerson(map, clue.to);
      const i = line.indexOf(clue.from);
      const j = line.indexOf(clue.to);
      if (i < 0 || j < 0)
        throw new ClueError(`position ${i < 0 ? clue.from : clue.to} is not on line "${clue.line}"`);
      const scope = maskOf(line.slice(Math.min(i, j) + 1, Math.max(i, j)));
      const count = counter(clue.status)(scope);
      return { scope, test: (a) => count(a) === clue.n };
    }
  }
}
