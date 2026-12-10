import { render, screen } from "@testing-library/svelte";
import { describe, expect, it } from "vitest";
import Clem from "../src/components/Clem.svelte";

const WORDS = {
  watching: "watching",
  pondering: "thinking",
  shrug: "shrugging",
  solved: "delighted",
} as const;

const PALETTE = new Set(["#e8603c", "#f6e7c8", "#1e2a44", "none", "currentcolor"]);

describe("Clem", () => {
  for (const [expression, word] of Object.entries(WORDS)) {
    it(`${expression} is an image named with "${word}"`, () => {
      render(Clem, { expression: expression as keyof typeof WORDS });
      expect(screen.getByRole("img", { name: new RegExp(`Clem the crab, ${word}`) })).toBeInTheDocument();
    });
  }

  it("decorative hides from assistive tech and has no img role", () => {
    const { container } = render(Clem, { expression: "watching", decorative: true });
    expect(screen.queryByRole("img")).toBeNull();
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).not.toHaveAttribute("aria-label");
  });

  it("size sets the rendered width and keeps the 120:96 aspect", () => {
    const { container } = render(Clem, { expression: "shrug", size: 48 });
    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("width", "48");
    expect(Number(svg!.getAttribute("height"))).toBeCloseTo(38.4);
  });

  for (const expression of Object.keys(WORDS)) {
    it(`${expression} uses only coral, sand, navy, none and currentColor`, () => {
      const { container } = render(Clem, { expression: expression as keyof typeof WORDS });
      const used = new Set<string>();
      for (const el of container.querySelectorAll("svg, svg *")) {
        expect(el.getAttribute("style")).toBeNull();
        for (const attr of ["fill", "stroke"]) {
          const v = el.getAttribute(attr);
          if (v !== null) used.add(v.toLowerCase());
        }
      }
      expect(used.size).toBeGreaterThan(0);
      for (const v of used) expect(PALETTE, `colour ${v}`).toContain(v);
    });
  }

  it("has two equal claws (same shape twice, mirrored) in every expression", () => {
    for (const expression of Object.keys(WORDS)) {
      const { container, unmount } = render(Clem, { expression: expression as keyof typeof WORDS });
      const claws = container.querySelectorAll('[data-part="claw"]');
      // two claws per variant group, one group per expression
      expect(claws.length).toBe(2 * Object.keys(WORDS).length);
      const shapes = new Set([...claws].map((c) => c.querySelector("path")?.getAttribute("d")));
      expect(shapes.size).toBe(1);
      unmount();
    }
  });
});
