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
  const local = "10.0.1.10";
  assert(!parentNetwork("10.0.1.56", local, ""));
  assert(parentNetwork("10.0.1.56", local, "10.0.1.0/24"));
  assert(parentNetwork(local, local));
  assert(!parentNetwork("10.0.11.56", local));
  assert(!parentNetwork("192.168.10.1", local));
  assert(!parentNetwork("10.0.1.56", "127.0.0.1"));
});

import { walkingMap, cellKey, tileTop } from "./public/terrain.js";
test("walking respects placed objects, visible trunks and changes to the island", () => {
  const trees = new Set([cellKey(3.5, 4.5)]);
  const map = walkingMap(trees);
  assert(!map.clear(3, 4, 4, 5));
  trees.clear();
  assert(map.clear(3, 4, 4, 5));
  for (const kind of ["Pizza", "Bed", "Bank", "Tafel", "Lamp", "Boom"]) {
    map.rebuild([{ x: 4, z: 4, w: 2, d: 2, kind }]);
    assert(!map.free(4.5, 4.5));
    const safe = map.nearest(4.5, 4.5);
    assert(map.free(safe.x, safe.z));
  }
  map.rebuild([]);
  assert(map.free(4.5, 4.5));
});
test("walking on tiles uses their top on both flat land and the summit", () => {
  const map = walkingMap();
  for (const [x, z] of [
    [4, 4],
    [52, -34],
  ])
    for (const kind of ["Pad", "Zwembad", "Tuin"]) {
      map.rebuild([{ x, z, w: 2, d: 2, kind }]);
      assert(map.clear(x - 1, z + 1, x + 3, z + 1));
      assert.equal(map.height(x + 1, z + 1), elevation(x, z) + tileTop);
      assert.equal(map.height(x - 1, z + 1), elevation(x, z));
    }
});
test("click paths go around buildings and avoid diagonal shortcuts through trees", () => {
  const map = walkingMap(new Set([cellKey(2.5, 5.5)]));
  map.rebuild([{ x: 4, z: 4, w: 3, d: 3, kind: "Huis" }]);
  let p = { x: 2.1, z: 5 };
  assert.deepEqual(route(p, { x: 5, z: 4 }, map), []);
  const end = { x: 9, z: 5 };
  for (const q of route(p, end, map)) {
    assert(map.clear(p.x, p.z, q.x, q.z));
    p = q;
  }
  assert.deepEqual(p, end);
});
test("houses allow entry through the door and open sides while keeping walls and furniture solid", () => {
  const map = walkingMap();
  for (const d of [4, 5]) {
    const house = { kind: "Huis", x: 4, z: 4, w: 6, d };
    map.rebuild([house]);
    assert(map.clear(3, 6, 7, 6));
    assert(map.clear(7, 10, 7, 6));
    assert(map.clear(11, 6, 7, 6));
    assert(!map.clear(3, 5, 7, 5));
    assert(!map.clear(7, 3, 7, 6));
    assert.equal(map.height(7, 6), tileTop);
    assert.deepEqual(route({ x: 3, z: 6 }, { x: 5, z: 6 }, map), [
      { x: 4, z: 6 },
      { x: 5, z: 6 },
    ]);
    map.rebuild([house, { kind: "Bed", x: 6, z: 5, w: 2, d: 2 }]);
    assert(!map.free(7, 6));
  }
});
import { crossesHouse } from "./public/math.js";
test("furniture can sit against a wall but never straddle it in either orientation", () => {
  const house = { id: 1, kind: "Huis", x: 4, z: 4, w: 5, d: 4 };
  const bed = { id: 2, kind: "Bed", small: true, x: 4, z: 4, w: 1, d: 2 };
  for (const part of [bed, { ...bed, z: 2 }, { ...bed, w: 2, d: 1, x: 7 }])
    assert(!crossesHouse(part, [house]));
  for (const part of [
    { ...bed, z: 3 },
    { ...bed, z: 7 },
    { ...bed, w: 2, d: 1, x: 3 },
    { ...bed, w: 2, d: 1, x: 8 },
  ]) {
    assert(crossesHouse(part, [house]));
    assert(crossesHouse(house, [part]));
  }
});
test("pool has a raised rim and a lower tiled bottom", () => {
  const paths = walkingMap();
  paths.rebuild([pool]);
  assert.equal(paths.height(5.5, 7), 0);
  assert(paths.height(5.9, 7) > paths.height(7, 7));
  assert.equal(paths.height(7, 7), tileTop);
});
import { placementProblem, food } from "./public/math.js";
import { available, partsCount } from "./public/studio.js";
test("moves ignore the original but reject trees, walls, doorways and occupied tiles", () => {
  const trees = new Set([cellKey(12, 9)]);
  const house = { kind: "Huis", id: 2, x: 2, z: 5, w: 4, d: 5 };
  const bed = { kind: "Bed", id: 3, x: 3, z: 6, w: 1, d: 2, small: true };
  const tree = { kind: "Boom", id: 4, x: 9, z: 8, w: 1, d: 1, small: true };
  assert.equal(placementProblem(pool, [pool], new Set()), "");
  assert.match(placementProblem(pool, [pool], trees), /boom/);
  for (const obstacle of [house, tree, { ...bed, x: 11 }])
    assert(placementProblem(pool, [pool, obstacle], new Set()));
  assert.equal(placementProblem(bed, [house], trees), "");
  assert(placementProblem({ ...bed, x: 2 }, [house], trees));
  assert(placementProblem({ ...bed, x: 5, z: 9 }, [house], trees));
  assert(placementProblem({ ...bed, id: 7 }, [bed], trees));
});
test("closing the door blocks the doorway and saves its state", () => {
  const house = {
    kind: "Huis",
    id: 2,
    x: 2,
    z: 5,
    w: 4,
    d: 5,
    n: 0,
    color: "#ff85ac",
    small: false,
  };
  const map = walkingMap();
  for (const doorClosed of [false, true]) {
    const items = [{ ...house, doorClosed }];
    map.rebuild(items);
    assert.equal(map.clear(1, 7, 3, 7), !doorClosed);
    assert(validWorld({ items }));
  }
  assert(!validWorld({ items: [{ ...house, doorClosed: 1 }] }));
});
test("food trays support ten selectable pieces and price and fraction activities", () => {
  for (const kind of Object.keys(food)) {
    const item = {
      kind,
      id: 3,
      x: 7,
      z: 7,
      w: 2,
      d: 2,
      small: true,
      n: 4,
      color: "#ff85ac",
      parts: [0, 9],
    };
    assert.equal(partsCount(item), 10);
    assert(available(item).includes("Breuken"));
    assert(available(item).includes("Geld"));
    assert(validWorld({ items: [item] }));
    assert(!validWorld({ items: [{ ...item, parts: [10] }] }));
  }
});
import { slidePoint, poolLevel } from "./public/terrain.js";
test("slide ends in water and moving the pool moves the swimming area", () => {
  const paths = walkingMap();
  for (const [w, d] of [
    [8, 4],
    [3, 7],
    [1, 1],
  ]) {
    const o = { ...pool, w, d };
    paths.rebuild([o]);
    const start = slidePoint(w, d, 0),
      end = slidePoint(w, d, 1);
    assert(start.y > end.y && end.y >= poolLevel);
    assert(!paths.poolAt(o.x + start.x, o.z + start.z));
    assert.equal(paths.poolAt(o.x + end.x, o.z + end.z), o);
    paths.rebuild([{ ...o, x: 20 }]);
    assert(!paths.poolAt(o.x + end.x, o.z + end.z));
  }
});

import { extras, treats } from "./public/catalog.js";
import { kinds } from "./public/safety.js";
test("lake, ocean and pool share swimming detection and the map has a closed edge", () => {
  const paths = walkingMap();
  assert.equal(paths.surface(...places.Meer), -0.68);
  assert.equal(paths.surface(...places.Zee), -1.6);
  assert.equal(paths.surface(...places.Thuis), null);
  assert.equal(region(...places.Zee), "Zee");
  assert(paths.clear(...places.Strand, ...places.Zee));
  assert(!paths.free(5, 112));
  assert(!paths.free(140, 12));
  assert(!paths.free(-120, 0));
  assert(!paths.free(0, -96));
  paths.rebuild([pool]);
  assert.equal(paths.surface(7, 7), poolLevel);
  assert.equal(paths.surface(6, 7), null);
});
test("all new items support persistence and matching exercises", () => {
  assert.equal(kinds.length, new Set(kinds).size);
  const items = Object.entries({ ...extras, ...treats }).map(
    ([kind, def], i) => {
      const w = def.w ?? (food[kind] ? 2 : 1),
        d = def.d ?? (food[kind] ? 2 : 1);
      const o = {
        kind,
        id: i + 1,
        w,
        d,
        x: (i % 6) * 3,
        z: Math.floor(i / 6) * 3,
        n: w * d,
        color: "#ff85ac",
        small: true,
      };
      assert(kinds.includes(kind));
      assert(available(o).includes("Vermenigvuldigen"));
      if (food[kind]) assert(available(o).includes("Breuken"));
      return o;
    },
  );
  assert(validWorld({ items }));
});
import { resizePlot } from "./public/math.js";
test("plot resizing keeps the anchor and remaps decorations by row and column", () => {
  const house = {
    kind: "Huis",
    id: 2,
    x: 3,
    z: 2,
    w: 4,
    d: 3,
    n: 11,
    parts: [0, 3, 5, 11],
    doorClosed: true,
    roof: true,
  };
  const enlarged = { ...house, ...resizePlot(house, 5, 4) };
  assert.deepEqual(enlarged.parts, [0, 3, 6, 13]);
  assert.deepEqual([enlarged.x, enlarged.z, enlarged.n], [3, 2, 11]);
  assert(enlarged.doorClosed && enlarged.roof);
  assert.deepEqual(resizePlot(house, 2, 2), {
    w: 2,
    d: 2,
    n: 4,
    parts: [0, 3],
  });
  assert.deepEqual(resizePlot(house, 4, 3).parts, house.parts);
  assert.equal(resizePlot({ ...house, kind: "Tuin" }, 6, 5).n, 30);
  assert.deepEqual(resizePlot(pool, 20, 0), { w: 16, d: 1, n: 16 });
});
test("moving a wall by resizing cannot sweep across objects in either direction", () => {
  const house = { kind: "Huis", id: 1, x: 4, z: 4, w: 4, d: 4 };
  const bed = { kind: "Bed", id: 2, x: 9, z: 5, w: 1, d: 2, small: true };
  const bigger = { ...house, w: 7 };
  assert(placementProblem(bigger, [house, bed], new Set()));
  assert(placementProblem(house, [bigger, bed], new Set()));
  assert.equal(
    placementProblem({ ...house, w: 5 }, [house, bed], new Set()),
    "",
  );
});
import { turnItem } from "./public/math.js";
import { localSize, localPoint, slideAt } from "./public/terrain.js";
test("every turn keeps the house doorway, collisions and furnishings aligned", () => {
  const paths = walkingMap();
  let house = { kind: "Huis", id: 2, x: 4, z: 4, w: 6, d: 4, rot: 0 };
  for (const [x, z, bx, bz] of [
    [4, 6, 4, 5],
    [6, 4, 5, 4],
    [10, 6, 9, 5],
    [6, 10, 5, 9],
  ]) {
    assert.deepEqual(localSize(house), { w: 6, d: 4 });
    assert.deepEqual(localPoint(house, x, z), { x: 0, z: 2 });
    paths.rebuild([house]);
    assert(paths.free(x, z));
    paths.rebuild([{ ...house, doorClosed: true }]);
    assert(!paths.free(x, z));
    const lamp = { id: 1, kind: "Lamp", x: bx, z: bz, w: 1, d: 1, small: true };
    assert.match(placementProblem(lamp, [house], new Set()), /deur/);
    house = turnItem(house);
  }
  assert.equal(house.rot, 0);
});
test("pool rotation preserves the slide, tile pattern and valid save dimensions", () => {
  const paths = walkingMap();
  let o = {
    ...pool,
    x: 1,
    z: 0,
    w: 16,
    d: 4,
    small: false,
    color: "#39ced3",
    rot: 0,
    parts: [0, 31],
  };
  const start = structuredClone(o);
  for (let i = 0; i < 4; i++) {
    assert(validWorld({ items: [o] }));
    paths.rebuild([o]);
    const q = slideAt(o, 1);
    const p = localPoint(o, o.x + q.x, o.z + q.z);
    assert(Math.abs(p.x - 2.4) < 0.001 && p.z === 1);
    assert.equal(paths.poolAt(o.x + q.x, o.z + q.z), o);
    assert.deepEqual(resizePlot(o, o.w, o.d).parts, o.parts);
    o = turnItem(o);
  }
  assert.deepEqual(o, start);
});

import { stairPoint, storeyHeight } from "./public/terrain.js";
test("rotated stairs connect three floors with separate flights and a clear landing", () => {
  let h = { id: 1, kind: "Huis", x: 4, z: 5, w: 5, d: 4, floors: 3, n: 0 };
  for (let turn = 0; turn < 4; turn++) {
    const a = stairPoint(h, 0, 1),
      b = stairPoint(h, 1, 0);
    assert.equal(a.y, b.y);
    assert(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - 1) < 1e-6);
    assert.equal(stairPoint(h, 1, 1).y, tileTop + 2 * storeyHeight);
    const chair = {
      id: 2,
      kind: "Stoel",
      small: true,
      w: 1,
      d: 1,
      x: Math.floor(a.x),
      z: Math.floor(a.z),
    };
    assert.match(placementProblem(chair, [h], new Set()), /trap/);
    h = turnItem(h);
  }
});
test("transplanted trees retain a unique original cell", () => {
  const tree = {
    id: 1,
    kind: "Boom",
    x: 3,
    z: 3,
    w: 1,
    d: 1,
    n: 1,
    small: true,
    color: "#69bf79",
    origin: cellKey(-25, 1),
  };
  assert(validWorld({ items: [tree] }));
  assert(!validWorld({ items: [tree, { ...tree, id: 2, x: 6 }] }));
  assert(!validWorld({ items: [{ ...tree, kind: "Stoel" }] }));
});

import { furnish } from "./public/catalog.js";
import { Object3D } from "three";
test("both fish stay inside the transparent tank over a full swim cycle", () => {
  const motions = [],
    fish = [];
  furnish(
    { kind: "Aquarium", id: 2, w: 1, d: 1 },
    (x, y, z, w, h, d, c) => {
      const mesh = new Object3D();
      mesh.scale.set(w, h, d);
      mesh.position.set(x, y, z);
      if (w === 0.35) fish.push(mesh);
      return mesh;
    },
    null,
    motions,
  );
  assert.equal(fish.length, 2);
  const positions = fish.map(() => new Set());
  for (let t = 0; t < 10000; t += 100) {
    for (const animate of motions) animate(t);
    fish.forEach(({ position: { x, y, z } }, i) => {
      assert(x > 0.2 && x < 0.8 && y > 1 && y < 1.6 && z > 0.2 && z < 0.8);
      positions[i].add(x);
    });
  }
  for (const path of positions) assert(path.size > 50);
});

import { carryItem } from "./public/math.js";
test("furniture occupies only its own storey and travels with the house", () => {
  let h = {
    id: 1,
    kind: "Huis",
    x: 4,
    z: 5,
    w: 6,
    d: 5,
    floors: 3,
    n: 0,
    small: false,
    color: "#69bf79",
  };
  let bench = {
    id: 2,
    kind: "Bank",
    x: 5,
    z: 6,
    w: 2,
    d: 1,
    n: 2,
    small: true,
    color: "#69bf79",
    floor: 1,
    houseId: h.id,
  };
  const chair = { ...bench, id: 3, kind: "Stoel", w: 1, n: 1, floor: 2 };
  const items = [h, bench, chair];
  assert(validWorld({ items }));
  assert(!validWorld({ items: [h, bench, { ...chair, floor: 1 }] }));
  assert(!validWorld({ items: [h, { ...chair, houseId: 7 }] }));
  assert.match(placementProblem({ ...chair, x: 8 }, items, new Set()), /trap/);
  assert.match(placementProblem({ ...bench, x: 3 }, items, new Set()), /muren/);
  assert.match(
    placementProblem({ ...h, floors: 2 }, items, new Set()),
    /boven/,
  );
  const map = walkingMap();
  map.rebuild(items);
  assert(map.free(5.5, 6.5));
  for (let i = 0; i < 4; i++) {
    const next = { ...turnItem(h), x: h.x + 1 };
    bench = carryItem(bench, h, next);
    assert(validWorld({ items: [next, bench] }));
    h = next;
  }
  assert.deepEqual([bench.x, bench.z, bench.w, bench.d], [9, 6, 2, 1]);
});

import { challenge, challenging } from "./public/learning.js";
import { messages } from "./public/lang-en.js";
test("English covers the build catalogue and maths topics without changing IDs", () => {
  for (const id of [...kinds, ...defaults.topics]) assert(messages[id], id);
});
test("parent difficulty allows warm-ups, progression and direct challenges", () => {
  assert(!challenging("Opwarmen", 5));
  assert(!challenging("Automatisch", 0));
  assert(challenging("Automatisch", 1));
  assert(challenging(undefined, 1));
  assert(challenging("Uitdaging", 0));
});
test("multi-step prices and counts have exact positive answers", () => {
  assert.equal(challenge("Geld", "bomen", 1).answer, 500);
  assert.equal(challenge("Delen", "bomen", 1).answer, 375);
  assert.equal(challenge("Vermenigvuldigen", "bomen", 1).answer, 54);
  assert.equal(challenge("Korting", "appels", 0).answer, 1080);
  for (const topic of ["Geld", "Delen", "Vermenigvuldigen", "Korting"])
    for (let turn = 0; turn < 100; turn++) {
      const task = challenge(topic, "bomen", turn);
      assert(Number.isSafeInteger(task.answer) && task.answer > 0);
      assert(!task.question.includes("undefined"));
      assert.match(task.question, /bomen/);
    }
});

import { summarize } from "./public/insights.js";
test("separates changed answers, recoveries, exits and declined invites across sessions", () => {
  const attempt = (session, task, types) =>
    types.map((type) => ({ session, task, type }));
  const events = [
    ...attempt("a", 1, ["start", "retry", "retry", "success"]),
    ...attempt("b", 1, ["start", "skip"]),
    ...attempt("a", 2, ["start", "retry", "skip"]),
    ...attempt("a", 3, ["start", "skip"]).map((e) => ({
      ...e,
      declined: true,
    })),
    ...attempt("b", 2, ["start", "success"]),
    ...attempt("b", 3, ["start"]),
    { type: "success" },
  ];
  events[2].changed = false;
  events[3].changed = true;
  const s = summarize(events);
  for (const [key, value] of Object.entries({
    right: 3,
    wrong: 3,
    changed: 1,
    same: 1,
    skips: 2,
    declined: 1,
    unanswered: 1,
    afterError: 1,
    first: 1,
    answered: 3,
    recovered: 1,
    errors: 2,
    started: 5,
  }))
    assert.equal(s[key], value, key);
});

import { DatabaseSync } from "node:sqlite";
import { family } from "./family.mjs";
test("pairing is single-use, new PIN revokes sessions and removal prevents reuse", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE nicknames(plot TEXT PRIMARY KEY,name TEXT); CREATE TABLE learning(plot TEXT); CREATE TABLE playtime(plot TEXT); CREATE TABLE saves(id TEXT); CREATE TABLE versions(id TEXT);",
  );
  const f = family(db),
    { id: plot } = f.manage({ action: "create", name: "Sample" });
  const { code } = f.manage({ action: "pair", plot });
  assert.equal(f.join("local", { code }).id, plot);
  assert.equal(f.join("local", { code }), null);
  f.manage({ action: "pin", plot, pin: "2345" });
  assert(!f.allowed(plot));
  assert.equal(f.join("local", { id: plot, pin: "4567" }), null);
  const { key } = f.join("local", { id: plot, pin: "2345" });
  assert(f.allowed(plot, key));
  f.manage({ action: "pin", plot, pin: "8888" });
  assert(!f.allowed(plot, key));
  f.manage({ action: "erase", plot });
  assert(!f.allowed(plot));
  assert.equal(db.prepare("SELECT count(*) AS n FROM nicknames").get().n, 0);
  db.close();
});

test("the household picker protects private islands and only unlocks a PIN profile after verification", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE nicknames(plot TEXT PRIMARY KEY,nickname TEXT); CREATE TABLE learning(plot TEXT); CREATE TABLE playtime(plot TEXT); CREATE TABLE saves(id TEXT); CREATE TABLE versions(id TEXT);",
  );
  const f = family(db),
    plot = "a".repeat(32);
  db.prepare("INSERT INTO nicknames VALUES(?,?)").run(plot, "Old player");
  assert.deepEqual(f.players(), []);
  f.manage({ action: "visibility", plot, visible: true });
  const visible = f.players()[0];
  assert.equal(visible.nickname, "Old player");
  assert(!JSON.stringify(visible).includes(plot));
  assert.equal(f.join("local", { ref: visible.ref }).id, plot);
  f.manage({ action: "pin", plot, pin: "6789" });
  assert.equal(f.join("local", { ref: visible.ref }), null);
  const entered = f.join("local", { ref: visible.ref, pin: "6789" });
  assert(f.allowed(plot, entered.key));
  f.manage({ action: "visibility", plot, visible: false });
  assert.deepEqual(f.players(), []);
  assert.equal(f.join("local", { ref: visible.ref, pin: "6789" }), null);
  const { id } = f.join("local", {
    create: true,
    name: "New player",
    avatar: 4,
  });
  assert.equal(f.players()[0].avatar, 4);
  f.manage({ action: "erase", plot: id });
  assert.deepEqual(f.players(), []);
  db.close();
});
