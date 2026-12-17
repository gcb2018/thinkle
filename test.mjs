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
  assert(!fits({ ...room, x: -160 }, []));
  assert(fits({ ...room, x: 3, small: true }, [pool]));
});
import {
  progress,
  suggest,
  targets,
  equivalent,
  parseCents,
  defaults,
  floorLabel,
} from "./public/learning.js";
import { validWorld } from "./public/safety.js";
import { additions, projectFor } from "./public/companion.js";
test("floor label inflects Dutch singular and plural", () => {
  assert.equal(floorLabel(1), "1 laag");
  assert.equal(floorLabel(2), "2 lagen");
  assert.equal(floorLabel(3), "3 lagen");
  assert.equal(floorLabel(undefined), "1 laag");
  assert.equal(floorLabel(0), "1 laag");
});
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
    { x: -160 },
  ])
    assert(!validWorld({ items: [{ ...o, ...props }] }));
  assert(!validWorld({ items: [o, o] }));
  assert(
    validWorld({
      items: [o, ...additions({ ...o, design: 1 }, projectFor("strand"))],
    }),
  );
});
import {
  places,
  elevation,
  ground,
  walkable,
  route,
  region,
  coast,
} from "./public/terrain.js";
test("home stays flat, summit supports builds and cliffs and water reject them", () => {
  assert(ground({ x: 0, z: 0, w: 20, d: 16 }));
  assert.equal(elevation(52, -34), 18);
  assert(fits({ id: 9, x: 48, z: -37, w: 8, d: 6 }, []));
  assert(!fits({ id: 9, x: -26, z: -19, w: 4, d: 2 }, []));
  assert(!walkable(28, -34));
  assert(walkable(-26, -19));
  assert(!walkable(-120, -92));
  assert.equal(region(...places.Strand), "Strand");
  let count = 0;
  for (let x = -120; x < 140; x++)
    for (let z = -96; z < 112; z++) count += coast(x, z) > 0;
  assert(count > 31000 && count < 35000);
});
test("routes visit every landmark without crossing a cliff", () => {
  for (const [x, z] of Object.values(places)) {
    let p = { x: 9, z: 11 };
    for (const q of route(p, { x, z })) {
      for (let i = 1; i <= 12; i++)
        assert(
          walkable(p.x + ((q.x - p.x) * i) / 12, p.z + ((q.z - p.z) * i) / 12),
        );
      p = q;
    }
    assert.deepEqual(p, { x, z });
  }
  assert.deepEqual(route({ x: 9, z: 11 }, { x: 28, z: -34 }), []);
});

import { parentNetwork } from "./parent-access.mjs";
test("parent access accepts home Wi-Fi peers but excludes other subnets", () => {
  const local = "10.0.1.148";
  assert(parentNetwork("10.0.1.56", local));
  assert(parentNetwork(local, local));
  assert(!parentNetwork("10.0.11.56", local));
  assert(!parentNetwork("192.168.10.1", local));
  assert(!parentNetwork("10.0.1.56", "127.0.0.1"));
});
