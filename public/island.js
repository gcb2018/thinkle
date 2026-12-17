import * as T from "./three.module.js";
import {
  cellKey,
  coast,
  lake,
  mountain,
  elevation,
  bounds,
} from "./terrain.js";

function tint(x, z, noise) {
  const dist = coast(x, z),
    m = mountain(x, z),
    water = lake(x, z);
  if (dist < 0)
    return dist < -7 ? "#329cbb" : dist < -2 ? "#50cbd6" : "#9ae6dd";
  if (dist < 8)
    return dist < 1 ? "#ffeeb9" : noise < 0.5 ? "#f4cb85" : "#f9d99b";
  if (water < 1.17)
    return water < 0.87 ? "#39a6c8" : water < 1.03 ? "#60dbdb" : "#e5d38f";
  if (m.r < 35) {
    if (m.path && m.r > 12) return "#d69e58";
    if (m.r < 12 || m.height > 13 + noise * 2)
      return noise < 0.55 ? "#f4faff" : "#d7e8f4";
    if (m.height > 4)
      return ["#858996", "#9199a2", "#777d8a"][Math.floor(noise * 3)];
    return "#659659";
  }
  const trail =
    (Math.abs(z - 10 + Math.sin(x * 0.17) * 2) < 1.1 && x < 0) ||
    (Math.abs(x - 52) < 1.3 && z > 0 && z < 18);
  if (trail) return "#d9bc77";
  const lush = x < -16 && z > 0 && z < 52;
  const v =
    0.23 * Math.sin(x * 0.3) +
    0.19 * Math.sin(z * 0.47 + x * 0.18) +
    noise * 0.33;
  return lush
    ? v > 0.12
      ? "#68b46b"
      : "#60a767"
    : v > 0.4
      ? "#a0d879"
      : v < 0
        ? "#84c868"
        : "#91d272";
}
export function landscape(base) {
  let seed = 81491;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const tiles = [],
    map = document.createElement("canvas");
  map.width = bounds.right - bounds.left;
  map.height = bounds.bottom - bounds.top;
  const ctx = map.getContext("2d");
  const landMat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    side: T.DoubleSide,
  });
  const decorations = [];
  const assets = {
    stem: new T.CylinderGeometry(0.13, 0.21, 1, 6),
    leaf: new T.IcosahedronGeometry(0.5, 0),
    pine: new T.ConeGeometry(0.5, 1, 7),
    box: new T.BoxGeometry(),
  };
  const decoMat = new T.MeshStandardMaterial({ flatShading: true });
  const matrix = new T.Matrix4(),
    color = new T.Color();
  for (let sx = bounds.left; sx < bounds.right; sx += 20)
    for (let sz = bounds.top; sz < bounds.bottom; sz += 20) {
      const points = [],
        colors = [],
        objects = {};
      const place = (type, x, y, z, w, h, d, c, anchorX = x, anchorZ = z) => {
        (objects[type] ??= []).push({ x, y, z, w, h, d, c, anchorX, anchorZ });
      };
      for (let x = sx; x < sx + 20; x++)
        for (let z = sz; z < sz + 20; z++) {
          const u = x + 0.5,
            v = z + 0.5,
            dist = coast(u, v),
            m = mountain(u, v),
            height = elevation(u, v);
          const c = tint(u, v, random());
          ctx.fillStyle = c;
          ctx.fillRect(x - bounds.left, z - bounds.top, 1, 1);
          color.set(c);
          const y = (a, b) =>
            Math.max(elevation(a, b), -1.6, lake(a, b) < 1.02 ? -0.68 : -2);
          const a = y(x, z),
            b = y(x + 1, z),
            d = y(x, z + 1),
            e = y(x + 1, z + 1);
          points.push(
            x,
            a,
            z,
            x,
            d,
            z + 1,
            x + 1,
            b,
            z,
            x + 1,
            b,
            z,
            x,
            d,
            z + 1,
            x + 1,
            e,
            z + 1,
          );
          for (let i = 0; i < 6; i++) colors.push(color.r, color.g, color.b);
          if (dist < 0 || lake(u, v) < 1) {
            if (random() < 0.075)
              place(
                "box",
                u,
                dist < 0 ? -1.54 : -0.62,
                v,
                0.35 + random(),
                0.03,
                0.095,
                "#cdfbfa",
              );
            continue;
          }
          if (dist < 7) {
            if (random() < 0.04)
              place(
                "leaf",
                u,
                height + 0.17,
                v,
                0.55,
                0.31,
                0.44,
                random() < 0.5 ? "#fff5dc" : "#ed9a76",
              );
            continue;
          }
          if (
            (x >= 0 && x < 20 && z >= 0 && z < 16) ||
            (m.r < 35 && m.path) ||
            c === "#d9bc77"
          )
            continue;
          const woods = x < -16 && z > 0 && z < 52;
          if (m.r < 35 && m.r > 12) {
            if (random() < 0.18)
              place(
                "leaf",
                u,
                height + 0.15,
                v,
                1.9,
                1.45,
                1.7,
                m.height > 13 ? "#ecf6ff" : "#828790",
              );
            continue;
          }
          if (m.r <= 12 || height < 0) continue;
          if (random() < (woods ? 0.115 : 0.016)) {
            const size = woods ? 2 + random() * 2.2 : 1.55 + random() * 1.25;
            place("stem", u, size * 0.36, v, 1, size * 0.72, 1, "#975833");
            if (random() < 0.46) {
              for (let k = 0; k < 3; k++)
                place(
                  "pine",
                  u,
                  size * (0.58 + 0.22 * k),
                  v,
                  size * (0.76 - k * 0.14),
                  size * 0.69,
                  size * (0.76 - k * 0.14),
                  ["#257b62", "#329864", "#60b963"][k],
                );
            } else {
              place(
                "leaf",
                u,
                size * 0.76,
                v,
                size * 0.88,
                size * 0.91,
                size * 0.88,
                woods ? "#359760" : "#59ad4f",
              );
              place(
                "leaf",
                u - 0.16,
                size * 0.99,
                v,
                size * 0.7,
                size * 0.64,
                size * 0.69,
                woods ? "#62b45c" : "#96c947",
                u,
                v,
              );
            }
            ctx.fillStyle = "#267854";
            ctx.fillRect(x - bounds.left, z - bounds.top, 1.8, 1.8);
          } else if (random() < 0.1) {
            const petal = ["#fffac7", "#ffc842", "#f98297", "#a285dd"][
              Math.floor(random() * 4)
            ];
            for (let i = 0; i < 3; i++)
              place(
                "leaf",
                u + 0.46 * random(),
                0.12,
                v + 0.4 * random(),
                0.17,
                0.23,
                0.17,
                petal,
                u,
                v,
              );
          }
        }
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const tile = new T.Mesh(geo, landMat);
      tiles.push(tile);
      base.add(tile);
      for (const [type, rows] of Object.entries(objects)) {
        const mesh = new T.InstancedMesh(assets[type], decoMat, rows.length);
        rows.forEach(({ x, y, z, w, h, d, c }, i) => {
          mesh.setMatrixAt(i, matrix.makeScale(w, h, d).setPosition(x, y, z));
          mesh.setColorAt(i, color.set(c));
        });
        base.add(mesh);
        decorations.push({ type, rows, mesh });
      }
    }
  const sea = new T.Mesh(
    new T.PlaneGeometry(900, 900),
    new T.MeshBasicMaterial({ color: "#329cbb" }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1.63;
  base.add(sea);
  const trees = new Set();
  // Retain every piece of a generated tree so it can become a movable item.
  const originals = new Map(),
    sources = new Map();
  for (const { type, rows } of decorations)
    if (type === "stem")
      for (const { x, z } of rows) originals.set(cellKey(x, z), []);
  for (const { type, mesh, rows } of decorations) {
    if (type === "box") continue;
    sources.set(mesh, rows);
    for (const row of rows)
      originals.get(cellKey(row.anchorX, row.anchorZ))?.push({ ...row, type });
  }
  const pickables = [...sources.keys()];
  function pickTree(ray, limit) {
    for (const hit of ray.intersectObjects(pickables, false)) {
      if (hit.distance >= limit) break;
      const { anchorX, anchorZ } = sources.get(hit.object)[hit.instanceId];
      const origin = cellKey(anchorX, anchorZ);
      if (trees.has(origin))
        return { origin, x: Math.floor(anchorX), z: Math.floor(anchorZ) };
    }
  }
  function transplant(origin, block) {
    const pieces = originals.get(origin);
    if (!pieces) return false;
    for (const { type, x, anchorX, y, z, anchorZ, w, h, d, c } of pieces)
      block(0.5 + x - anchorX, y, 0.5 + z - anchorZ, w, h, d, c, assets[type]);
    return true;
  }
  let previous;
  function clearPlots(plots, pending) {
    const sig =
      plots.map((o) => [o.x, o.z, o.w, o.d, o.origin].join()).join(";") +
      "|" +
      pending;
    if (sig === previous) return;
    previous = sig;
    trees.clear();
    const moved = new Set(plots.map((o) => o.origin));
    if (pending != null) moved.add(pending);
    for (const { type, mesh, rows } of decorations) {
      rows.forEach(({ x, y, z, w, h, d, anchorX: a, anchorZ: b }, i) => {
        const covered =
          moved.has(cellKey(a, b)) ||
          plots.some(
            (o) => a >= o.x && a < o.x + o.w && b >= o.z && b < o.z + o.d,
          );
        if (!covered && type === "stem") trees.add(cellKey(x, z));
        mesh.setMatrixAt(
          i,
          covered
            ? matrix.makeScale(0, 0, 0)
            : matrix.makeScale(w, h, d).setPosition(x, y, z),
        );
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.boundingSphere = null;
    }
  }
  return { tiles, clearPlots, map, trees, pickTree, transplant };
}

// A few small home ranges keep wildlife sparse, even on a long play session.
export function wildlife(scene, shape, ball, paths) {
  function animal(x, z, rabbit = false) {
    const root = new T.Group(),
      body = new T.Group(),
      head = new T.Group();
    root.name = rabbit ? "rabbit" : "robin";
    scene.add(root);
    root.add(body);
    body.add(head);
    const coat = rabbit ? "#d1ae8d" : "#607e91";
    const oval = (parent, ...args) => shape(parent, ...args, ball);
    oval(body, 0, 0.24, 0, 0.45, 0.4, 0.59, coat);
    head.position.set(0, 0.42, 0.21);
    oval(head, 0, 0, 0, 0.39, 0.36, 0.37, coat);
    const feet = [];
    for (const side of [-1, 1]) {
      oval(head, side * 0.124, 0.025, 0.14, 0.047, 0.06, 0.05, "#29243a");
      feet.push(
        oval(
          root,
          side * 0.1,
          0.055,
          0.06,
          0.13,
          0.11,
          0.24,
          rabbit ? "#f6ead7" : "#d88b41",
        ),
      );
      if (rabbit) {
        oval(
          head,
          side * 0.09,
          0.235,
          -0.05,
          0.115,
          0.35,
          0.105,
          coat,
        ).rotation.z = -side * 0.18;
        oval(
          head,
          side * 0.09,
          0.24,
          -0.005,
          0.068,
          0.24,
          0.04,
          "#e8aa9d",
        ).rotation.z = -side * 0.18;
        oval(body, side * 0.15, 0.16, -0.13, 0.21, 0.31, 0.32, coat);
      } else {
        oval(
          body,
          side * 0.19,
          0.26,
          -0.08,
          0.14,
          0.27,
          0.45,
          "#425c72",
        ).rotation.x = -0.3;
      }
    }
    if (rabbit) {
      oval(body, 0, 0.24, -0.29, 0.19, 0.19, 0.19, "#fff5df");
      oval(head, 0, -0.03, 0.18, 0.07, 0.05, 0.05, "#955e59");
    } else {
      root.scale.setScalar(0.78);
      oval(body, 0, 0.25, 0.19, 0.34, 0.32, 0.25, "#da7742");
      oval(head, 0, -0.02, 0.2, 0.12, 0.085, 0.18, "#ffc453");
      oval(body, 0, 0.28, -0.32, 0.2, 0.09, 0.36, "#425c72").rotation.x = 0.36;
    }
    root.visible = false;
    root.rotation.y = Math.random() * Math.PI * 2;
    return { root, body, head, feet, x, z, rabbit, wait: 0 };
  }
  const animals = [
    animal(14, 13, true),
    animal(4, 8),
    animal(-21, 9),
    animal(-44, 22, true),
    animal(41, 18, true),
    animal(52, -34),
  ];
  let previous = 0;
  function pick(ray, limit) {
    // Give small animals a forgiving hit area without picking through buildings.
    const sphere = new T.Sphere(new T.Vector3(), 0.53),
      hit = new T.Vector3();
    let closest = null;
    for (const a of animals) {
      if (!a.root.visible) continue;
      sphere.center.copy(a.root.position);
      sphere.center.y += 0.31;
      if (!ray.intersectSphere(sphere, hit)) continue;
      const distance = hit.distanceTo(ray.origin);
      if (distance < limit) {
        closest = a;
        limit = distance;
      }
    }
    return closest;
  }
  function update(time, player, plots, friend) {
    const dt = Math.min(0.15, (time - previous) / 1000);
    previous = time;
    const safe = (x, z) => elevation(x, z) === 0 || elevation(x, z) === 18;
    const open = (x, z) =>
      safe(x, z) &&
      paths.free(x, z) &&
      !plots.some(
        (o) =>
          x > o.x - 0.45 &&
          x < o.x + o.w + 0.45 &&
          z > o.z - 0.45 &&
          z < o.z + o.d + 0.45,
      );
    for (const a of animals) {
      const { root, body, head, feet, rabbit } = a;
      const p = root.position;
      if (Math.hypot(player.x - a.x, player.z - a.z) > 28) {
        root.visible = false;
        continue;
      }
      if (a === friend) {
        root.rotation.y = Math.atan2(player.x - p.x, player.z - p.z);
        a.move = null;
        a.wait = 2;
        p.y = elevation(p.x, p.z);
        body.rotation.x = 0;
        head.rotation.x = 0.1 * Math.sin(time * 0.004);
        continue;
      }
      a.wait -= dt;
      if (root.visible && !open(p.x, p.z)) {
        root.visible = false;
        a.wait = 0;
      }
      if (!root.visible) {
        if (a.wait > 0) continue;
        a.wait = 2 + Math.random() * 4;
        for (let i = 0; i < 16; i++) {
          const x = a.x + Math.random() * 6 - 3,
            z = a.z + Math.random() * 6 - 3;
          if (!open(x, z) || Math.hypot(player.x - x, player.z - z) < 2)
            continue;
          p.set(x, elevation(x, z), z);
          root.visible = true;
          a.move = null;
          break;
        }
        if (!root.visible) continue;
      }
      if (!a.move && a.wait <= 0) {
        const angle = Math.random() * Math.PI * 2,
          length = 0.9 + Math.random() * 1.5;
        const dx = Math.sin(angle) * length,
          dz = Math.cos(angle) * length;
        a.wait = 2 + Math.random() * 5;
        if (
          Math.hypot(p.x + dx - a.x, p.z + dz - a.z) < 4 &&
          paths.clear(p.x, p.z, p.x + dx, p.z + dz) &&
          open(p.x + dx, p.z + dz)
        ) {
          a.move = { x: p.x, z: p.z, dx, dz, t: 0 };
          root.rotation.y = angle;
        }
      }
      const m = a.move;
      if (m) {
        m.t = Math.min(1, m.t + dt / (rabbit ? 1.2 : 1.8));
        const x = m.x + m.dx * m.t,
          z = m.z + m.dz * m.t;
        if (open(x, z)) p.set(x, elevation(x, z), z);
        else m.t = 1;
        if (m.t === 1) a.move = null;
      }
      const phase = (m?.t ?? 0) * Math.PI * 4;
      if (rabbit)
        p.y = elevation(p.x, p.z) + 0.16 * Math.abs(Math.sin(phase / 2));
      else {
        const step = Math.sin(phase * 2);
        feet.forEach((foot, i) => {
          const swing = i ? step : -step;
          foot.position.z = 0.06 + 0.1 * swing;
          foot.position.y = 0.055 + Math.max(0, 0.055 * swing);
        });
      }
      body.rotation.x = m ? 0.07 * Math.sin(phase) : 0;
      head.rotation.x =
        !m && a.wait < 1 ? 0.45 * Math.sin(Math.PI * a.wait) : 0;
    }
  }
  return { update, pick };
}

// Generate a quiet breeze locally, with short, irregular two-note bird calls.
export function ambience(button) {
  if (!window.AudioContext) {
    button.hidden = true;
    return;
  }
  let ctx,
    timer,
    enabled = localStorage.getItem("thinkle.sound") !== "off";
  function createWind() {
    ctx = new AudioContext();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      level = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = "bandpass";
    filter.frequency.value = 560;
    filter.Q.value = 0.65;
    const gust = ctx.createOscillator(),
      depth = ctx.createGain();
    gust.frequency.value = 0.085;
    depth.gain.value = 210;
    gust.connect(depth).connect(filter.frequency);
    level.gain.value = 0;
    level.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 2);
    source.connect(filter).connect(level).connect(ctx.destination);
    gust.start();
    source.start();
  }
  function chirp() {
    if (!enabled || document.hidden) return;
    const pitch = 1700 + Math.random() * 650;
    for (const offset of [0, 0.19]) {
      const t = ctx.currentTime + offset,
        note = ctx.createOscillator(),
        gain = ctx.createGain();
      note.frequency.setValueAtTime(pitch, t);
      note.frequency.exponentialRampToValueAtTime(
        pitch * (offset ? 1.18 : 1.42),
        t + 0.07,
      );
      note.frequency.exponentialRampToValueAtTime(pitch * 0.94, t + 0.14);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.009, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.00001, t + 0.15);
      note.connect(gain).connect(ctx.destination);
      note.start(t);
      note.stop(t + 0.16);
    }
    timer = setTimeout(chirp, 12000 + Math.random() * 18000);
  }
  function sync() {
    button.textContent = enabled ? "🔊" : "🔇";
    button.title = enabled ? "Geluid uitzetten" : "Geluid aanzetten";
    button.setAttribute("aria-pressed", String(enabled));
    clearTimeout(timer);
    if (!ctx) return;
    if (enabled && !document.hidden) {
      ctx.resume();
      timer = setTimeout(chirp, 5000 + Math.random() * 6000);
    } else ctx.suspend();
  }
  function start() {
    if (!enabled || ctx) return;
    createWind();
    sync();
    window.removeEventListener("pointerdown", start);
    window.removeEventListener("keydown", start);
  }
  button.onclick = () => {
    enabled = !enabled;
    localStorage.setItem("thinkle.sound", enabled ? "on" : "off");
    start();
    sync();
  };
  window.addEventListener("pointerdown", start);
  window.addEventListener("keydown", start);
  document.addEventListener("visibilitychange", sync);
  sync();
}
