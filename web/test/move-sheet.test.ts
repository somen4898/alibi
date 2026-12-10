import { render, screen, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import MoveSheet from "../src/components/MoveSheet.svelte";
import { shrugLines } from "../src/copy/clem.ts";
import { UI } from "../src/copy/ui.ts";
import { live } from "../src/lib/announce.svelte.ts";
import type { Person, WhyNot } from "../src/game/model.ts";

const raj: Person = { pos: 1, name: "Raj", role: "ice-cream seller", emoji: "", place: "the pier" };
const blocked: WhyNot = { pos: 1, couldBe: "guilty", clueSpeakers: [0] };

const pearl: Person = { pos: 0, name: "Pearl", role: "busker", emoji: "🎸", place: null };
const PEARL_SAID = "My neighbours? Exactly one fiddler, I'd swear to it.";

function setup(over: { blocked?: WhyNot | null; whyNotOpen?: boolean; said?: { person: Person; text: string }[] } = {}) {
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

  it("Why not? lists the clues it refers to inside the sheet, under the sentence (D25)", () => {
    setup({ blocked, whyNotOpen: true, said: [{ person: pearl, text: PEARL_SAID }] });
    const list = within(screen.getByRole("dialog")).getByRole("region", { name: UI.saidAbout("Raj") });
    expect(list).toHaveTextContent("Pearl");
    expect(list).toHaveTextContent("busker");
    expect(list).toHaveTextContent(PEARL_SAID);
    expect(sentence().compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // Scrollable when long, so it is a focusable region for keyboard scrolling.
    expect(list).toHaveAttribute("tabindex", "0");
  });

  it("the list is absent until Why not? opens, and absent when nobody has spoken", async () => {
    const { rerender } = setup({ blocked, whyNotOpen: false, said: [{ person: pearl, text: PEARL_SAID }] });
    expect(screen.queryByText(PEARL_SAID)).toBeNull();
    await rerender({ blocked: { pos: 1, couldBe: "innocent", clueSpeakers: [] }, whyNotOpen: true, said: [] });
    expect(screen.queryByRole("region", { name: UI.saidAbout("Raj") })).toBeNull();
    expect(sentence().textContent).toContain("Nobody's said anything about Raj yet.");
  });

  it("announces only the sentence, never the listed clues", async () => {
    const { rerender } = setup({ blocked, whyNotOpen: false, said: [{ person: pearl, text: PEARL_SAID }] });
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
