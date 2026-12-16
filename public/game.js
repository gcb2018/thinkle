import * as T from "./three.module.js";
import { area, edge, gaps, fits } from "./math.js";
const $ = (id) => document.getElementById(id),
  say = (s) => ($("say").textContent = s);
const headers = {
  "X-Plot": (localStorage.plot ||= Array.from(
    crypto.getRandomValues(new Uint8Array(16)),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("")),
};
let state = (await (await fetch("/save", { headers })).json()) || {
  rev: 0,
  items: [],
};
let rev = state.rev,
  queue = Promise.resolve(),
  failed = false;
function save() {
  const body = JSON.stringify({ ...state, rev: ++rev });
  $("status").textContent = "Opslaan…";
  queue = queue
    .then(async () => {
      if (failed) return;
      const r = await fetch("/save", { method: "PUT", headers, body });
      if (!r.ok) throw Error();
      if (JSON.parse(body).rev === rev)
        $("status").textContent = "✓ Opgeslagen";
    })
    .catch(() => {
      failed = true;
      $("status").textContent =
        "Niet opgeslagen · controleer verbinding en herlaad";
    });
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
  ball = new T.SphereGeometry(0.5, 12, 9),
  mats = new Map();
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
shape(base, 10, -0.85, 8, 22, 1.1, 18, "#c28e63");
shape(base, 10, -0.35, 8, 22, 0.55, 18, "#ffe095");
shape(base, 10, -0.15, 8, 21, 0.28, 17, "#8bcf75");
for (let i = 0; i < 320; i++)
  shape(
    base,
    (i % 20) + 0.5,
    0,
    Math.floor(i / 20) + 0.5,
    0.987,
    0.03,
    0.987,
    (i + Math.floor(i / 20)) % 2 ? "#9dda78" : "#95d573",
  );
for (let i = 0; i < 8; i++) tree(base, 1 + i * 2.6, -0.42);
for (let i = 0; i < 5; i++) tree(base, -0.58, 2 + i * 2.55);
for (let i = 0; i < 90; i++)
  shape(
    base,
    10 + Math.sin(i * 17) * 21,
    -0.8,
    8 + Math.cos(i * 13) * 18,
    0.4 + (i % 4) * 0.28,
    0.04,
    0.14,
    "#dcfbff",
  );
for (let i = 0; i < 40; i++)
  shape(
    base,
    i % 2 ? 20.24 : i / 2,
    0.11,
    i % 2 ? i * 0.39 : 16.2,
    0.22,
    0.21,
    0.22,
    ["#fff", "#ff8aa3", "#ffcf43"][i % 3],
    ball,
  );
const hero = new T.Group(),
  pip = new T.Group();
scene.add(hero, pip);
hero.position.set(9, 0, 11.4);
for (let a of [-1, 1]) {
  shape(hero, a * 0.16, 0.23, 0, 0.24, 0.44, 0.27, "#33466b");
  shape(hero, a * 0.16, 0.1, 0.07, 0.29, 0.19, 0.4, "#fff");
  shape(hero, a * 0.36, 0.68, 0, 0.2, 0.4, 0.3, "#ff9473", ball);
  shape(hero, a * 0.42, 1.4, -0.14, 0.42, 0.45, 0.46, "#593444", ball);
  shape(hero, a * 0.15, 1.18, 0.37, 0.075, 0.113, 0.07, "#322b39", ball);
  shape(pip, a * 0.13, 0.02, 0.31, 0.078, 0.115, 0.08, "#342843", ball);
  shape(pip, a * 0.24, 0.34, 0, 0.21, 0.37, 0.2, "#ff9b37", ball);
}
shape(hero, 0, 0.65, 0, 0.73, 0.77, 0.62, "#ee5975", ball);
shape(hero, 0, 1.21, 0, 0.85, 0.82, 0.8, "#ffc397", ball);
shape(hero, 0, 1.43, -0.09, 0.94, 0.65, 0.88, "#593444", ball);
shape(pip, 0, 0, 0, 0.84, 0.74, 0.66, "#ffbe34", ball);
shape(pip, 0, -0.08, 0.34, 0.15, 0.09, 0.13, "#ec7840", ball);
let topView = false,
  scale = 1,
  dirty = true;
function camera() {
  let w = innerWidth,
    h = innerHeight,
    r = Math.max((24 * h) / w, 14) / scale;
  renderer.setSize(w, h);
  Object.assign(cam, {
    left: (-r * w) / h,
    right: (r * w) / h,
    top: r,
    bottom: -r,
    near: 0.1,
    far: 200,
  });
  cam.position.set(topView ? 10 : 21, 40, topView ? 8.001 : 39);
  cam.lookAt(10, 0, 8);
  cam.setViewOffset(w, h, 74, 25, w, h);
  cam.updateProjectionMatrix();
  dirty = true;
}
onresize = camera;
camera();
$("view").onclick = () => {
  topView = !topView;
  $("view").textContent = topView ? "◇ Verkennen" : "⌗ Bovenaanzicht";
  camera();
};
$("zoom").onclick = () => {
  scale = Math.min(2, scale + 0.2);
  camera();
};
$("out").onclick = () => {
  scale = Math.max(0.65, scale - 0.2);
  camera();
};
const keys = new Set();
onkeydown = (e) => {
  if (e.target.tagName !== "INPUT") keys.add(e.key.toLowerCase());
};
onkeyup = (e) => keys.delete(e.key.toLowerCase());
onblur = () => keys.clear();
let last = 0;
function animate(t) {
  requestAnimationFrame(animate);
  if (t - last < 40 && !dirty) return;
  last = t;
  dirty = false;
  let p = hero.position;
  for (const [k, v, dx, dz] of [
    ["a", "arrowleft", -1, 0],
    ["d", "arrowright", 1, 0],
    ["w", "arrowup", 0, -1],
    ["s", "arrowdown", 0, 1],
  ])
    if (keys.has(k) || keys.has(v)) {
      p.x = Math.max(0.3, Math.min(19.7, p.x + dx * 0.17));
      p.z = Math.max(0.3, Math.min(15.7, p.z + dz * 0.17));
    }
  pip.position.set(p.x + 1, 1.3 + 0.16 * Math.sin(t / 430), p.z);
  renderer.render(scene, cam);
}
requestAnimationFrame(animate);
const colors = {
  turquoise: "#39ced3",
  blauw: "#528de5",
  roze: "#ff85ac",
  paars: "#ad87eb",
  geel: "#ffce55",
  groen: "#69bf79",
};
const kinds = ["Zwembad", "Huis", "Tuin", "Boom", "Bank", "Pad"];
const history = [];
let selected = null,
  draft = null,
  move = false,
  counting = false,
  marks = new Set(),
  guide = false,
  investigation = null;
const current = () => draft || state.items.find((i) => i.id === selected);
function draw() {
  world.clear();
  for (const o of [
    ...state.items.filter((i) => i.id !== draft?.id),
    ...(draft ? [draft] : []),
  ]) {
    const { x, z, w, d, kind, color } = o,
      g = new T.Group();
    g.position.set(x, 0, z);
    world.add(g);
    g.userData.id = o.id;
    const block = (...a) => shape(g, ...a);
    const rim =
      o === draft && !fits(o, state.items)
        ? "#f44"
        : o.id === selected
          ? "#ffba29"
          : "#fff4d8";
    const y = o.small ? 0.48 : 0.1;
    block(w / 2, y, d / 2, w + 0.14, 0.14, d + 0.14, rim);
    if (kind === "Boom") {
      tree(g, 0.5, 0.5, y);
      continue;
    }
    if (kind === "Bank") {
      block(1, 0.79, 0.5, 2, 0.48, 0.96, color);
      block(1, 1.17, 0.13, 2, 0.74, 0.3, color);
      for (let j of [0.12, 1.88]) block(j, 1, 0.55, 0.23, 0.56, 0.91, color);
      continue;
    }
    if (kind === "Huis") {
      block(w / 2, 0.82, 0, w, 1.45, 0.14, "#ffe0b6");
      block(0, 0.82, d / 2, 0.14, 1.45, d, "#ffe0b6");
      for (let j = 1; j < w; j += 2)
        block(j, 1, 0.08, 0.92, 0.78, 0.08, "#78bfde");
    }
    for (let i = 0; i < area(o); i++) {
      const a = (i % w) + 0.5,
        b = Math.floor(i / w) + 0.5;
      if (
        kind === "Tuin" &&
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
              : "#d1b592";
      const tile = block(a, y + 0.11, b, 0.94, 0.1, 0.94, c);
      tile.userData.index = i;
      if (kind === "Zwembad" && filled && i % 3 === 0)
        block(a, 0.27, b, 0.52, 0.02, 0.08, "#c5ffff");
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
          1.65,
          z,
          border && !horizontal ? 0.35 : 0.94,
          0.09,
          border && horizontal ? 0.35 : 0.94,
          color,
        );
        unit.userData.measure = j;
      }
    }
  }
  dirty = true;
}
function reset() {
  draft = null;
  move = false;
  marks.clear();
  guide = counting = false;
  investigation = null;
}
function commit(o, message, remove = false) {
  history.push(structuredClone(state.items));
  if (history.length > 60) history.shift();
  state.items = state.items.filter((b) => b.id !== o.id);
  if (!remove) state.items.push({ ...o });
  selected = remove ? null : o.id;
  reset();
  save();
  say(message);
  render();
}
$("undo").onclick = () => {
  if (draft) {
    reset();
    selected = null;
    render();
    return;
  }
  if (!history.length) return say("Er is nog niets om terug te draaien.");
  state.items = history.pop();
  reset();
  if (!current()) selected = null;
  save();
  render();
  say("Zo was het eerst.");
};
function start(kind, w, d, color) {
  reset();
  const small = kinds.indexOf(kind) > 2;
  w = small
    ? kind === "Bank"
      ? 2
      : 1
    : Math.max(1, Math.min(16, w || (kind === "Zwembad" ? 8 : 5)));
  d = small ? 1 : Math.max(1, Math.min(14, d || 4));
  selected = Date.now();
  draft = {
    id: selected,
    kind,
    w,
    d,
    x: Math.floor((20 - w) / 2),
    z: Math.floor((16 - d) / 2),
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
      ][kinds.indexOf(kind)],
  };
  move = true;
  say("Klik op het gras om je ontwerp te verplaatsen. Kies daarna Plaatsen.");
  render();
}
function btn(parent, label, fn, cls = "") {
  const el = document.createElement("button");
  el.className = cls;
  el.textContent = label;
  el.onclick = fn;
  parent.append(el);
  return el;
}
kinds.forEach((k, i) =>
  btn($("tools"), ["≈", "⌂", "❀", "♣", "▰", "▦"][i] + "  " + k, () => start(k)),
);
function paint(c) {
  let o = current();
  if (!o || o.kind === "Boom")
    return say("Kies eerst iets dat je kunt kleuren.");
  if (draft) {
    draft.color = c;
    render();
  } else
    commit(
      { ...o, color: c },
      "Nieuwe kleur! Met Terug draai je de keuze terug.",
    );
}
function fill(n) {
  const o = current(),
    before = o.n,
    total = area(o);
  const text =
    n > total
      ? "Alles is bedekt. Je houdt " + (n - total) + " tegels over."
      : n === total
        ? before && before < n
          ? before + " + " + (n - before) + " = " + n + " tegels"
          : "Precies genoeg! " + n + " tegels."
        : "Kijk eens naar je vloer.";
  commit({ ...o, n: Math.min(n, total) }, text);
  if (n > total) {
    const extra = document.createElement("p");
    extra.textContent = "Over: " + (n - total) + " tegels";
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
      if ($("say").textContent === text) say("Wat wil je nu maken?");
    }, 4800);
}
function help() {
  const o = current();
  if (investigation) {
    const border = investigation.border;
    if (!investigation.hint++) {
      return say(
        border
          ? "Volg de rand. Klik op elk stukje van één meter."
          : "Klik op de vakjes in één rij. Hoeveel rijen zie je?",
      );
    }
    investigation.preview = null;
    marks.clear();
    for (let i = 0; i < o.w; i++) marks.add(i);
    draw();
    return say(
      border
        ? "Eén kant is geel. Welke kanten ontbreken nog?"
        : "Eén rij is geel. Tel de andere rijen zelf verder.",
    );
  }
  if (!o || draft || o.small)
    return say("Kies een huis, tuin of zwembad om te meten.");
  if (!gaps(o))
    return say(
      "Wil je weten hoeveel ruimte er binnenin is of hoe lang de rand is? Kies Oppervlakte of Omtrek.",
    );
  if (!o.n) {
    if (guide) return fill(o.w);
    guide = true;
    say(
      "De gouden vakjes vormen één rij. Klik op een gouden vakje om samen die rij te leggen.",
    );
  } else {
    counting = true;
    say("Klik elk leeg vakje één keer aan. Ik tel met je mee.");
  }
  render();
}
$("help").onclick = help;
function render() {
  draw();
  const p = $("panel"),
    o = current();
  p.replaceChildren();
  const add = (tag, text, parent = p) => {
    const a = document.createElement(tag);
    a.textContent = text;
    parent.append(a);
    return a;
  };
  const row = () => add("article", "");
  add("h2", o ? o.kind : "Mijn eiland");
  if (!o) {
    add(
      "p",
      "Kies links iets om te bouwen. Klik op het eiland om rond te lopen.",
    );
    add("small", "Je kunt ook lopen met de pijltjestoetsen.");
    if (state.items.length) add("hr", "");
    for (const b of state.items.slice(-8).reverse())
      btn(
        row(),
        b.kind + " · " + b.w + " × " + b.d + (gaps(b) ? " · bezig" : ""),
        () => {
          selected = b.id;
          render();
        },
      );
    return;
  }
  if (draft && !o.small) {
    for (const [k, name, max] of [
      ["w", "Breedte", 16],
      ["d", "Lengte", 14],
    ]) {
      const r = row();
      add("span", name + " " + o[k] + " m", r);
      for (const i of [-1, 1])
        btn(r, i < 0 ? "−" : "+", () => {
          o[k] = Math.max(1, Math.min(max, o[k] + i));
          o.n = o.kind === "Tuin" ? area(o) : Math.min(o.n, area(o));
          render();
        });
    }
  }
  if (o.kind !== "Boom") {
    const r = row();
    for (const [name, c] of Object.entries(colors)) {
      const b = btn(r, "", () => paint(c), "dot");
      b.style.background = c;
      b.title = name;
      b.setAttribute("aria-label", name);
    }
  }
  if (draft) {
    if (!fits(o, state.items))
      add(
        "p",
        "Kies een vrije plek op het gras. Laat bij het zwembad één meter vrij tussen gebouwen.",
      );
    else
      btn(
        row(),
        "Plaatsen",
        () =>
          commit(
            o,
            o.small || o.kind === "Tuin"
              ? "Mooi plekje!"
              : "Probeer een tegelbestelling of leg zelf tegels.",
            "",
          ),
        "go",
      );
    btn(p, "Annuleren", () => {
      reset();
      selected = null;
      render();
    });
    return;
  }
  if (!o.small) {
    add("p", o.w + " × " + o.d + " meter");
    const r = row();
    function begin(border) {
      reset();
      investigation = { border, preview: null, hint: 0 };
      say(
        border
          ? "Hoeveel meter lint heb je nodig voor de hele rand?"
          : "Hoeveel vierkante meters passen binnen de rand?",
      );
      render();
    }
    btn(r, "Oppervlakte", () => begin(false));
    btn(r, "Omtrek", () => begin(true));
    if (investigation) {
      const task = investigation,
        { border } = task,
        { w, d } = o;
      const total = border ? edge(o) : area(o),
        unit = border ? "m" : "m²";
      add(
        "p",
        border
          ? "Elk wit stukje is 1 m. Klik de rand rond."
          : "Elk wit vakje is 1 m². Klik om te tellen.",
      );
      const line = row(),
        input = add("input", "", line);
      input.type = "number";
      input.min = 1;
      input.id = "prediction";
      input.placeholder = "?";
      input.setAttribute("aria-label", "Mijn voorspelling");
      add("span", unit, line);
      function check() {
        const n = input.valueAsNumber;
        if (!Number.isSafeInteger(n) || n < 1)
          return say("Vul een heel getal groter dan nul in.");
        task.preview = n;
        marks.clear();
        draw();
        if (n === total) {
          say(
            border
              ? "Precies! De vier kanten samen: " +
                  [w, d, w, d].join(" + ") +
                  " = " +
                  total +
                  " m."
              : "Precies! " +
                  d +
                  " rijen van " +
                  w +
                  " vakjes. " +
                  d +
                  " × " +
                  w +
                  " = " +
                  total +
                  " m².",
          );
        } else if (n < total)
          say(
            border
              ? "Het lint komt niet helemaal rond. Bekijk de roze stukjes."
              : "De roze vakjes zijn nog leeg. Hoeveel heb je nog nodig?",
          );
        else
          say(
            border
              ? "Je hebt lint over. Volg de rand nog eens."
              : "Je hebt meer tegels dan vakjes. Tel eens per rij.",
          );
      }
      btn(line, "Test", check, "go");
      input.onkeydown = (e) => {
        if (e.key === "Enter") check();
      };
      btn(row(), "Kies een aanpak", (event) => {
        const choices = row();
        for (const [label, isBorder] of [
          [w + " × " + d, false],
          [[w, d, w, d].join(" + "), true],
        ]) {
          btn(choices, label, () =>
            say(
              isBorder === border
                ? "Probeer je aanpak. Welke uitkomst verwacht je?"
                : border
                  ? "Daarmee tel je vakjes binnenin. Welke kanten vormen de rand?"
                  : "Daarmee meet je de rand. Hoe kun je alle rijen tellen?",
            ),
          );
        }
        event.currentTarget.parentElement.replaceWith(choices);
      });
      btn(row(), "Verder bouwen", () => {
        reset();
        render();
        say("Je kunt later verder meten.");
      });
      return;
    }
    if (o.kind !== "Tuin") {
      add("hr", "");
      add("small", o.n + " tegels gelegd · 1 m² per tegel");
      if (gaps(o)) {
        if (!o.n && o.kind === "Zwembad") {
          const claim = o.w === 8 && o.d === 4 ? 50 : area(o);
          btn(row(), "Bekijk Pips idee", () => {
            say(
              "Ik dacht aan " +
                claim +
                " tegels. Past dat precies? Probeer het eens.",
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
          "Erbij leggen",
          () => {
            let n = Number(num.value);
            if (Number.isInteger(n) && n > 0 && n <= 999) fill(o.n + n);
            else say("Kies een heel aantal van 1 tot 999.");
          },
          "go",
        );
        const hand = row();
        btn(hand, "Eén tegel", () => fill(o.n + 1));
        btn(hand, "Eén rij", () => fill(Math.min(area(o), o.n + o.w)));
        btn(p, "Klaar?", () =>
          say("De vloer is nog niet helemaal bedekt. Hoeveel tegels mis je?"),
        );
      } else add("p", "✓ Helemaal bedekt");
    }
  }
  const r = row();
  btn(r, o.small ? "Verplaats" : "Aanpassen", () => {
    reset();
    draft = { ...o };
    move = true;
    say("Klik op de nieuwe plek of pas je ontwerp aan.");
    render();
  });
  btn(r, "Weg", () => {
    if (confirm(o.kind + " weghalen?"))
      commit(o, "Weggehaald. Je kunt dit terugdraaien.", true);
  });
  btn(p, "Verder spelen", () => {
    reset();
    selected = null;
    render();
    say("Je kunt altijd verder bouwen.");
  });
}
const ray = new T.Raycaster();
renderer.domElement.onclick = (e) => {
  ray.setFromCamera(
    new T.Vector2(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    ),
    cam,
  );
  const point = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), 0),
    new T.Vector3(),
  );
  if (!point) return;
  if (move) {
    draft.x = Math.round(point.x - draft.w / 2);
    draft.z = Math.round(point.z - draft.d / 2);
    render();
    return;
  }
  world.updateMatrixWorld(true);
  const hit = ray.intersectObject(world, true)[0]?.object;
  if (hit) {
    const id = hit.parent.userData.id,
      i = hit.userData.index,
      o = current();
    if (investigation && id === selected) {
      const j = hit.userData.measure;
      if (j == null) return;
      investigation.preview = null;
      marks.add(j);
      draw();
      say("Geteld: " + marks.size + (investigation.border ? " m" : " m²"));
      return;
    }
    if (id === selected && i != null) {
      if (guide && i < o.w) return fill(o.w);
      if (!counting && !guide && i === o.n) return fill(o.n + 1);
      if (counting && i >= o.n) {
        marks.add(i);
        draw();
        say(
          marks.size === gaps(o)
            ? "Je vond " +
                marks.size +
                " lege vakjes. Leg nu voor elk vakje één tegel."
            : "Geteld: " + marks.size,
        );
        return;
      }
    }
    reset();
    selected = id;
    render();
  } else if (point.x >= 0 && point.x < 20 && point.z >= 0 && point.z < 16) {
    hero.position.set(point.x, 0, point.z);
    reset();
    selected = null;
    render();
  }
};
$("chat").onsubmit = (e) => {
  e.preventDefault();
  const s = $("idea").value.toLowerCase();
  $("idea").value = "";
  const kind =
    kinds.find((k) => s.includes(k.toLowerCase())) ||
    (s.includes("kamer") ? "Huis" : null);
  const c = Object.entries(colors).find(([name]) => s.includes(name))?.[1];
  const dims = s.match(/(\d+)\s*(?:bij|x|×)\s*(\d+)/);
  if (s.includes("help")) return help();
  if (
    current() &&
    (!kind || kind === current().kind) &&
    /groter|kleiner/.test(s) &&
    !current().small
  ) {
    const o = current();
    reset();
    draft = {
      ...o,
      w: Math.min(16, Math.max(1, o.w + (s.includes("groter") ? 1 : -1))),
    };
    draft.n = o.kind === "Tuin" ? area(draft) : Math.min(o.n, area(draft));
    move = true;
    render();
    return say("Zo breed? Kies Plaatsen als je tevreden bent.");
  }
  if (c && current() && (!kind || (kind === current().kind && !dims)))
    return paint(c);
  if (kind) return start(kind, Number(dims?.[1]), Number(dims?.[2]), c);
  say(
    "Dat kan ik nog niet. Probeer “een roze huis”, “zwembad 8 bij 4” of “maak dit groter”.",
  );
};
render();
