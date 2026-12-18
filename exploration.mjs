import { newPlayer } from "./test-player.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
p.setDefaultTimeout(7500);
p.on("pageerror", console.error);
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const shot = async (n) => {
  if (process.env.SHOTS) await p.screenshot({ path: "/tmp/exp-" + n + ".png" });
};
const position = async () =>
  p.evaluate(() => JSON.parse(localStorage["thinkle.position"] || "null"));
const trip = async (name) => {
  await click("Kaart");
  await click(name);
};
try {
  await p.goto(process.env.URL || "http://127.0.0.1:5167");
  await newPlayer(p, "exploration");
  await p.waitForSelector("body>canvas");
  await p.waitForTimeout(600);
  await shot("start");
  await click("Bouwen");
  await shot("tools");
  await click("Bouwen");
  await p.keyboard.down("ArrowLeft");
  await p.waitForTimeout(900);
  await p.keyboard.up("ArrowLeft");
  await p.waitForFunction(() => !!localStorage["thinkle.position"]);
  console.log(await position());
  assert((await position())[0] < 9);
  await p.mouse.move(600, 365);
  await p.mouse.down();
  await p.mouse.move(930, 180, { steps: 5 });
  await p.mouse.up();
  await shot("orbit");
  await click("Kaart");
  await shot("map");
  await click("Sneeuwtop");
  await p.waitForTimeout(7000);
  await shot("walk");
  await p.waitForFunction(
    () => JSON.parse(localStorage["thinkle.position"])[1] === -34,
    null,
    { timeout: 35000 },
  );
  await shot("summit");
  await click("Bouwen");
  await click("Buiten");
  await click("Tuin");
  await click("Plaatsen");
  await p.waitForSelector("text=✓ Opgeslagen");
  await p.waitForSelector("#invite:not([hidden])");
  await shot("invite");
  await click("Ja, leuk!");
  await p.waitForSelector(".patch");
  await click("Verder spelen");
  await trip("Meer");
  await p.waitForFunction(
    () => JSON.parse(localStorage["thinkle.position"])[0] === -26,
    null,
    { timeout: 40000 },
  );
  await shot("lake");
  console.log("PASS island routes, keyboard, garden and Pip");
} finally {
  await shot("last");
  await browser.close();
}
