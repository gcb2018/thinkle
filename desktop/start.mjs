import { spawn } from "node:child_process";
import { once } from "node:events";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
for (const key of Object.keys(process.env))
  if (key.startsWith("THINKLE_")) delete process.env[key];
Object.assign(process.env, {
  HOST: "127.0.0.1",
  PORT: "5067",
  THINKLE_DB: join(homedir(), ".thinkle.sqlite"),
});
const { server } = await import("./server.mjs");
if (!server.listening) await once(server, "listening");
const url = "http://127.0.0.1:5067/welcome";
if (process.platform === "win32")
  spawn("rundll32.exe", ["url.dll,FileProtocolHandler", url]);
else spawn("/usr/bin/open", [url]);
