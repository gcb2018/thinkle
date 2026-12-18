import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { notes, validId } from "./notes.mjs";
import { parentNetwork } from "../parent-access.mjs";
const store = notes();
const sessions = new Map();
const failures = new Map();
const ttl = 4 * 3600 * 1000;
const sha = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
async function poll() {
  try {
    for (const n of await store.list())
      if (n.released && !n.processed && n.status !== "failed")
        await store.sync(n.id).catch(() => {});
  } catch (e) {
    console.error("Playtest inbox unavailable:", e.code || "invalid report");
  } finally {
    setTimeout(poll, 12000).unref();
  }
}
poll();
export async function developer(req, res, send, password) {
  const path = req.url,
    ip = req.socket.remoteAddress,
    host = req.headers.host;
  if (!parentNetwork(ip, req.socket.localAddress)) return send(403);
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  );
  res.setHeader("X-Content-Type-Options", "nosniff");
  const token = req.headers.cookie?.match(
    /(?:^|; *)thinkledev=([0-9a-f]{64})(?:;|$)/,
  )?.[1];
  const session = sessions.get(token);
  const logged = session?.ip === ip && session.expires > Date.now();
  if (req.method === "POST") {
    if (
      req.headers.origin !==
        (req.socket.encrypted ? "https://" : "http://") + host ||
      req.headers["x-thinkle-action"] !== "playtest"
    )
      return send(403);
    if (path === "/dev/login") {
      const attempts = (failures.get(ip) || []).filter(
        (t) => t > Date.now() - 60000,
      );
      if (attempts.length >= 8) return send(429);
      const pass = Buffer.from(req.headers["x-parent"] || "");
      if (pass.length !== password.length || !timingSafeEqual(pass, password)) {
        failures.set(ip, [...attempts, Date.now()]);
        return send(401);
      }
      for (const [key, s] of sessions)
        if (s.expires < Date.now()) sessions.delete(key);
      const key = randomBytes(32).toString("hex");
      sessions.set(key, { ip, expires: Date.now() + ttl });
      res.setHeader(
        "Set-Cookie",
        "thinkledev=" +
          key +
          "; Path=/dev; HttpOnly; SameSite=Strict; Max-Age=" +
          ttl / 1000,
      );
      return send(200, { ok: true });
    }
    if (!logged) return send(401);
    if (path === "/dev/logout") {
      sessions.delete(token);
      res.setHeader(
        "Set-Cookie",
        "thinkledev=; Path=/dev; HttpOnly; SameSite=Strict; Max-Age=0",
      );
      return send(200, { ok: true });
    }
    let raw = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      raw += part;
      if (raw.length > 8600000) return send(413);
    }
    const data = JSON.parse(raw);
    if (!validId(data.id)) return send(400);
    if (path === "/dev/notes") {
      await store.create(data.id, data, sha);
      return send(200, { id: data.id });
    }
    if (path === "/dev/release") {
      const n = await store.release(data.id);
      return send(n.released ? 200 : 409, { status: n.status, error: n.error });
    }
    return send(404);
  }
  if (req.method !== "GET") return send(405);
  if (path === "/dev" || path === "/dev/") {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    if (!logged) return send(200, await readFile("dev/login.html"));
    const html = await readFile("public/index.html", "utf8");
    return send(
      200,
      html.replace(
        '<script type="module" src="/game.js"></script>',
        '<link rel="stylesheet" href="/dev/ui.css"><script src="/dev/capture.js"></script><script type="module" src="/dev/client.js"></script>',
      ),
    );
  }
  if (path === "/dev/login.js") {
    res.setHeader("Content-Type", "text/javascript");
    return send(200, await readFile("dev/login.js"));
  }
  if (!logged) return send(401);
  if (path === "/dev/notes") return send(200, await store.list());
  if (path.startsWith("/dev/image/")) {
    res.setHeader("Content-Type", "image/png");
    return send(200, await store.image(path.slice(11)));
  }
  if (path === "/dev/ui.css") {
    res.setHeader("Content-Type", "text/css");
    return send(200, await readFile("dev/ui.css"));
  }
  res.setHeader("Content-Type", "text/javascript");
  if (path === "/dev/client.js")
    return send(200, await readFile("dev/client.js"));
  if (path === "/dev/capture.js")
    return send(
      200,
      await readFile("node_modules/html2canvas/dist/html2canvas.min.js"),
    );
  if (path === "/dev/game.js") {
    const src = (await readFile("public/game.js", "utf8")).replaceAll(
      'from "./',
      'from "/',
    );
    return send(200, src + "\n" + (await readFile("dev/frame.js", "utf8")));
  }
  return send(404);
}
