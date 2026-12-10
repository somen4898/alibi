import { render, screen } from "@testing-library/svelte";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import AskClem from "../src/components/AskClem.svelte";
import { hintLine1, hintLine2, hintLine3 } from "../src/copy/clem.ts";
import type { HintView } from "../src/game/model.ts";
import { live } from "../src/lib/announce.svelte.ts";

const NAMES = ["Pearl", "Raj", "Kofi"];
const names = (p: number) => NAMES[p] ?? "";
const flush = () => new Promise((r) => setTimeout(r, 5));

const level2 = (area: HintView["area"]): HintView => ({ level: 2, speakers: [0], area, pos: null, status: null });

function setup(hint: HintView | null, over: Record<string, unknown> = {}) {
  const onask = vi.fn();
  const onclose = vi.fn();
  const utils = render(AskClem, { hint, names, onask, onclose, disabled: false, ...over });
  return { onask, onclose, ...utils };
}

afterEach(() => {
  live.text = "";
});

describe("AskClem", () => {
  it("shows no Clem and no line until tapped", () => {
    setup(level2({ label: "the middle hut", positions: [1] }));
    expect(screen.getByRole("button", { name: "Ask Clem" })).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.queryByText(/middle hut/)).toBeNull();
  });

  it("tapping calls onask once and shows pondering Clem with the level 2 line", async () => {
    const user = userEvent.setup();
    const { onask } = setup(level2({ label: "the middle hut", positions: [1] }));
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    expect(onask).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("img", { name: /thinking/ })).toBeInTheDocument();
    const line = hintLine2(["Pearl"], "the middle hut");
    expect(screen.getByText(line)).toBeInTheDocument();
    await flush();
    expect(live.text).toBe(line);
  });

  it("a null area gives the clues-only line", async () => {
    const user = userEvent.setup();
    setup(level2(null));
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    const line = hintLine2(["Pearl"], null);
    expect(screen.getByText(line)).toBeInTheDocument();
    await flush();
    expect(live.text).toBe(line);
  });

  it("level 1 offers Next hint and Close; level 3 only Close", async () => {
    const user = userEvent.setup();
    const l1: HintView = { level: 1, speakers: [0, 1], area: null, pos: null, status: null };
    const { rerender } = setup(l1);
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    expect(screen.getByText(hintLine1(["Pearl", "Raj"]))).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Next hint" })).toBeInTheDocument();
    const l3: HintView = { level: 3, speakers: [2], area: null, pos: 1, status: "innocent" };
    await rerender({ hint: l3 });
    expect(screen.getByText(hintLine3("Raj", "innocent", ["Kofi"]))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next hint" })).toBeNull();
  });

  it("when Next hint reaches level 3 and vanishes, focus lands on Close", async () => {
    const user = userEvent.setup();
    const l1: HintView = { level: 1, speakers: [0], area: null, pos: null, status: null };
    const l3: HintView = { level: 3, speakers: [2], area: null, pos: 1, status: "innocent" };
    let rerenderFn: (p: { hint: HintView }) => Promise<void> = async () => {};
    const onask = vi.fn(() => {
      if (onask.mock.calls.length < 2) return;
      void rerenderFn({ hint: l3 });
    });
    const { rerender } = setup(l1, { onask });
    rerenderFn = rerender as typeof rerenderFn;
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    await user.click(screen.getByRole("button", { name: "Next hint" }));
    await flush();
    expect(screen.queryByRole("button", { name: "Next hint" })).toBeNull();
    expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
  });

  it("Next hint asks again; Close hides the strip, calls onclose and returns focus", async () => {
    const user = userEvent.setup();
    const { onask, onclose } = setup(level2(null));
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    await user.click(screen.getByRole("button", { name: "Next hint" }));
    expect(onask).toHaveBeenCalledTimes(2);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onclose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("img")).toBeNull();
    expect(screen.getByRole("button", { name: "Ask Clem" })).toHaveFocus();
  });

  it("re-asking at level 3 announces the same line again", async () => {
    const user = userEvent.setup();
    const l3: HintView = { level: 3, speakers: [2], area: null, pos: 1, status: "innocent" };
    setup(l3);
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    await flush();
    const line = hintLine3("Raj", "innocent", ["Kofi"]);
    expect(live.text).toBe(line);
    live.text = "";
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    await flush();
    expect(live.text).toBe(line);
  });

  it("Escape closes the strip once and does not reach other window handlers", async () => {
    const user = userEvent.setup();
    const { onclose } = setup(level2(null));
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    screen.getByRole("button", { name: "Close" }).focus();
    const other = vi.fn();
    window.addEventListener("keydown", other);
    await user.keyboard("{Escape}");
    window.removeEventListener("keydown", other);
    expect(onclose).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
  });

  it("is not itself a live region", async () => {
    const user = userEvent.setup();
    const { container } = setup(level2(null));
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    expect(container.querySelector("[role=status],[aria-live]")).toBeNull();
  });

  it("disabled does not ask", async () => {
    const user = userEvent.setup();
    const { onask } = setup(null, { disabled: true });
    await user.click(screen.getByRole("button", { name: "Ask Clem" }));
    expect(onask).not.toHaveBeenCalled();
  });
});
