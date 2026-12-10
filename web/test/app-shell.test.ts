import { render, screen, waitFor } from "@testing-library/svelte";
import { tick } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "../src/App.svelte";
import { announce } from "../src/lib/announce.svelte.ts";
import { reduced } from "../src/lib/motion.ts";
import { UI } from "../src/copy/ui.ts";

type Listener = () => void;
const root = document.documentElement;

function memoryStorage(settings: { highContrast: boolean; reduceMotion: boolean }): Storage {
  const m = new Map<string, string>();
  const data = { version: 1, results: {}, settings, tutorialSeen: false };
  m.set("whelkwise:v1:data", JSON.stringify(data));
  return {
    get length() {
      return m.size;
    },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
    clear: () => m.clear(),
  };
}

/** A controllable matchMedia: `matches` is keyed by media query text. */
function stubMedia(initial: Record<string, boolean>) {
  const state = { ...initial };
  const listeners = new Map<string, Set<Listener>>();
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() {
      return state[q] ?? false;
    },
    media: q,
    addEventListener: (_: string, l: Listener) => {
      if (!listeners.has(q)) listeners.set(q, new Set());
      listeners.get(q)!.add(l);
    },
    removeEventListener: (_: string, l: Listener) => void listeners.get(q)?.delete(l),
  }));
  return {
    set(q: string, v: boolean) {
      state[q] = v;
      listeners.get(q)?.forEach((l) => l());
    },
  };
}

const MOTION = "(prefers-reduced-motion: reduce)";
const CONTRAST = "(prefers-contrast: more)";
const now = () => new Date("2026-12-14T12:00:00Z");

function mountApp(settings: { highContrast: boolean; reduceMotion: boolean }) {
  return render(App, { now, storage: memoryStorage(settings), fetchFn: vi.fn(), search: "", dev: false });
}

beforeEach(() => {
  delete root.dataset.contrast;
  delete root.dataset.motion;
});
afterEach(() => vi.unstubAllGlobals());

describe("app shell", () => {
  it("shows the title and the two header buttons with visible words", () => {
    stubMedia({});
    mountApp({ highContrast: false, reduceMotion: false });
    expect(screen.getByRole("heading", { level: 1, name: "Whelkwise" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: UI.howToPlay })).toHaveTextContent(UI.howToPlay);
    expect(screen.getByRole("button", { name: UI.settings })).toHaveTextContent(UI.settings);
  });

  it("applies high contrast and full motion from settings", () => {
    stubMedia({});
    mountApp({ highContrast: true, reduceMotion: false });
    expect(root.dataset.contrast).toBe("high");
    expect(root.dataset.motion).toBe("full");
    expect(reduced()).toBe(false);
  });

  it("reduces motion when the setting is on", () => {
    stubMedia({});
    mountApp({ highContrast: false, reduceMotion: true });
    expect(root.dataset.contrast).toBe("normal");
    expect(root.dataset.motion).toBe("reduce");
    expect(reduced()).toBe(true);
  });

  it("reduces motion when the system asks, and follows media changes", async () => {
    const media = stubMedia({ [MOTION]: true });
    mountApp({ highContrast: false, reduceMotion: false });
    expect(root.dataset.motion).toBe("reduce");
    media.set(MOTION, false);
    await waitFor(() => expect(root.dataset.motion).toBe("full"));
  });

  it("goes high contrast when the system asks, and follows media changes", async () => {
    const media = stubMedia({ [CONTRAST]: true });
    mountApp({ highContrast: false, reduceMotion: false });
    expect(root.dataset.contrast).toBe("high");
    media.set(CONTRAST, false);
    await waitFor(() => expect(root.dataset.contrast).toBe("normal"));
  });

  it("has one polite status region that announces, and re-announces repeated text", async () => {
    stubMedia({});
    mountApp({ highContrast: false, reduceMotion: false });
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveAttribute("aria-atomic", "true");
    announce("Copied");
    await waitFor(() => expect(region).toHaveTextContent("Copied"));
    announce("Copied");
    await tick();
    expect(region.textContent).toBe("");
    await waitFor(() => expect(region).toHaveTextContent("Copied"));
  });
});
