import { parentNetwork } from "./parent-access.mjs";
import { init, ready, infer } from "./model.mjs";
init()
  .then(() => console.log("Pip local model ready"))
  .catch(() => console.log("Pip using local dictionary"));
import https from "node:https";
import { family } from "./family.mjs";
import http from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { difficulties, topics, defaults } from "./public/learning.js";
import { validWorld, integer, kinds } from "./public/safety.js";
process.umask(0o077);
const file = process.env.THINKLE_DB || homedir() + "/.thinkle.sqlite";
const db = new DatabaseSync(file);
const isNew = !db
  .prepare("SELECT name FROM sqlite_master WHERE name='saves'")
  .get();
db.exec(`
CREATE TABLE IF NOT EXISTS nicknames(plot TEXT PRIMARY KEY, nickname TEXT);
CREATE TABLE IF NOT EXISTS playtime(plot TEXT, day TEXT, device TEXT, seconds INTEGER, seen INTEGER, PRIMARY KEY(plot,day,device));
CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, rev INTEGER, data TEXT);
CREATE TABLE IF NOT EXISTS versions(id TEXT,rev INTEGER,data TEXT,PRIMARY KEY(id,rev));
CREATE TABLE IF NOT EXISTS learning(plot TEXT, data TEXT);
CREATE TABLE IF NOT EXISTS ideas(feature TEXT PRIMARY KEY,status TEXT);
CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY,data TEXT);
`);
if (
  !db
    .prepare("PRAGMA table_info(playtime)")
    .all()
    .some((c) => c.name === "visits")
)
  db.exec("ALTER TABLE playtime ADD COLUMN visits INTEGER DEFAULT 0");
const config = () =>
  JSON.parse(
    db.prepare("SELECT data FROM config WHERE id=1").get()?.data || "null",
  ) || defaults;
if (isNew)
  db.prepare("INSERT INTO config VALUES(1,?)").run(
    JSON.stringify({ ...defaults, retention: 30, analytics: true }),
  );
const profiles = family(db);
function prune() {
  const days = config().retention ?? 30;
  db.prepare("DELETE FROM playtime WHERE day < date('now','localtime',?)").run(
    "-" + (days - 1) + " days",
  );
  if (config().retention === undefined) return;
  db.prepare("DELETE FROM learning WHERE json_extract(data,'$.time') < ?").run(
    Date.now() - days * 86400000,
  );
}
prune();
setInterval(prune, 3600000).unref();
const adminPath = file + ".parent";
try {
  await writeFile(adminPath, randomBytes(18).toString("base64url"), {
    flag: "wx",
    mode: 0o600,
  });
} catch (e) {
  if (e.code !== "EEXIST") throw e;
}
const password = await readFile(adminPath);
if (password.length < 16) throw Error("Invalid parent key file");
const development =
  process.env.THINKLE_DEV === "1" ? await import("./dev/server.mjs") : null;
const files = {
  "/welcome": "public/welcome.html",
  "/welcome.js": "public/welcome.js",
  "/": "public/index.html",
  "/previews.webp": "public/previews.webp",
  "/game.css": "public/game.css",
  "/nunito.woff2": "public/nunito.woff2",
  "/logo.svg": "public/logo.svg",
  "/favicon.ico": "public/favicon.ico",
  "/icon.png": "public/icon.png",
  "/picker.css": "public/picker.css",
  "/gb.svg": "public/gb.svg",
  "/nl.svg": "public/nl.svg",
  "/three.module.js": "node_modules/three/build/three.module.js",
  "/three.core.js": "node_modules/three/build/three.core.js",
};
for (let i = 0; i < 6; i++)
  files["/avatar-" + i + ".svg"] = "public/avatar-" + i + ".svg";
for (const name of [
  "storage",
  "language",
  "lang-en",
  "catalog",
  "terrain",
  "island",
  "explore",
  "invites",
  "math",
  "game",
  "learning",
  "director",
  "safety",
  "feedback",
  "studio",
  "creative",
  "admin",
  "playtime",
  "insights",
  "profiles",
  "admin-language",
  "reports",
  "companion",
])
  files["/" + name + ".js"] = "public/" + name + ".js";
const rows = (id) =>
  db
    .prepare(
      "SELECT data FROM learning WHERE plot=? ORDER BY rowid DESC LIMIT 500",
    )
    .all(id)
    .reverse()
    .map((r) => JSON.parse(r.data));
const limit = new Map(),
  failures = new Map(),
  calls = new Map();
setInterval(() => {
  failures.clear();
  limit.clear();
  calls.clear();
}, 60000).unref();
function persist(id, state) {
  const old = db.prepare("SELECT * FROM saves WHERE id=?").get(id);
  if (state.rev !== (old?.rev || 0) + 1) return false;
  db.exec("BEGIN IMMEDIATE");
  try {
    if (old)
      db.prepare("INSERT OR IGNORE INTO versions VALUES(?,?,?)").run(
        id,
        old.rev,
        old.data,
      );
    db.prepare("DELETE FROM versions WHERE id=? AND rev<?").run(
      id,
      state.rev - 30,
    );
    db.prepare("INSERT OR REPLACE INTO saves VALUES(?,?,?)").run(
      id,
      state.rev,
      JSON.stringify(state),
    );
    db.exec("COMMIT");
    return true;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
const tls = process.env.THINKLE_CERT || process.env.THINKLE_KEY;
const protocol = tls ? "https" : "http";
const bind = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 5067);
const container = process.env.THINKLE_CONTAINER === "1";
const lan = process.env.THINKLE_LAN;
if (bind !== "127.0.0.1" && !container && !lan)
  throw Error("Set THINKLE_LAN to your trusted IPv4 subnet for family access");
if (lan && !tls && process.env.THINKLE_ALLOW_HTTP !== "1")
  throw Error(
    "Family mode requires THINKLE_CERT and THINKLE_KEY, or explicit THINKLE_ALLOW_HTTP=1",
  );
const server = tls
  ? https.createServer({
      cert: await readFile(process.env.THINKLE_CERT),
      key: await readFile(process.env.THINKLE_KEY),
    })
  : http.createServer();
server
  .on("request", async (req, res) => {
    const send = (status, body = "") => {
      res.writeHead(status);
      res.end(
        typeof body === "string" || Buffer.isBuffer(body)
          ? body
          : JSON.stringify(body),
      );
    };
    try {
      const path = req.url,
        ip = req.socket.remoteAddress,
        host = req.headers.host;
      const address = req.socket.localAddress;
      const origin = protocol + "://" + host;
      if (
        ![address, "localhost", "127.0.0.1", process.env.THINKLE_HOSTNAME]
          .filter(Boolean)
          .includes(host?.split(":")[0])
      )
        return send(403);
      if (
        !parentNetwork(ip, address, lan) &&
        !(container && ["localhost", "127.0.0.1"].includes(host.split(":")[0]))
      )
        return send(403);
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader("Cache-Control", "no-store");
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
      );
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      if (Object.hasOwn(files, path)) {
        res.setHeader(
          "Content-Type",
          {
            html: "text/html; charset=utf-8",
            css: "text/css",
            woff2: "font/woff2",
            webp: "image/webp",
            svg: "image/svg+xml",
            png: "image/png",
            ico: "image/x-icon",
          }[files[path].split(".").at(-1)] ?? "text/javascript",
        );
        return send(200, await readFile(files[path]));
      }
      if (["/ouders", "/parents", "/admin/"].includes(path)) {
        res.setHeader("Location", "/admin");
        return send(302);
      }
      if (path === "/players" && req.method === "GET")
        return send(200, profiles.players());
      const admin = path === "/admin";
      if (development && (path === "/dev" || path.startsWith("/dev/")))
        return await development.developer(req, res, send, password);
      if (admin) {
        if ((failures.get(ip) || 0) >= 10) return send(429);
        if (
          req.method === "GET" &&
          req.headers.accept?.includes("text/html") &&
          !req.headers["x-parent"]
        ) {
          res.setHeader("Content-Type", "text/html; charset=utf-8");
          return send(200, await readFile("public/admin.html"));
        }
        const supplied = Buffer.from(req.headers["x-parent"] || "");
        if (
          supplied.length !== password.length ||
          !timingSafeEqual(supplied, password)
        ) {
          failures.set(ip, (failures.get(ip) || 0) + 1);
          return send(401);
        }
      }
      const id = req.headers["x-plot"];
      if (
        path === "/access" &&
        typeof id === "string" &&
        /^[a-f0-9]{32}$/.test(id) &&
        profiles.removed(id)
      )
        return send(410);
      if (
        !admin &&
        path !== "/join" &&
        !profiles.allowed(id, req.headers["x-player"])
      )
        return send(403);
      if (req.method === "GET") {
        if (path === "/access") return send(200);
        if (path === "/profile")
          return send(200, { events: rows(id), settings: config() });
        if (path === "/save")
          return send(
            200,
            db.prepare("SELECT data FROM saves WHERE id=?").get(id)?.data ||
              "null",
          );
        if (admin)
          return send(200, {
            nicknames: Object.fromEntries(
              db
                .prepare("SELECT * FROM nicknames")
                .all()
                .map((r) => [r.plot, r.nickname]),
            ),
            activity: db
              .prepare(
                "SELECT * FROM playtime WHERE day >= date('now','localtime','-29 days') ORDER BY seen DESC",
              )
              .all(),
            visible: Object.fromEntries(
              db
                .prepare("SELECT plot,avatar FROM roster")
                .all()
                .map((row) => [row.plot, row.avatar]),
            ),
            locks: db
              .prepare("SELECT plot FROM locks")
              .all()
              .map((row) => row.plot),
            model: ready(),
            settings: config(),
            ideas: db.prepare("SELECT * FROM ideas").all(),
            plots: db
              .prepare(
                "SELECT id,rev FROM saves UNION SELECT plot,0 FROM roster WHERE plot NOT IN (SELECT id FROM saves) UNION SELECT plot,0 FROM learning WHERE plot NOT IN (SELECT id FROM saves) UNION SELECT plot,0 FROM locks WHERE plot NOT IN (SELECT id FROM saves) UNION SELECT plot,0 FROM nicknames WHERE plot NOT IN (SELECT id FROM saves)",
              )
              .all()
              .map(({ id, rev }) => ({
                id,
                rev,
                events: rows(id),
                versions: db
                  .prepare(
                    "SELECT rev FROM versions WHERE id=? ORDER BY rev DESC",
                  )
                  .all(id)
                  .map((v) => v.rev),
              })),
          });
        return send(404);
      }
      if (
        !["POST", "PUT"].includes(req.method) ||
        req.headers.origin !== origin
      )
        return send(403);
      limit.set(ip, (limit.get(ip) || 0) + 1);
      if (limit.get(ip) > 600) return send(429);
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 200000) return send(413);
      }
      const data = JSON.parse(body);
      if (path === "/join") {
        const access = profiles.join(ip, data);
        return access ? send(200, access) : send(403);
      }
      if (!admin && !profiles.allowed(id, req.headers["x-player"]))
        return send(403);
      if (admin) {
        const { action, feature, status, plot, rev, settings } = data;
        if (
          action === "settings" &&
          [undefined, 7, 30, 90].includes(settings.retention) &&
          [undefined, true, false].includes(settings.analytics) &&
          (settings.difficulty === undefined ||
            difficulties.includes(settings.difficulty)) &&
          Array.isArray(settings.topics) &&
          settings.topics.every((t) => topics.includes(t)) &&
          ["Uit", "Rustig", "Balans", "Focus"].includes(settings.intensity) &&
          [1, 2, 3].includes(settings.interval) &&
          typeof settings.verification === "boolean" &&
          integer(settings.requests, 0, 60)
        ) {
          db.prepare("INSERT OR REPLACE INTO config VALUES(1,?)").run(
            JSON.stringify({
              ...settings,
              analytics: settings.analytics !== false,
            }),
          );
          prune();
        } else if (action === "export") {
          return send(200, {
            world: JSON.parse(
              db.prepare("SELECT data FROM saves WHERE id=?").get(plot)?.data ??
                "null",
            ),
            events: rows(plot),
            play: db
              .prepare(
                "SELECT day,device,seconds,visits,seen FROM playtime WHERE plot=?",
              )
              .all(plot),
          });
        } else if (action === "import" && validWorld(data.world)) {
          const id = randomBytes(16).toString("hex");
          if (!persist(id, { ...data.world, rev: 1 })) return send(400);
          return send(200, { id });
        } else if (
          ["create", "erase", "pin", "pair", "visibility"].includes(action)
        ) {
          const outcome = profiles.manage(data);
          return outcome ? send(200, outcome) : send(422);
        } else if (
          action === "nickname" &&
          !profiles.removed(plot) &&
          /^[a-f0-9]{32}$/.test(plot) &&
          typeof data.name === "string" &&
          data.name.length <= 32
        ) {
          if (data.name.trim())
            db.prepare("INSERT OR REPLACE INTO nicknames VALUES(?,?)").run(
              plot,
              data.name.trim(),
            );
          else db.prepare("DELETE FROM nicknames WHERE plot=?").run(plot);
        } else if (action === "clearPlaytime") {
          db.prepare("DELETE FROM playtime WHERE plot=?").run(plot);
        } else if (action === "delete")
          db.prepare("DELETE FROM learning WHERE plot=?").run(plot);
        else if (
          action === "review" &&
          ["Goedgekeurd", "Later", "Afgewezen"].includes(status)
        )
          db.prepare("UPDATE ideas SET status=? WHERE feature=?").run(
            status,
            feature,
          );
        else if (action === "restore") {
          const old = db
            .prepare("SELECT data FROM versions WHERE id=? AND rev=?")
            .get(plot, rev);
          if (
            !old ||
            !persist(plot, { ...JSON.parse(old.data), rev: data.expected + 1 })
          )
            return send(409);
        } else return send(400);
        return send(200, { ok: true });
      }
      if (path === "/intent") {
        if (typeof data.text !== "string" || data.text.length > 160)
          return send(400);
        const max = config().requests ?? 20;
        if ((calls.get(ip) || 0) >= max) return send(200, { intent: null });
        calls.set(ip, (calls.get(ip) || 0) + 1);
        return send(200, { intent: await infer(data.text) });
      }
      if (path === "/save") {
        if (!validWorld(data)) return send(422);
        return send(persist(id, data) ? 200 : 409);
      }
      if (
        path === "/proposal" &&
        [
          "Achtbaan",
          "Dieren",
          "Winkel",
          "Dansvloer",
          "Fiets",
          "Kasteel",
        ].includes(data.feature)
      ) {
        db.prepare("INSERT OR IGNORE INTO ideas VALUES(?,'Nieuw')").run(
          data.feature,
        );
        return send(200);
      }
      if (
        ["/playtime", "/event"].includes(path) &&
        config().analytics === false
      )
        return send(200);
      if (path === "/playtime") {
        const { seconds, device } = data;
        if (
          !integer(seconds, 1, 120) ||
          !["Computer", "Tablet", "Telefoon"].includes(device)
        )
          return send(422);

        db.prepare(
          `INSERT INTO playtime(plot,day,device,seconds,seen,visits) VALUES(?,date('now','localtime'),?,?,?,1)
          ON CONFLICT(plot,day,device) DO UPDATE SET visits=visits+(visits=0 OR excluded.seen-seen>=1800000), seconds=seconds+excluded.seconds, seen=excluded.seen`,
        ).run(id, device, seconds, Date.now());
        return send(200);
      }
      if (path === "/event") {
        const { topic, type, kind, help, check, session } = data;
        if (
          !(
            (topics.includes(topic) && kinds.includes(kind)) ||
            (["Roos", "Rikki"].includes(kind) &&
              ["Optellen", "Tafels", "Dierensommen in stappen"].includes(topic))
          ) ||
          (data.task !== undefined && !integer(data.task, 1, 10000000)) ||
          !["start", "hint", "inspect", "retry", "skip", "success"].includes(
            type,
          ) ||
          !integer(help, 0, 5) ||
          !["geen", "geholpen", "zelf"].includes(check) ||
          !/^\d{1,10}-\d{1,10}$/.test(session)
        )
          return send(422);
        db.prepare("INSERT INTO learning VALUES(?,?)").run(
          id,
          JSON.stringify({
            topic,
            type,
            kind,
            help,
            check,
            session,
            ...(data.task === undefined
              ? {}
              : {
                  task: data.task,
                  hard: data.hard === true,
                  declined: data.declined === true,
                  direction: ["low", "high", "correct"].includes(data.direction)
                    ? data.direction
                    : undefined,
                  changed:
                    typeof data.changed === "boolean"
                      ? data.changed
                      : undefined,
                }),
            time: Date.now(),
          }),
        );
        db.prepare(
          "DELETE FROM learning WHERE plot=? AND rowid NOT IN (SELECT rowid FROM learning WHERE plot=? ORDER BY rowid DESC LIMIT 500)",
        ).run(id, id);
        return send(200);
      }
      send(404);
    } catch {
      send(400);
    }
  })
  .listen(port, bind, () =>
    console.log(
      "Thinkle listening at " +
        protocol +
        "://" +
        bind +
        ":" +
        server.address().port,
    ),
  );
export { server };
