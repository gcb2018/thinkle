import { newPlayer } from "./test-player.mjs";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.URL;
assert(url && process.env.TEST_DB, "Use an isolated URL and TEST_DB");
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ deviceScaleFactor: process.env.CI ? 0.35 : 1 });
  p.setDefaultTimeout(process.env.CI ? 30000 : 10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(url);
  await newPlayer(p, "admin-browser");
  await p.waitForSelector("body>canvas");
  await click("Instellingen");
  await p.waitForTimeout(1500);
  const sent = p.waitForResponse((r) => r.url().endsWith("/playtime"));
  await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  assert.equal((await sent).status(), 200);
  await p.goto(url + "/admin");
  await p.fill(
    "input",
    await readFile(process.env.TEST_DB + ".parent", "utf8"),
  );
  await click("Open overzicht");
  await p.waitForSelector("td:text('Computer')");
  await click("Spelers");
  p.once("dialog", (d) => d.accept("Testspeler"));
  await click("Bijnaam");
  await p.waitForSelector("td:text('Testspeler')");
  await click("Apparaten");
  await p.waitForSelector("td:text('Computer')");
  await p.setViewportSize({ width: 375, height: 800 });
  for (const name of [
    "Leergegevens",
    "Bouwideeën",
    "Instellingen",
    "Overzicht",
    "Spelers",
  ]) {
    await click(name);
    await p.getByRole("heading", { name, exact: true }).waitFor();
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
  }
  p.once("dialog", (d) => d.accept());
  await click("Wis speeltijd");
  await p.getByText("Wis speeltijd").waitFor({ state: "hidden" });
  await click("Overzicht");
  await p.getByText(/Nog geen speeltijd/).waitFor();
  assert.deepEqual(errors, []);
  console.log("Admin browser checks passed");
} finally {
  await b.close();
}
