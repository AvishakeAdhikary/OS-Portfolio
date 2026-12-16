import { expect, test } from "@playwright/test";
import { isolate, signIn } from "./helpers.mjs";
import { checkSocialCard } from "./og.mjs";

const APPS = ["fileExplorer", "musicPlayer", "photos", "browser", "resume", "github", "certificates", "timeline", "email", "settings", "terminal", "about"];

test("boots, unlocks and reaches the desktop with a silent console", async ({ page }) => {
  const problems = await isolate(page);
  await page.goto("./");
  await signIn(page);
  await expect(page.locator(".desktop .icon-grid")).toBeVisible();
  expect(problems).toEqual([]);
});

for (const app of APPS) {
  test(`opens ${app}`, async ({ page }) => {
    const problems = await isolate(page);
    await page.goto("./");
    await signIn(page);
    await page.evaluate((id) => (location.hash = `#/app/${id}`), app);
    await expect(page.locator(".window").first()).toBeVisible();
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, "horizontal overflow").toBeLessThanOrEqual(1);
    expect(problems).toEqual([]);
  });
}

test("the sign-in PIN is the current year from the clock, never a fixed year", async ({ page }) => {
  const problems = await isolate(page);
  await page.clock.setFixedTime(new Date("2031-06-01T10:00:00Z"));
  await page.goto("./");
  await page.locator(".lock").waitFor({ timeout: 30_000 });
  await page.locator(".lock").click();
  await expect(page.getByText(/try 2031, or click Skip for Guest/)).toBeVisible();
  for (const d of "2026") await page.keyboard.type(d);
  await expect(page.getByText(/Wrong PIN/)).toBeVisible();
  // Regression: focus returns to the first box after a wrong PIN, so typing again just works.
  await expect(page.locator(".login input.pin").first()).toBeFocused();
  for (const d of "2031") await page.keyboard.type(d);
  await page.locator(".desktop").waitFor();
  expect(problems).toEqual([]);
});

// Facts come from the knowledge export (src/knowledge, synced and sha256-checked before each build).
import { readFileSync } from "node:fs";
const kb = (f) => JSON.parse(readFileSync(new URL(`../src/knowledge/v1/${f}`, import.meta.url), "utf8"));

test("the journey, profile and mail address come from the knowledge base", async ({ page }) => {
  const problems = await isolate(page);
  const person = kb("person.json").item;
  const email = kb("contact.json").items.find((c) => c.kind === "email").value;
  const events = kb("events.json").items;
  await page.goto("./");
  await signIn(page);
  await page.evaluate(() => (location.hash = "#/app/timeline"));
  for (const ev of events) await expect(page.locator(".v-card-wrap .card-title", { hasText: ev.title })).toBeVisible();
  await page.evaluate(() => (location.hash = "#/app/github"));
  await expect(page.locator(".gh-header p")).toHaveText(`@${person.profiles.github.handle} · ${person.headline}`);
  await expect(page.locator(".gh-header .links a", { hasText: "Blog" })).toHaveAttribute("href", person.profiles.blog.url);
  await page.evaluate(() => (location.hash = "#/app/email"));
  await expect(page.locator(".email input[readonly]")).toHaveValue(email);
  expect(problems).toEqual([]);
});

test("the résumé is the generated PDF from the knowledge export", async ({ page, request }) => {
  await isolate(page);
  await page.goto("./");
  await signIn(page);
  await page.evaluate(() => (location.hash = "#/app/resume"));
  const src = await page.locator(".window iframe, .window embed, .window object, .window a[href$='.pdf']").first().evaluate((el) => el.getAttribute("src") ?? el.getAttribute("data") ?? el.getAttribute("href"));
  const res = await request.get(new URL(src, page.url()).href);
  expect(res.status()).toBe(200);
  const { createHash } = await import("node:crypto");
  const manifest = kb("manifest.json");
  expect(createHash("sha256").update(await res.body()).digest("hex")).toBe(manifest.files["v1/documents/resume.pdf"].sha256);
});

// Design language: signal red is the default accent and every accent shade follows the
// visitor's choice (the accent picker stays).
const painted = (page, expr) => page.evaluate((e) => {
  const probe = document.createElement("div");
  probe.style.background = e;
  document.body.append(probe);
  const c = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const ctx = document.createElement("canvas").getContext("2d");
  ctx.fillStyle = c;
  ctx.fillRect(0, 0, 1, 1);
  return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
}, expr);

test("signal red is the default accent and its shades follow a chosen accent", async ({ page }) => {
  const problems = await isolate(page);
  await page.goto("./");
  await signIn(page);
  expect(await painted(page, "var(--accent)")).toEqual([251, 44, 54]);
  const strong = await painted(page, "var(--accent-strong)");
  expect(strong[0]).toBeGreaterThan(strong[1] + 100); // still red, darker than the accent
  expect(strong[0]).toBeLessThan(251);
  await page.evaluate(() => document.documentElement.style.setProperty("--accent", "#3ad29f"));
  const green = await painted(page, "var(--accent-strong)");
  expect(green[1]).toBeGreaterThan(green[0]); // derived shade follows the new accent
  expect(problems).toEqual([]);
});

test("the terminal uses the design language's mono face", async ({ page }) => {
  const problems = await isolate(page);
  await page.goto("./");
  await signIn(page);
  await page.evaluate(() => (location.hash = "#/app/terminal"));
  await expect(page.locator(".window").first()).toBeVisible();
  const family = await page.locator(".term").first().evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain("JetBrains Mono Variable");
  await expect.poll(() => page.evaluate(() => document.fonts.check('14px "JetBrains Mono Variable"'))).toBe(true);
  expect(problems).toEqual([]);
});

// The timeline carries every kind of journey entry the knowledge base has (work, publications,
// honors, ventures as well as education and life events) and filters by kind.
test("the timeline shows work, publications and honors, and filters by kind", async ({ page }) => {
  const problems = await isolate(page);
  const experience = kb("experience.json").items;
  const publications = kb("publications.json").items;
  await page.goto("./");
  await signIn(page);
  await page.evaluate(() => (location.hash = "#/app/timeline"));
  const cards = page.locator(".v-card-wrap .card");
  for (const x of experience) await expect(cards.filter({ hasText: x.role }).first()).toBeVisible();
  const pub = publications[0];
  const pubCard = cards.filter({ hasText: pub.title });
  await expect(pubCard.locator(".card-link")).toHaveAttribute("href", pub.url ?? `https://doi.org/${pub.doi}`);
  // Turning Work off hides every work entry and nothing else.
  const total = await cards.count();
  await page.locator(".timeline .chip", { hasText: "Work" }).click();
  await expect(cards).toHaveCount(total - experience.length);
  await expect(cards.filter({ hasText: experience[0].role })).toHaveCount(0);
  await page.locator(".timeline .chip", { hasText: "Work" }).click();
  await expect(cards).toHaveCount(total);
  // Every card is visible without scrolling into view first (reveal never hides content for good).
  await page.locator(".timeline .modes button", { hasText: "Horizontal" }).click();
  await expect(page.locator(".h-card").first()).toBeVisible();
  expect(problems).toEqual([]);
});

test("the taskbar is a labelled dock with the design language's signature", async ({ page }) => {
  const problems = await isolate(page);
  const person = kb("person.json").item;
  await page.goto("./");
  await signIn(page);
  const bar = page.getByRole("toolbar", { name: "Taskbar" });
  await expect(bar.getByRole("button", { name: "Start", exact: true })).toContainText(`~/${person.name.full.split(" ")[0].toLowerCase()}`);
  // Every dock button has an accessible name; opening an app marks it active.
  const apps = bar.locator(".tb-app");
  for (const label of await apps.evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))) expect(label).toBeTruthy();
  await apps.first().click();
  await expect(apps.first()).toHaveClass(/active/);
  await bar.getByRole("button", { name: "Show desktop" }).click();
  await expect(page.locator(".window.minimized")).toHaveCount(1);
  await bar.getByRole("button", { name: "Quick settings" }).click();
  await expect(page.getByRole("dialog", { name: "Quick settings" })).toBeVisible();
  expect(problems).toEqual([]);
});

test("motion and the CRT layer follow the settings and survive a reload", async ({ page }) => {
  const problems = await isolate(page);
  await page.goto("./");
  await signIn(page);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-motion", "full"); // Full by default
  await expect(page.locator(".crt-layer.scanlines")).toBeVisible();
  await page.evaluate(() => (location.hash = "#/app/settings"));
  await page.getByRole("radio", { name: "Reduced" }).click();
  await expect(html).toHaveAttribute("data-motion", "reduced");
  await page.getByLabel("Scanlines & vignette").uncheck();
  await expect(html).toHaveAttribute("data-crt", "off");
  await expect(page.locator(".crt-layer.scanlines")).toBeHidden();
  await page.reload();
  // The head script applies the saved choice before the app starts.
  await expect(html).toHaveAttribute("data-motion", "reduced");
  await expect(html).toHaveAttribute("data-crt", "off");
  expect(problems).toEqual([]);
});

test("boot waits for real work: a held asset holds the boot, fonts are loaded, pinned apps open at once", async ({ page }) => {
  const problems = await isolate(page);
  let release;
  const held = new Promise((r) => (release = r));
  await page.route(/lockscreen[^/]*\.webp$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("./");
  await expect(page.locator(".boot-footer")).toContainText(/fonts \d+\/\d+ · assets \d+\/\d+/);
  // While the lock-screen image is still downloading, boot cannot finish: no timer moves it on.
  await page.waitForTimeout(1500);
  await expect(page.locator(".boot")).toBeVisible();
  const pct = Number((await page.locator(".pct").textContent()).replace("%", ""));
  expect(pct).toBeLessThan(80);
  release();
  await signIn(page);
  expect(
    await page.evaluate(() => ['400 1em "Inter Variable"', '700 1em "JetBrains Mono Variable"', '400 1em "Geist Mono Variable"'].every((f) => document.fonts.check(f))),
    "the boot loaded the design language's fonts",
  ).toBe(true);
  await page.evaluate(() => (location.hash = "#/app/fileExplorer"));
  await expect(page.locator(".window").first()).toBeVisible();
  await expect(page.locator(".window .window-loading"), "preloaded at boot: no loading screen").toHaveCount(0);
  expect(problems).toEqual([]);
});

test("the page has a social card", async ({ request, browserName }) => {
  test.skip(browserName !== "chromium", "HTML check, browser-independent");
  await checkSocialCard(request, "./", { site: "https://avishakeadhikary.github.io/OS-Portfolio" });
});
