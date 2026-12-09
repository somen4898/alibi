import { build } from "esbuild";
import { chromium } from "playwright";

const LIMIT_MS = 50;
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
  const slow = results.filter((r) => r.medianMs > LIMIT_MS);
  if (slow.length > 0) {
    console.error(`FAIL: ${slow.map((r) => r.scenario).join(", ")} over ${LIMIT_MS} ms at ${RATE}x throttle`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: all medians <= ${LIMIT_MS} ms at ${RATE}x throttle`);
  }
} finally {
  await browser.close();
}
