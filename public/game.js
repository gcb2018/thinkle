import { challenging } from "./learning.js";
import { english, tr, format, command, setupLanguage } from "./language.js";
import { extras } from "./catalog.js";
import { landscape, wildlife, ambience } from "./island.js";
import { explore } from "./explore.js";
import { invitations } from "./invites.js";
import {
  doorway,
  elevation,
  tileTop,
  storeyHeight,
  stairRun,
  stairLane,
  walkingMap,
  localSize,
  localPoint,
} from "./terrain.js";
import { connect } from "./storage.js";
import { director } from "./director.js";
import { feedback } from "./feedback.js";
import { activity, available } from "./studio.js";
import { poolWater, decorate, design, wardrobe, stamp } from "./creative.js";
import { parse, additions, projectFor } from "./companion.js";
import { kinds } from "./safety.js";
import * as T from "./three.module.js";
import {
  area,
  edge,
  gaps,
  food,
  partsCount,
  placementProblem,
  carryItem,
  resizePlot,
  turnItem,
} from "./math.js";
const $ = (id) => document.getElementById(id),
  say = (s) => ($("say").textContent = s);
import { playerHeaders } from "./profiles.js";
const headers = await playerHeaders();
const { state, save, revision } = await connect(
  headers,
  $("status"),
  $("saveIsland"),
);
const learning = await director(headers);
state.version = 1;
state.look ??= { shirt: 0, style: 0, skin: 0, hair: 0, hat: 0 };
let friend = null,
  studio = null,
  closet = false,
  project = null,
  openActivity = null;
function flash(pass, message, filter) {
  feedback(
    pass,
    message,
    world.children.find((g) => g.userData.id === selected),
    filter,
  );
}
const scene = new T.Scene(),
  cam = new T.OrthographicCamera(),
  renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.setClearColor(0xaee6ee);
document.body.append(renderer.domElement);
scene.add(new T.HemisphereLight(0xfff9eb, 0xe6caeb, 2.1));
const sun = new T.DirectionalLight(0xfff4dd, 2.2);
sun.position.set(-6, 13, 7);
scene.add(sun);
const base = new T.Group(),
  world = new T.Group();
scene.add(base, world);
const box = new T.BoxGeometry(),
  ring = new T.TorusGeometry(0.114, 0.058, 8, 16),
  ball = new T.SphereGeometry(0.5, 12, 9),
  mats = new Map();
mats.set(
  "tankWater",
  new T.MeshBasicMaterial({
    color: "#45d5ff",
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  }),
);
function shape(parent, x, y, z, w, h, d, c, geo = box) {
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial({ color: c, flatShading: true }));
  const mesh = new T.Mesh(geo, mats.get(c));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
function tree(g, x, z, y = 0) {
  shape(g, x, y + 0.55, z, 0.27, 1.1, 0.27, "#965937");
  shape(g, x, y + 1.6, z, 1.55, 1.9, 1.5, "#36976a", ball);
  shape(g, x - 0.23, y + 2, z, 1.2, 1.3, 1.2, "#83bd51", ball);
  for (let i = -1; i <= 1; i++)
    shape(
      g,
      x + i * 0.38,
      y + 1.5 + i * 0.22,
      z + 0.68,
      0.21,
      0.23,
      0.21,
      "#ff8361",
      ball,
    );
}
ambience($("sound"));
const island = landscape(base);
const paths = walkingMap(island.trees);
const animals = wildlife(scene, shape, ball, paths);
island.clearPlots(state.items);
paths.rebuild(state.items);
const hero = new T.Group(),
  pip = new T.Group();
scene.add(hero, pip);
hero.position.set(9, 0, 11.4);
const head = new T.Group();
head.position.set(0, 0.76, 0.32);
pip.add(head);
for (let a of [-1, 1]) {
  shape(head, a * 0.13, 0.02, 0.31, 0.078, 0.115, 0.08, "#342843", ball);
  shape(head, a * 0.24, 0.34, 0, 0.21, 0.37, 0.2, "#ff9b37", ball);
}
shape(head, 0, 0, 0, 0.84, 0.74, 0.66, "#ffbe34", ball);
shape(head, 0, -0.08, 0.34, 0.15, 0.09, 0.13, "#ec7840", ball);
shape(pip, 0, 0.42, -0.06, 0.59, 0.54, 0.96, "#ffae32", ball);
const tail = new T.Group();
tail.position.set(0, 0.42, -0.44);
pip.add(tail);
shape(tail, 0, 0.19, -0.16, 0.14, 0.61, 0.15, "#ff9432", ball).rotation.x =
  -0.65;
shape(tail, 0, 0.44, -0.33, 0.15, 0.25, 0.15, "#fff1c2", ball);
const legs = [];
for (const side of [-1, 1]) {
  for (const end of [-1, 1]) {
    const leg = new T.Group();
    leg.position.set(side * 0.17, 0.34, end * 0.27 - 0.06);
    pip.add(leg);
    shape(leg, 0, -0.14, 0, 0.17, 0.36, 0.18, "#ff9432", ball);
    shape(leg, 0, -0.26, 0.03, 0.2, 0.16, 0.24, "#fff1c2", ball);
    legs.push({ leg, phase: side * end });
  }
}
function walkPip(swing, swimming = false) {
  for (const { leg, phase } of legs) {
    leg.rotation.x = swimming
      ? -0.5 + phase * swing * 0.95
      : phase * swing * 0.58;
    leg.rotation.z = swimming ? Math.sign(leg.position.x) * 0.45 : 0;
  }
  head.position.y = swimming ? 0.83 : 0.76;
  tail.rotation.z = 0.22 + swing * 0.32;
}
let cutaway = null,
  focusOn = null;
const prompts = invitations({
  learning,
  pip: head,
  cam,
  start,
  objects: () => {
    const p = hero.position;
    const dist = (o) => Math.hypot(o.x + o.w / 2 - p.x, o.z + o.d / 2 - p.z);
    return state.items
      .filter(onCurrentFloor)
      .filter((o) => o.id === selected || dist(o) < 18)
      .sort((a, b) =>
        a.id === selected ? -1 : b.id === selected ? 1 : dist(a) - dist(b),
      );
  },
  open: (o, t) => {
    reset();
    selected = o.id;
    focusOn = o;
    render();
    openActivity(t);
  },
});
const water = poolWater(T);
const upperFloors = [],
  motions = [];
const controls = explore({
  hero,
  pip,
  walkPip,
  paths,
  scene,
  cam,
  renderer,
  island,
  items: () => state.items,
  say,
  canClimb: () => !draft && !studio && !investigation,
  onFloorChange() {
    reset();
    focusOn = null;
    cutaway = null;
    selected = null;
    render();
  },
  follow: () =>
    focusOn
      ? {
          x: focusOn.x + focusOn.w / 2,
          y:
            elevation(focusOn.x, focusOn.z) +
            (focusOn.floor || 0) * storeyHeight,
          z: focusOn.z + focusOn.d / 2,
        }
      : null,
  beginDrag(e) {
    if (!move || !draft) return;
    const item = draft;
    const start = groundPoint(e);
    if (!start) return;
    const group = world.children.find((g) => g.userData.id === item.id);
    const grabbed =
      group &&
      ray.intersectObject(group, true).some((hit) => hit.object.visible);
    const offsetX = grabbed ? start.x - item.x : item.w / 2;
    const offsetZ = grabbed ? start.z - item.z : item.d / 2;
    controls.stop();
    return (event) => {
      if (draft !== item || !move) return;
      const point = groundPoint(event);
      if (point) positionDraft(point, offsetX, offsetZ);
    };
  },
  onWalk: () => {
    if (selected === cutaway) cutaway = null;
    if (focusOn) {
      focusOn = null;
      controls.setZoom(1);
    }
    if (!draft && !investigation && !studio && (selected || closet || friend)) {
      reset();
      selected = null;
      render();
    }
  },
  onIdle: (active, t) => {
    water.update(t);
    for (const animate of motions) animate(t);
    animals.update(t, hero.position, state.items, friend);
    const { x, z } = hero.position;
    for (const { house, meshes } of upperFloors) {
      const inside =
        x >= house.x &&
        x <= house.x + house.w &&
        z >= house.z &&
        z <= house.z + house.d;
      const floor = controls.level(house);
      for (const mesh of meshes)
        mesh.visible = !inside || (mesh.userData.level ?? Infinity) <= floor;
    }
    prompts.idle(
      active ||
        draft ||
        studio ||
        closet ||
        friend ||
        investigation ||
        document.hidden ||
        $("settings").open ||
        document.activeElement?.tagName === "INPUT" ||
        !$("tools").hidden ||
        $("panel").querySelector("details[open]"),
      t,
    );
  },
});
const toggleTools = (show) => {
  if (show) {
    if (journalOpen) toggleJournal(false);
    buildMenu();
  }
  $("tools").hidden = !show;
  $("kit").setAttribute("aria-expanded", String(show));
};
$("kit").onclick = () => toggleTools($("tools").hidden);

document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#invite")) prompts.busy();
  if (!e.target.closest("#tools,#kit")) toggleTools(false);
});
document.addEventListener("keydown", (e) => {
  if (!e.target.closest("#invite")) prompts.busy();
  if (e.key === "Escape") {
    toggleTools(false);
    if (journalOpen && !$("settings").open) toggleJournal(false);
  }
});
const colors = {
  turquoise: "#39ced3",
  blauw: "#528de5",
  roze: "#ff85ac",
  paars: "#ad87eb",
  geel: "#ffce55",
  groen: "#69bf79",
};
wardrobe(hero, shape, ball, state.look);
const history = [];
let selected = null,
  draft = null,
  move = false,
  counting = false,
  marks = new Set(),
  guide = false,
  investigation = null;
setupLanguage(() => draft || studio || investigation);
let journalOpen = false;
function toggleJournal(show) {
  journalOpen = show;
  if (show) {
    controls.stop();
    reset();
    selected = focusOn = null;
    controls.setZoom(1);
  }
  render();
}
$("journal").onclick = () => toggleJournal(!journalOpen);
const settings = $("settings");
$("settingsOpen").onclick = () => {
  toggleTools(false);
  settings.showModal();
};
$("settingsClose").onclick = () => settings.close();
settings.addEventListener("click", (event) => {
  if (event.target !== settings) return;
  const r = settings.getBoundingClientRect();
  if (
    event.clientX < r.left ||
    event.clientX > r.right ||
    event.clientY < r.top ||
    event.clientY > r.bottom
  )
    settings.close();
});
const current = () => draft || state.items.find((i) => i.id === selected);
const decals = new Map(),
  plane = new T.PlaneGeometry(0.84, 0.84);
// Render the target cells over the model so even a roof cannot hide them.
const grid = new T.InstancedMesh(
  new T.PlaneGeometry(0.92, 0.92),
  new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
    depthTest: false,
  }),
  16 * 14,
);
grid.frustumCulled = false;
grid.renderOrder = 10;
scene.add(grid);
function onCurrentFloor(o) {
  return o.floor
    ? controls.level({ id: o.houseId }) === o.floor
    : !controls.upstairs();
}
function showTarget() {
  grid.visible = !!(move && draft);
  if (!grid.visible) return;
  const blocked = [draft, ...additions(draft, project)].some((part) =>
    placementProblem(part, state.items, island.trees),
  );
  grid.material.color.set(blocked ? "#ff2345" : "#39ff90");
  const matrix = new T.Matrix4().makeRotationX(-Math.PI / 2);
  grid.count = 0;
  for (let x = draft.x; x < draft.x + draft.w; x++)
    for (let z = draft.z; z < draft.z + draft.d; z++)
      grid.setMatrixAt(
        grid.count++,
        matrix.setPosition(
          x + 0.5,
          elevation(x + 0.5, z + 0.5) +
            tileTop +
            0.02 +
            (draft.floor || 0) * storeyHeight,
          z + 0.5,
        ),
      );
  grid.instanceMatrix.needsUpdate = true;
}
function draw() {
  controls.checkHouse(state.items);
  island.clearPlots(
    state.items.filter((i) => !i.floor),
    draft?.origin,
  );
  showTarget();
  const activeSeeds = new Set();

  motions.length = 0;
  upperFloors.length = 0;
  world.clear();
  const preview = draft ? [draft, ...additions(draft, project)] : [];
  for (const o of [
    ...state.items.filter((i) => i.id !== draft?.id),
    ...preview,
  ]) {
    if (o.floor && !onCurrentFloor(o)) continue;
    const { x, z, kind, color } = o,
      { w, d } = localSize(o),
      g = new T.Group();
    const cx = x + o.w / 2,
      cz = z + o.d / 2;
    g.position.set(cx, elevation(cx, cz) + (o.floor || 0) * storeyHeight, cz);
    g.rotation.y = (-(o.rot || 0) * Math.PI) / 2;
    if (
      o.small &&
      kind !== "Pad" &&
      state.items.some(
        (h) =>
          h.kind === "Huis" &&
          x <= h.x + h.w &&
          x + o.w >= h.x &&
          z <= h.z + h.d &&
          z + o.d >= h.z,
      )
    ) {
      // Leave space for the wall thickness and projecting window frames.
      g.scale.set((w - 0.26) / w, 1, (d - 0.26) / d);
    }
    g.translateX((-w * g.scale.x) / 2);
    g.translateZ((-d * g.scale.z) / 2);
    world.add(g);
    g.userData.id = o.id;
    g.userData.floor = o.floor;
    const block = (...a) => shape(g, ...a);
    const rim =
      preview.includes(o) && placementProblem(o, state.items, island.trees)
        ? "#f44"
        : o.id === selected
          ? "#ffba29"
          : "#fff4d8";
    if (o.pattern === "bloem") activeSeeds.add(o.design);
    const y = tileTop - 0.16;
    block(w / 2, y - 0.02, d / 2, w + 0.14, 0.16, d + 0.14, rim);
    if (kind === "Boom") {
      if (!island.transplant(o.origin, block)) tree(g, 0.5, 0.5, y);
      continue;
    }
    if (kind === "Zwembad")
      water.draw(
        g,
        block,
        w,
        d,
        rim,
        !(selected === o.id && (studio || investigation || counting || guide)),
      );
    const firstUpper = g.children.length;
    const measuring = selected === o.id && (studio || investigation);
    const model = { ...o, w, d };
    if (
      decorate(
        measuring || cutaway === o.id
          ? { ...model, floors: 1, parts: studio ? [...marks] : o.parts }
          : model,
        block,
        ball,
        ring,
        motions,
      )
    )
      continue;
    if (o.fence && !measuring) {
      const flower = (x, z) => {
        block(x, 0.55, z, 0.05, 0.6, 0.05, "#459453");
        for (let i = 0; i < 5; i++) {
          const a = i * Math.PI * 0.4;
          block(
            x + 0.115 * Math.sin(a),
            0.89 + 0.115 * Math.cos(a),
            z,
            0.17,
            0.17,
            0.17,
            "#ff78ae",
            ball,
          );
        }
        block(x, 0.89, z, 0.21, 0.21, 0.21, "#ffd450", ball);
      };
      for (let x = 0.5; x < w; x += 2)
        for (const z of [0.12, d - 0.12]) flower(x, z);
      for (let z = 1.5; z < d - 1; z += 2)
        for (const x of [0.12, w - 0.12]) flower(x, z);
      for (const h of [0.35, 0.68]) {
        for (const x of [0, w]) block(x, h, d / 2, 0.095, 0.105, d, "#fff7dd");
        for (const z of [0, d]) block(w / 2, h, z, w, 0.105, 0.095, "#fff7dd");
      }
      for (let j = 0; j <= w; j++)
        for (const z of [0, d]) block(j, 0.48, z, 0.13, 0.95, 0.13, "#fff7dd");
      for (let j = 1; j < d; j++)
        for (const x of [0, w]) block(x, 0.48, j, 0.13, 0.95, 0.13, "#fff7dd");
    }
    if (kind === "Huis") {
      if (!measuring && cutaway !== o.id && o.roof) {
        const height = storeyHeight * (o.floors || 1);
        for (let j = 0; j < 5; j++)
          block(
            w / 2,
            height + j * 0.19 + 0.16,
            d / 2,
            w + 0.42,
            0.21,
            (d + 0.5) * (1 - j * 0.19),
            j % 2 ? "#be4d43" : "#e86c55",
          );
        block(w * 0.75, height + 1, d * 0.4, 0.47, 0.89, 0.52, "#965937");
      }
      if (g.children.length > firstUpper)
        upperFloors.push({ house: o, meshes: g.children.slice(firstUpper) });
      if (!measuring && o.floors > 1) {
        const steps = [];
        for (let level = 0; level < o.floors - 1; level++) {
          const run = stairRun(d);
          for (let i = 0; i < 11; i++) {
            const t = (i + 0.5) / 11;
            const z = 0.5 + run * (level % 2 ? t : 1 - t);
            const y = tileTop + (level + (i + 1) / 11) * storeyHeight;
            const step = block(
              stairLane(w, level),
              y - 0.13,
              z,
              0.88,
              0.26,
              run / 11 + 0.012,
              level === 1
                ? i % 2
                  ? "#307d85"
                  : "#70c8c0"
                : i % 2
                  ? "#b76a40"
                  : "#e6a866",
            );
            step.userData.stairs = level;
            steps.push({ level, step });
          }
        }
        motions.push(() => {
          const active = controls.level(o);
          for (const { level, step } of steps)
            step.visible = level === active || level === active - 1;
        });
      }
      const mid = 0.08 + storeyHeight / 2;
      block(w / 2, mid, 0, w, storeyHeight, 0.14, "#ffe0b6");
      const { start, end } = doorway(d);
      if (start > 0)
        block(0, mid, start / 2, 0.14, storeyHeight, start, "#ffe0b6");
      if (end < d)
        block(0, mid, (end + d) / 2, 0.14, storeyHeight, d - end, "#ffe0b6");
      for (const edge of [start, end])
        block(0, 1.34, edge, 0.19, 2.36, 0.11, "#b57644");
      block(
        0,
        2.52,
        (start + end) / 2,
        0.19,
        0.12,
        end - start + 0.11,
        "#b57644",
      );
      block(
        0,
        (2.58 + storeyHeight + 0.08) / 2,
        (start + end) / 2,
        0.14,
        storeyHeight + 0.08 - 2.58,
        end - start,
        "#ffe0b6",
      );
      // Sliding door rests against the wall when open.
      const width = o.doorClosed
        ? end - start
        : Math.min(end - start, Math.max(0.13, d - end));
      const center = o.doorClosed ? (start + end) / 2 : end + width / 2;
      {
        const door = block(-0.11, 1.35, center, 0.085, 2.2, width, "#ac683b");
        door.userData.door = true;
        for (const side of [-1, 1]) {
          const knob = block(
            -0.11 + side * 0.065,
            1.3,
            center - width * 0.34,
            0.075,
            0.22,
            0.08,
            "#ffcf50",
          );
          knob.userData.door = true;
        }
      }
      for (let j = 1; j < w; j += 2)
        block(j, 1.65, 0.08, 0.92, 1.15, 0.08, "#78bfde");
    }
    for (let i = 0; i < area(o); i++) {
      const a = (i % w) + 0.5,
        b = Math.floor(i / w) + 0.5;
      if (
        kind === "Tuin" &&
        !o.fence &&
        !measuring &&
        !o.parts?.includes(i) &&
        (a === 0.5 || a === w - 0.5 || b === 0.5 || b === d - 0.5)
      )
        block(a, 0.53, b, 0.82, 0.95, 0.82, "#438f5c", ball);
      const filled = i < o.n;
      const c =
        o.id === selected && marks.has(i)
          ? "#ffc54c"
          : filled
            ? color
            : guide && o.id === selected && i < w
              ? "#ffdf87"
              : kind === "Zwembad"
                ? "#a4cdd7"
                : "#d1b592";
      const tile = block(a, y + 0.11, b, 0.94, 0.1, 0.94, c);
      tile.userData.index = i;
      if (!measuring && o.pattern === "bloem" && filled) {
        if (!decals.has(o.design)) decals.set(o.design, stamp(T, o.design));
        const mesh = new T.Mesh(plane, decals.get(o.design));
        mesh.position.set(a, y + 0.19, b);
        mesh.rotation.x = -Math.PI / 2;
        mesh.userData.index = i;
        g.add(mesh);
      }
      if (!measuring) design(model, i, a, b, block, ball);
      if (studio && selected === o.id && marks.has(i))
        design({ ...model, parts: [i] }, i, a, b, block, ball);
    }
    if (investigation && selected === o.id) {
      const { border, preview } = investigation;
      const total = border ? edge(o) : area(o);
      for (let j = 0; j < total; j++) {
        const color =
          preview != null
            ? j < preview
              ? "#168783"
              : "#ffb398"
            : marks.has(j)
              ? "#ffc54c"
              : "#f6ffef";
        let x = (j % w) + 0.5,
          z = Math.floor(j / w) + 0.5;
        const horizontal = j < w || (j >= w + d && j < 2 * w + d);
        if (border) {
          if (j < w) {
            x = j + 0.5;
            z = 0;
          } else if (j < w + d) {
            x = w;
            z = j - w + 0.5;
          } else if (j < 2 * w + d) {
            x = 2 * w + d - j - 0.5;
            z = d;
          } else {
            x = 0;
            z = total - j - 0.5;
          }
        }
        const unit = block(
          x,
          tileTop + 0.012,
          z,
          border && !horizontal ? 0.35 : 0.94,
          0.024,
          border && horizontal ? 0.35 : 0.94,
          color,
        );
        unit.userData.measure = j;
      }
    }
  }
  for (const [seed, m] of decals)
    if (!activeSeeds.has(seed)) {
      m.map.dispose();
      m.dispose();
      decals.delete(seed);
    }
  paths.rebuild(state.items);
}
function reset() {
  friend = null;
  $("feedback").hidden = true;
  project = null;
  openActivity = null;
  learning.skip();
  studio = null;
  closet = false;
  prompts.busy();
  draft = null;
  move = false;
  marks.clear();
  guide = counting = false;
  investigation = null;
}
function resizeDraft(w, d) {
  const original = state.items.find((i) => i.id === draft.id) || draft;
  Object.assign(draft, resizePlot(original, w, d, draft.rot));
}
function beginResize(o) {
  controls.stop();
  reset();
  selected = o.id;
  draft = { ...o };
  focusOn = draft;
  controls.setZoom(1);
  say(
    tr(
      "Pas de breedte en lengte aan. Kies Bewaren om het formaat te veranderen.",
    ),
  );
}
function cancelDraft() {
  const original = state.items.find((i) => i.id === draft.id);
  if (focusOn === draft) focusOn = original || null;
  reset();
  selected = original?.id ?? null;
  say(tr("Er is niets veranderd."));
  render();
}
function commit(o, message, remove = false) {
  history.push(structuredClone(state.items));
  if (history.length > 60) history.shift();
  const before = state.items.find((i) => i.id === o.id);
  state.items = state.items.filter(
    (b) => b.id !== o.id && !(remove && b.houseId === o.id),
  );
  if (!remove && before && o.kind === "Huis")
    state.items = state.items.map((i) =>
      i.houseId === o.id ? carryItem(i, before, o) : i,
    );
  if (!remove) {
    if (o.parts) o.parts = o.parts.filter((i) => i < partsCount(o));
    state.items.push({ ...o }, ...additions(o, project));
  }
  if (focusOn?.id === o.id)
    focusOn = remove ? null : state.items.find((i) => i.id === o.id);
  selected = remove ? null : o.id;
  reset();
  if (!remove) prompts.soon();
  save();
  say(message);
  render();
}
$("undo").onclick = () => {
  if (draft) return cancelDraft();
  if (!history.length) return say(tr("Er is nog niets om terug te draaien."));
  controls.stop();
  state.items = history.pop();
  if (focusOn) focusOn = state.items.find((i) => i.id === focusOn.id) ?? null;
  reset();
  if (!current()) selected = null;
  save();
  render();
  say(tr("Zo was het eerst."));
};
function start(kind, w, d, color, pattern) {
  controls.stop();
  if (focusOn) {
    focusOn = null;
    controls.setZoom(1);
  }
  if (state.items.length >= 160)
    return say(tr("Je eiland is vol. Maak eerst wat ruimte."));

  reset();
  const small = kinds.indexOf(kind) > 2;
  w = small
    ? food[kind] || ["Bank", "Tafel"].includes(kind)
      ? 2
      : 1
    : Math.max(1, Math.min(16, w || (kind === "Zwembad" ? 8 : 5)));
  d = small
    ? food[kind] || ["Bed", "Tafel"].includes(kind)
      ? 2
      : 1
    : Math.max(1, Math.min(14, d || 4));
  w = extras[kind]?.w ?? w;
  d = extras[kind]?.d ?? d;
  selected = Date.now();
  while (state.items.some((item) => item.id === selected)) selected++;
  draft = {
    id: selected,
    pattern,
    design: Math.floor(Math.random() * 65535) + 1,
    kind,
    w,
    d,
    x: Math.round(hero.position.x - w / 2),
    z: Math.round(hero.position.z - d / 2),
    small,
    n: small || kind === "Tuin" ? w * d : 0,
    color:
      color ||
      [
        colors.turquoise,
        colors.roze,
        colors.groen,
        colors.groen,
        colors.paars,
        "#edd3ad",
        colors.geel,
        colors.geel,
        colors.paars,
        colors.turquoise,
      ][kinds.indexOf(kind)] ||
      Object.values(colors)[kinds.indexOf(kind) % Object.keys(colors).length],
  };
  if (controls.upstairs()) {
    Object.assign(draft, controls.location());
    const house = state.items.find((h) => h.id === draft.houseId);
    // Start on a free tile instead of on the stair landing.
    if (small) {
      let best = Infinity;
      for (let x = house.x; x <= house.x + house.w - w; x++)
        for (let z = house.z; z <= house.z + house.d - d; z++) {
          const distance = Math.hypot(
            x + w / 2 - hero.position.x,
            z + d / 2 - hero.position.z,
          );
          if (
            distance < best &&
            !placementProblem({ ...draft, x, z }, state.items, island.trees)
          ) {
            best = distance;
            draft.x = x;
            draft.z = z;
          }
        }
    }
  }
  move = true;
  say(
    draft.floor
      ? tr("Sleep of tik op deze verdieping. Kies daarna Plaatsen.")
      : tr("Klik op vlak gras of sneeuw om te bouwen. Kies daarna Plaatsen."),
  );
  render();
}
function btn(parent, label, fn, cls = "") {
  const el = document.createElement("button");
  el.className = cls;
  el.textContent = tr(label);
  el.onclick = fn;
  parent.append(el);
  return el;
}
// Tile order in previews.webp is independent of the menu and save schema.
const previewOrder = [
  "Zwembad",
  "Huis",
  "Tuin",
  "Boom",
  "Bank",
  "Pad",
  "Pizza",
  "Lamp",
  "Bed",
  "Tafel",
  "Stoel",
  "Fauteuil",
  "Boekenkast",
  "Bureau",
  "Televisie",
  "Koelkast",
  "Fornuis",
  "Badkuip",
  "Kamerplant",
  "Bloemenvaas",
  "Aquarium",
  "Spiegel",
  "Klok",
  "Teddybeer",
  "Gitaar",
  "Speelgoedkist",
  "Parasol",
  "Parkbank",
  "Bloemenhek",
  "Fontein",
  "Tent",
  "Kampvuur",
  "Vogelhuisje",
  "Zonnebloem",
  "Cactus",
  "Voetbaldoel",
  "Kaptafel",
  "Kattenmand",
  "Magnetron",
  "Vaatwasser",
  "Broodrooster",
  "Blender",
  "Koffiezetapparaat",
  "Wasmachine",
  "Droger",
  "Wasmand",
  "Strijkplank",
  "Zandbak",
  "Koekjes",
  "Cupcakes",
  "Donuts",
  "Appels",
  "Aardbeien",
  "Peren",
  "Watermeloen",
  "Hamburgers",
  "Broodjes",
  "Sushi",
  "Pannenkoeken",
  "IJsjes",
  "Macarons",
  "Kleding",
];
function thumbnail(kind) {
  const tile = previewOrder.indexOf(kind);
  const el = document.createElement("span");
  el.className = "thumbnail";
  el.setAttribute("aria-hidden", "true");
  if (tile >= 0)
    el.style.backgroundPosition =
      ((tile % 8) * 100) / 7 + "% " + (Math.floor(tile / 8) * 100) / 7 + "%";
  else el.textContent = extras[kind]?.icon || food[kind]?.icon || "";
  return el;
}
const covers = {
  Buiten: "Boom",
  Binnen: "Bank",
  Accessoires: "Gitaar",
  Eten: "Pizza",
};
const categories = {
  Buiten: {
    Bouwen: ["Huis", "Zwembad", "Tuin", "Bloemenhek", "Boom", "Pad"],
    Tuinspullen: [
      "Parasol",
      "Parkbank",
      "Fontein",
      "Vogelhuisje",
      "Zonnebloem",
      "Cactus",
    ],
    Spelen: ["Tent", "Kampvuur", "Voetbaldoel", "Zandbak"],
  },
  Binnen: {
    Wonen: ["Bank", "Bed", "Tafel", "Stoel", "Fauteuil", "Bureau"],
    Inrichting: [
      "Boekenkast",
      "Televisie",
      "Kaptafel",
      "Kattenmand",
      "Badkuip",
    ],
    Keuken: [
      "Koelkast",
      "Fornuis",
      "Magnetron",
      "Vaatwasser",
      "Broodrooster",
      "Blender",
      "Koffiezetapparaat",
    ],
    Wasruimte: ["Wasmachine", "Droger", "Wasmand", "Strijkplank"],
  },
  Accessoires: {
    Spullen: [
      "Lamp",
      "Kleding",
      "Kamerplant",
      "Bloemenvaas",
      "Aquarium",
      "Spiegel",
    ],
    Hobby: ["Klok", "Teddybeer", "Gitaar", "Speelgoedkist"],
  },
  Eten: {
    Lekkers: ["Pizza", "Koekjes", "Cupcakes", "Donuts", "IJsjes", "Macarons"],
    Fruit: ["Appels", "Peren", "Aardbeien", "Watermeloen"],
    Eten: ["Hamburgers", "Broodjes", "Sushi", "Pannenkoeken"],
  },
};
function buildMenu(category, tab) {
  const menu = $("tools");
  menu.replaceChildren();
  menu.classList.toggle("categories", !category);
  function illustrated(label, kind, action) {
    const button = btn(menu, label, action);
    button.prepend(thumbnail(kind));
  }
  if (!category) {
    for (const name of Object.keys(categories))
      illustrated(name, covers[name], () => buildMenu(name));
  } else {
    btn(menu, tr("‹ Alle groepen"), () => buildMenu()).style.gridColumn =
      "1 / -1";
    const groups = categories[category];
    tab ??= Object.keys(groups)[0];
    const tabs = document.createElement("div");
    tabs.className = "groups";
    menu.append(tabs);
    for (const group of Object.keys(groups)) {
      const option = btn(tabs, group, () => buildMenu(category, group));
      option.setAttribute("aria-pressed", String(group === tab));
    }
    for (const k of groups[tab]) {
      illustrated(k, k, () => {
        toggleTools(false);
        if (k !== "Kleding") return start(k);
        reset();
        closet = true;
        selected = null;
        render();
      });
    }
  }
  if (!$("tools").hidden) menu.firstElementChild.focus();
}
function paint(c) {
  let o = current();
  if (!o || o.kind === "Boom")
    return say(tr("Kies eerst iets dat je kunt kleuren."));
  if (draft) {
    draft.color = c;
    render();
  } else
    commit(
      { ...o, color: c },
      tr("Nieuwe kleur! Met Terug draai je de keuze terug."),
    );
}
function fill(n, order = false) {
  cutaway = selected;
  const o = current(),
    before = o.n,
    total = area(o);
  const text =
    n > total
      ? tr("Alles is bedekt. Je houdt ") + (n - total) + tr(" tegels over.")
      : n === total
        ? before && before < n
          ? before + " + " + (n - before) + " = " + n + tr(" tegels")
          : tr("Precies genoeg! ") + n + tr(" tegels.")
        : tr("Kijk eens naar je vloer.");
  commit({ ...o, n: Math.min(n, total) }, text);
  if (n === total || order)
    flash(
      n === total,
      n === total
        ? tr("Precies genoeg!")
        : n < total
          ? tr("Er zijn nog lege vakjes")
          : tr("Tegels over"),
      (m) => m.userData.index != null && (n >= total || m.userData.index >= n),
    );
  if (n > total) {
    const extra = document.createElement("p");
    extra.textContent = tr("Over: ") + (n - total) + tr(" tegels");
    const grid = document.createElement("div");
    grid.style = "display:grid;grid-template-columns:repeat(10,14px);gap:3px";
    for (let i = 0; i < Math.min(n - total, 50); i++) {
      const tile = document.createElement("div");
      tile.style = "height:14px;background:" + o.color;
      grid.append(tile);
    }
    extra.append(grid);
    if (n - total > 50) extra.append("+" + (n - total - 50));
    $("panel").append(extra);
  }
  if (n === total)
    setTimeout(() => {
      if ($("say").textContent === text) say(tr("Wat wil je nu maken?"));
    }, 4800);
}
function help() {
  if (studio) return studio.hint();
  if (investigation) learning.hint();
  const o = current();
  if (investigation) {
    const border = investigation.border;
    if (investigation.stock && investigation.hint === 0) {
      investigation.hint++;
      return say(
        tr("Bereken eerst het totaal. Trek daarna af wat je al hebt."),
      );
    }
    if (investigation.hint++ === (investigation.stock ? 1 : 0)) {
      return say(
        border
          ? tr("Volg de rand. Klik op elk stukje van één meter.")
          : tr("Klik op de vakjes in één rij. Hoeveel rijen zie je?"),
      );
    }
    investigation.preview = null;
    marks.clear();
    for (let i = 0; i < localSize(o).w; i++) marks.add(i);
    draw();
    return say(
      border
        ? tr("Eén kant is geel. Welke kanten ontbreken nog?")
        : tr("Eén rij is geel. Tel de andere rijen zelf verder."),
    );
  }
  if (!o || draft || o.small)
    return say(tr("Kies een huis, tuin of zwembad om te meten."));
  if (!gaps(o))
    return say(
      tr(
        "Wil je weten hoeveel ruimte er binnenin is of hoe lang de rand is? Vraag me naar de oppervlakte of omtrek.",
      ),
    );
  if (!o.n) {
    cutaway = selected;
    if (guide) return fill(localSize(o).w);
    guide = true;
    say(
      tr(
        "De gouden vakjes vormen één rij. Klik op een gouden vakje om samen die rij te leggen.",
      ),
    );
  } else {
    cutaway = selected;
    counting = true;
    say(tr("Klik elk leeg vakje één keer aan. Ik tel met je mee."));
  }
  render();
}
$("help").onclick = help;
function render() {
  draw();
  const p = $("panel"),
    o = current();
  const idle = !o && !friend && !closet;
  if (!idle) journalOpen = false;
  p.hidden = idle && !journalOpen;
  p.classList.toggle("island", idle);
  $("journal").setAttribute("aria-expanded", String(journalOpen));
  $("journal").disabled = !!(draft || studio || investigation);
  p.replaceChildren();
  p.scrollTop = 0;
  if (journalOpen) {
    const close = btn(p, "×", () => toggleJournal(false), "close");
    close.setAttribute("aria-label", tr("Sluiten"));
  }
  const add = (tag, text, parent = p) => {
    const a = document.createElement(tag);
    a.textContent = tr(text);
    parent.append(a);
    return a;
  };
  const row = () => add("article", "");
  if (friend) {
    const rabbit = friend.rabbit;
    add(
      "h2",
      rabbit ? tr("🐰 Roos het konijn") : tr("🐦 Rikki het roodborstje"),
    );
    const line = add("p", "");
    const choices = row();
    const speak = (text) => {
      line.textContent = text;
      say(text);
      choices.replaceChildren();
    };
    let wins = 0;
    function question() {
      const a = 2 + Math.floor(Math.random() * 6),
        b = 2 + Math.floor(Math.random() * 4);
      const hard = challenging(learning.settings.difficulty, wins);
      const n = a + 3,
        size = b + 2,
        away = b + 1;
      const total = hard ? n * size - away : rabbit ? a + b : a * b;
      speak(
        hard
          ? format(
              rabbit
                ? "Ik heb {n} mandjes met elk {size} wortels. Ik geef er {away} weg. Hoeveel heb ik nog?"
                : "Ik haal {n} keer {size} takjes. Er vallen {away} takjes uit mijn nest. Hoeveel blijven er over?",
              { n, size, away },
            )
          : rabbit
            ? tr("Ik vond ") +
              a +
              tr(" wortels bij de boom en nog ") +
              b +
              tr(" bij het pad. Hoeveel heb ik er samen?")
            : tr("Ik verzamel ") +
              a +
              tr(" takjes per vlucht. Hoeveel takjes heb ik na ") +
              b +
              tr(" vluchten?"),
      );
      learning.start(
        { kind: rabbit ? "Roos" : "Rikki", id: friend.id },
        hard ? "Dierensommen in stappen" : rabbit ? "Optellen" : "Tafels",
        hard,
      );
      const first = total - Math.floor(Math.random() * 3);
      for (let n = first; n < first + 3; n++)
        btn(choices, String(n), () => {
          learning.result(n === total, n, total);
          if (n !== total) {
            learning.hint();
            say(
              hard
                ? format("Vermenigvuldig eerst en trek er dan {away} af.", {
                    away,
                  })
                : rabbit
                  ? tr("Begin bij ") + a + tr(" en tel er ") + b + tr(" bij.")
                  : tr("Tel ") + b + tr(" groepjes van ") + a + ".",
            );
            flash(false, tr("Probeer het nog eens!"));
            return;
          }
          wins++;
          flash(true, tr("Goed zo!"));
          speak(
            (rabbit ? tr("Wat een oogst! ") : tr("Mijn nest groeit! ")) +
              (hard
                ? n + " × " + size + " − " + away
                : a + (rabbit ? " + " : " × ") + b) +
              " = " +
              total +
              tr(". Dank je wel!"),
          );
          btn(choices, tr("Nog eentje"), question);
        });
    }
    speak(
      rabbit
        ? tr("Hoi! Ik ben Roos. Ik zoek wortels voor mijn familie. Tel je mee?")
        : tr("Tjilp! Ik ben Rikki. Ik bouw een nestje. Help je me rekenen?"),
    );
    btn(choices, tr("Ja, leuk!"), question);
    btn(choices, tr("Vertel eens"), () => {
      speak(
        rabbit
          ? tr(
              "Mijn oren draaien alle kanten op. Zo hoor ik zelfs een blaadje vallen! Zullen we mijn wortels tellen?",
            )
          : tr(
              "Ik zing al voordat de zon opkomt. Wil je weten hoeveel takjes ik naar mijn nest breng?",
            ),
      );
      btn(choices, tr("Ja, leuk!"), question);
    });
    btn(p, tr("Tot ziens"), () => {
      reset();
      render();
      say(tr("Tot de volgende keer!"));
    });
    return;
  }
  if (closet) {
    add("h2", "Kledingkast");
    for (const [k, title] of Object.entries({
      style: "Kapsel",
      shirt: "Outfit",
      skin: "Huidskleur",
      hair: "Haarkleur",
      hat: "Hoed",
    })) {
      const r = row();
      add("span", title, r);
      btn(r, "‹", () => change(-1));
      btn(r, "›", () => change(1));
      function change(d) {
        state.look[k] =
          (state.look[k] + d + (k === "style" ? 3 : 6)) %
          (k === "style" ? 3 : 6);
        wardrobe(hero, shape, ball, state.look);
        save();
      }
    }
    btn(row(), "Klaar", () => {
      reset();
      render();
    });
    say(tr("Probeer een nieuw kapsel of een andere kleur!"));
    return;
  }
  const heading = add("h2", o ? o.kind : tr("Mijn eiland"));
  if (o) heading.prepend(thumbnail(o.kind));
  if (!o) {
    add("p", tr("Loop met de pijltjestoetsen of klik op je bestemming."));
    add("small", tr("Sleep om rond te kijken. Scroll om in te zoomen."));
    add(
      "p",
      tr(
        "Zwem in het meer of de zee. Klik op een konijn of roodborstje om te praten.",
      ),
    );
    add("small", tr("Eiland ") + headers["X-Plot"].slice(0, 6));
    const ideas = add("details", "");
    add("summary", tr("Ideeën van Pip"), ideas);
    for (const key of ["feest", "salon", "strand", "tuinfeest"])
      btn(ideas, projectFor(key).title, () => startProject(key));
    if (state.items.length) add("hr", "");
    for (const b of state.items.filter(onCurrentFloor).reverse())
      btn(
        row(),
        tr(b.kind) +
          " · " +
          b.w +
          " × " +
          b.d +
          (gaps(b) ? tr(" · bezig") : ""),
        () => {
          controls.stop();
          focusOn = b;
          selected = b.id;
          render();
        },
      ).prepend(thumbnail(b.kind));
    return;
  }
  const resizing = draft && !move;
  if (draft && !o.small) {
    if (resizing) add("strong", tr("Formaat aanpassen"));
    for (const [k, name, max] of [
      ["w", "Breedte", o.rot % 2 ? 14 : 16],
      ["d", "Lengte", o.rot % 2 ? 16 : 14],
    ]) {
      const r = row();
      add("span", tr(name) + " " + o[k] + " m", r);
      for (const i of [-1, 1]) {
        const button = btn(r, i < 0 ? "−" : "+", () => {
          resizeDraft(o.w + (k === "w" ? i : 0), o.d + (k === "d" ? i : 0));
          render();
        });
        button.disabled = i < 0 ? o[k] <= 1 : o[k] >= max;
        button.title =
          tr(name) + (i < 0 ? tr(" verkleinen") : tr(" vergroten"));
      }
    }
  }
  if (!investigation && o.kind !== "Boom") {
    const r = row();
    for (const [name, c] of Object.entries(colors)) {
      const b = btn(r, "", () => paint(c), "dot");
      b.style.background = c;
      b.setAttribute("aria-pressed", String(o.color === c));
      b.title = tr(name);
      b.setAttribute("aria-label", tr(name));
    }
  }
  if (draft && project)
    add(
      "p",
      tr(project.title) +
        " · " +
        [o.kind, ...project.items.map((i) => i[0])].map(tr).join(", "),
    );
  if (draft && !project)
    btn(row(), "Draai", () => {
      Object.assign(o, turnItem(o));
      render();
    });
  if (draft && o.kind === "Huis") {
    btn(row(), o.roof ? tr("Zonder dak") : tr("Met dak"), () => {
      o.roof = !o.roof;
      cutaway = null;
      render();
    });

    const r = row();
    add("span", (o.floors || 1) + tr(" laag / lagen"), r);
    btn(r, "Minder", () => {
      o.floors = Math.max(1, (o.floors || 1) - 1);
      render();
    });
    btn(r, "Hoger", () => {
      o.floors = Math.min(3, (o.floors || 1) + 1);
      render();
    });
  }
  if (draft) {
    if (resizing) {
      const original = state.items.find((item) => item.id === o.id);
      add("p", o.w + " × " + o.d + " m · " + area(o) + " m²");
      if (
        original &&
        ((original.n > o.n && o.kind !== "Tuin") ||
          original.parts?.length > o.parts?.length)
      )
        add(
          "small",
          tr(
            "Tegels of versieringen die niet meer passen, verdwijnen bij het bewaren.",
          ),
        );
    }
    const parts = [o, ...additions(o, project)];
    const problem = parts
      .map((part) => placementProblem(part, state.items, island.trees))
      .find(Boolean);
    if (problem) add("p", problem);
    else if (
      state.items.filter((b) => b.id !== o.id).length + parts.length >
      160
    )
      add("p", tr("Je eiland is vol. Maak eerst wat ruimte."));
    else
      btn(
        row(),
        resizing ? "Bewaren" : "Plaatsen",
        () =>
          commit(
            o,
            resizing
              ? tr("Het nieuwe formaat is bewaard.")
              : o.small || o.kind === "Tuin"
                ? tr("Mooi plekje!")
                : tr("Probeer een tegelbestelling of leg zelf tegels."),
            "",
          ),
        "go",
      );
    btn(p, "Annuleren", cancelDraft);
    return;
  }
  if (!investigation) {
    const actions = row();
    actions.className = "actions";
    btn(actions, "Verplaats", () => {
      reset();
      controls.stop();
      focusOn = null;
      controls.setZoom(1);
      draft = { ...o };
      move = true;
      say(
        tr("Sleep of tik. Groen is vrij, rood is bezet. Kies daarna Plaatsen."),
      );
      render();
    });
    btn(actions, tr("Draai 90°"), () => {
      const next = turnItem(o);
      const problem = placementProblem(next, state.items, island.trees);
      if (problem) return say(tr("Draaien lukt hier niet. ") + problem);
      controls.stop();
      commit(
        next,
        tr(o.kind) + tr(" gedraaid. Richting: ") + next.rot * 90 + "°.",
      );
    });
    if (!o.small)
      btn(actions, tr("Formaat aanpassen"), () => {
        beginResize(o);
        render();
      });
    if (o.kind === "Huis")
      btn(actions, o.doorClosed ? tr("Deur openen") : tr("Deur sluiten"), () =>
        toggleDoor(o),
      );
    if (o.kind === "Huis" && o.floors > 1)
      btn(actions, tr("Trap op"), () => controls.climb(o));
    if (o.kind === "Tuin")
      btn(actions, o.fence ? tr("Hek weghalen") : tr("Bloemenhek rondom"), () =>
        commit(
          { ...o, fence: !o.fence },
          o.fence ? tr("Het hek is weg.") : tr("Een hek vol bloemen!"),
        ),
      );
    if (o.kind === "Kattenmand")
      btn(actions, tr("Pip laten rusten"), () => controls.useFurniture(o));
    if (o.kind === "Kaptafel")
      btn(actions, tr("Kapsel kiezen"), () => {
        reset();
        closet = true;
        selected = null;
        render();
      });
    if (o.kind === "Bed" || o.kind === "Bank" || extras[o.kind]?.seat)
      btn(actions, o.kind === "Bed" ? "Liggen" : "Zitten", () =>
        controls.useFurniture(o),
      );
    if (o.kind === "Zwembad") {
      const poolActions = row();
      btn(poolActions, "Zwemmen", () => controls.swim(o));
      btn(poolActions, "Glijbaan", () => controls.slide(o));
    }
    add("strong", tr("Rekenen met ") + tr(o.kind).toLowerCase());
    const exercises = add("div", "");
    exercises.className = "exercises";
    for (const topic of available(o))
      btn(exercises, topic, () => openActivity(topic));
  }
  function begin(border) {
    reset();

    const wins = learning.successes(border ? "Omtrek" : "Oppervlakte");
    const total = border ? edge(o) : area(o);
    const stock =
      challenging(learning.settings.difficulty, wins) && total > 1
        ? Math.max(1, Math.floor((total * (2 + (wins % 4))) / 7))
        : 0;
    learning.start(o, border ? "Omtrek" : "Oppervlakte", stock > 0);
    const question = stock
      ? format(
          border
            ? "Je hebt al {stock} m lint. Hoeveel meter moet je nog kopen voor de hele rand?"
            : "Je hebt al {stock} tegels van 1 m². Hoeveel tegels moet je nog kopen om de vloer te bedekken?",
          { stock },
        )
      : null;
    investigation = { border, preview: null, hint: 0, stock, question };
    say(
      question ||
        (border
          ? tr("Hoeveel meter lint heb je nodig voor de hele rand?")
          : tr("Hoeveel vierkante meters passen binnen de rand?")),
    );
    render();
  }
  openActivity = (t) =>
    ["Oppervlakte", "Omtrek"].includes(t) ? begin(t === "Omtrek") : play(t);
  function play(topic) {
    reset();
    studio = {};
    studio = activity(o, topic, {
      btn,
      add,
      row,
      learning,
      say,
      draw,
      marks,
      flash,
      panel: p,
      finish: (parts) =>
        commit(
          { ...o, parts },
          food[o.kind]
            ? tr("De bestelling staat klaar!")
            : tr("Je ontwerp is bewaard!"),
        ),
      leave: () => {
        reset();
        say(tr("Je kunt altijd weer verdergaan."));
        render();
      },
    });
  }
  if (!investigation) {
    const focus = btn(row(), tr("Van dichtbij"), () => {
      focusOn = o;
      controls.setZoom(Math.min(3, 18 / Math.max(o.w, o.d)));
      render();
    });
    if (focusOn)
      btn(focus.parentElement, "Eiland", () => {
        focusOn = null;
        controls.setZoom(1);
        render();
      });

    if (o.kind === "Huis" && (o.roof || o.floors > 1))
      btn(row(), cutaway === o.id ? tr("Toon huis") : tr("Kijk binnen"), () => {
        cutaway = cutaway === o.id ? null : o.id;
        render();
      });
    if (!o.small || food[o.kind])
      btn(row(), tr("✦ Vraag Pip om een idee"), () => prompts.ask(o));
  }
  if (!o.small) {
    if (!investigation) {
      btn(
        row(),
        o.kind === "Tuin" ? tr("Maak een hek") : tr("Help Pip kiezen"),
        () => {
          p.replaceChildren();
          add("h2", tr("Samen meten"));
          const fence = o.kind === "Tuin";
          const prompt = fence
            ? tr("Ik wil een hek om de tuin. Eén zijde is ") +
              o.w +
              tr(" meter lang. Wat mis ik nog?")
            : tr("We willen de hele bodem bedekken. Wat moeten we meten?");
          say(prompt);
          add("p", prompt);
          const wrong = () => {
            flash(false, tr("Kijk nog eens"), (m) => m.userData.index != null);
            say(
              fence
                ? tr("Kijk naar de zijde om de hoek.")
                : tr("De rand loopt eromheen. Wat ligt er binnenin?"),
            );
          };
          btn(row(), fence ? tr("De kleur") : tr("De omtrek"), wrong);
          btn(
            row(),
            fence ? tr("De andere zijde") : tr("De oppervlakte"),
            () => {
              begin(fence);
              say(
                fence
                  ? tr("De andere zijde is ") +
                      o.d +
                      tr(" meter. Hoe lang is het hele hek?")
                  : tr("Ja! Hoeveel tegels van 1 m² passen er binnenin?"),
              );
            },
          );
          btn(row(), tr("Verder spelen"), () => {
            say(tr("Bouw gerust verder."));
            render();
          });
        },
      );
    }
    add("p", o.w + " × " + o.d + tr(" meter"));

    if (investigation) {
      const task = investigation,
        { border, stock } = task,
        { w, d } = o;
      const total = border ? edge(o) : area(o),
        unit = border ? "m" : stock ? tr("tegels") : "m²";
      if (stock) add("strong", task.question);
      if (
        learning.settings.verification &&
        learning.stats(border ? "Omtrek" : "Oppervlakte").steps === 0
      )
        add("small", tr("Je kunt je idee controleren door te tellen."));
      add(
        "p",
        border
          ? tr("Elk wit stukje is 1 m. Klik de rand rond.")
          : tr("Elk wit vakje is 1 m². Klik om te tellen."),
      );
      const line = row(),
        input = add("input", "", line);
      input.type = "number";
      input.min = 1;
      input.id = "prediction";
      input.placeholder = "?";
      input.setAttribute("aria-label", tr("Mijn voorspelling"));
      add("span", unit, line);
      function check() {
        const answer = input.valueAsNumber;
        if (!Number.isSafeInteger(answer) || answer < 1)
          return say(tr("Vul een heel getal groter dan nul in."));
        const n = answer + stock;
        task.preview = n;
        marks.clear();
        draw();
        learning.result(n === total, n, total);
        flash(
          n === total,
          n === total
            ? tr("Precies goed!")
            : n < total
              ? tr("Nog te weinig")
              : tr("Te veel"),
          (m) =>
            m.userData.measure != null &&
            (n >= total || m.userData.measure >= n),
        );
        if (n === total) {
          if (border && o.kind === "Tuin" && !o.fence && !$("buildFence")) {
            const b = btn(
              row(),
              tr("Hek plaatsen"),
              () => commit({ ...o, fence: true }, tr("Het hek staat!")),
              "go",
            );
            b.id = "buildFence";
          }
          if (stock)
            return say(
              tr("Precies! ") +
                total +
                " − " +
                stock +
                " = " +
                answer +
                " " +
                unit,
            );
          say(
            border
              ? tr("Precies! De vier kanten samen: ") +
                  [w, d, w, d].join(" + ") +
                  " = " +
                  total +
                  " m."
              : tr("Precies! ") +
                  d +
                  tr(" rijen van ") +
                  w +
                  tr(" vakjes. ") +
                  d +
                  " × " +
                  w +
                  " = " +
                  total +
                  " m².",
          );
        } else if (stock)
          return say(
            n < total
              ? tr("Bereken eerst het totaal. Trek daarna af wat je al hebt.")
              : tr("Meer dan nodig. Trek af wat je al hebt."),
          );
        else if (n < total)
          say(
            border
              ? tr("Het lint komt niet helemaal rond. Bekijk de roze stukjes.")
              : tr("De roze vakjes zijn nog leeg. Hoeveel heb je nog nodig?"),
          );
        else
          say(
            border
              ? tr("Je hebt lint over. Volg de rand nog eens.")
              : tr("Je hebt meer tegels dan vakjes. Tel eens per rij."),
          );
      }
      btn(line, "Test", check, "go");
      input.onkeydown = (e) => {
        if (e.key === "Enter") check();
      };
      btn(row(), tr("Kies een aanpak"), (event) => {
        const choices = row();
        for (const [label, isBorder] of [
          [w + " × " + d, false],
          [[w, d, w, d].join(" + "), true],
        ]) {
          btn(choices, label, () =>
            say(
              isBorder === border
                ? tr("Probeer je aanpak. Welke uitkomst verwacht je?")
                : border
                  ? tr(
                      "Daarmee tel je vakjes binnenin. Welke kanten vormen de rand?",
                    )
                  : tr(
                      "Daarmee meet je de rand. Hoe kun je alle rijen tellen?",
                    ),
            ),
          );
        }
        event.currentTarget.parentElement.replaceWith(choices);
      });
      btn(row(), tr("Verder bouwen"), () => {
        reset();
        render();
        say(tr("Je kunt later verder meten."));
      });
      return;
    }
    if (o.kind !== "Tuin") {
      add("hr", "");
      add("small", o.n + tr(" tegels gelegd · 1 m² per tegel"));
      if (gaps(o)) {
        if (!o.n && o.kind === "Zwembad") {
          const claim = o.w === 8 && o.d === 4 ? 50 : area(o);
          btn(row(), tr("Bekijk Pips idee"), () => {
            say(
              tr("Ik dacht aan ") +
                claim +
                tr(" tegels. Past dat precies? Probeer het eens."),
            );
            $("qty").value = claim;
          });
        }
        const a = row(),
          num = add("input", "", a);
        num.id = "qty";
        num.type = "number";
        num.min = 1;
        num.max = 999;
        num.placeholder = "0";
        btn(
          a,
          tr("Erbij leggen"),
          () => {
            let n = Number(num.value);
            if (Number.isInteger(n) && n > 0 && n <= 999) fill(o.n + n, true);
            else say(tr("Kies een heel aantal van 1 tot 999."));
          },
          "go",
        );
        const hand = row();
        btn(hand, tr("Eén tegel"), () => fill(o.n + 1));
        btn(hand, tr("Eén rij"), () =>
          fill(Math.min(area(o), o.n + localSize(o).w)),
        );
        btn(p, tr("Klaar?"), () =>
          say(
            tr("De vloer is nog niet helemaal bedekt. Hoeveel tegels mis je?"),
          ),
        );
      } else add("p", tr("✓ Helemaal bedekt"));
    }
  }
  if (!o.small) {
    const style = add("details", "");
    add("summary", tr("Patroon ontwerpen"), style);
    for (const pattern of [
      "sterren",
      "strepen",
      "ruit",
      "stippen",
      "bloem",
      "effen",
    ])
      btn(style, pattern === "bloem" ? tr("Nieuwe bloem") : pattern, () =>
        commit(
          { ...o, pattern, design: Math.floor(Math.random() * 65535) + 1 },
          tr("Je patroon is aangepast."),
        ),
      );
  }
  const r = row();
  if (o.origin == null)
    btn(r, "Weg", () => {
      if (
        confirm(
          state.items.some((i) => i.houseId === o.id)
            ? tr("Huis en alle spullen op de verdiepingen weghalen?")
            : tr(o.kind) + tr(" weghalen?"),
        )
      )
        commit(o, tr("Weggehaald. Je kunt dit terugdraaien."), true);
    });
  btn(p, tr("Verder spelen"), () => {
    reset();
    selected = null;
    focusOn = null;
    controls.setZoom(1);
    render();
    say(tr("Je kunt altijd verder bouwen."));
  });
}
function toggleDoor(o) {
  const { start, end } = doorway(localSize(o).d);
  if (
    !o.doorClosed &&
    [hero, pip].some(({ position: p }) => {
      const { x, z } = localPoint(o, p.x, p.z);
      return Math.abs(x) < 0.4 && z > start - 0.4 && z < end + 0.4;
    })
  )
    return say(tr("Ga eerst even uit de deuropening."));
  commit(
    { ...o, doorClosed: !o.doorClosed },
    o.doorClosed ? tr("De deur is open.") : tr("De deur is dicht."),
  );
}
const ray = new T.Raycaster();
function groundPoint(e) {
  ray.setFromCamera(
    new T.Vector2(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    ),
    cam,
  );
  if (controls.upstairs()) return controls.floorPoint(ray.ray);
  return ray.intersectObjects(island.tiles, false)[0]?.point;
}
function positionDraft(point, offsetX, offsetZ) {
  const x = Math.round(point.x - offsetX),
    z = Math.round(point.z - offsetZ);
  if (x === draft.x && z === draft.z) return;
  draft.x = x;
  draft.z = z;
  render();
}
renderer.domElement.onclick = (e) => {
  if (controls.dragged() || (draft && !move)) return;
  if (controls.inTransit()) return;
  controls.stop();
  const point = groundPoint(e);
  if (!point) return;

  if (move) return positionDraft(point, draft.w / 2, draft.d / 2);
  world.updateMatrixWorld(true);
  const intersection = ray
    .intersectObject(world, true)
    .find(
      ({ object }) =>
        object.visible &&
        (!controls.upstairs() ||
          object.parent.userData.floor ||
          controls.level(object.parent.userData) > 0),
    );
  const hit = intersection?.object;
  if (controls.upstairs()) {
    if (hit?.userData.stairs != null && controls.level(hit.parent.userData) > 0)
      return controls.takeStairs(hit.userData.stairs);
    if (!hit?.parent.userData.floor && !studio && !investigation)
      return controls.walkFloor(ray.ray);
  }
  if (!controls.upstairs() && !studio && !investigation && !draft) {
    const wild = island.pickTree(ray, intersection?.distance ?? Infinity);
    if (wild) {
      reset();
      focusOn = null;
      selected = Date.now();
      draft = {
        ...wild,
        id: selected,
        kind: "Boom",
        small: true,
        w: 1,
        d: 1,
        n: 1,
        color: "#69bf79",
      };
      move = true;
      say(tr("Sleep deze boom naar een vrije plek en kies Plaatsen."));
      render();
      return;
    }
    const animal = animals.pick(ray.ray, intersection?.distance ?? Infinity);
    if (animal) {
      reset();
      selected = null;
      focusOn = null;
      friend = animal;
      render();
      return;
    }
  }
  if (studio) {
    if (hit?.parent.userData.id === selected && hit.userData.index != null)
      studio.toggle(hit.userData.index);
    return;
  }
  if (hit) {
    const id = hit.parent.userData.id,
      i = hit.userData.index,
      o = current();
    if (hit.userData.stairs != null && !investigation && !draft)
      return controls.climb(state.items.find((o) => o.id === id));
    if (hit.userData.slide && !investigation && !draft)
      return controls.slide(state.items.find((b) => b.id === id));
    if (hit.userData.door && !investigation && !draft)
      return toggleDoor(state.items.find((b) => b.id === id));
    if (investigation && id === selected) {
      const j = hit.userData.measure;
      if (j == null) return;
      learning.check();
      investigation.preview = null;
      marks.add(j);
      draw();
      say(tr("Geteld: ") + marks.size + (investigation.border ? " m" : " m²"));
      return;
    }
    if (!o?.small && id === selected && i != null) {
      if (guide && i < localSize(o).w) return fill(localSize(o).w);
      if (!counting && !guide && i === o.n) return fill(o.n + 1);
      if (counting && i >= o.n) {
        marks.add(i);
        draw();
        say(
          marks.size === gaps(o)
            ? tr("Je vond ") +
                marks.size +
                tr(" lege vakjes. Leg nu voor elk vakje één tegel.")
            : tr("Geteld: ") + marks.size,
        );
        return;
      }
    }
    reset();
    selected = id;
    render();
  } else if (!investigation) {
    if (controls.go(point.x, point.z)) {
      reset();
      selected = null;
      render();
    }
  }
};
function startProject(key, color) {
  const plan = projectFor(key);
  start(plan.base, undefined, undefined, color);
  if (!draft) return;
  project = plan;
  render();
  say(
    tr("Hier is mijn idee voor een ") +
      tr(plan.title).toLowerCase() +
      tr(". Waar wil je het bouwen?"),
  );
}
let turnNumber = 0;
$("chat").onsubmit = async (e) => {
  e.preventDefault();
  let s = command(
    $("idea").value.toLowerCase().trim(),
    kinds,
    Object.keys(colors),
  );
  $("idea").blur();
  controls.stop();
  $("idea").value = "";
  if (openActivity && current()) {
    const t = available(current()).find((t) => t.toLowerCase() === s);
    if (t) return openActivity(t);
  }
  if (projectFor(s)) return startProject(s);
  let { kind, c, pattern, feature } = parse(s, kinds, colors);
  const turn = ++turnNumber,
    object = current(),
    version = revision(),
    context = studio || investigation;
  if (!s.trim()) return;
  if (/\b(nee|geen|niet doen|laat maar)\b/.test(s))
    return say(tr("Prima, jij kiest."));
  if (
    !feature &&
    s !== "pizzafeest" &&
    !s.includes("help") &&
    (!kind || /feest|hoek|samen|met een/.test(s)) &&
    !/groter|kleiner/.test(s) &&
    !(c || pattern)
  ) {
    const { intent } = await fetch("/intent", {
      method: "POST",
      headers,
      body: JSON.stringify({ text: s }),
      signal: AbortSignal.timeout(2500),
    })
      .then((r) => r.json())
      .catch(() => ({}));
    if (
      turn !== turnNumber ||
      object !== current() ||
      version !== revision() ||
      context !== (studio || investigation)
    )
      return;
    if (projectFor(intent)) return startProject(intent, c);
    if (!intent && /\bfeestje\b/.test(s) && /eten|drinken/.test(s))
      return startProject("feest", c);
    if (kinds.includes(intent)) kind = intent;
    if (intent === "hulp") return help();
    if (intent === "pauze" || intent === "nee") {
      reset();
      render();
      return say(tr("We kunnen later verder spelen."));
    }
    if (intent === "hoi")
      return say(
        tr(
          "Hoi! Ik ben Pip, je digitale bouwhulp. Zullen we een tuinfeest maken?",
        ),
      );
    if (intent === "verras" && object && !object.small && !draft)
      return commit(
        {
          ...object,
          pattern: "bloem",
          design: Math.floor(Math.random() * 65535) + 1,
        },
        tr("Een nieuw bloempatroon!"),
      );
    if (["oppervlakte", "omtrek", "breuken", "procenten"].includes(intent)) {
      const topic = intent[0].toUpperCase() + intent.slice(1);
      if (openActivity && object && available(object).includes(topic))
        return openActivity(topic);
      return say(tr("Kies eerst een tuin, huis of zwembad op het eiland."));
    }
    if (["groter", "kleiner"].includes(intent)) s = intent;
  }

  if (feature) {
    if ($("panel").hidden) toggleJournal(true);
    say(
      tr("Dat kan ik nog niet bouwen. Zal ik het idee voor je ouders bewaren?"),
    );
    const el = btn($("panel"), tr("Bewaar idee: ") + tr(feature), async () => {
      const r = await learning.proposal(feature);
      el.remove();
      say(
        r?.ok
          ? tr("Ik heb het idee doorgegeven aan je ouders.")
          : tr("Dat lukte niet. Probeer het later nog eens."),
      );
    });
    return;
  }
  if (studio && s.includes("help")) return help();
  if (studio) {
    reset();
    render();
  }
  if (
    pattern &&
    current() &&
    (!kind || kind === current().kind) &&
    !current().small
  ) {
    const change = { ...current(), pattern, color: c || current().color };
    if (draft) {
      draft = change;
      render();
    } else
      commit(change, tr("Een nieuw patroon! Met Terug draai je het terug."));
    return;
  }
  const dims = s.match(/(\d+)\s*(?:bij|x|×)\s*(\d+)/);
  if (s.includes("help")) return help();
  if (
    current() &&
    (!kind || kind === current().kind) &&
    /groter|kleiner/.test(s) &&
    !current().small
  ) {
    const o = current();
    if (!draft) beginResize(o);
    resizeDraft(o.w + (s.includes("groter") ? 1 : -1), o.d);
    render();
    return say(
      move
        ? tr("Zo breed? Kies Plaatsen als je tevreden bent.")
        : tr("Zo breed? Kies Bewaren als je tevreden bent."),
    );
  }
  if (c && current() && (!kind || (kind === current().kind && !dims)))
    return paint(c);
  if (kind)
    return start(kind, Number(dims?.[1]), Number(dims?.[2]), c, pattern);
  say(
    tr(
      "Dat kan ik nog niet. Probeer “een roze huis”, “zwembad 8 bij 4” of “maak dit groter”.",
    ),
  );
};

const unfinished = state.items.filter((o) => !o.small && gaps(o) > 0).at(-1);
if (unfinished)
  say(
    tr("Welkom terug! Je ") +
      tr(unfinished.kind).toLowerCase() +
      tr(" is nog niet af. Je kunt verder bouwen of iets nieuws maken."),
  );
render();

import { trackPlay } from "./playtime.js";
if (learning.settings.analytics !== false) trackPlay(headers);
