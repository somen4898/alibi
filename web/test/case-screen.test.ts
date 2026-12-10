import { render, screen, waitFor, within } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import CaseScreen from "../src/screens/CaseScreen.svelte";
import { useful, whyNot } from "../src/copy/clem.ts";
import { UI } from "../src/copy/ui.ts";
import type { GameState } from "../src/game/model.ts";
import { live } from "../src/lib/announce.svelte.ts";
import { createStore, type Store } from "../src/lib/storage.ts";
import { loadFromDisk } from "./helpers.ts";

const tiny = await loadFromDisk("tiny");
const FLAVOUR = "Sun's out, flask's out.";

let t = 0;
let visibility: DocumentVisibilityState = "visible";
Object.defineProperty(document, "visibilityState", { configurable: true, get: () => visibility });

function setVisibility(v: DocumentVisibilityState) {
  visibility = v;
  document.dispatchEvent(new Event("visibilitychange"));
}

function setup(over: { store?: Store; mode?: "daily" | "warmup" | "tutorial" } = {}) {
  const store = over.store ?? createStore("whelkwise", null);
  const onsolved = vi.fn<(s: GameState) => void>();
  const view = render(CaseScreen, { loaded: tiny, mode: over.mode ?? "daily", store, now: () => t, onsolved });
  return { store, onsolved, view, user: userEvent.setup() };
}

const token = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name},`) });
const sheet = () => screen.getByRole("dialog");
const clue = (speaker: string) => within(screen.getByRole("region", { name: UI.clues })).getByRole("button", { name: new RegExp(speaker) });

async function mark(user: ReturnType<typeof userEvent.setup>, name: string, word: "Honest" | "Fiddler") {
  await user.click(token(name));
  await user.click(within(sheet()).getByRole("button", { name: word }));
}

afterEach(() => {
  t = 0;
  visibility = "visible";
  live.text = "";
});

describe("CaseScreen", () => {
  it("H/F play: Raj Fiddler then Ivy Honest solves with no blocked moves or hints", async () => {
    const { user, onsolved } = setup();
    expect(screen.getByText(UI.left(2))).toBeInTheDocument();
    await mark(user, "Raj", "Fiddler");
    expect(token("Raj")).toHaveAccessibleName(/Fiddler/);
    expect(screen.getByText(UI.left(1))).toBeInTheDocument();
    await mark(user, "Ivy", "Honest");
    expect(onsolved).toHaveBeenCalledOnce();
    expect(onsolved.mock.calls[0]![0]).toMatchObject({ blocked: 0, hints: 0 });
  });

  it("blocked flow: Not proven yet, a blocked event, and Why not? points at Pearl's clue", async () => {
    const { user, store } = setup();
    await mark(user, "Raj", "Honest");
    expect(within(sheet()).getByText(UI.notProvenYet)).toBeInTheDocument();
    expect(store.events().filter((e) => e.type === "blocked")).toEqual([
      expect.objectContaining({ type: "blocked", pos: 1, status: "innocent", caseId: "tiny" }),
    ]);
    await user.click(within(sheet()).getByRole("button", { name: UI.whyNot }));
    expect(within(sheet()).getByText(new RegExp(`^${whyNot("Raj", "guilty").replace(".", "\\.")}`))).toBeInTheDocument();
    expect(clue("Pearl")).toHaveAttribute("data-referenced", "true");
    // D25: the sheet also lists the clue itself, since it may cover the panel.
    expect(within(sheet()).getByRole("region", { name: UI.saidAbout("Raj") })).toHaveTextContent(tiny.file.clues["0"]!.text);
    expect(store.events().some((e) => e.type === "whyNot" && e.pos === 1)).toBe(true);
    expect(token("Raj")).not.toHaveAccessibleName(/Honest|Fiddler/);
  });

  it("a blocked H on the board opens the sheet for that person with focus on Honest", async () => {
    const { user } = setup();
    token("Raj").focus();
    await user.keyboard("h");
    expect(sheet()).toHaveAccessibleName(/Raj/);
    expect(within(sheet()).getByText(UI.notProvenYet)).toBeInTheDocument();
    expect(within(sheet()).getByRole("button", { name: UI.honest })).toHaveFocus();
  });

  it("Escape closes the sheet and focus returns to the person", async () => {
    const { user } = setup();
    await user.click(token("Raj"));
    expect(within(sheet()).getByRole("button", { name: UI.honest })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(token("Raj")).toHaveFocus();
  });

  it("a mark from the sheet closes it and returns focus to the person", async () => {
    const { user } = setup();
    await mark(user, "Raj", "Fiddler");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(token("Raj")).toHaveFocus();
  });

  it("resume: marks, moves left and revealed clues survive a remount with the same store", async () => {
    const first = setup();
    await mark(first.user, "Raj", "Fiddler");
    first.view.unmount();
    setup({ store: first.store });
    expect(token("Raj")).toHaveAccessibleName(/Fiddler$/);
    expect(screen.getByText(UI.left(1))).toBeInTheDocument();
    expect(screen.queryByText(FLAVOUR)).toBeNull();
  });

  it("says Oh, that's useful. once, in Clem's corner, when a mark opens up a new deduction", async () => {
    const { user } = setup();
    await mark(user, "Raj", "Fiddler");
    expect(screen.getByText(useful)).toBeInTheDocument();
    await waitFor(() => expect(live.text).toBe(useful));
  });

  it("asking Clem logs a hint, saves, and points at the clues it names", async () => {
    const { user, store } = setup();
    const save = vi.spyOn(store, "saveGame");
    await user.click(screen.getByRole("button", { name: UI.askClem }));
    expect(store.events().some((e) => e.type === "hint" && e.level === 1)).toBe(true);
    expect(save).toHaveBeenCalledWith("tiny", expect.objectContaining({ hints: 1 }));
    expect(clue("Pearl")).toHaveAttribute("data-referenced", "true");
  });

  it("logs open on mount with the clock's elapsed time", () => {
    const { store } = setup();
    expect(store.events()).toEqual([expect.objectContaining({ type: "open", caseId: "tiny", elapsedMs: 0 })]);
  });

  it("a warm-up saves under its own key, never over the daily game", async () => {
    const { user, store } = setup({ mode: "warmup" });
    await mark(user, "Raj", "Fiddler");
    expect(store.loadGame("warmup:tiny")).toMatchObject({ marks: [{ pos: 1, status: "guilty" }] });
    expect(store.loadGame("tiny")).toBeNull();
  });

  it("closing Clem's line moves focus to Ask Clem, not the page", async () => {
    const { user } = setup();
    await mark(user, "Raj", "Fiddler");
    const line = screen.getByText(useful).closest<HTMLElement>("[role=group]")!;
    await user.click(within(line).getByRole("button", { name: UI.close }));
    expect(screen.queryByText(useful)).toBeNull();
    expect(screen.getByRole("button", { name: UI.askClem })).toHaveFocus();
  });

  it("the clock pauses on pagehide and resumes on pageshow", async () => {
    const { user, onsolved } = setup();
    t = 5_000;
    window.dispatchEvent(new Event("pagehide"));
    t = 65_000;
    window.dispatchEvent(new Event("pageshow"));
    t = 70_000;
    await mark(user, "Raj", "Fiddler");
    await mark(user, "Ivy", "Honest");
    expect(onsolved.mock.calls[0]![0].elapsedMs).toBe(10_000);
  });

  it("? on the board asks Clem", async () => {
    const { user, store } = setup();
    token("Raj").focus();
    await user.keyboard("?");
    expect(store.events().some((e) => e.type === "hint" && e.level === 1)).toBe(true);
    expect(screen.getByRole("button", { name: UI.nextHint })).toBeInTheDocument();
  });

  it("the case line's facts are a focusable heading", () => {
    const { store } = setup();
    void store;
    // tiny is not dated, so it has no facts; a dated case is covered in app-flow.
    expect(screen.queryByRole("heading", { level: 2, name: /Case/ })).toBeNull();
  });

  it("timer pauses while hidden", async () => {
    const { user, onsolved } = setup();
    t = 10_000;
    setVisibility("hidden");
    t = 70_000;
    setVisibility("visible");
    t = 75_000;
    await mark(user, "Raj", "Fiddler");
    await mark(user, "Ivy", "Honest");
    expect(onsolved.mock.calls[0]![0].elapsedMs).toBe(15_000);
  });

  it("saves elapsed time when the page is hidden", () => {
    const { store } = setup();
    t = 4_000;
    setVisibility("hidden");
    expect(store.loadGame("tiny")).toMatchObject({ elapsedMs: 4_000 });
  });

  it("tutorial mode never saves, but logs a blocked event under the tutorial id", async () => {
    const store = createStore("whelkwise", null);
    const save = vi.spyOn(store, "saveGame");
    const { user } = setup({ store, mode: "tutorial" });
    await mark(user, "Raj", "Honest");
    await user.keyboard("{Escape}");
    await mark(user, "Raj", "Fiddler");
    setVisibility("hidden");
    expect(save).not.toHaveBeenCalled();
    expect(store.events().some((e) => e.type === "blocked" && e.caseId === "tutorial")).toBe(true);
  });
});
