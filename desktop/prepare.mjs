import {
  copyFileSync as copy,
  cpSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";

import { join } from "node:path";
const base = "dist/game";
mkdirSync(base + "/node_modules/three/build", { recursive: true });
for (const file of [
  "server.mjs",
  "parent-access.mjs",
  "family.mjs",
  "model.mjs",
  "package.json",
  "LICENSE",
  "backup.mjs",
  "node_modules/three/LICENSE",
  "node_modules/three/build/three.module.js",
  "node_modules/three/build/three.core.js",
])
  copy(file, join(base, file));
cpSync("public", base + "/public", { recursive: true });
copy("desktop/start.mjs", base + "/start.mjs");
const win = process.platform === "win32";
const runtime = win ? "node.exe" : "node";
copy(process.execPath, base + "/" + runtime);
const response = await fetch(
  "https://raw.githubusercontent.com/nodejs/node/" +
    process.version +
    "/LICENSE",
);
if (!response.ok) throw Error("Node license unavailable");
writeFileSync(base + "/NODE-LICENSE.txt", await response.text());
