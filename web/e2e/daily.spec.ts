import { expect, test } from "@playwright/test";
import { whyNot } from "../src/copy/clem.ts";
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

test("tap targets", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Case 1 · Monday/)).toBeVisible();
  const buttons = page.getByRole("button");
  const n = await buttons.count();
  expect(n).toBeGreaterThan(10);
  for (let i = 0; i < n; i++) {
    const box = await buttons.nth(i).boundingBox();
    const label = (await buttons.nth(i).getAttribute("aria-label")) ?? (await buttons.nth(i).textContent());
    expect(box, `${label} has no box`).not.toBeNull();
    expect(box!.width, `${label} width`).toBeGreaterThanOrEqual(44);
    expect(box!.height, `${label} height`).toBeGreaterThanOrEqual(44);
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
