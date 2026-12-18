import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
const url = process.env.URL;
if (
  !url?.startsWith("http://127.0.0.1:") ||
  !process.env.TEST_DB?.includes("thinkle-check-")
)
  throw Error("Use an isolated test server");
const id = randomBytes(16).toString("hex");
const password = await readFile(process.env.TEST_DB + ".parent", "utf8");
const request = (path, data, admin = false) =>
  fetch(url + path, {
    method: data ? "POST" : "GET",
    headers: {
      Origin: url,
      "x-plot": id,
      ...(admin ? { "x-parent": password } : {}),
    },
    body: JSON.stringify(data),
  });
const admin = async (data) => (await request("/admin", data, true)).json();
assert.equal((await request("/admin")).status, 401);
assert.equal(
  (await request("/admin", { action: "delete", plot: id })).status,
  401,
);
for (let i = 0; i < 2; i++)
  assert.equal(
    (await request("/playtime", { device: "Tablet", seconds: 15 })).status,
    200,
  );
const usage = (await admin()).activity.find((r) => r.plot === id);
assert.equal(usage.visits, 1);
assert.equal(usage.seconds, 30);
await admin({ action: "clearPlaytime", plot: id });
const { settings, model } = await admin();
if (model) {
  assert.equal(
    (
      await (
        await request("/intent", { text: "Ik zoek een plek om te zitten" })
      ).json()
    ).intent,
    "Bank",
  );
  assert.equal(
    (
      await (
        await request("/intent", {
          text: "Organiseer een feestje met eten en drinken",
        })
      ).json()
    ).intent,
    "feest",
  );
}
assert.equal((await request("/save", { rev: 1, items: [] })).status, 200);
assert.equal((await request("/save", { rev: 1, items: [] })).status, 409);
assert.equal(
  (await request("/save", { rev: 2, items: [{ kind: "invalid" }] })).status,
  422,
);
assert.equal((await request("/save", { rev: 2, items: [] })).status, 200);
assert((await admin({ action: "restore", rev: 1, expected: 2, plot: id })).ok);
assert.equal((await (await request("/save")).json()).rev, 3);
assert.equal(
  (
    await request("/event", {
      type: "success",
      topic: "Breuken",
      session: "1-2",
      help: 0,
      kind: "Pizza",
      check: "zelf",
    })
  ).status,
  200,
);
assert.equal((await (await request("/profile")).json()).events.length, 1);
await admin({ action: "delete", plot: id });
assert.equal((await (await request("/profile")).json()).events.length, 0);
try {
  await admin({ action: "settings", settings: { ...settings, requests: 0 } });
  assert.equal(
    (
      await (
        await request("/intent", { text: "Ik zoek een plek om te zitten" })
      ).json()
    ).intent,
    null,
  );
} finally {
  await admin({ action: "settings", settings: { ...settings, requests: 20 } });
}
console.log("PASS parent isolation, restore, deletion and request cap");

const snapshot = await admin({ action: "export", plot: id });
assert.equal(snapshot.world.rev, 3);
const imported = await admin({ action: "import", world: snapshot.world });
assert.notEqual(imported.id, id);
assert.equal((await admin()).plots.find((p) => p.id === imported.id).rev, 1);
await admin({ action: "erase", plot: imported.id });
assert(!(await admin()).plots.some((p) => p.id === imported.id));
try {
  await admin({
    action: "settings",
    settings: { ...settings, analytics: false, requests: 20 },
  });
  await request("/playtime", { device: "Tablet", seconds: 20 });
  assert(!(await admin()).activity.some((a) => a.plot === id));
} finally {
  await admin({ action: "settings", settings: { ...settings, requests: 20 } });
}
console.log("PASS private export, import, profile deletion and opt-out");
