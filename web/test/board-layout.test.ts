import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { boardHeightFor, layoutBoard, type Rect } from "../src/game/boardLayout.ts";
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
        // fallback chosen: either it fits the board region, or the board scrolls inside itself
        expect(L.scrolls).toBe(L.height > boardHeightFor(vh));
      });
    }
  }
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
