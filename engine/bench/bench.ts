import { build } from "esbuild";
import { chromium } from "playwright";

const LIMIT_MS = 50;
const HINT_SCENARIO = "hint, 8 clues";
const HINT_LIMIT_MS = 200;
const EXPECTED_SCENARIOS = 4;
const limitFor = (scenario: string): number => (scenario === HINT_SCENARIO ? HINT_LIMIT_MS : LIMIT_MS);
const RATE = 6;

const out = await build({
  entryPoints: [new URL("./page.ts", import.meta.url).pathname],
  bundle: true,
  format: "esm",
  platform: "browser",
  write: false,
});
const js = out.outputFiles[0]!.text.replaceAll("</script", "<\\/script");

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  page.on("pageerror", (e) => {
    console.error(`page error: ${e.message}`);
    process.exit(2);
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: RATE });
  await page.setContent(`<!doctype html><script type="module">${js}</script>`);
  await page.waitForFunction(() => window.__results !== undefined, undefined, { timeout: 120_000 });
  const results = await page.evaluate(() => window.__results!);
  console.table(results.map((r) => ({ scenario: r.scenario, "median ms": Number(r.medianMs.toFixed(2)) })));
  const malformed =
    results.length !== EXPECTED_SCENARIOS ||
    !results.some((r) => r.scenario === HINT_SCENARIO) ||
    results.some((r) => !Number.isFinite(r.medianMs));
  const slow = results.filter((r) => !(r.medianMs <= limitFor(r.scenario)));
  if (malformed) {
    console.error(`FAIL: expected ${EXPECTED_SCENARIOS} scenarios with finite medians, got ${JSON.stringify(results)}`);
    process.exitCode = 1;
  } else if (slow.length > 0) {
    console.error(`FAIL: ${slow.map((r) => `${r.scenario} (limit ${limitFor(r.scenario)} ms)`).join(", ")} over limit at ${RATE}x throttle`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: analyse medians <= ${LIMIT_MS} ms, ${HINT_SCENARIO} <= ${HINT_LIMIT_MS} ms at ${RATE}x throttle`);
  }
} finally {
  await browser.close();
}
