import http from "node:http";
import { readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
const db = new DatabaseSync(homedir() + "/.thinkle.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, rev INTEGER, data TEXT)",
);
const files = {
  "/": "public/index.html",
  "/game.js": "public/game.js",
  "/three.module.js": "node_modules/three/build/three.module.js",
  "/three.core.js": "node_modules/three/build/three.core.js",
  "/math.js": "public/math.js",
};
http
  .createServer(async (req, res) => {
    const send = (status, body = "") => {
      res.writeHead(status);
      res.end(body);
    };
    try {
      const path = req.url;
      res.setHeader("Cache-Control", "no-store");
      if (Object.hasOwn(files, path)) {
        res.setHeader(
          "Content-Type",
          path === "/" ? "text/html; charset=utf-8" : "text/javascript",
        );
        return send(200, await readFile(files[path]));
      }
      if (path != "/save") return send(404);
      const id = req.headers["x-plot"];
      if (!/^[a-f0-9]{32}$/.test(id)) return send(403);
      const old = db.prepare("SELECT * FROM saves WHERE id=?");
      if (req.method === "GET") return send(200, old.get(id)?.data || "null");
      if (
        req.method !== "PUT" ||
        req.headers.origin !== "http://" + req.headers.host
      )
        return send(403);
      let body = "";
      req.setEncoding("utf8");
      for await (const part of req) {
        body += part;
        if (body.length > 200000) return send(413);
      }
      const state = JSON.parse(body);
      if (
        !Array.isArray(state.items) ||
        state.rev !== (old.get(id)?.rev || 0) + 1
      )
        return send(409);
      db.prepare("INSERT OR REPLACE INTO saves VALUES(?,?,?)").run(
        id,
        state.rev,
        body,
      );
      send(200);
    } catch {
      send(400);
    }
  })
  .listen(5067, process.env.HOST || "10.0.1.148");
