import { test } from "node:test";
import assert from "node:assert/strict";
import { area, edge, fits, gaps } from "./public/math.js";
const pool = { id: 1, x: 6, z: 6, w: 8, d: 4, n: 30, kind: "Zwembad" };
test("pool coverage and border", () => {
  assert.equal(area(pool), 32);
  assert.equal(edge(pool), 24);
  assert.equal(gaps(pool), 2);
  assert.equal(gaps({ ...pool, n: 50 }), 0);
  assert.equal(area({ ...pool, w: 6, d: 5 }), 30);
});
test("clearance, plot bounds and decoration", () => {
  const room = { id: 2, x: 1, z: 5, w: 5, d: 4 };
  assert(!fits(room, [pool]));
  assert(fits({ ...room, x: 0 }, [pool]));
  assert(!fits({ ...room, x: -1 }, []));
  assert(fits({ ...room, x: 3, small: true }, [pool]));
});
import {
  progress,
  suggest,
  targets,
  equivalent,
  parseCents,
  defaults,
} from "./public/learning.js";
import { validWorld } from "./public/safety.js";
import { additions, projectFor } from "./public/companion.js";
test("tenths, decimals, percentages and cents", () => {
  assert.equal(equivalent(1, 10), "1/10 = 0,1 = 10%");
  assert.equal(equivalent(10, 100), "10/100 = 1/10 = 0,1 = 10%");
  assert.match(equivalent(1, 3), /≈ 0,33 ≈ 33,33%/);
  assert.equal(parseCents("€ 2,50"), 250);
  assert.equal(parseCents("2,5"), 250);
  assert.equal(parseCents("2,501"), null);
  for (let n = 2; n <= 224; n++) {
    for (const k of targets(n, "Procenten")) assert.equal((100 * k) % n, 0);
    assert.equal(targets(n, "Breuken").length, n - 1);
  }
});
test("new context is eligible after a delay and assistance limits progression", () => {
  const day = 86400000;
  const settings = { ...defaults, topics: ["Breuken", "Geld"] };
  const e = {
    topic: "Breuken",
    kind: "Tuin",
    type: "success",
    help: 0,
    time: day,
  };
  const list = [e];
  assert.equal(
    suggest(list, settings, ["Breuken"], "Pizza", day + 60000),
    undefined,
  );
  assert.equal(
    suggest(list, settings, ["Breuken", "Geld"], "Pizza", 2 * day).topic,
    "Breuken",
  );
  list.push({ ...e, time: day + 30 });
  assert.equal(progress(list, "Breuken").steps, 1);
  list.push({ ...e, time: 3 * day, help: 1 });
  assert.equal(progress(list, "Breuken").steps, 0);
  assert.equal(progress([...list, { ...e, type: "skip" }], "Breuken").skips, 1);
});
test("reject invalid designs and duplicate IDs, support existing saves", () => {
  const o = { ...pool, color: "#39ced3", small: false };
  assert(validWorld({ items: [o] }));
  for (const props of [
    { color: "blue" },
    { parts: [34] },
    { parts: [1, 1] },
    { kind: "Unknown" },
    { w: 0 },
    { extra: true },
    { x: -1 },
  ])
    assert(!validWorld({ items: [{ ...o, ...props }] }));
  assert(!validWorld({ items: [o, o] }));
  assert(
    validWorld({
      items: [o, ...additions({ ...o, design: 1 }, projectFor("strand"))],
    }),
  );
});
