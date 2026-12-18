import { newPlayer } from "../test-player.mjs";
import { chromium } from "playwright";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const url = process.env.URL || "http://127.0.0.1:5167";
const db = process.env.TEST_DB || "/private/tmp/thinkle-playtest.sqlite";
if (!url.startsWith("http://127.0.0.1:") || !db.startsWith("/private/tmp/"))
  throw Error("Use an isolated developer server");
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
  await newPlayer(p, "dev/check");
  await p.waitForSelector("body>canvas");
  await p.keyboard.press("F1");
  assert.equal(await p.locator("#report").count(), 0);
  await p.goto(url + "/dev");
  await p.fill("input", await readFile(db + ".parent", "utf8"));
  await p.click("button");
  await p.locator(".pickTile").first().click();
  await p.waitForSelector("#newNote");
  await p.fill("#idea", "huis");
  await p.press("#idea", "Enter");
  await p.waitForSelector("text=1 laag / lagen");
  await p.keyboard.press("F1");
  const frame = () =>
    p.evaluate(async () => {
      const { captureFrame } = await import("/dev/game.js");
      return captureFrame().context;
    });
  const start = await frame();
  await p.evaluate(() => console.error("Example error token=123456"));
  await p.waitForSelector("#note");
  await p.keyboard.type("wasd");
  await p.keyboard.down("ArrowLeft");
  await p.waitForTimeout(500);
  await p.keyboard.up("ArrowLeft");
  const after = await frame();
  assert.deepEqual(start.player, after.player);
  assert.deepEqual(start.camera, after.camera);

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
  await p.fill("#note", "Local UI smoke test (do not release)");
  const [r] = await Promise.all([
    p.waitForResponse(
      (r) => r.url().endsWith("/dev/notes") && r.request().method() === "POST",
    ),
    p.click("#saveNote"),
  ]);
  const { id } = await r.json();
  const item = (await (await p.request.get(url + "/dev/notes")).json()).find(
    (n) => n.id === id,
  );
  assert.equal(item.status, "saved");
  const data = JSON.parse(
    await readFile(".devnotes/" + id + "/" + item.stamp + ".json", "utf8"),
  );
  assert.equal(data.context.annotations.length, 1);
  assert.equal(data.context.draft.kind, "Huis");
  assert.equal(data.context.errors.at(-1), "Example error [redacted]");
  assert.equal(data.context.seed, 81491);
  await p.waitForSelector("#report", { state: "hidden", timeout: 45000 });
  await p.click("#inbox");
  await p.waitForSelector(".item");
  const boxes = p.locator(".item input[type=checkbox]");
  if ((await boxes.count()) > 1) {
    await boxes.first().check();
    await boxes.nth(1).check();
    const batch = p.getByText("Fix selected", { exact: true });
    assert(await batch.isEnabled());
    p.once("dialog", (dialog) => dialog.dismiss());
    await batch.click();
    assert.equal(await boxes.count(), await p.locator(".item").count());
  }
  console.log((await p.locator(".item").first().innerText()).slice(0, 200));
  await p
    .locator(".item img")
    .first()
    .evaluate((i) => i.decode());
  await p.keyboard.press("Escape");
  await p.click("#signOut");
  await p.waitForURL(url + "/");
  assert.equal((await p.request.get(url + "/dev/notes")).status(), 401);
} finally {
  await p.screenshot({ path: "/private/tmp/thinkle-report-result.png" });
  await b.close();
}
