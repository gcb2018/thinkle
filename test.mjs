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
