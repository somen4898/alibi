import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/svelte";
import { compile } from "svelte/compiler";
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

  it("two equal claws: in every expression the claws are mirrored with equal scale", () => {
    // effective x/y scale of an element, multiplying scale() factors up to the svg root
    const effectiveScale = (el: Element): [number, number] => {
      let sx = 1;
      let sy = 1;
      for (let n: Element | null = el; n && n.tagName.toLowerCase() !== "svg"; n = n.parentElement) {
        for (const m of (n.getAttribute("transform") ?? "").matchAll(/scale\(\s*(-?[\d.]+)(?:[\s,]+(-?[\d.]+))?\s*\)/g)) {
          const x = Number(m[1]);
          sx *= x;
          sy *= m[2] === undefined ? x : Number(m[2]);
        }
      }
      return [sx, sy];
    };
    const { container } = render(Clem, { expression: "watching" });
    for (const expression of Object.keys(WORDS)) {
      const layer = container.querySelector(`[data-expression="${expression}"]`)!;
      const claws = [...layer.querySelectorAll('[data-part="claw"]')];
      expect(claws, expression).toHaveLength(2);
      const [left, right] = claws.map(effectiveScale) as [[number, number], [number, number]];
      expect(left[0], expression).toBeGreaterThan(0);
      expect(right[0], expression).toBeCloseTo(-left[0]);
      expect(right[1], expression).toBeCloseTo(left[1]);
    }
  });

  it("swapping expression moves the active layer and only that one is active", async () => {
    const { container, rerender } = render(Clem, { expression: "watching" });
    const active = () => [...container.querySelectorAll('[data-active="true"]')].map((e) => e.getAttribute("data-expression"));
    expect(active()).toEqual(["watching", "watching"]);
    await rerender({ expression: "shrug" });
    expect(active()).toEqual(["shrug", "shrug"]);
    expect(screen.getByRole("img", { name: /shrugging/ })).toBeInTheDocument();
  });

  it("switches the crossfade off for reduced motion (media query and [data-motion=reduce])", () => {
    const source = readFileSync(resolve(process.cwd(), "src/components/Clem.svelte"), "utf8");
    const css = compile(source, { filename: "Clem.svelte", css: "external" }).css?.code ?? "";
    expect(css).toMatch(/\.expr[^{}]*\{[^}]*transition:\s*opacity/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce\)\s*\{[^}]*\.expr[^{}]*\{[^}]*transition:\s*none/);
    expect(css).toMatch(/\[data-motion="reduce"\][^{}]*\.expr[^{}]*\{[^}]*transition:\s*none/);
  });
});
