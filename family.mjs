import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  createHash,
} from "node:crypto";
export function family(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS locks(plot TEXT PRIMARY KEY, digest BLOB);
 CREATE TABLE IF NOT EXISTS roster(plot TEXT PRIMARY KEY, ref TEXT UNIQUE, avatar INTEGER);
 CREATE TABLE IF NOT EXISTS removed(hash TEXT PRIMARY KEY);`);
  const sessions = new Map(),
    codes = new Map(),
    failures = new Map();
  const token = () => randomBytes(24).toString("hex");
  const hash = (id) => createHash("sha256").update(id).digest("hex");
  const locked = (id) =>
    db.prepare("SELECT digest FROM locks WHERE plot=?").get(id);
  const removed = (id) =>
    db.prepare("SELECT 1 FROM removed WHERE hash=?").get(hash(id));
  const valid = (id) => typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
  const revoke = (id) => {
    for (const map of [sessions, codes])
      for (const [key, value] of map) if (value.id === id) map.delete(key);
  };
  setInterval(() => {
    for (const map of [sessions, codes])
      for (const [key, value] of map)
        if (value.until < Date.now()) map.delete(key);
    failures.clear();
  }, 60000).unref();
  function allowed(id, key) {
    const session = sessions.get(key);
    return (
      valid(id) &&
      !removed(id) &&
      (!locked(id) || (session?.id === id && session.until > Date.now()))
    );
  }
  function players() {
    return db
      .prepare(
        `SELECT ref,avatar,substr(roster.plot,1,6) AS island,nickname,
      locks.plot IS NOT NULL AS locked FROM roster
      LEFT JOIN nicknames USING(plot) LEFT JOIN locks USING(plot)
      ORDER BY roster.rowid`,
      )
      .all();
  }
  function show(plot, avatar) {
    db.prepare(
      "INSERT INTO roster VALUES(?,?,?) ON CONFLICT(plot) DO UPDATE SET avatar=excluded.avatar",
    ).run(plot, token(), avatar);
  }
  function join(ip, { code, id, pin, ref, create, avatar, name }) {
    if (create === true) {
      if ((failures.get("new:" + ip) || 0) >= 6) return null;
      failures.set("new:" + ip, (failures.get("new:" + ip) || 0) + 1);
      return manage({ action: "create", name, avatar });
    }
    if (typeof ref === "string") {
      const entry = db.prepare("SELECT plot FROM roster WHERE ref=?").get(ref);
      if (!entry) return null;
      id = entry.plot;
      if (!locked(id)) return { id };
    }
    if ((failures.get(ip) || 0) >= 6) return null;
    failures.set(ip, (failures.get(ip) || 0) + 1);
    if (code) {
      const link = codes.get(code);
      if (!link || link.until < Date.now()) return null;
      codes.delete(code);
      failures.delete(ip);
      return { id: link.id };
    }
    if (!valid(id) || typeof pin !== "string" || !/^\d{4,8}$/.test(pin))
      return null;
    const lock = locked(id);
    if (!lock || !timingSafeEqual(lock.digest, scryptSync(pin, id, 32)))
      return null;
    failures.delete(ip);
    const key = token();
    sessions.set(key, { id, until: Date.now() + 12 * 3600000 });
    return { key, id };
  }
  function manage({ action, plot, pin, name, avatar, visible }) {
    if (
      avatar !== undefined &&
      (!Number.isInteger(avatar) || avatar < 0 || avatar > 5)
    )
      return null;
    if (
      action === "create" &&
      typeof name === "string" &&
      name.trim() &&
      name.length <= 32
    ) {
      const id = randomBytes(16).toString("hex");
      db.prepare("INSERT INTO nicknames VALUES(?,?)").run(id, name.trim());
      show(id, avatar ?? parseInt(id.slice(0, 2), 16) % 6);
      return { id };
    }
    if (!valid(plot) || removed(plot)) return null;
    if (action === "visibility" && typeof visible === "boolean") {
      if (visible) show(plot, avatar ?? parseInt(plot.slice(0, 2), 16) % 6);
      else db.prepare("DELETE FROM roster WHERE plot=?").run(plot);
      return { ok: true };
    }
    if (action === "pair") {
      revokeCodes(plot);
      const code = randomBytes(6).toString("hex");
      codes.set(code, { id: plot, until: Date.now() + 600000 });
      return { code };
    }
    if (
      action === "pin" &&
      typeof pin === "string" &&
      (pin === "" || /^\d{4,8}$/.test(pin))
    ) {
      revoke(plot);
      if (pin)
        db.prepare("INSERT OR REPLACE INTO locks VALUES(?,?)").run(
          plot,
          scryptSync(pin, plot, 32),
        );
      else db.prepare("DELETE FROM locks WHERE plot=?").run(plot);
      return { ok: true };
    }
    if (action === "erase") {
      db.exec("BEGIN IMMEDIATE");
      try {
        for (const table of [
          "nicknames",
          "learning",
          "playtime",
          "locks",
          "roster",
        ])
          db.prepare("DELETE FROM " + table + " WHERE plot=?").run(plot);
        for (const table of ["versions", "saves"])
          db.prepare("DELETE FROM " + table + " WHERE id=?").run(plot);
        db.prepare("INSERT INTO removed VALUES(?)").run(hash(plot));
        db.exec("COMMIT");
        revoke(plot);
        return { ok: true };
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    }
    return null;
  }
  function revokeCodes(plot) {
    for (const [key, link] of codes) if (link.id === plot) codes.delete(key);
  }
  return { manage, join, allowed, locked, removed, players };
}
