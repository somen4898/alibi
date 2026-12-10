import { expect, test } from "@playwright/test";
import { useful, whyNot } from "../src/copy/clem.ts";
import { UI } from "../src/copy/ui.ts";
import { VOCAB, type CaseFile } from "../src/lib/engine.ts";
import { expectNoAxeViolations, focusPerson, freshDay, markByKeyboard, solvePath } from "./helpers.ts";
import { readFileSync } from "node:fs";

const MONDAY = "2026-12-14";
const path = solvePath(MONDAY);
const cast = (JSON.parse(readFileSync(new URL(`../../cases/${MONDAY}.json`, import.meta.url), "utf8")) as CaseFile).people.map((p) => p.name);
const other = (s: "innocent" | "guilty") => (s === "innocent" ? "guilty" : "innocent");

test.beforeEach(async ({ page }) => {
  await freshDay(page, "2026-12-14T12:00:00Z");
});

test("plays the Monday case by keyboard with resume", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  const half = Math.floor(path.length / 2);
  for (const step of path.slice(0, half)) await markByKeyboard(page, step.name, step.status);
  await page.reload();
  for (const step of path.slice(0, half)) {
    await expect(page.getByRole("button", { name: new RegExp(`^${step.name},.*${VOCAB[step.status].label}$`) })).toBeVisible();
  }
  for (const step of path.slice(half)) await markByKeyboard(page, step.name, step.status);
  await expect(page.getByText(UI.sorted)).toBeVisible();
});

test("blocked move shows Why not without an arrangement", async ({ page }) => {
  await page.goto("/");
  const first = path[0]!;
  const marked = page.getByRole("button", { name: /, (Honest|Fiddler)$/ });
  const before = await marked.count();
  await focusPerson(page, first.name);
  await page.keyboard.press(other(first.status) === "innocent" ? "h" : "f");
  await expect(page.getByRole("dialog").getByText(UI.notProvenYet)).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: UI.whyNot })).toBeFocused();
  await page.keyboard.press("Enter");
  const status = page.getByRole("status");
  await expect(status).toHaveText(new RegExp(`^${whyNot(first.name, first.status).replace(/[.?]/g, "\\$&")} `));
  const said = (await status.textContent()) ?? "";
  for (const name of cast.filter((n) => n !== first.name)) expect(said).not.toContain(name);
  expect(await marked.count()).toBe(before);
});

test("production ignores ?date=", async ({ page }) => {
  await page.goto("/?date=2026-12-15");
  await expect(page.getByText(/Monday/)).toBeVisible();
});

async function expectTargets(page: import("@playwright/test").Page, where: string) {
  const buttons = page.getByRole("button");
  const n = await buttons.count();
  for (let i = 0; i < n; i++) {
    const b = buttons.nth(i);
    const box = await b.boundingBox();
    const label = `${where}: ${(await b.getAttribute("aria-label")) ?? (await b.textContent())}`;
    expect(box, `${label} has no box`).not.toBeNull();
    expect(box!.width, `${label} width`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `${label} height`).toBeGreaterThanOrEqual(44);
  }
  return n;
}

test("tap targets: case screen, open sheet, blocked, hint strip and Clem's line", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  expect(await expectTargets(page, "case screen")).toBeGreaterThan(10);

  const first = path[0]!;
  await focusPerson(page, first.name);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectTargets(page, "sheet");
  await page.keyboard.press(other(first.status) === "innocent" ? "h" : "f");
  await page.getByRole("button", { name: UI.whyNot }).click();
  await expectTargets(page, "blocked");
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: UI.askClem }).click();
  await expect(page.getByRole("button", { name: UI.nextHint })).toBeVisible();
  await expectTargets(page, "hint strip");
  await page.getByRole("group", { name: UI.clemStrip }).getByRole("button", { name: UI.close }).click();

  // Mark along the path until Clem says his one line (in his strip; the status region says it too).
  const line = page.getByRole("group", { name: UI.clemStrip }).getByText(useful);
  for (const step of path) {
    await markByKeyboard(page, step.name, step.status);
    // The mark and Clem's line render together; wait for the mark before looking for the line.
    await expect(page.getByRole("button", { name: new RegExp(`^${step.name},.*${VOCAB[step.status].label}$`) })).toBeVisible();
    if (await line.isVisible()) break;
  }
  await expect(line).toBeVisible();
  await expectTargets(page, "Clem's line");
});

test("the board sits under the sea and the slack goes to the clues", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  const m = await page.evaluate(() => {
    const board = document.querySelector(".board")!.getBoundingClientRect();
    const tops = [...document.querySelectorAll("[data-pos]")].map((g) => g.getBoundingClientRect());
    const panel = document.querySelector('[aria-label="Clues"]')!.parentElement!.getBoundingClientRect();
    return { topGap: Math.min(...tops.map((r) => r.top)) - board.top, bottomGap: board.bottom - Math.max(...tops.map((r) => r.bottom)), panel: panel.height };
  });
  expect(m.topGap).toBeLessThanOrEqual(40 + 18 + 1);
  expect(m.bottomGap).toBeLessThanOrEqual(60);
  expect(m.panel).toBeGreaterThan(200);
});

test("the sheet never hides its person, and covers nobody when there is room", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  for (const { name } of path.slice(0, 4)) {
    await focusPerson(page, name);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("dialog")).toBeVisible();
    const r = await page.evaluate((n) => {
      const sheet = document.querySelector('[role="dialog"]')!.getBoundingClientRect();
      const hit = (b: DOMRect) => b.bottom > sheet.top && b.top < sheet.bottom && b.right > sheet.left && b.left < sheet.right;
      const tokens = [...document.querySelectorAll<SVGGElement>("[data-pos]")];
      const own = tokens.find((g) => g.getAttribute("aria-label")!.startsWith(`${n},`))!;
      return { ownCovered: hit(own.getBoundingClientRect()), covered: tokens.filter((g) => g !== own && hit(g.getBoundingClientRect())).length };
    }, name);
    expect(r.ownCovered, `${name}'s own token`).toBe(false);
    expect(r.covered, `people covered by ${name}'s sheet`).toBe(0);
    await page.keyboard.press("Escape");
  }
});

test("axe: case screen and open sheet", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  await expectNoAxeViolations(page);
  const first = path[0]!;
  await focusPerson(page, first.name);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expectNoAxeViolations(page);
  await page.keyboard.press(other(first.status) === "innocent" ? "h" : "f");
  await page.getByRole("button", { name: UI.whyNot }).click();
  await expect(page.getByRole("button", { name: UI.whyNot })).toHaveAttribute("aria-expanded", "true");
  await expectNoAxeViolations(page);
});
