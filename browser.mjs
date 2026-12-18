import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", console.error);
  p.setDefaultTimeout(5000);
  await p.goto(process.env.URL || "http://10.0.1.148:5067");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const chat = async (msg) => {
    await p.fill("#idea", msg);
    await p.press("#idea", "Enter");
  };
  await p.waitForSelector("body>canvas");
  assert(await p.locator("#panel").isHidden());
  await click("Instellingen");
  const sound = p.getByRole("button", { name: "Natuurgeluiden" });
  const enabled = await sound.getAttribute("aria-pressed");
  await sound.click();
  assert.notEqual(await sound.getAttribute("aria-pressed"), enabled);
  await sound.click();
  await click("Inzoomen");
  await click("Uitzoomen");
  await p.keyboard.press("Escape");
  assert(await p.locator("#settings").isHidden());
  await p.fill("#idea", "zwembad 8 bij 4");
  await p.press("#idea", "Enter");
  await click("Plaatsen");
  await click("Bekijk Pips idee");
  await click("Erbij leggen");
  assert.match(await p.innerText("#say"), /18 tegels/);
  await click("Terug");
  await p.fill("#qty", "30");
  await click("Erbij leggen");
  await click("Klaar?");
  await click("Help");
  await click("Instellingen");
  await click("Bovenaanzicht");
  await click("Sluiten");
  await p.waitForTimeout(300);
  await p.mouse.click(624, 432);
  await p.mouse.click(624, 432);
  assert.match(await p.innerText("#say"), /Geteld: 1/);
  await p.mouse.click(651, 442);
  assert.match(await p.innerText("#say"), /2 lege/);
  await p.fill("#qty", "2");
  await click("Erbij leggen");
  await p.waitForSelector("text=✓ Opgeslagen");
  if (process.env.RESTART) {
    const { execFileSync } = await import("node:child_process");
    execFileSync("pm2", ["restart", "thinkle"]);
    await p.waitForTimeout(1500);
  }
  await p.reload();
  await click("Mijn eiland");
  await p.getByText("Zwembad · 8").click();
  await chat("Omtrek");
  assert.doesNotMatch(await p.innerText("#say"), /24 m/);
  await p.fill("#prediction", "24");
  await click("Test");
  assert.match(await p.innerText("#say"), /24 m/);
  await click("Terug");
  await p.fill("#idea", "huis");
  await p.press("#idea", "Enter");
  await click("Instellingen");
  await click("Bovenaanzicht");
  await click("Sluiten");
  await p.waitForTimeout(300);
  await p.mouse.click(320, 155);
  await click("Plaatsen");
  for (const [label, correct, wrong] of [
    ["Oppervlakte", 20, 16],
    // The pool warm-up unlocked a ribbon challenge. We already have 7 of the 18 metres.
    ["Omtrek", 11, 20],
  ]) {
    await chat(label);
    const prompt = () => p.innerText("#say");
    assert.doesNotMatch(await prompt(), /18|20|=/);
    if (label === "Omtrek") assert.match(await prompt(), /al 7 m lint/);
    await click("Kies een aanpak");
    await click("Help");
    assert.doesNotMatch(await prompt(), /18|20|=/);
    await p.fill("#prediction", String(wrong));
    await click("Test");
    assert.match(await prompt(), label === "Omtrek" ? /Trek af/ : /roze/);
    await p.fill("#prediction", String(correct));
    await click("Test");
    assert.match(await prompt(), new RegExp("= " + correct + " m"));
    await click("Verder bouwen");
  }
  await click("Help");
  await click("Help");
  assert.match(await p.innerText("#panel"), /5 tegels/);
  await click("Eén rij");
  await p.fill("#qty", "8");
  await click("Erbij leggen");
  await p.fill("#qty", "2");
  await click("Erbij leggen");
  assert.match(await p.innerText("#say"), /18 . 2 = 20/);
  await click("paars");
  await click("Terug");
  await p.waitForSelector("text=✓ Opgeslagen");
  console.log("PASS");
} finally {
  await b.close();
}
