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
  await p.fill("#idea", "zwembad 8 bij 4");
  await p.press("#idea", "Enter");
  await click("Plaatsen");
  await click("Bekijk Pips idee");
  await click("Erbij leggen");
  assert.match(await p.innerText("#say"), /18 tegels/);
  await click("↶ Terug");
  await p.fill("#qty", "30");
  await click("Erbij leggen");
  await click("Klaar?");
  await click("Help");
  await click("⌗ Bovenaanzicht");
  await p.waitForTimeout(300);
  await p.mouse.click(633, 415);
  await p.mouse.click(633, 415);
  assert.match(await p.innerText("#say"), /Geteld: 1/);
  await p.mouse.click(660, 415);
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
  await p.getByText("Zwembad · 8").click();
  await click("Omtrek");
  assert.doesNotMatch(await p.innerText("#say"), /24 m/);
  await p.fill("#prediction", "24");
  await click("Test");
  assert.match(await p.innerText("#say"), /24 m/);
  await click("↶ Terug");
  await p.fill("#idea", "huis");
  await p.press("#idea", "Enter");
  await click("⌗ Bovenaanzicht");
  await p.waitForTimeout(300);
  await p.mouse.click(450, 215);
  await click("Plaatsen");
  for (const [label, correct, wrong] of [
    ["Oppervlakte", 20, 16],
    ["Omtrek", 18, 20],
  ]) {
    await click(label);
    const prompt = () => p.innerText("#say");
    assert.doesNotMatch(await prompt(), /18|20|=/);
    await click("Kies een aanpak");
    await click("Help");
    assert.doesNotMatch(await prompt(), /18|20|=/);
    await p.fill("#prediction", String(wrong));
    await click("Test");
    assert.match(await prompt(), /roze|over/);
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
  await click("↶ Terug");
  await p.waitForSelector("text=✓ Opgeslagen");
  console.log("PASS");
} finally {
  await b.close();
}
