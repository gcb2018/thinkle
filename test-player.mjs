export async function newPlayer(page, name) {
  await page.locator(".pickTile").last().click();
  await page.locator(".pickForm input").fill(name);
  await page.locator(".pickGo").click();
  await page.waitForSelector("body>canvas");
}
