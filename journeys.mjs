import { newPlayer } from "./test-player.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({
  deviceScaleFactor: process.env.CI ? 0.35 : 1,
  viewport: { width: 1366, height: 768 },
});
const errors = [];
page.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message);
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.url(), r.status()]);
});
const url = process.env.URL || "http://127.0.0.1:5067";
const click = (name) => page.getByRole("button", { name, exact: true }).click();
const chat = async (msg) => {
  await page.fill("#idea", msg);
  await page.press("#idea", "Enter");
};
const shot = async (label) => {
  if (process.env.SHOTS) {
    await page.waitForTimeout(300);
    await page.screenshot({ path: "/tmp/thinkle-" + label + ".png" });
  }
};
const saved = () => page.waitForSelector("text=✓ Opgeslagen");
const feedback = async (type) => {
  await page.waitForSelector("#feedback[data-outcome=" + type + "]");
};
page.setDefaultTimeout(process.env.CI ? 30000 : 4500);
try {
  await page.goto(url);
  await newPlayer(page, "journeys");
  await page.waitForSelector("body>canvas");
  await shot("start");
  await chat("een tuin 5 bij 4");
  await click("Plaatsen");
  await saved();
  await chat("Breuken");
  for (let i = 1; i <= 9; i++) await click("Vak " + i);
  await click("Controleer");
  await feedback("retry");
  await shot("garden");
  await click("Vak 10");
  await click("Controleer");
  await feedback("success");
  assert.match(await page.innerText(".legend"), /1\/2 = 0,5 = 50%/);
  await click("Bewaar ontwerp");
  await saved();
  await shot("gardenDone");
  await chat("Procenten");
  await click("Help");
  await click("Verder spelen");
  await chat("Oppervlakte");
  await page.fill("#prediction", "16");
  await click("Test");
  await feedback("retry");
  await shot("area");
  await page.fill("#prediction", "20");
  await click("Test");
  await feedback("success");
  await click("Verder bouwen");
  await chat("pizzafeest");
  await page.mouse.click(475, 270);
  await click("Plaatsen");
  await saved();
  await chat("Kommagetallen");
  await page.locator(".pizza").click({ position: { x: 97, y: 35 } });
  await click("Vergelijk");
  assert.match(await page.innerText(".legend"), /1\/10 = 0,1 = 10%/);
  await shot("pizza");
  await click("Serveer");
  await saved();
  await chat("Geld");
  await page.fill("#priceAnswer", "8");
  await click("Controleer");
  await feedback("retry");
  await page.fill("#priceAnswer", "10,00");
  await click("Controleer");
  await feedback("success");
  await click("Verder spelen");
  await chat("Delen");
  await page.fill("#priceAnswer", "5");
  await click("Controleer");
  await feedback("success");
  await click("Verder spelen");
  await chat("Vermenigvuldigen");
  await page.fill("#priceAnswer", "8");
  await click("Controleer");
  await feedback("success");
  await click("Verder spelen");
  await chat("achtbaan");
  await click("Bewaar idee: Achtbaan");
  await click("Bouwen");
  await click("Accessoires");
  await click("Kleding");
  await page.getByText("›", { exact: true }).first().click();
  await saved();
  await click("Klaar");
  await page.reload();
  await page.waitForSelector("body>canvas");
  const snapshot = await page.evaluate(
    async () =>
      await (
        await fetch("/save", { headers: { "X-Plot": localStorage.plot } })
      ).json(),
  );
  assert.equal(snapshot.items[0].parts.length, 10);
  assert.equal(snapshot.items[1].parts.length, 1);
  assert.equal(snapshot.look.style, 1);
  await shot("world");
  await click("Instellingen");
  await page.selectOption("#language", "en");
  await page.waitForSelector("html[lang=en] body>canvas");
  await click("My island");
  await page.getByRole("button", { name: /^Pizza ·/ }).click();
  await click("Money");
  assert.match(await page.innerText("#panel"), /How much change/);
  await page.fill("#priceAnswer", "5.00");
  await click("Check");
  await feedback("success");
  await click("Keep playing");
  await chat("a pink house 6 by 4");
  assert.match(await page.innerText("#panel"), /Width 6 m/);
  await click("Cancel");
  await click("Settings");
  await page.selectOption("#language", "nl");
  await page.waitForSelector("html[lang=nl] body>canvas");
  assert.match(await page.innerText("#panel"), /Tuin ·/);
  if (process.env.TEST_DB) {
    const island = await page.evaluate(() => localStorage.plot);
    await page.goto(url + "/admin");
    await page.fill(
      "input",
      await readFile(process.env.TEST_DB + ".parent", "utf8"),
    );
    await click("Open overzicht");
    await click("Leerinzichten");
    await page.getByLabel("Speler", { exact: true }).selectOption(island);
    await page.getByText("Recente fouten").waitFor();
    assert.match(await page.locator("main").innerText(), /Te laag/);
    assert.match(
      await page.locator("main").innerText(),
      /Na een fout alsnog opgelost\s+([2-9]|[1-9]\d+) van/,
    );
    await click("Bouwideeën");
    await page.waitForSelector("text=Goedgekeurd");
    await shot("admin");
    await click("Goedgekeurd");
  }
  assert.deepEqual(errors, []);
  console.log(
    "Garden, decimal comma, pizza, feedback, arithmetic, appearance and storage PASS",
  );
} finally {
  await shot("end");
  await browser.close();
}
