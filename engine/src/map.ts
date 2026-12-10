import { maskOf } from "./bits.ts";

export type RawMap = {
  id: string;
  positions: { id: string; x: number; y: number; label?: string }[];
  neighbours: [string, string][];
  groups: Record<string, string[]>;
  lines: Record<string, string[]>;
  groupLabels?: Record<string, string>;
  lineLabels?: Record<string, string>;
};

export type MapDef = {
  id: string;
  size: number;
  positionIds: string[];
  neighbourMask: number[];
  groups: Record<string, number>;
  lines: Record<string, number[]>;
  layout: { id: string; x: number; y: number; label?: string }[];
  links: [number, number][];
  groupLabels: Record<string, string>;
  lineLabels: Record<string, string>;
};

export class MapError extends Error {
  problems: string[];
  constructor(problems: string[]) {
    super(`invalid map: ${problems.join("; ")}`);
    this.name = "MapError";
    this.problems = problems;
  }
}

const MAX_POSITIONS = 20;
const RESERVED_PREFIXES = ["role:", "neighbours:"];

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isStringRecord = (v: unknown): v is Record<string, string> =>
  isRecord(v) && Object.values(v).every((s) => typeof s === "string");
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((s) => typeof s === "string");

export function validateMap(raw: unknown): string[] {
  if (!isRecord(raw)) return ["map must be an object"];
  const problems: string[] = [];
  if (typeof raw["id"] !== "string") problems.push("map id must be a string");

  const positions = raw["positions"];
  if (!Array.isArray(positions)) return [...problems, "positions must be an array"];
  const ids: string[] = [];
  for (const p of positions) {
    if (!isRecord(p) || typeof p["id"] !== "string") {
      problems.push("every position needs a string id");
      continue;
    }
    if (ids.includes(p["id"])) problems.push(`duplicate position id "${p["id"]}"`);
    ids.push(p["id"]);
    for (const axis of ["x", "y"])
      if (!Number.isFinite(p[axis])) {
        problems.push(`position "${p["id"]}" needs numeric x and y`);
        break;
      }
  }
  if (positions.length > MAX_POSITIONS)
    problems.push(`map has more than ${MAX_POSITIONS} positions (${positions.length})`);
  const known = new Set(ids);

  const adj = new Map<string, Set<string>>(ids.map((id) => [id, new Set()]));
  const links = raw["neighbours"];
  if (!Array.isArray(links)) {
    problems.push("neighbours must be an array");
  } else {
    for (const l of links) {
      if (!isStringArray(l) || l.length !== 2) {
        problems.push("every neighbour link must be a pair of position ids");
        continue;
      }
      const [a, b] = l as [string, string];
      let ok = true;
      for (const id of [a, b])
        if (!known.has(id)) {
          problems.push(`neighbour link refers to unknown position "${id}"`);
          ok = false;
        }
      if (!ok) continue;
      if (a === b) problems.push(`position "${a}" is linked to itself`);
      adj.get(a)!.add(b);
      adj.get(b)!.add(a);
    }
  }

  if (ids.length > 0) {
    const seen = new Set([ids[0]!]);
    const queue = [ids[0]!];
    while (queue.length > 0) {
      for (const n of adj.get(queue.shift()!)!)
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
    }
    if (seen.size < known.size) problems.push("map is disconnected");
  }

  const groups = raw["groups"];
  if (!isRecord(groups)) {
    problems.push("groups must be an object");
  } else {
    for (const [name, members] of Object.entries(groups)) {
      if (RESERVED_PREFIXES.some((p) => name.startsWith(p)))
        problems.push(`group name "${name}" uses a reserved prefix`);
      if (!isStringArray(members)) {
        problems.push(`group "${name}" must be a list of position ids`);
        continue;
      }
      if (members.length === 0) problems.push(`group "${name}" is empty`);
      if (new Set(members).size !== members.length)
        problems.push(`group "${name}" has a duplicate member`);
      for (const m of members)
        if (!known.has(m)) problems.push(`group "${name}" refers to unknown position "${m}"`);
    }
  }

  const lines = raw["lines"];
  if (!isRecord(lines)) {
    problems.push("lines must be an object");
  } else {
    for (const [name, members] of Object.entries(lines)) {
      if (!isStringArray(members)) {
        problems.push(`line "${name}" must be a list of position ids`);
        continue;
      }
      if (members.length === 0) problems.push(`line "${name}" is empty`);
      if (new Set(members).size !== members.length)
        problems.push(`line "${name}" has a duplicate member`);
      const unknown = members.filter((m) => !known.has(m));
      for (const m of unknown) problems.push(`line "${name}" refers to unknown position "${m}"`);
      if (unknown.length > 0) continue;
      for (let i = 1; i < members.length; i++)
        if (!adj.get(members[i - 1]!)!.has(members[i]!)) {
          problems.push(
            `line "${name}" is not a path: "${members[i - 1]}" and "${members[i]}" are not neighbours`,
          );
          break;
        }
    }
  }

  const groupLabels = raw["groupLabels"];
  if (groupLabels !== undefined) {
    if (!isStringRecord(groupLabels)) {
      problems.push("groupLabels must be an object of strings");
    } else {
      for (const [key, value] of Object.entries(groupLabels)) {
        if (!isRecord(groups) || !(key in groups))
          problems.push(`group label for unknown group "${key}"`);
        if (!/^the [a-z][^\d]*$/.test(value))
          problems.push(`group label "${value}" must be "the " plus a lowercase word, with no digits`);
      }
    }
  }
  const lineLabels = raw["lineLabels"];
  if (lineLabels !== undefined) {
    if (!isStringRecord(lineLabels)) {
      problems.push("lineLabels must be an object of strings");
    } else {
      for (const [key, value] of Object.entries(lineLabels)) {
        if (!isRecord(lines) || !(key in lines))
          problems.push(`line label for unknown line "${key}"`);
        if (!/^the [a-z][^\d]* from [^\d]+ to [^\d]+$/.test(value))
          problems.push(`line label "${value}" must read "the <route> from <A> to <B>", with no digits`);
      }
    }
  }
  return problems;
}

export function parseMap(raw: unknown): MapDef {
  const problems = validateMap(raw);
  if (problems.length > 0) throw new MapError(problems);
  const m = raw as RawMap;
  const positionIds = m.positions.map((p) => p.id);
  const index = new Map(positionIds.map((id, i) => [id, i]));
  const at = (id: string): number => index.get(id)!;

  const neighbourMask = positionIds.map(() => 0);
  for (const [a, b] of m.neighbours) {
    neighbourMask[at(a)]! |= 1 << at(b);
    neighbourMask[at(b)]! |= 1 << at(a);
  }

  const linkKeys = new Set<string>();
  const links: [number, number][] = [];
  for (const [x, y] of m.neighbours) {
    const a = Math.min(at(x), at(y));
    const b = Math.max(at(x), at(y));
    if (a === b || linkKeys.has(`${a},${b}`)) continue;
    linkKeys.add(`${a},${b}`);
    links.push([a, b]);
  }
  links.sort((p, q) => p[0] - q[0] || p[1] - q[1]);

  const labelsFor = (keys: string[], given: Record<string, string> = {}) =>
    Object.fromEntries(keys.map((k) => [k, given[k] ?? k]));

  return {
    id: m.id,
    size: positionIds.length,
    positionIds,
    neighbourMask: neighbourMask.map((x) => x >>> 0),
    groups: Object.fromEntries(
      Object.entries(m.groups).map(([name, ids]) => [name, maskOf(ids.map(at))]),
    ),
    lines: Object.fromEntries(
      Object.entries(m.lines).map(([name, ids]) => [name, ids.map(at)]),
    ),
    layout: m.positions.map((p) => ({
      id: p.id,
      x: p.x,
      y: p.y,
      ...(p.label !== undefined && { label: p.label }),
    })),
    links,
    groupLabels: labelsFor(Object.keys(m.groups), m.groupLabels),
    lineLabels: labelsFor(Object.keys(m.lines), m.lineLabels),
  };
}
