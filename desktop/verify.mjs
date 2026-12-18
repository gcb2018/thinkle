import { spawn } from "node:child_process";
import { join, resolve } from "node:path";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
const root = resolve(process.argv[2]);
const temp = await mkdtemp(join(tmpdir(), "thinkle-packaged-"));
const child = spawn(
  join(root, process.platform === "win32" ? "node.exe" : "node"),
  ["server.mjs"],
  {
    cwd: root,
    env: {
      ...process.env,
      PORT: "0",
      HOST: "127.0.0.1",
      THINKLE_DB: join(temp, "test.sqlite"),
    },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
const exit = once(child, "exit");
try {
  const url = await new Promise((ok, fail) => {
    const timer = setTimeout(
      () => fail(Error("Packaged server did not start")),
      15000,
    );
    let log = "";
    child.stdout.on("data", (chunk) => {
      log += chunk;
      const match = log.match(/http:\/\/127\.0\.0\.1:\d+\s/);
      if (match) {
        clearTimeout(timer);
        ok(match[0].trim());
      }
    });
  });
  for (const path of [
    "/",
    "/game.js",
    "/logo.svg",
    "/favicon.ico",
    "/players",
    "/picker.css",
    "/welcome",
    "/admin-language.js",
    "/profiles.js",
    "/three.module.js",
    "/three.core.js",
    "/previews.webp",
  ]) {
    const r = await fetch(url + path);
    assert.equal(r.status, 200, path);
    await r.arrayBuffer();
  }
  assert.equal((await fetch(url + "/admin")).status, 401);
  console.log("Packaged runtime, game assets and parent gate passed");
} finally {
  child.kill();
  await exit;
  await rm(temp, { recursive: true, force: true });
}
