import { newPlayer } from "./test-player.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  deviceScaleFactor: process.env.CI ? 0.35 : 1,
  viewport: { width: 1280, height: 800 },
});
p.setDefaultTimeout(process.env.CI ? 30000 : 5000);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("response", (r) => {
  if (r.status() >= 400) errors.push([r.url(), r.status()]);
});
const click = (name) => p.getByRole("button", { name, exact: true }).click();
const chat = async (s) => {
  await p.fill("#idea", s);
  await p.press("#idea", "Enter");
};
const snapshot = async () => {
  await p.waitForSelector("text=✓ Opgeslagen");
  return p.evaluate(
    async () =>
      await (
        await fetch("/save", { headers: { "X-Plot": localStorage.plot } })
      ).json(),
  );
};
try {
  await p.goto(process.env.URL || "http://127.0.0.1:5067");
  await newPlayer(p, "builds");
  await p.waitForSelector("body>canvas");
  await chat("Organiseer een feestje met eten en drinken");
  await click("Plaatsen");
  assert.equal((await snapshot()).items.length, 4);
  await chat("Korting");
  await p.fill("#priceAnswer", "9,00");
  await click("Controleer");
  await p.waitForSelector("#feedback[data-outcome=success]");
  await click("Verder spelen");
  await click("Terug");
  assert.equal((await snapshot()).items.length, 0);
  await chat("tuin 5 bij 4");
  await click("Plaatsen");
  await click("Maak een hek");
  await click("De andere zijde");
  await p.fill("#prediction", "18");
  await click("Test");
  await click("Hek plaatsen");
  assert((await snapshot()).items[0].fence);
  await p.getByText("Patroon ontwerpen").click();
  await click("Nieuwe bloem");
  assert.equal((await snapshot()).items[0].pattern, "bloem");
  await click("Van dichtbij");
  await click("Eiland");
  await chat("een paars huis 3 bij 3");
  await click("Hoger");
  await click("Hoger");
  await click("Met dak");
  await p.mouse.click(440, 280);
  await click("Plaatsen");
  assert.equal((await snapshot()).items[1].floors, 3);
  await click("Kijk binnen");
  await click("Toon huis");
  await click("Trap op");
  await p.waitForSelector("#floorNav:visible");
  async function furnishFloor(floor) {
    await p.locator("#kit").click();
    assert(await p.locator("#floorNav").isHidden());
    await click("Binnen");
    await click("Stoel");
    await click("Plaatsen");
    const { items } = await snapshot();
    const chair = items.at(-1);
    assert.equal(chair.floor, floor);
    assert.equal(chair.houseId, items[1].id);
  }
  await furnishFloor(1);
  await click("Trap op");
  await p.waitForSelector('#floorNav:visible:has-text("2e verdieping")');
  await furnishFloor(2);
  await click("Trap af");
  await p.waitForSelector('#floorNav:visible:has-text("1e verdieping")');
  await click("Trap af");
  await p.waitForSelector('#floorNav[data-level="0"]', { state: "attached" });
  assert(await p.locator("#floorNav").isHidden());
  await p.reload();
  await p.waitForSelector("body>canvas");
  let interrupted = false;
  await p.route("**/save", async (route) => {
    if (!interrupted && route.request().method() === "PUT") {
      interrupted = true;
      await route.abort();
    } else await route.continue();
  });
  await chat("bank");
  await click("Draai");
  // Move the bench away from the bottom step, clear of the house wall.
  await p.mouse.move(530, 375);
  await p.mouse.down();
  await p.mouse.move(530, 520, { steps: 5 });
  await p.mouse.up();
  await click("Plaatsen");
  const savedItems = (await snapshot()).items;
  assert.equal(savedItems.at(-1).rot, 1);
  assert.deepEqual(
    savedItems.filter((o) => o.kind === "Stoel").map((o) => o.floor),
    [1, 2],
  );
  assert(interrupted);
  await p.reload();
  await p.waitForSelector("body>canvas");

  let downloads = 0;
  p.on("download", () => downloads++);
  const before = await p.evaluate(
    async () =>
      (
        await (
          await fetch("/save", { headers: { "X-Plot": localStorage.plot } })
        ).json()
      ).rev,
  );
  await click("Bewaar");
  assert.equal((await snapshot()).rev, before + 1);
  assert.equal(downloads, 0);
  assert.deepEqual(errors, []);
  console.log(
    "PASS compound AI project, undo, discount, perimeter fence, generated pattern, floors and furniture",
  );
} finally {
  if (process.env.SHOTS)
    await p.screenshot({ path: "/tmp/thinkle-builds.png" });
  await b.close();
}
