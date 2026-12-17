import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.URL || "http://127.0.0.1:5167";
const db = process.env.TEST_DB || "/private/tmp/thinkle-playtest.sqlite";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1366, height: 768 } });
p.setDefaultTimeout(11000);
p.on("pageerror", (err) => console.error(err.message));
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text().slice(0, 200));
});
try {
  assert.equal((await p.request.get(url + "/dev/notes")).status(), 401);
  await p.goto(url + "/");
  await p.waitForSelector("body>canvas");
  await p.keyboard.press("F1");
  assert.equal(await p.locator("#report").count(), 0);
  await p.goto(url + "/dev");
  await p.fill("input", await readFile(db + ".parent", "utf8"));
  await p.click("button");
  await p.waitForSelector("#newNote");
  await p.fill("#idea", "huis");
  await p.press("#idea", "Enter");
  await p.waitForSelector("text=1 laag / lagen");
  await p.keyboard.press("F1");
  await p.waitForSelector("#note");
  await p.keyboard.type("wasd");
  await p.keyboard.press("Escape");
  await p.waitForSelector("#report", { state: "hidden" });
  await p.keyboard.press("F1");
  await p.waitForSelector("#note");
  const pos = await p.locator("#photo").boundingBox();
  const target = await p
    .getByText("1 laag / lagen", { exact: true })
    .boundingBox();
  const x = pos.x + ((target.x + 30) * pos.width) / 1366,
    y = pos.y + ((target.y + 10) * pos.height) / 768;
  await p.mouse.move(x - 100, y - 32);
  await p.mouse.down();
  await p.mouse.move(x, y, { steps: 4 });
  await p.mouse.up();
  await p.fill(
    "#note",
    "In the house placement preview, replace “1 laag / lagen” with “1 laag” for one floor and “2 lagen” or “3 lagen” for multiple floors. Keep the existing floor controls.",
  );
  await p.screenshot({ path: "/private/tmp/thinkle-report-check.png" });
  if (process.env.RELEASE_TEST === "yes") await p.press("#note", "Enter");
  else await p.click("#saveNote");
  await p.waitForSelector("#report", { state: "hidden", timeout: 45000 });
  await p.click("#inbox");
  await p.waitForSelector(".item");
  console.log((await p.innerText(".item:first-child")).slice(0, 200));
  await p.locator(".item:first-child img").evaluate((i) => i.decode());
} finally {
  await p.screenshot({ path: "/private/tmp/thinkle-report-result.png" });
  await b.close();
}
