import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ARROWS, arrowTarget, boardHeightFor, edgeTarget, layoutBoard, naturalBoardHeight, type Rect } from "../src/game/boardLayout.ts";
import { parseMap } from "../src/lib/engine.ts";

const here = dirname(fileURLToPath(import.meta.url));
const mapDirs = [join(here, "../../engine/maps"), join(here, "fixtures/maps")];
const WORST_NAME = "Marianne"; // eight letters, longer than any seeded name

const gap = (a: Rect, b: Rect): number =>
  Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
const inside = (r: Rect, w: number, h: number): boolean => r.x >= 0 && r.y >= 0 && r.x + r.w <= w && r.y + r.h <= h;
const circleRect = (cx: number, cy: number): Rect => ({ x: cx - 22, y: cy - 22, w: 44, h: 44 });

const maps = mapDirs.flatMap((d) =>
  readdirSync(d)
    .filter((f) => f.endsWith(".json"))
    .map((f) => ({ file: f, map: parseMap(JSON.parse(readFileSync(join(d, f), "utf8"))) })),
);

describe("board fit across every map", () => {
  it("finds the maps", () => expect(maps.length).toBeGreaterThanOrEqual(5));

  for (const { file, map } of maps) {
    for (const vh of [664, 844]) {
      it(`${file} at 390x${vh}`, () => {
        const L = layoutBoard({
          points: map.layout,
          names: map.layout.map(() => WORST_NAME),
          width: 390,
          height: boardHeightFor(vh),
        });
        const { tokens } = L;
        for (let i = 0; i < tokens.length; i++) {
          const a = tokens[i]!;
          expect(inside(a.hit, L.width, L.height), `${file} #${i} hit inside viewBox`).toBe(true);
          expect(inside(a.label, L.width, L.height), `${file} #${i} label inside viewBox`).toBe(true);
          expect(a.hit.w).toBeGreaterThanOrEqual(44);
          expect(a.hit.h).toBeGreaterThanOrEqual(44);
          for (let j = i + 1; j < tokens.length; j++) {
            const b = tokens[j]!;
            expect(Math.hypot(a.cx - b.cx, a.cy - b.cy), `${file} ${i}-${j} centres`).toBeGreaterThanOrEqual(56);
            expect(gap(a.label, b.label), `${file} ${i}-${j} labels`).toBeGreaterThan(0);
            expect(gap(a.label, circleRect(b.cx, b.cy)), `${file} ${i} label vs token ${j}`).toBeGreaterThan(0);
            expect(gap(b.label, circleRect(a.cx, a.cy)), `${file} ${j} label vs token ${i}`).toBeGreaterThan(0);
            expect(gap(a.hit, b.hit), `${file} ${i}-${j} hit areas`).toBeGreaterThanOrEqual(8);
          }
        }
        expect(L.ok).toBe(true);
      });
    }
  }
});

describe("narrow screens", () => {
  for (const { file, map } of maps) {
    it(`${file} at 320x568 keeps every rule at the returned width`, () => {
      const L = layoutBoard({
        points: map.layout,
        names: map.layout.map(() => WORST_NAME),
        width: 320,
        height: boardHeightFor(568),
      });
      expect(L.ok).toBe(true);
      expect(L.width).toBeGreaterThanOrEqual(320);
      expect(L.scrollsX).toBe(L.width > 320);
      for (let i = 0; i < L.tokens.length; i++) {
        const a = L.tokens[i]!;
        expect(inside(a.hit, L.width, L.height)).toBe(true);
        expect(inside(a.label, L.width, L.height)).toBe(true);
        for (let j = i + 1; j < L.tokens.length; j++) {
          const b = L.tokens[j]!;
          expect(Math.hypot(a.cx - b.cx, a.cy - b.cy)).toBeGreaterThanOrEqual(56);
          expect(gap(a.label, b.label)).toBeGreaterThan(0);
          expect(gap(a.label, circleRect(b.cx, b.cy))).toBeGreaterThan(0);
          expect(gap(a.hit, b.hit)).toBeGreaterThanOrEqual(8);
        }
      }
    });
  }

  it("reports horizontal overflow for a row that cannot fit 320px", () => {
    const pts = Array.from({ length: 8 }, (_, i) => ({ x: i, y: 0 }));
    const L = layoutBoard({ points: pts, names: pts.map(() => WORST_NAME), width: 320, height: 360 });
    expect(L.scrollsX).toBe(true);
    expect(L.width).toBeGreaterThan(320);
    expect(L.ok).toBe(true);
  });

  it("every seeded name is at most 8 characters, which the label spacing assumes", () => {
    // NAMES is not exported from the engine entry point, so read the list from its source text.
    const src = readFileSync(join(here, "../../engine/src/whelk-bay.ts"), "utf8");
    const block = /export const NAMES[^=]*=\s*\[([\s\S]*?)\];/.exec(src)![1]!;
    const names = [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
    expect(names.length).toBeGreaterThan(50);
    for (const n of names) expect(n.length, n).toBeLessThanOrEqual(8);
  });
});

describe("layout coordinates", () => {
  it("sizes the board from min/max, supporting negative and fractional coordinates (F5)", () => {
    const pts = [
      { x: -2, y: -3 },
      { x: -1, y: -3 },
      { x: -0.5, y: 0 },
      { x: 1.5, y: 0.5 },
    ];
    const L = layoutBoard({ points: pts, names: ["Ann", "Bo", "Cy", "Di"], width: 390, height: 360 });
    for (const t of L.tokens) {
      expect(inside(t.hit, L.width, L.height)).toBe(true);
      expect(inside(t.label, L.width, L.height)).toBe(true);
    }
    // y still increases downward: the lowest-y point is drawn highest
    expect(L.tokens[0]!.cy).toBeLessThan(L.tokens[3]!.cy);
    expect(L.tokens[0]!.cx).toBeLessThan(L.tokens[3]!.cx);
  });

  it("leaves a sea band above the first row", () => {
    const L = layoutBoard({ points: [{ x: 0, y: 0 }, { x: 1, y: 0 }], names: ["A", "B"], width: 390, height: 360 });
    expect(L.tokens[0]!.cy - 22).toBeGreaterThanOrEqual(L.seaHeight);
  });
});

describe("keyboard reachability", () => {
  for (const { file, map } of maps) {
    for (const width of [320, 390]) {
      it(`${file} at ${width}: arrow keys from the first person reach everyone`, () => {
        const L = layoutBoard({
          points: map.layout,
          names: map.layout.map(() => WORST_NAME),
          width,
          height: boardHeightFor(664),
        });
        const seen = new Set<number>([0]);
        const queue = [0];
        while (queue.length > 0) {
          const from = queue.shift()!;
          for (const key of ARROWS) {
            const to = arrowTarget(L.tokens, map.links, from, key);
            if (to !== null && !seen.has(to)) {
              seen.add(to);
              queue.push(to);
            }
          }
        }
        expect([...seen].sort((a, b) => a - b)).toEqual(map.layout.map((_, i) => i));
      });
    }
  }

  it("Home and End go to the first and last person in reading order", () => {
    const L = layoutBoard({
      points: [{ x: 1, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }],
      names: ["A", "B", "C", "D"],
      width: 390,
      height: 360,
    });
    expect(edgeTarget(L.tokens, "Home")).toBe(1);
    expect(edgeTarget(L.tokens, "End")).toBe(0);
  });
});

describe("board height and alignment", () => {
  for (const { file, map } of maps) {
    it(`${file}: people sit under the sea band, and naturalBoardHeight holds them`, () => {
      const names = map.layout.map(() => WORST_NAME);
      const tall = layoutBoard({ points: map.layout, names, width: 390, height: 2000 });
      const minCy = Math.min(...tall.tokens.map((t) => t.cy));
      // Top-aligned: the first row sits straight under the sea band (40) plus top padding (18), not centred.
      expect(minCy).toBeCloseTo(40 + 18 + 22, 5);
      const natural = naturalBoardHeight(map.layout);
      const lowest = Math.max(...tall.tokens.map((t) => t.hit.y + t.hit.h));
      expect(natural).toBeGreaterThanOrEqual(lowest);
      expect(natural - lowest).toBeLessThanOrEqual(40);
    });
  }
});
