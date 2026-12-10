import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { compile } from "svelte/compiler";
import { describe, expect, it, vi } from "vitest";
import MoveSheet from "../src/components/MoveSheet.svelte";
import { shrugLines } from "../src/copy/clem.ts";
import type { Person, WhyNot } from "../src/game/model.ts";

const raj: Person = { pos: 1, name: "Raj", role: "ice-cream seller", emoji: "", place: "the pier" };
const blocked: WhyNot = { pos: 1, couldBe: "guilty", clueSpeakers: [0] };

function setup(over: { blocked?: WhyNot | null; whyNotOpen?: boolean } = {}) {
  const fns = { onmark: vi.fn(), onwhynot: vi.fn(), onclose: vi.fn() };
  const view = render(MoveSheet, { person: raj, blocked: null, whyNotOpen: false, ...over, ...fns });
  return { ...fns, ...view };
}

describe("MoveSheet", () => {
  it("is a non-modal dialog named by the person, with focus on Honest", () => {
    setup();
    const dialog = screen.getByRole("dialog", { name: /Raj/ });
    expect(dialog).not.toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: /Honest/ })).toHaveFocus();
    expect(screen.getByRole("button", { name: /Fiddler/ })).toBeInTheDocument();
  });

  it("clicking Fiddler marks guilty; Honest marks innocent", async () => {
    const { onmark } = setup();
    await userEvent.click(screen.getByRole("button", { name: /Fiddler/ }));
    expect(onmark).toHaveBeenCalledWith("guilty");
    await userEvent.click(screen.getByRole("button", { name: /Honest/ }));
    expect(onmark).toHaveBeenLastCalledWith("innocent");
  });

  it("H and F mark from the keyboard; Escape closes", async () => {
    const { onmark, onclose } = setup();
    await userEvent.keyboard("f");
    expect(onmark).toHaveBeenLastCalledWith("guilty");
    await userEvent.keyboard("h");
    expect(onmark).toHaveBeenLastCalledWith("innocent");
    await userEvent.keyboard("{Escape}");
    expect(onclose).toHaveBeenCalledOnce();
  });

  it("shows no blocked content when not blocked", () => {
    setup();
    expect(screen.queryByText("Not proven yet")).toBeNull();
    expect(screen.queryByRole("button", { name: "Why not?" })).toBeNull();
  });

  it("blocked: Not proven yet, the shrug, one shrug line and Why not? (tab order after Fiddler)", async () => {
    const { onwhynot } = setup({ blocked });
    expect(screen.getByText("Not proven yet")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /shrugging/ })).toBeInTheDocument();
    const lines = shrugLines.filter((l) => screen.queryByText(l) !== null);
    expect(lines).toHaveLength(1);
    await userEvent.tab();
    await userEvent.tab();
    expect(screen.getByRole("button", { name: "Why not?" })).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(onwhynot).toHaveBeenCalledOnce();
  });

  it("Why not? text is exactly the two copy sentences in a status region", () => {
    setup({ blocked, whyNotOpen: true });
    expect(screen.getByRole("status").textContent?.trim()).toBe(
      "Raj could still be a fiddler. Here's what's been said about Raj.",
    );
  });

  it("Why not? with no clues says nobody has spoken, and Honest wording for innocent", () => {
    setup({ blocked: { pos: 1, couldBe: "innocent", clueSpeakers: [] }, whyNotOpen: true });
    expect(screen.getByRole("status").textContent?.trim()).toBe(
      "Raj could still be honest. Nobody's said anything about Raj yet.",
    );
  });

  it("Why not? never names anyone else or another status", () => {
    setup({ blocked, whyNotOpen: true });
    const text = screen.getByRole("status").textContent ?? "";
    expect(text).not.toMatch(/Pearl|Ivy/);
    expect(text).not.toMatch(/Honest/);
    expect(text.match(/fiddler/gi)).toHaveLength(1);
  });

  it("the status region is empty until Why not? is opened", () => {
    setup({ blocked, whyNotOpen: false });
    expect(screen.getByRole("status").textContent?.trim()).toBe("");
  });

  it("buttons are 56px tall and 120px wide at minimum; entrance is switched off for reduced motion", () => {
    const source = readFileSync(resolve(process.cwd(), "src/components/MoveSheet.svelte"), "utf8");
    const css = compile(source, { filename: "MoveSheet.svelte", css: "external" }).css?.code ?? "";
    expect(css).toMatch(/min-height:\s*var\(--mark-button-height\)/);
    expect(css).toMatch(/min-width:\s*120px/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*animation:\s*none/);
    expect(css).toMatch(/\[data-motion="reduce"\][^{}]*\{[^}]*animation:\s*none/);
  });
});
