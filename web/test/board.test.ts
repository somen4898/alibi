import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import Board from "../src/components/Board.svelte";
import { createGame, type Game } from "../src/game/model.ts";
import type { Status } from "../src/lib/engine.ts";
import { loadFromDisk } from "./helpers.ts";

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
    expect(pearl).toHaveTextContent("Honest");
    expect(pearl.querySelector("circle.mark-honest")).not.toBeNull();
    const ivy = screen.getByRole("button", { name: /^Ivy/ });
    expect(ivy).toHaveTextContent("Fiddler");
    expect(ivy.querySelector("polygon.mark-fiddler")).not.toBeNull();
    expect(screen.getByRole("button", { name: /^Raj/ })).not.toHaveTextContent(/Honest|Fiddler/);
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
});
