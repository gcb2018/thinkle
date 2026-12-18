import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { once } from "node:events";
const folder = await mkdtemp(join(tmpdir(), "thinkle-check-"));
Object.assign(process.env, {
  HOST: "127.0.0.1",
  PORT: "0",
  THINKLE_DB: join(folder, "game.sqlite"),
  TEST_DB: join(folder, "game.sqlite"),
});
const { server } = await import("./server.mjs");
if (!server.listening) await once(server, "listening");
process.env.URL = "http://127.0.0.1:" + server.address().port;
try {
  for (const file of [
    "admin-browser",
    "check-ops",
    "browser",
    "journeys",
    "builds",
    "family-browser",
  ]) {
    const child = spawn(process.execPath, [file + ".mjs"], {
      stdio: "inherit",
    });
    const [code] = await once(child, "exit");
    if (code !== 0) throw Error(file + " failed");
  }
} finally {
  server.close();
  await rm(folder, { recursive: true, force: true });
}
