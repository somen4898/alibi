import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseMap, type CaseFile, type Status } from "../src/lib/engine.ts";
import { createGame, replaySteps } from "../src/game/model.ts";
import type { PlayerData } from "../src/lib/storage.ts";

const repo = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

/** The engine's replay path for a committed case: who to mark, in order, and how. */
export function solvePath(caseId: string): { name: string; status: Status }[] {
  const file = readJson(join(repo, "cases", `${caseId}.json`)) as CaseFile;
  const map = parseMap(readJson(join(repo, "engine/maps", `${file.map}.json`)));
  const game = createGame({ file, map });
  return replaySteps(game).map((s) => ({ name: game.people.find((p) => p.pos === s.pos)!.name, status: s.status }));
}

const focusedLabel = (page: Page) => page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? "");
const onBoard = (page: Page) => page.evaluate(() => document.activeElement?.hasAttribute("data-pos") ?? false);

/**
 * Tabs (up to 60 times) until `name` has focus. The board is one tab stop (roving focus), so once Tab
 * lands on any person, the arrow keys search the board from Home, as a keyboard player would.
 */
export async function focusPerson(page: Page, name: string): Promise<void> {
  const hit = async () => (await focusedLabel(page)).startsWith(`${name},`);
  for (let i = 0; i < 60; i++) {
    if (await hit()) return;
    if (await onBoard(page)) break;
    await page.keyboard.press("Tab");
  }
  if (await hit()) return;
  if (!(await onBoard(page))) throw new Error(`Tab never reached the board looking for ${name}`);
  await page.keyboard.press("Home");
  if (await hit()) return;
  const seen = new Set([await focusedLabel(page)]);
  let frontier: string[][] = [[]];
  while (frontier.length > 0) {
    const next: string[][] = [];
    for (const path of frontier) {
      for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
        await page.keyboard.press("Home");
        for (const k of [...path, key]) await page.keyboard.press(k);
        if (await hit()) return;
        const label = await focusedLabel(page);
        if (!seen.has(label)) {
          seen.add(label);
          next.push([...path, key]);
        }
      }
    }
    frontier = next;
  }
  throw new Error(`${name} is not reachable by keyboard`);
}

export async function markByKeyboard(page: Page, name: string, status: Status): Promise<void> {
  await focusPerson(page, name);
  await page.keyboard.press(status === "innocent" ? "h" : "f");
}

const RETURNING: PlayerData = {
  version: 1,
  results: {},
  settings: { highContrast: false, reduceMotion: false },
  tutorialSeen: true,
};

/** Fixes the browser's clock and seeds player data (a returning player by default) before any page script. */
export async function freshDay(page: Page, isoInstant: string, data: PlayerData = RETURNING): Promise<void> {
  await page.clock.setFixedTime(isoInstant);
  // Seed once: a reload must keep whatever the page itself saved since.
  await page.addInitScript((d) => {
    if (localStorage.getItem("whelkwise:v1:data") === null) localStorage.setItem("whelkwise:v1:data", JSON.stringify(d));
  }, data);
}

export async function expectNoAxeViolations(page: Page): Promise<void> {
  // Audit the settled screen: mid-fade colours (the sheet's entrance) are not what the player reads.
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations).toEqual([]);
}
