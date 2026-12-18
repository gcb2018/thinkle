import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const { URL: url, TEST_DB } = process.env;
assert(
  TEST_DB?.includes("thinkle-check-") && url.startsWith("http://127.0.0.1:"),
);
const password = await readFile(TEST_DB + ".parent", "utf8");
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ deviceScaleFactor: process.env.CI ? 0.35 : 1 });
  p.setDefaultTimeout(process.env.CI ? 30000 : 7500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(url + "/parents");
  assert.equal(p.url(), url + "/admin");
  await click("English");
  await p.getByPlaceholder("Parent password").fill(password);
  await click("Open dashboard");
  for (const page of [
    "Learning insights",
    "Devices",
    "Learning records",
    "Ideas",
    "Settings",
    "Players",
  ]) {
    await click(page);
    await p.getByRole("heading", { name: page, exact: true }).waitFor();
  }
  await click("Nederlands");
  await p.getByRole("heading", { name: "Spelers", exact: true }).waitFor();
  await click("English");
  p.once("dialog", (d) => d.accept("Sample player"));
  await click("New player");
  const row = p.locator("tr").filter({ hasText: "Sample player" });
  const avatar = row.locator(".changeAvatar img");
  const old = await avatar.getAttribute("src");
  await row.getByRole("button", { name: "Next avatar" }).click();
  await row.locator('.changeAvatar img:not([src="' + old + '"])').waitFor();
  p.once("dialog", (d) => d.accept("2940"));
  await row.getByText("Set PIN").click();
  await row.getByText("Change PIN").waitFor();
  let code;
  p.once("dialog", (d) => {
    code = d.defaultValue();
    d.accept();
  });
  await row.getByText("Link code").click();
  await p.waitForTimeout(300);
  assert.match(code, /^[a-f0-9]{12}$/);
  await p.goto(url);
  await click("Link with code");
  await p.locator(".pickForm input").fill(code);
  await click("Play");
  await p.getByPlaceholder("PIN").fill("2940");
  await click("Play");
  await p.waitForSelector("body>canvas");
  const original = await p.evaluate(() => localStorage.plot);
  await p.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await p.context().clearCookies();
  await p.goto(url);
  await p.locator(".pickTile").filter({ hasText: "Sample player" }).click();
  await p.getByPlaceholder("PIN").fill("0000");
  await click("Spelen");
  await p.locator(".pickError").filter({ hasText: "Controleer" }).waitFor();
  assert.equal(await p.locator("body>canvas").count(), 0);
  await p.getByPlaceholder("PIN").fill("2940");
  await click("Spelen");
  await p.waitForSelector("body>canvas");
  assert.equal(await p.evaluate(() => localStorage.plot), original);
  assert.equal(
    await p.evaluate(() =>
      fetch("/save", { headers: { "X-Plot": localStorage.plot } }).then(
        (r) => r.status,
      ),
    ),
    403,
  );
  assert.deepEqual(errors, []);
  console.log("PASS English dashboard, create, link, PIN and isolation");
} finally {
  await b.close();
}
