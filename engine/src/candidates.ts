import { bit, popcount } from "./bits.ts";
import { compileClue, resolveGroup } from "./clue.ts";
import type { Clue, Roster, Status } from "./clue.ts";
import type { MapDef } from "./map.ts";

const STATUSES: Status[] = ["guilty", "innocent"];

/** Map groups, then role groups, then neighbourhoods, each in a fixed order. */
function groupIds(map: MapDef, roster: Roster): string[] {
  const roles = [...new Set(roster.map((r) => r.role))].sort();
  return [
    ...Object.keys(map.groups).sort(),
    ...roles.map((r) => `role:${r}`),
    ...Array.from({ length: map.size }, (_, i) => `neighbours:${i}`),
  ];
}

/**
 * Every clue instantiation that is true under `answer`, across kinds, groups, persons,
 * lines and statuses. Excludes clues whose scope is empty or is only the speaker.
 */
export function candidateClues(map: MapDef, roster: Roster, answer: number, speaker: number): Clue[] {
  const groups = groupIds(map, roster).map((id) => ({ id, mask: resolveGroup(map, roster, id) }));
  const count = (status: Status, mask: number): number =>
    popcount(status === "guilty" ? answer & mask : ~answer & mask);
  const out: Clue[] = [];

  for (const status of STATUSES) {
    for (const g of groups) {
      out.push({ kind: "countInGroup", group: g.id, status, n: count(status, g.mask) });
      out.push({ kind: "parity", group: g.id, status, parity: count(status, g.mask) % 2 ? "odd" : "even" });
    }
    for (let p = 0; p < map.size; p++) {
      out.push({ kind: "countNeighbours", person: p, status, n: count(status, map.neighbourMask[p]!) });
      const own: Status = (answer & bit(p)) !== 0 ? "guilty" : "innocent";
      if (own !== status) continue;
      for (const g of groups)
        if ((g.mask & bit(p)) !== 0)
          out.push({ kind: "memberOfCount", person: p, group: g.id, status, n: count(status, g.mask) });
    }
    for (const a of groups)
      for (const b of groups) {
        if (a.id === b.id) continue;
        const x = count(status, a.mask);
        const y = count(status, b.mask);
        out.push({
          kind: "compareGroups",
          a: a.id,
          b: b.id,
          status,
          relation: x > y ? "more" : x < y ? "fewer" : "same",
        });
      }
    for (const line of Object.keys(map.lines).sort()) {
      const ps = map.lines[line]!;
      for (let i = 0; i < ps.length; i++)
        for (let j = i + 2; j < ps.length; j++) {
          const mask = ps.slice(i + 1, j).reduce((m, q) => m | bit(q), 0) >>> 0;
          out.push({ kind: "between", line, from: ps[i]!, to: ps[j]!, status, n: count(status, mask) });
        }
    }
  }

  return out.filter((c) => {
    const { scope, test } = compileClue(c, map, roster);
    return scope !== 0 && scope !== bit(speaker) && test(answer);
  });
}
