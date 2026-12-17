import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { notes } from "./notes.mjs";
const data = {
  note: "Test overlap",
  context: { world: { rev: 3, items: [] } },
  image:
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2P4//8/AwAI/AL+XqFr1QAAAABJRU5ErkJggg==",
};
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), "thinkle-notes-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const id = randomUUID(),
    calls = [];
  let item;
  const api = async (path, body) => {
    calls.push(path);
    if (path === "intake") {
      item ??= { ...body, status: "draft", revision: 27 };
      return item;
    }
    if (path === "work/" + id) return item;
    assert.equal(path, "intake/" + id + "/ready");
    assert.equal(body.revision, 27);
    item.status = "ready";
  };
  const store = notes(dir, api);
  return { dir, id, store, calls, api, item: () => item };
}
test("local report stays private until released, repeated release uses a single job", async (t) => {
  const { dir, id, store, calls, api, item } = await fixture(t);
  const created = await store.create(id, data, "abc");
  assert.equal(calls.length, 0);
  assert.equal(created.status, "saved");
  assert.equal((await store.image(id)).subarray(1, 4).toString(), "PNG");
  assert.equal((await store.create(id, data, "abc")).stamp, created.stamp);
  await Promise.all([store.release(id), store.release(id)]);
  assert.deepEqual(calls, ["intake", "work/" + id, "intake/" + id + "/ready"]);
  assert(item().context.includes(created.stamp + ".png"));
  item().job = {
    project: "thinkle",
    id: "job",
    stage: "review",
    activity: "Reviewing",
  };
  const next = notes(dir, api);
  assert.equal((await next.sync(id)).status, "review");
  item().job.stage = "merged";
  item().job.note = "Corrected the panel";
  const result = await next.sync(id);
  assert(result.processed);
  const file = JSON.parse(
    await readFile(join(dir, id, created.stamp + ".json")),
  );
  assert.equal(file.summary, "Corrected the panel");
  const count = calls.length;
  await next.release(id);
  assert.equal(calls.length, count);
});
test("unavailable Factory preserves the screenshot, rejects stale releases and validates IDs", async (t) => {
  const { id, dir, store, api, item, calls } = await fixture(t);
  await assert.rejects(store.image("../secret"));
  await assert.rejects(store.create(id, { ...data, image: "bad" }, "abc"));
  await store.create(id, data, "abc");
  const down = notes(dir, async () => {
    throw Error("offline");
  });
  assert.equal((await down.release(id)).status, "unsent");
  await api("intake", { project: "unrelated" });
  assert.equal((await store.release(id)).status, "unsent");
  assert.equal(item().status, "draft");
  assert(!calls.some((path) => path.endsWith("/ready")));
});
