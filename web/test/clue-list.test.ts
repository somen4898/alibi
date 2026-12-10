import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import ClueList from "../src/components/ClueList.svelte";
import type { ClueView, Person } from "../src/game/model.ts";

const people: Person[] = [
  { pos: 0, name: "Pearl", role: "ice-cream seller", emoji: "🍦", place: null },
  { pos: 1, name: "Raj", role: "lifeguard", emoji: "🛟", place: null },
  { pos: 2, name: "Kofi", role: "baker", emoji: "🥐", place: null },
];
const clues: ClueView[] = [
  { speaker: 0, text: "Raj and Kofi are not both honest.", scope: [1, 2], logic: true },
  { speaker: 1, text: "I saw the tide go out.", scope: [], logic: false },
  { speaker: 2, text: "Pearl is honest.", scope: [0], logic: true },
];

function setup(over: Record<string, unknown> = {}) {
  const onselect = vi.fn();
  const utils = render(ClueList, {
    clues,
    people,
    selected: null,
    highlighted: new Set<number>(),
    onselect,
    ...over,
  });
  return { onselect, ...utils };
}

describe("ClueList", () => {
  it("renders one toggle button per clue with name, role and text", () => {
    setup();
    expect(screen.getAllByRole("button")).toHaveLength(3);
    const first = screen.getByRole("button", { name: /Pearl · ice-cream seller/ });
    expect(first).toHaveAttribute("aria-pressed", "false");
    expect(first).toHaveTextContent("Raj and Kofi are not both honest.");
  });

  it("is a list", () => {
    setup();
    expect(screen.getByRole("list")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("clicking a clue selects its speaker, clicking the selected one clears", async () => {
    const user = userEvent.setup();
    const a = setup();
    await user.click(screen.getByRole("button", { name: /Raj · lifeguard/ }));
    expect(a.onselect).toHaveBeenCalledWith(1);
    a.unmount();
    const b = setup({ selected: 1 });
    const pressed = screen.getByRole("button", { name: /Raj · lifeguard/ });
    expect(pressed).toHaveAttribute("aria-pressed", "true");
    await user.click(pressed);
    expect(b.onselect).toHaveBeenCalledWith(null);
  });

  it("the selected clue is described by who it covers", () => {
    setup({ selected: 0 });
    const btn = screen.getByRole("button", { name: /Pearl · ice-cream seller/ });
    expect(btn).toHaveAccessibleDescription("About: Raj, Kofi");
  });

  it("a highlighted clue carries the underline marker, not just colour", () => {
    setup({ highlighted: new Set([2]) });
    expect(screen.getByRole("button", { name: /Kofi · baker/ })).toHaveAttribute("data-scope", "true");
    expect(screen.getByRole("button", { name: /Pearl · ice/ })).not.toHaveAttribute("data-scope");
  });

  it("a referenced clue is described as pointed at by Clem", () => {
    setup({ referenced: new Set([1]) });
    const btn = screen.getByRole("button", { name: /Raj · lifeguard/ });
    expect(btn).toHaveAttribute("data-referenced", "true");
    expect(btn).toHaveAccessibleDescription("Clem is pointing at this clue");
  });

  it("compact shows two rows plus a toggle for the rest", async () => {
    const user = userEvent.setup();
    setup({ compact: true });
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    const toggle = screen.getByRole("button", { name: "Show all clues (3)" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await user.click(toggle);
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: "Show all clues (3)" })).toBeNull();
    const fewer = screen.getByRole("button", { name: "Show fewer clues" });
    expect(fewer).toHaveAttribute("aria-expanded", "true");
    await user.click(fewer);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("a selected clue with no scope has no description", () => {
    setup({ selected: 1 });
    const btn = screen.getByRole("button", { name: /Raj · lifeguard/ });
    expect(btn).not.toHaveAttribute("aria-describedby");
    expect(document.body).not.toHaveTextContent("About:");
  });

  it("clues that arrived while hidden do not animate when later expanded", async () => {
    const user = userEvent.setup();
    const extra = (n: number): ClueView => ({ speaker: n, text: `clue ${n}`, scope: [], logic: false });
    const four = [extra(0), extra(1), extra(2), extra(3)];
    const { rerender } = setup({ compact: true, clues: [extra(0)] });
    await rerender({ clues: four });
    await user.click(screen.getByRole("button", { name: "Show all clues (4)" }));
    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(4);
    expect(rows[1]).not.toHaveAttribute("data-fresh");
    expect(rows[3]).toHaveAttribute("data-fresh", "true");
  });

  it("compact keeps a referenced clue visible", () => {
    setup({ compact: true, referenced: new Set([0]) });
    expect(screen.getByRole("button", { name: /Pearl · ice-cream seller/ })).toBeInTheDocument();
  });
});
