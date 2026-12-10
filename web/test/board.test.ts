import { fireEvent, render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it, vi } from "vitest";
import Board from "../src/components/Board.svelte";
import { createGame, type Game } from "../src/game/model.ts";
import type { Status } from "../src/lib/engine.ts";
import { loadFromDisk } from "./helpers.ts";

const here = dirname(fileURLToPath(import.meta.url));
let g: Game;
beforeAll(async () => {
  g = createGame(await loadFromDisk("tiny"));
});

function setup(over: { statusOf?: (p: number) => Status | null; highlighted?: Set<number>; selected?: number | null; game?: Game } = {}) {
  const fns = { onselect: vi.fn(), onmark: vi.fn(), onhint: vi.fn() };
  const user = userEvent.setup();
  const view = render(Board, {
    game: over.game ?? g,
    statusOf: over.statusOf ?? ((p: number) => (p === 0 ? "innocent" : null)),
    highlighted: over.highlighted ?? new Set<number>(),
    selected: over.selected ?? null,
    ...fns,
  });
  return { ...fns, user, view };
}

describe("Board", () => {
  it("draws one button per person with the shared accessible name", () => {
    setup();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "Pearl, busker, Honest" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Raj, shrimper, not yet marked" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ivy, busker, not yet marked" })).toBeInTheDocument();
  });

  it("shows the mark word as visible text beside the name, and draws a different shape per status", () => {
    const { view } = setup({ statusOf: (p) => (p === 0 ? "innocent" : p === 2 ? "guilty" : null) });
    const pearl = screen.getByRole("button", { name: /^Pearl/ });
    // The words are drawn beside the button (aria-hidden), since its aria-label already says them.
    const words = (el: HTMLElement) => el.nextElementSibling as HTMLElement;
    expect(words(pearl)).toHaveTextContent("PearlHonest");
    expect(words(pearl)).toHaveAttribute("aria-hidden", "true");
    expect(pearl.querySelector("circle.mark-honest")).not.toBeNull();
    const ivy = screen.getByRole("button", { name: /^Ivy/ });
    expect(words(ivy)).toHaveTextContent("Fiddler");
    expect(ivy.querySelector("polygon.mark-fiddler")).not.toBeNull();
    expect(words(screen.getByRole("button", { name: /^Raj/ }))).not.toHaveTextContent(/Honest|Fiddler/);
    expect(view.container.querySelectorAll(".mark-honest, .mark-fiddler")).toHaveLength(2);
  });

  it("hides both link lines from assistive tech", () => {
    const { view } = setup();
    const lines = view.container.querySelectorAll("line.link");
    expect(lines).toHaveLength(2);
    for (const l of lines) expect(l.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("keys on a focused person", async () => {
    const { user, onmark, onhint, onselect } = setup();
    screen.getByRole("button", { name: /^Raj/ }).focus();
    await user.keyboard("h");
    expect(onmark).toHaveBeenLastCalledWith(1, "innocent");
    await user.keyboard("f");
    expect(onmark).toHaveBeenLastCalledWith(1, "guilty");
    await user.keyboard("?");
    expect(onhint).toHaveBeenCalledTimes(1);
    await user.keyboard("{Enter}");
    expect(onselect).toHaveBeenLastCalledWith(1);
    await user.keyboard(" ");
    expect(onselect).toHaveBeenCalledTimes(2);
  });

  it("arrow keys follow the drawn links", async () => {
    const { user } = setup();
    screen.getByRole("button", { name: /^Pearl/ }).focus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^Raj/ })).toHaveFocus();
    await user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^Ivy/ })).toHaveFocus();
    await user.keyboard("{ArrowLeft}");
    expect(screen.getByRole("button", { name: /^Raj/ })).toHaveFocus();
  });

  it("arrow with no linked neighbour in that direction falls back to the nearest person that way, else stays", async () => {
    const { user } = setup();
    screen.getByRole("button", { name: /^Pearl/ }).focus();
    await user.keyboard("{ArrowUp}");
    expect(screen.getByRole("button", { name: /^Pearl/ })).toHaveFocus();
  });

  it("clicking selects", async () => {
    const { user, onselect } = setup();
    await user.click(screen.getByRole("button", { name: /^Ivy/ }));
    expect(onselect).toHaveBeenCalledWith(2);
  });

  it("highlighted people say so", () => {
    setup({ highlighted: new Set([1]) });
    expect(screen.getByRole("button", { name: "Raj, shrimper, not yet marked, in the highlighted clue" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Raj/ }).querySelector(".scope-ring")).not.toBeNull();
    expect(screen.getByRole("button", { name: /^Ivy/ }).querySelector(".scope-ring")).toBeNull();
  });

  it("the selected person is expanded", () => {
    setup({ selected: 1 });
    expect(screen.getByRole("button", { name: /^Raj/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /^Ivy/ })).not.toHaveAttribute("aria-expanded", "true");
  });

  it("every person lies inside the viewBox on a negatively shifted map (F5)", () => {
    const shifted: Game = {
      ...g,
      map: { ...g.map, layout: g.map.layout.map((p) => ({ ...p, x: p.x - 7, y: p.y - 4 })) },
    };
    const { view } = setup({ game: shifted });
    const svg = view.container.querySelector("svg")!;
    const [vx, vy, vw, vh] = svg.getAttribute("viewBox")!.split(" ").map(Number) as [number, number, number, number];
    for (const el of view.container.querySelectorAll("[data-pos] rect.hit")) {
      const x = Number(el.getAttribute("x")), y = Number(el.getAttribute("y"));
      const w = Number(el.getAttribute("width")), h = Number(el.getAttribute("height"));
      expect(x).toBeGreaterThanOrEqual(vx);
      expect(y).toBeGreaterThanOrEqual(vy);
      expect(x + w).toBeLessThanOrEqual(vx + vw);
      expect(y + h).toBeLessThanOrEqual(vy + vh);
    }
  });

  it("is one tab stop: roving tabindex follows focus", async () => {
    const { user } = setup();
    const tabs = () => screen.getAllByRole("button").filter((b) => b.getAttribute("tabindex") === "0");
    expect(tabs()).toHaveLength(1);
    screen.getByRole("button", { name: /^Pearl/ }).focus();
    await user.keyboard("{ArrowRight}");
    expect(tabs()).toHaveLength(1);
    expect(tabs()[0]).toBe(screen.getByRole("button", { name: /^Raj/ }));
    expect(screen.getByRole("button", { name: /^Pearl/ })).toHaveAttribute("tabindex", "-1");
  });

  it("ignores auto-repeat for H, F, Enter and Space", async () => {
    const { onmark, onselect } = setup();
    const raj = screen.getByRole("button", { name: /^Raj/ });
    for (const key of ["h", "f", "?", "Enter", " "]) {
      const notPrevented = await fireEvent.keyDown(raj, { key, repeat: true });
      expect(notPrevented, `repeat of ${JSON.stringify(key)} should be preventDefault-ed`).toBe(false);
    }
    expect(onmark).not.toHaveBeenCalled();
    expect(onselect).not.toHaveBeenCalled();
  });

  it("uses only token names that src/app.css defines, with no fallbacks", () => {
    const css = readFileSync(join(here, "../src/app.css"), "utf8");
    const defined = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    const src = readFileSync(join(here, "../src/components/Board.svelte"), "utf8");
    const used = [...src.matchAll(/var\((--[a-z0-9-]+)(\s*,)?/g)];
    expect(defined.has("--board-min-height")).toBe(true);
    expect(defined.has("--z-board")).toBe(true);
    expect(used.length).toBeGreaterThan(5);
    for (const m of used) {
      expect(defined.has(m[1]!), `${m[1]} is not an app.css token`).toBe(true);
      expect(m[2], `${m[1]} has a fallback`).toBeUndefined();
    }
  });

  it("keeps exactly one tab stop when the game changes under a stale focus", async () => {
    const { user, view } = setup();
    screen.getByRole("button", { name: /^Ivy/ }).focus();
    await user.keyboard("{ArrowLeft}{ArrowRight}");
    const smaller: Game = { ...g, id: "other", people: g.people.filter((p) => p.pos !== 2) };
    await view.rerender({ game: smaller });
    const stops = screen.getAllByRole("button").filter((b) => b.getAttribute("tabindex") === "0");
    expect(stops).toHaveLength(1);
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });

  it("Home and End focus the first and last person", async () => {
    const { user } = setup();
    screen.getByRole("button", { name: /^Raj/ }).focus();
    await user.keyboard("{End}");
    expect(screen.getByRole("button", { name: /^Ivy/ })).toHaveFocus();
    await user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: /^Pearl/ })).toHaveFocus();
  });
});
