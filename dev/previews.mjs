import { newPlayer } from "../test-player.mjs";
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";
// Run against a local test server with URL and CHROME as for the browser journeys.
// Append this function to the game module so the thumbnails use the live model code.
function renderPreviews() {
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 80);
  const light = new T.HemisphereLight(0xfff9eb, 0xe6caeb, 2.1);
  const view = new T.Scene();
  view.add(light, sun.clone());
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true });
  const size = 160,
    atlas = document.createElement("canvas");
  atlas.width = atlas.height = size * 8;
  const ctx = atlas.getContext("2d");
  gl.setSize(size, size);
  const all = previewOrder;
  if (all.length > 64)
    throw Error("Expand the preview sheet and thumbnail CSS first");
  state.items = [];
  for (const [i, k] of all.entries()) {
    let obj;
    if (k === "Kleding") obj = hero.clone();
    else {
      start(k);
      draft.x = draft.z = 0;
      draft.id = draft.design = i + 1;
      draft.n = draft.w * draft.d;
      draft.color =
        {
          Bank: "#ef785e",
          Huis: "#f9c583",
          Zwembad: "#42bcde",
          Tuin: "#93cc76",
          Bed: "#6e94eb",
          Tafel: "#cb8751",
          Pad: "#cd976e",
          Aquarium: "#386590",
        }[k] || ["#ec758e", "#52c6c3", "#ad87eb", "#f0b354"][i % 4];
      if (k === "Huis") draft.roof = true;
      if (k === "Tuin") draft.fence = true;
      if (k === "Pad") draft.w = 2;
      selected = null;
      draw();
      for (const f of motions) f(1800);
      obj = world.children[0];
    }
    view.add(obj);
    const c = new T.Box3().setFromObject(obj).getCenter(new T.Vector3());
    camera.position.copy(c).add(new T.Vector3(5, food[k] ? 13 : 6, 10));
    camera.lookAt(c);
    camera.updateMatrixWorld();
    const bounds = new T.Box3();
    obj.traverse((m) => {
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      bounds.union(
        m.geometry.boundingBox
          .clone()
          .applyMatrix4(
            new T.Matrix4().multiplyMatrices(
              camera.matrixWorldInverse,
              m.matrixWorld,
            ),
          ),
      );
    });
    const center = bounds.getCenter(new T.Vector3()),
      dims = bounds.getSize(new T.Vector3()),
      r = Math.max(dims.x, dims.y) * 0.52;
    Object.assign(camera, {
      left: center.x - r,
      right: center.x + r,
      top: center.y + r,
      bottom: center.y - r,
    });
    camera.updateProjectionMatrix();
    gl.render(view, camera);
    ctx.drawImage(gl.domElement, (i % 8) * size, Math.floor(i / 8) * size);
    view.remove(obj);
  }
  return atlas.toDataURL("image/webp", 0.96);
}
const b = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  p.on("pageerror", console.error);
  await p.route("**/game.js", async (r) => {
    const res = await r.fetch();
    await r.fulfill({
      response: res,
      body:
        (await res.text()) +
        `
window.icons=${renderPreviews.toString()};
`,
    });
  });
  await p.goto(process.env.URL);
  await newPlayer(p, "dev/previews");
  await p.waitForFunction(() => window.icons);
  const img = await p.evaluate(() => window.icons());
  writeFileSync(
    "public/previews.webp",
    Buffer.from(img.split(",")[1], "base64"),
  );
} finally {
  await b.close();
}
