import { chromium } from "playwright";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
const errors = [];
page.on("pageerror", (err) => {
  errors.push(err.message);
  console.error(err.message);
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.url(), r.status()]);
});
const url = process.env.URL || "http://10.0.1.148:5067";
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
page.setDefaultTimeout(4500);
try {
  await page.goto(url);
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
  await click("🧰 Bouwen ▾");
  await click("✨ Accessoires");
  await click("✿ Kleding");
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
  if (process.env.TEST_DB) {
    await page.goto(url + "/ouders");
    await page.fill(
      "input",
      await readFile(process.env.TEST_DB + ".parent", "utf8"),
    );
    await click("Open overzicht");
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
