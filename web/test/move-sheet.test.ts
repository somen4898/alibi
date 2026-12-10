import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import MoveSheet from "../src/components/MoveSheet.svelte";
import { shrugLines } from "../src/copy/clem.ts";
import { live } from "../src/lib/announce.svelte.ts";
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

  const SENTENCE = "Raj could still be a fiddler. Here's what's been said about Raj.";
  const sentence = () => screen.getByText(/could still be/).closest("p")!;

  it("the sheet holds no live region of its own", () => {
    setup({ blocked, whyNotOpen: true });
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Why not? shows exactly the two copy sentences as plain text", () => {
    setup({ blocked, whyNotOpen: true });
    expect(sentence().textContent?.trim()).toBe(SENTENCE);
  });

  it("Why not? with no clues says nobody has spoken, and Honest wording for innocent", () => {
    setup({ blocked: { pos: 1, couldBe: "innocent", clueSpeakers: [] }, whyNotOpen: true });
    expect(screen.getByText(/could still be/).closest("p")!.textContent?.trim()).toBe(
      "Raj could still be honest. Nobody's said anything about Raj yet.",
    );
  });

  it("Why not? never names anyone else or another status", () => {
    setup({ blocked, whyNotOpen: true });
    const text = sentence().textContent ?? "";
    expect(text).not.toMatch(/Pearl|Ivy/);
    expect(text).not.toMatch(/Honest/);
    expect(text.match(/fiddler/gi)).toHaveLength(1);
  });

  it("the Why not? text is absent until opened, and the button reports expanded", async () => {
    const { rerender } = setup({ blocked, whyNotOpen: false });
    expect(screen.queryByText(/could still be/)).toBeNull();
    expect(screen.getByRole("button", { name: "Why not?" })).toHaveAttribute("aria-expanded", "false");
    await rerender({ whyNotOpen: true });
    expect(screen.getByRole("button", { name: "Why not?" })).toHaveAttribute("aria-expanded", "true");
  });

  it("announces Not proven yet when opened blocked, then the exact Why not? sentence", async () => {
    const { rerender } = setup({ blocked, whyNotOpen: false });
    await vi.waitFor(() => expect(live.text).toBe("Not proven yet"));
    await rerender({ whyNotOpen: true });
    await vi.waitFor(() => expect(live.text).toBe(SENTENCE));
  });

  it("announces nothing when the sheet opens unblocked", async () => {
    live.text = "";
    setup();
    await new Promise((r) => setTimeout(r, 10));
    expect(live.text).toBe("");
  });
});
