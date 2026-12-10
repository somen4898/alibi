export type Rect = { x: number; y: number; w: number; h: number };
export type Side = "below" | "right" | "left";
export type Placed = { cx: number; cy: number; side: Side; label: Rect; hit: Rect };
export type BoardLayout = {
  width: number;
  height: number;
  seaHeight: number;
  tokens: Placed[];
  /** True when the people need more height than the board region offers, so the board scrolls inside itself. */
  scrolls: boolean;
  /** True when `width` had to grow past the requested width to keep the spacing rules, so the board also scrolls sideways. */
  scrollsX: boolean;
  /** Every spacing rule holds in this layout. Only false if no width up to MAX_EXTRA_WIDTH wider works. */
  ok: boolean;
};

export const TOKEN_R = 22;
export const MIN_CENTRE_DISTANCE = 56;
export const MIN_HIT_GAP = 8;
export const BOARD_MIN_HEIGHT = 360;
const SEA_HEIGHT = 40;
const PAD_X = 36;
const PAD_TOP = 18;
const PAD_BOTTOM = 18;
const LABEL_H = 32;
const LABEL_GAP = 2;
const NAME_CHAR_W = 7.8;
const MARK_WORD_W = 54;
const MAX_UNIT_X = 110;
const MAX_UNIT_Y = 120;
const MAX_SEARCH_Y = 170;
const MAX_EXTRA_WIDTH = 600;
/** Height of everything on the case screen except the board (header, case line, 2-row clue panel, action bar, gaps). */
const SCREEN_CHROME = 304;

/** The board's height with rows at their full spacing: the screen caps the board region here and gives the rest to the clues. */
export function naturalBoardHeight(points: readonly { y: number }[]): number {
  const ys = points.map((p) => p.y);
  const spanY = ys.length === 0 ? 0 : Math.max(...ys) - Math.min(...ys);
  return SEA_HEIGHT + PAD_TOP + TOKEN_R + spanY * MAX_UNIT_Y + TOKEN_R + LABEL_GAP + LABEL_H + PAD_BOTTOM;
}

export const boardHeightFor = (viewportHeight: number): number => Math.max(BOARD_MIN_HEIGHT, viewportHeight - SCREEN_CHROME);

const gap = (a: Rect, b: Rect): number =>
  Math.max(a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h));
const circleRect = (cx: number, cy: number): Rect => ({ x: cx - TOKEN_R, y: cy - TOKEN_R, w: 2 * TOKEN_R, h: 2 * TOKEN_R });
const union = (a: Rect, b: Rect): Rect => {
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
};

const round2 = (n: number): number => Math.round(n * 100) / 100;
const atLeastToken = (r: Rect): Rect => ({ ...r, w: Math.max(2 * TOKEN_R, round2(r.w)), h: Math.max(2 * TOKEN_R, round2(r.h)) });

function candidate(side: Side, cx: number, cy: number, labelW: number): { label: Rect; hit: Rect } {
  const circle = circleRect(cx, cy);
  const label: Rect =
    side === "below"
      ? { x: cx - labelW / 2, y: cy + TOKEN_R + LABEL_GAP, w: labelW, h: LABEL_H }
      : side === "right"
        ? { x: cx + TOKEN_R + 4, y: cy - LABEL_H / 2, w: labelW, h: LABEL_H }
        : { x: cx - TOKEN_R - 4 - labelW, y: cy - LABEL_H / 2, w: labelW, h: LABEL_H };
  // Sizes are exact sums, not differences of positions, so a hit area is never 43.99999 px.
  const hit =
    side === "below"
      ? { x: circle.x, y: circle.y, w: 2 * TOKEN_R, h: 2 * TOKEN_R + LABEL_GAP + LABEL_H }
      : atLeastToken(union(circle, label));
  return { label, hit };
}

type Attempt = { tokens: Placed[]; ok: boolean };

function place(centres: { cx: number; cy: number }[], widths: number[], W: number, H: number): Attempt {
  const placed: (Placed | null)[] = centres.map(() => null);
  let ok = true;
  for (let i = 0; i < centres.length; i++) {
    const { cx, cy } = centres[i]!;
    let chosen: Placed | null = null;
    for (const side of ["below", "right", "left"] as const) {
      const { label, hit } = candidate(side, cx, cy, widths[i]!);
      const fits = label.x >= 0 && label.x + label.w <= W && label.y + label.h <= H && hit.y >= 0;
      if (!fits) continue;
      const clear = centres.every((c, j) => {
        if (j === i) return true;
        const other = placed[j];
        const otherHit = other?.hit ?? circleRect(c.cx, c.cy);
        if (gap(hit, otherHit) < MIN_HIT_GAP) return false;
        if (gap(label, circleRect(c.cx, c.cy)) <= 0) return false;
        return !other || gap(label, other.label) > 0;
      });
      if (clear) {
        chosen = { cx, cy, side, label, hit };
        break;
      }
    }
    if (chosen === null) {
      ok = false;
      const { label, hit } = candidate("below", cx, cy, widths[i]!);
      chosen = { cx, cy, side: "below", label, hit };
    }
    placed[i] = chosen;
  }
  for (let i = 0; i < centres.length; i++)
    for (let j = i + 1; j < centres.length; j++)
      if (Math.hypot(centres[i]!.cx - centres[j]!.cx, centres[i]!.cy - centres[j]!.cy) < MIN_CENTRE_DISTANCE) ok = false;
  return { tokens: placed as Placed[], ok };
}

/**
 * Lays out the board in rendered pixels (one SVG user unit = one CSS px, so tokens never shrink).
 * Map y increases downward and the sea band is the top SEA_HEIGHT px. Coordinates may be negative or fractional:
 * everything is positioned from the min/max of the layout, never from an origin at 0.
 * If the spacing rules cannot hold at the requested width, the returned width grows (the board scrolls sideways).
 */
export function layoutBoard(input: { points: { x: number; y: number }[]; names: string[]; width: number; height: number }): BoardLayout {
  const { points } = input;
  const minX = Math.min(...points.map((p) => p.x)), maxX = Math.max(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y)), maxY = Math.max(...points.map((p) => p.y));
  const spanX = maxX - minX, spanY = maxY - minY;
  const avail = Math.max(BOARD_MIN_HEIGHT, input.height);
  const widths = input.names.map((n) => Math.ceil(Math.max(n.length * NAME_CHAR_W, MARK_WORD_W)));
  const topCentre = SEA_HEIGHT + PAD_TOP + TOKEN_R;
  const bottomRoom = TOKEN_R + LABEL_GAP + LABEL_H + PAD_BOTTOM;
  const fitY = spanY === 0 ? 0 : (avail - topCentre - bottomRoom) / spanY;

  const solve = (W: number) => {
    const unitX = spanX === 0 ? 0 : Math.min(MAX_UNIT_X, (W - 2 * PAD_X) / spanX);
    const offX = (W - spanX * unitX) / 2;
    const build = (uy: number) => {
      const content = topCentre + spanY * uy + bottomRoom;
      // As tall as the people need, or the region offered, whichever is more (never padded up to the 360px minimum).
      const H = Math.max(input.height, content);
      // Top-aligned under the sea band: any spare height falls below the people (the screen gives it to the clues).
      const centres = points.map((p) => ({ cx: offX + (p.x - minX) * unitX, cy: topCentre + (p.y - minY) * uy }));
      return { H, ...place(centres, widths, W, H) };
    };
    let unitY = Math.min(MAX_UNIT_Y, Math.max(0, fitY));
    let result = build(unitY);
    while (!result.ok && unitY < MAX_SEARCH_Y) {
      unitY += 2;
      result = build(unitY);
    }
    return result;
  };

  let W = input.width;
  let result = solve(W);
  while (!result.ok && W < input.width + MAX_EXTRA_WIDTH) {
    W += 2;
    result = solve(W);
  }
  return { width: W, height: result.H, seaHeight: SEA_HEIGHT, tokens: result.tokens, scrolls: result.H > Math.max(input.height, 0) + 0.5, scrollsX: W > input.width, ok: result.ok };
}

export const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"] as const;
const DIRECTIONS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};
type Spot = { cx: number; cy: number };

/**
 * Where an arrow key goes from `from`: the linked neighbour that best matches the direction (within 60 degrees),
 * else the nearest person within 60 degrees, else the nearest person anywhere in that half-plane.
 */
export function arrowTarget(
  spots: readonly Spot[],
  links: readonly (readonly [number, number])[],
  from: number,
  key: string,
): number | null {
  const dir = DIRECTIONS[key];
  const a = spots[from];
  if (!dir || !a) return null;
  const dist = (to: number) => Math.hypot(spots[to]!.cx - a.cx, spots[to]!.cy - a.cy);
  const cosine = (to: number) => {
    const d = dist(to);
    return d === 0 ? -1 : ((spots[to]!.cx - a.cx) * dir[0] + (spots[to]!.cy - a.cy) * dir[1]) / d;
  };
  const nearest = (ids: number[]) => ids.sort((x, y) => dist(x) - dist(y))[0] ?? null;
  const others = spots.map((_, i) => i).filter((i) => i !== from);
  const linked = links.flatMap(([p, q]) => (p === from ? [q] : q === from ? [p] : []));
  const best = linked.filter((i) => cosine(i) >= 0.5).sort((x, y) => cosine(y) - cosine(x))[0];
  if (best !== undefined) return best;
  return nearest(others.filter((i) => cosine(i) >= 0.5)) ?? nearest(others.filter((i) => cosine(i) > 0));
}

/** First (Home) or last (End) person in reading order: top row first, left to right. */
export function edgeTarget(spots: readonly Spot[], key: string): number | null {
  if (spots.length === 0) return null;
  const order = spots.map((_, i) => i).sort((x, y) => spots[x]!.cy - spots[y]!.cy || spots[x]!.cx - spots[y]!.cx);
  return key === "Home" ? order[0]! : order[order.length - 1]!;
}
