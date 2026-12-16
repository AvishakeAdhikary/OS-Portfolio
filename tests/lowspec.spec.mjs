import { test } from "@playwright/test";
import { assertBudget, measure, prepare } from "./lowspec.mjs";
import { isolate, signIn } from "./helpers.mjs";

// CPU 4x slower, software GL, laptop viewport: boot -> lock -> guest sign-in -> desktop,
// then open the Photos app (the heaviest image grid). Measured locally over 10 runs:
// LCP 0.9-1.5 s, INP 32-200 ms (the guest sign-in click mounts the desktop), longest
// task 131-333 ms (first evaluation of the app bundle), heap about 4 MB, 173 DOM nodes.
const BUDGET = { lcp: 2500, inp: 300, maxLongTask: 400, heapMB: 40, domNodes: 1500, webglContexts: 0 };

test("boot to desktop and Photos stay inside the low-spec budget", async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await isolate(page);
  const probe = await prepare(page, { cpu: 4 });
  const t0 = Date.now();
  await page.goto("./");
  await signIn(page);
  const desktopMs = Date.now() - t0;
  await page.evaluate(() => (location.hash = "#/app/photos"));
  await page.locator(".window").first().waitFor();
  await page.waitForTimeout(1500);
  const m = await measure(page, probe);
  console.log(`low-spec OS: desktop in ${desktopMs} ms ${JSON.stringify(m)}`);
  assertBudget(m, BUDGET);
  if (probe.console.length) throw new Error(probe.console.join("\n"));
});
