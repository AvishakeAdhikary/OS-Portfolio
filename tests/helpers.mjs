// Shared steps: stub third-party hosts, collect console problems, sign in as guest.
const REPOS = Array.from({ length: 4 }, (_, i) => ({
  name: `fixture-${i}`, full_name: `AvishakeAdhikary/fixture-${i}`, html_url: `https://github.com/AvishakeAdhikary/fixture-${i}`,
  description: "Fixture repository", language: "Python", stargazers_count: i, forks_count: 0, updated_at: "2026-11-01T00:00:00Z", fork: false,
}));

export async function isolate(page) {
  const problems = [];
  page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && problems.push(`${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && new URL(r.url()).hostname === "localhost") problems.push(`${r.status()}: ${r.url()}`);
  });
  // The site embeds or calls other sites (GitHub API, the browser app's pages): answer
  // locally so tests depend on nothing outside this repository.
  await page.route((url) => url.hostname !== "localhost", (route) => {
    const url = new URL(route.request().url());
    if (url.hostname === "api.github.com") return route.fulfill({ json: url.pathname.endsWith("/repos") ? REPOS : { login: "AvishakeAdhikary", public_repos: 4, followers: 0 } });
    return route.fulfill({ status: 200, contentType: "text/html", body: "<!doctype html><title>offline</title>" });
  });
  return problems;
}

export async function signIn(page) {
  await page.locator(".lock").waitFor({ timeout: 30_000 });
  await page.locator(".lock").click();
  await page.getByRole("button", { name: /Sign in as Guest/ }).click();
  await page.locator(".desktop").waitFor();
}
