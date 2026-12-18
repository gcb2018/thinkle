import { tr } from "./language.js";
import * as T from "./three.module.js";
import {
  elevation,
  stairPoint,
  storeyHeight,
  stairLane,
  stairRun,
  localPoint,
  localSize,
  poolLevel,
  slideAt,
  places,
  bounds,
  region,
  walkable,
  route,
} from "./terrain.js";
const $ = (id) => document.getElementById(id);
export function explore({
  hero,
  pip,
  walkPip,
  paths,
  scene,
  cam,
  renderer,
  island,
  items,
  say,
  follow,
  onWalk,
  onFloorChange,
  canClimb,
  beginDrag,
  onIdle,
}) {
  const canvas = renderer.domElement,
    p = hero.position;
  let yaw = 0.35,
    pitch = 0.87,
    top = false,
    zoom = 1,
    waypoints = [],
    drag = null,
    moved = false,
    previous = 0,
    walking = false,
    manual = false;
  const keys = new Set();
  const ripple = new T.Mesh(
    new T.RingGeometry(0.53, 0.59, 32),
    new T.MeshBasicMaterial({
      color: "#e4ffff",
      transparent: true,
      opacity: 0.8,
      side: T.DoubleSide,
    }),
  );
  ripple.rotation.x = -Math.PI / 2;
  const pawRipple = ripple.clone();
  pawRipple.material = ripple.material.clone();
  scene.add(ripple, pawRipple);
  function wake(mesh, pos, surface, t, scale) {
    mesh.visible = surface != null;
    if (!mesh.visible) return;
    const wave = (t % 1450) / 1450;
    mesh.position.set(pos.x, surface + 0.02, pos.z);
    mesh.scale.setScalar(scale * (0.62 + wave * 0.52));
    mesh.material.opacity = 0.65 * (1 - wave);
  }
  // The two landings are 850 ms apart, so a single burst can serve both.
  const spray = new T.Group();
  const foam = ripple.clone();
  foam.material = ripple.material.clone();
  foam.material.depthWrite = false;
  foam.renderOrder = 2;
  spray.add(foam);
  const bead = new T.SphereGeometry(1, 7, 5);
  const mist = new T.MeshBasicMaterial({ color: 0xc9f7ff });
  const drops = Array.from({ length: 14 }, (_, i) => {
    const drop = new T.Mesh(bead, mist);
    spray.add(drop);
    const angle = i * 2.4;
    return {
      drop,
      x: Math.cos(angle),
      z: Math.sin(angle),
      speed: 1.15 + 0.29 * (i % 4),
      lift: 2.55 + 0.32 * (i % 5),
    };
  });
  scene.add(spray);
  let impact = -Infinity;
  function splash(pool, t, size) {
    const end = slideAt(pool, 1);
    spray.position.set(
      pool.x + end.x,
      elevation(pool.x, pool.z) + poolLevel + 0.035,
      pool.z + end.z,
    );
    spray.scale.setScalar(size);
    impact = t;
  }
  function updateSplash(t) {
    const age = (t - impact) / 1000;
    spray.visible = age < 0.8;
    if (!spray.visible) return;
    foam.material.opacity = (1 - age / 0.8) * 0.95;
    foam.scale.setScalar(0.52 + age * 2.15);
    for (const { drop, x, z, speed, lift } of drops) {
      const h = age * (lift - 4.9 * age);
      drop.visible = h >= 0;
      const r = 0.19 + speed * age;
      drop.position.set(x * r, h, z * r);
      drop.scale.set(0.069, 0.093 + Math.abs(lift - 9.8 * age) * 0.016, 0.069);
    }
  }
  let ride = null,
    rest = null;
  hero.rotation.order = "YXZ";
  $("stand").onclick = () => stop();
  let stride = 0,
    stroke = 0;
  const pointer = new T.Mesh(
    new T.RingGeometry(0.39, 0.52, 24),
    new T.MeshBasicMaterial({ color: "#fff8b2", side: T.DoubleSide }),
  );
  pointer.rotation.x = -Math.PI / 2;
  pointer.visible = false;
  scene.add(pointer);
  function camera() {
    const w = innerWidth,
      h = innerHeight,
      r = Math.max((22 * h) / w, 12) / zoom;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h)
      renderer.setSize(w, h);
    const { x, y, z } = follow() || p;
    const angle = top ? Math.PI / 2 - 0.0001 : pitch;
    const distance = 260;
    cam.position.set(
      x + Math.sin(yaw) * Math.cos(angle) * distance,
      y + Math.sin(angle) * distance,
      z + Math.cos(yaw) * Math.cos(angle) * distance,
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(x, y, z);
    Object.assign(cam, {
      left: (-r * w) / h,
      right: (r * w) / h,
      top: r,
      bottom: -r,
      near: 0.1,
      far: 570,
    });
    cam.setViewOffset(w, h, 74, 23, w, h);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  let furnishings = [];
  let house = null,
    floor = 0,
    flight = null;
  function showStairs() {
    $("floorNav").hidden = !floor || !!flight;
    $("floorNav").dataset.level = String(floor);
    $("floorName").textContent =
      floor === 1 ? tr("1e verdieping") : tr("2e verdieping");
    $("upstairs").hidden = !floor || !!flight || floor >= house.floors - 1;
  }
  function leaveHouse() {
    floor = 0;
    house = flight = null;
    showStairs();
  }
  function climb(item, dir = 1) {
    if (!canClimb())
      return say(tr("Maak eerst je ontwerp af of kies Annuleren."));
    if (flight || !item || floor + dir >= item.floors || floor + dir < 0)
      return;
    const level = dir === 1 ? floor : floor - 1;
    const start = stairPoint(item, level, dir === 1 ? 0 : 1);
    stop();
    if (!floor) {
      const x = Math.floor(start.x) + 0.5,
        z = Math.floor(start.z) + 0.5;
      if (!paths.free(x, z)) return say(tr("Maak eerst ruimte bij de trap."));
      if (!paths.clear(p.x, p.z, x, z)) {
        const u = Math.trunc(x - item.x < item.w / 2 ? x + 0.5 : x - 0.5);
        const v = Math.trunc(z - item.z < item.d / 2 ? z + 0.5 : z - 0.5);
        if (!paths.clear(u, v, x, z) || !go(u, v))
          return say(tr("Loop eerst het huis in naar de trap."));
      } else onWalk();
    }
    if (floor) {
      onWalk();
      // Keep the exit available even if a player has enclosed the avatar.
      waypoints = floorPath(start) ?? [start];
    } else waypoints.push(start);
    house = item;
    flight = { level, dir, elapsed: 0 };
    showStairs();
  }
  $("downstairs").onclick = () => climb(house, -1);
  $("upstairs").onclick = () => climb(house);
  function inside(x, z) {
    return (
      x >= house.x + 0.4 &&
      z >= house.z + 0.4 &&
      x <= house.x + house.w - 0.4 &&
      z <= house.z + house.d - 0.4
    );
  }
  function takeStairs(level) {
    climb(house, level < floor ? -1 : 1);
  }
  function stairAt(x, z) {
    const q = localPoint(house, x, z);
    const { w, d } = localSize(house);
    if (q.z < 0.9 || q.z > stairRun(d) + 0.1) return null;
    for (let i = floor - 1; i <= floor && i < house.floors - 1; i++) {
      if (Math.abs(q.x - stairLane(w, i)) < 0.46) return i;
    }
    return null;
  }
  function floorPoint(ray) {
    return ray.intersectPlane(
      new T.Plane(new T.Vector3(0, 1, 0), -stairPoint(house, floor, 0).y),
      new T.Vector3(),
    );
  }
  function floorFree(x, z) {
    return (
      inside(x, z) &&
      stairAt(x, z) == null &&
      !furnishings.some(
        (o) =>
          o.kind !== "Pad" &&
          Math.hypot(
            Math.max(o.x - x, 0, x - o.x - o.w),
            Math.max(o.z - z, 0, z - o.z - o.d),
          ) < 0.32,
      )
    );
  }
  function floorPath(to) {
    // Route via tile centres so a one-tile aisle between furniture stays usable.
    const clear = (x, z, u, v) => {
      const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.1));
      for (let i = 1; i <= n; i++)
        if (!floorFree(x + ((u - x) * i) / n, z + ((v - z) * i) / n))
          return false;
      return true;
    };
    if (clear(p.x, p.z, to.x, to.z)) return [to];
    const path = route(
      { x: p.x - 0.5, z: p.z - 0.5 },
      { x: to.x - 0.5, z: to.z - 0.5 },
      {
        free: (x, z) => floorFree(x + 0.5, z + 0.5),
        clear: (x, z, u, v) => clear(x + 0.5, z + 0.5, u + 0.5, v + 0.5),
      },
    ).map(({ x, z }) => ({ x: x + 0.5, z: z + 0.5 }));
    const last = path.at(-1);
    return last && clear(last.x, last.z, to.x, to.z) ? [...path, to] : null;
  }
  function walkFloor(ray) {
    if (flight || !floor) return;
    const spot = floorPoint(ray);
    if (spot && inside(spot.x, spot.z)) {
      const level = stairAt(spot.x, spot.z);
      if (level != null) return takeStairs(level);
      onWalk();
      waypoints = floorPath(spot) ?? [];
      if (!waypoints.length) say(tr("Kies een vrije plek op deze verdieping."));
    } else say(tr("Kies Trap af om naar beneden te gaan."));
  }
  function stop() {
    flight = null;
    showStairs();
    if (rest?.exit) p.copy(rest.exit);
    if (rest?.item.kind === "Kattenmand") {
      pip.scale.setScalar(1);
      pip.rotation.x = 0;
      movePip(0);
    }
    rest = null;
    $("stand").hidden = true;
    hero.rotation.x = 0;
    ride = null;
    waypoints = [];
    pointer.visible = false;
  }
  function go(x, z) {
    if (floor || flight) {
      say(tr("Kies eerst Trap af."));
      return false;
    }
    stop();
    const path = route(p, { x, z }, paths);
    if (!path.length) {
      if (Math.hypot(p.x - x, p.z - z) > 1)
        say(tr("Daar kan ik niet lopen. Kies een vrije plek op het eiland."));
      return false;
    }
    onWalk();
    waypoints = path;
    const end = path.at(-1);
    pointer.position.set(end.x, paths.height(end.x, end.z) + 0.16, end.z);
    pointer.visible = true;
    return true;
  }
  function visitPool(pool, slide) {
    stop();
    const start = slideAt(pool, 0);
    const x = pool.x + (slide ? start.x : pool.w / 2),
      z = pool.z + (slide ? start.z : pool.d / 2);
    if (Math.hypot(p.x - x, p.z - z) < 2 && paths.clear(p.x, p.z, x, z)) {
      onWalk();
      waypoints = [{ x, z }];
    } else {
      if (!go(x, z)) return;
      waypoints.push({ x, z });
    }
    if (slide) ride = { pool, elapsed: 0 };
  }
  function useFurniture(item) {
    stop();
    const angle = (-(item.rot || 0) * Math.PI) / 2;
    const x = item.x + item.w / 2,
      z = item.z + item.d / 2;
    const directions = ["Bed", "Kattenmand"].includes(item.kind)
      ? [1, -1, 0, 2]
      : [0, 1, -1, 2];
    for (const side of directions) {
      const theta = angle + (side * Math.PI) / 2;
      const dx = Math.round(Math.sin(theta)),
        dz = Math.round(Math.cos(theta));
      const edge = (dx ? item.w : item.d) / 2;
      const a = x + dx * (edge + 0.52),
        b = z + dz * (edge + 0.52);
      if (floor ? !floorFree(a, b) : !paths.free(a, b)) continue;
      let path = [];
      if (floor) {
        const upstairs = floorPath({ x: a, z: b });
        if (!upstairs) continue;
        path = upstairs.slice(0, -1);
      } else if (!paths.clear(p.x, p.z, a, b)) {
        path = route(p, { x: a, z: b }, paths);
        const end = path.at(-1);
        if (!end || !paths.clear(end.x, end.z, a, b)) continue;
      }
      onWalk();
      waypoints = [...path, { x: a, z: b }];
      rest = { item, x, z, angle };
      say(
        item.kind === "Kattenmand"
          ? tr("Pip doet een dutje. Loop verder om Pip te roepen.")
          : tr("Druk op Opstaan of loop verder als je klaar bent."),
      );
      return;
    }
    say(tr("Ik kan er niet bij. Maak naast het meubel wat ruimte."));
  }
  const map = $("atlas");
  function paintMap() {
    const ctx = map.getContext("2d");
    ctx.drawImage(island.map, 0, 0, map.width, map.height);
    // Plot the big buildable landmarks as soft map footprints. A footprint
    // follows the saved, rotated world dimensions so it remains aligned after turns.
    const footprintColors = {
      Huis: { fill: "#d97355", edge: "#8e4439" },
      Zwembad: { fill: "#45bfe0", edge: "#176c93" },
      Tuin: { fill: "#91bd58", edge: "#416c3a" },
    };
    for (const item of items()) {
      const palette = footprintColors[item.kind];
      if (!palette) continue;
      const width = item.rot % 2 ? item.d : item.w;
      const depth = item.rot % 2 ? item.w : item.d;
      const left = (item.x - bounds.left) * 2;
      const top = (item.z - bounds.top) * 2;
      const right = left + width * 2;
      const bottom = top + depth * 2;
      ctx.fillStyle = palette.fill;
      ctx.globalAlpha = 0.78;
      ctx.fillRect(left, top, right - left, bottom - top);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 2;
      ctx.strokeRect(left, top, right - left, bottom - top);
      if (item.kind === "Huis" && item.floors > 1 && width > 10) {
        ctx.fillStyle = "#fffdf2";
        ctx.font = "bold 11px system-ui";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(item.floors), (left + right) / 2, (top + bottom) / 2);
      }
    }
    const dot = (x, z, r, c) => {
      ctx.beginPath();
      ctx.arc((x - bounds.left) * 2, (z - bounds.top) * 2, r, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.lineWidth = 2;
      ctx.stroke();
    };
    for (const [name, [x, z]] of Object.entries(places)) {
      dot(x, z, 4, "#164343");
      ctx.font = "bold 14px system-ui";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#fffbea";
      ctx.fillStyle = "#153e42";
      const args = [
        tr(name),
        (x - bounds.left) * 2 + 8,
        (z - bounds.top) * 2 - 4,
      ];
      ctx.strokeText(...args);
      ctx.fillText(...args);
    }
    dot(p.x, p.z, 7, "#eb4661");
  }
  const dialog = $("mapDialog");
  $("mapToggle").onclick = () => {
    stop();
    keys.clear();
    paintMap();
    dialog.showModal();
  };
  $("closeMap").onclick = () => dialog.close();
  map.onclick = (e) => {
    const box = map.getBoundingClientRect();
    dialog.close();
    go(
      ((e.clientX - box.left) * 260) / box.width + bounds.left,
      ((e.clientY - box.top) * 208) / box.height + bounds.top,
    );
  };
  for (const [name, [x, z]] of Object.entries(places)) {
    const button = document.createElement("button");
    button.textContent = tr(name);
    button.onclick = () => {
      dialog.close();
      go(x, z);
    };
    $("landmarks").append(button);
  }
  $("view").onclick = () => {
    top = !top;
    $("view").textContent = top ? tr("Verkennen") : tr("Bovenaanzicht");
    camera();
  };
  function magnify(step) {
    zoom = T.MathUtils.clamp(zoom * step, 0.18, 3.8);
    camera();
  }
  $("zoom").onclick = () => magnify(1.25);
  $("out").onclick = () => magnify(0.8);
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      magnify(Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.002));
    },
    { passive: false },
  );
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    document.activeElement?.blur();
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch, place: beginDrag(e) };
    moved = false;
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    if (drag.place) {
      canvas.style.cursor = "grabbing";
      drag.place(e);
      return;
    }
    yaw = drag.yaw - dx * 0.008;
    pitch = T.MathUtils.clamp(drag.pitch + dy * 0.006, 0.38, 1.42);
    canvas.style.cursor = "grabbing";
    camera();
  };
  canvas.onpointerup = canvas.onpointercancel = () => {
    drag = null;
    canvas.style.cursor = "pointer";
  };
  const controls = new Set([
    "arrowup",
    "arrowdown",
    "arrowleft",
    "arrowright",
    "w",
    "a",
    "s",
    "d",
  ]);
  window.addEventListener("keydown", (e) => {
    if ($("settings").open) return;
    const k = e.key.toLowerCase();
    if (flight && controls.has(k)) return;
    if (e.key === "Escape") {
      e.target.blur();
      stop();
      return;
    }
    if (!controls.has(k) || dialog.open || e.altKey || e.ctrlKey || e.metaKey)
      return;
    if (e.target.tagName === "INPUT") {
      if (e.target.value || !k.startsWith("arrow")) return;
      e.target.blur();
    }
    e.preventDefault();
    keys.add(k);
    if (!manual && !flight) {
      stop();
      onWalk();
      manual = true;
    }
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(e.key.toLowerCase());
    if (!keys.size) manual = false;
  });
  window.addEventListener("blur", () => {
    manual = false;
    keys.clear();
    drag = null;
  });
  const axis = (a, b) => Number(keys.has(a) || keys.has(b));
  function step(x, z) {
    if (floor ? !inside(x, z) : !paths.free(x, z)) return false;
    if (floor && !flight && !floorFree(x, z)) return false;
    trail.push({ x, z });
    p.x = x;
    p.z = z;
    return true;
  }
  const trail = [];
  let pipStride = 0;
  function movePip(dt, t = 0) {
    const pos = pip.position;
    const together = paths.surface(p.x, p.z);
    if (!paths.free(pos.x, pos.z)) dt = 0;
    // Prefer a clear spot beside the player. Follow their footsteps around corners.
    let x = p.x,
      z = p.z;
    for (const angle of [
      yaw,
      yaw + Math.PI,
      yaw + Math.PI / 2,
      yaw - Math.PI / 2,
    ]) {
      const a = p.x + 1.12 * Math.cos(angle),
        b = p.z - 1.12 * Math.sin(angle);
      if (
        (together == null || paths.surface(a, b) === together) &&
        paths.clear(p.x, p.z, a, b) &&
        (!dt || paths.clear(pos.x, pos.z, a, b))
      ) {
        x = a;
        z = b;
        break;
      }
    }
    if (!dt || paths.clear(pos.x, pos.z, x, z)) {
      trail.length = 0;
      trail.push({ x: p.x, z: p.z });
    } else {
      const next = trail.findLastIndex((q) =>
        paths.clear(pos.x, pos.z, q.x, q.z),
      );
      if (next < 0) {
        // A new build has cut off the trail.
        return movePip(0);
      }
      trail.splice(0, next);
      ({ x, z } = trail[0]);
    }
    const dx = x - pos.x,
      dz = z - pos.z;
    const distance = Math.hypot(dx, dz);
    if (dt && distance > 0.0001) {
      const travel = Math.min(distance, dt * 9);
      pos.x += (dx * travel) / distance;
      pos.z += (dz * travel) / distance;
      pip.rotation.y = Math.atan2(dx, dz);
      pipStride += travel * 3.6;
      walkPip(Math.sin(pipStride));
    } else {
      pos.set(x, 0, z);
      pip.rotation.y = yaw;
      walkPip(0);
    }
    const surface = paths.surface(pos.x, pos.z);
    const swimming = surface != null;
    pos.y = swimming
      ? surface - 0.39 + 0.027 * Math.sin(t * 0.007)
      : paths.height(pos.x, pos.z);
    if (swimming) walkPip(Math.sin(t * 0.012), true);
    wake(pawRipple, pos, surface, t + 510, 0.68);
  }
  function slidePose(actor, pool, elapsed) {
    const progress = Math.min(1, Math.max(0, (elapsed - 0.68) / 1.27));
    const q = slideAt(pool, progress ** 1.5);
    const lift = Math.min(1, elapsed / 0.68);
    const height = 1.06 + (q.y + 0.06 - 1.06) * lift;
    const seat = actor === hero ? 0.26 * Math.min(1, progress * 8) : 0;
    actor.position.set(
      pool.x + q.x,
      elevation(pool.x, pool.z) + height - seat,
      pool.z + q.z,
    );
    actor.rotation.y = q.angle;
  }
  function animate(t) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.17, (t - previous) / 1000);
    if (
      dt <
      (walking || ride || keys.size || drag || waypoints.length ? 0.016 : 0.06)
    )
      return;
    previous = t;
    if (!floor && !flight && !rest?.exit && !paths.free(p.x, p.z)) {
      const spot = paths.nearest(p.x, p.z);
      p.set(spot.x, paths.height(spot.x, spot.z), spot.z);
      stop();
      movePip(0);
    }
    const x = axis("arrowright", "d") - axis("arrowleft", "a"),
      z = axis("arrowdown", "s") - axis("arrowup", "w");
    let dx = x * Math.cos(yaw) + z * Math.sin(yaw),
      dz = z * Math.cos(yaw) - x * Math.sin(yaw);
    if (flight) dx = dz = 0;
    if (waypoints.length) {
      const dest = waypoints[0];
      dx = dest.x - p.x;
      dz = dest.z - p.z;
    }
    const len = Math.hypot(dx, dz),
      travel = Math.min(len, dt * (paths.surface(p.x, p.z) != null ? 3.5 : 7));
    const startX = p.x,
      startZ = p.z;
    if (len) {
      const parts = Math.ceil(travel / 0.12);
      for (let i = 0; i < parts; i++) {
        const a = (travel * dx) / len / parts,
          b = (travel * dz) / len / parts;
        if (!step(p.x + a, p.z + b) && !waypoints.length) {
          if (!step(p.x + a, p.z)) step(p.x, p.z + b);
        }
      }
    }
    let active = Math.hypot(p.x - startX, p.z - startZ) > 0.0001;
    if (waypoints.length) {
      if (Math.hypot(p.x - waypoints[0].x, p.z - waypoints[0].z) < 0.001) {
        const end = waypoints.shift();
        p.x = end.x;
        p.z = end.z;
      } else if (!active) {
        stop();
        say(tr("Zo lukt het niet. Kies een andere plek op het pad."));
      }
      if (!waypoints.length) pointer.visible = false;
    }
    const climbing = flight && !waypoints.length;
    if (climbing) {
      flight.elapsed += dt;
      const progress = Math.min(1, flight.elapsed / 1.65);
      const next = stairPoint(
        house,
        flight.level,
        flight.dir === 1 ? progress : 1 - progress,
      );
      dx = next.x - p.x;
      dz = next.z - p.z;
      p.copy(next);
      active = true;
      if (progress === 1) {
        floor += flight.dir;
        flight = null;
        onFloorChange();
        showStairs();
      }
    }
    const zone = tr(region(p.x, p.z));
    if ($("zone").textContent !== zone) $("zone").textContent = zone;
    const resting = rest && !waypoints.length;
    const basket = resting && rest.item.kind === "Kattenmand";
    const lying = resting && rest.item.kind === "Bed";
    const riding = ride && !waypoints.length;
    if (riding) {
      const before = ride.elapsed;
      ride.elapsed += dt;
      if (before < 1.95 && ride.elapsed >= 1.95) splash(ride.pool, t, 1);
    }
    const sliding = riding && ride.elapsed < 1.95;
    const sitting =
      (resting && !lying && !basket) || (sliding && ride.elapsed >= 0.68);
    hero.rotation.x = 0;
    if (active) hero.rotation.y = Math.atan2(dx, dz);
    else if (walking || drag) hero.rotation.y = yaw;
    if (climbing || (floor && !resting)) {
      if (!climbing) p.y = stairPoint(house, floor, 0).y;
    } else if (basket) {
      $("stand").hidden = false;
      $("stand").textContent = tr("Pip roepen");
      p.y = floor ? stairPoint(house, floor, 0).y : paths.height(p.x, p.z);
      hero.rotation.y = Math.atan2(rest.x - p.x, rest.z - p.z);
      rest.from ??= pip.position.clone();
      rest.elapsed = (rest.elapsed ?? 0) + dt;
      const f = Math.min(1, rest.elapsed / 0.55);
      pip.position
        .set(
          rest.x - 0.09 * Math.sin(rest.angle),
          elevation(rest.x, rest.z) +
            floor * storeyHeight +
            0.4 +
            0.012 * Math.sin((3 * t) / 1000),
          rest.z - 0.09 * Math.cos(rest.angle),
        )
        .lerp(rest.from, 1 - f);
      pip.position.y += 0.35 * Math.sin(f * Math.PI);
      pip.scale.setScalar(1 - f * 0.25);
      pip.rotation.set(0.23 * f, rest.angle + 0.55, 0, "YXZ");
      pawRipple.visible = false;
    } else if (resting) {
      $("stand").textContent = tr("Opstaan");
      rest.exit ??= p.clone();
      $("stand").hidden = false;
      const y = elevation(rest.x, rest.z) + floor * storeyHeight;
      const offset = lying ? 0.76 : 0.03;
      p.set(
        rest.x + offset * Math.sin(rest.angle),
        y + (lying ? 1.49 : 0.76),
        rest.z + offset * Math.cos(rest.angle),
      );
      hero.rotation.y = rest.angle;
      hero.rotation.x = lying ? -Math.PI / 2 : 0;
    } else if (sliding) {
      slidePose(hero, ride.pool, ride.elapsed);
    } else {
      if (riding) {
        // Swim forward far enough to clear the end of the chute for Pip.
        const { pool } = ride;
        const { angle } = slideAt(pool, 1);
        p.x = T.MathUtils.clamp(
          p.x + dt * 1.35 * Math.sin(angle),
          pool.x + 0.18,
          pool.x + pool.w - 0.18,
        );
        p.z = T.MathUtils.clamp(
          p.z + dt * 1.35 * Math.cos(angle),
          pool.z + 0.18,
          pool.z + pool.d - 0.18,
        );
      }
      p.y = paths.height(p.x, p.z);
    }
    const surface = sliding || resting ? null : paths.surface(p.x, p.z);
    const swimming = surface != null;
    if (swimming) p.y = surface - 0.43 + 0.035 * Math.sin(t * 0.006);
    wake(ripple, p, surface, t, 1);
    stride += climbing ? dt * 15 : travel * 2.7;
    const swing = active ? Math.sin(stride) : 0;
    if (swimming) stroke += dt * (active ? 9 : 4);
    for (const part of hero.children) {
      const { step, foot, arm } = part.userData;
      part.userData.rest ??= part.position.clone();
      part.position.copy(part.userData.rest);
      part.rotation.set(0, 0, 0);
      if (sitting) {
        if (step) {
          part.rotation.x = -Math.PI / 2;
          part.position.set(step * 0.16, 0.38, 0.24);
        } else if (foot) {
          part.position.set(foot * 0.16, sliding ? 0.38 : 0.23, 0.52);
          part.rotation.x = sliding ? -1.25 : 0;
        } else if (arm) {
          part.rotation.x = sliding ? 1.1 : -0.68;
          part.position.z = sliding ? -0.14 : 0.14;
        }
      } else if (lying) {
        if (part.position.y > 0.9) part.position.z += 0.12;
        else part.position.z -= 0.09;
      } else if (swimming) {
        // Keep the head above water and stretch the body back under it.
        if (arm) {
          const angle = stroke + (arm < 0 ? Math.PI : 0);
          part.position.set(
            arm * (0.43 + 0.12 * Math.sin(angle)),
            0.43 + 0.15 * Math.sin(angle),
            0.32 * Math.cos(angle),
          );
          part.rotation.x = angle;
          part.rotation.z = arm * 0.8;
        } else if (step || foot) {
          part.position.y = 0.31 + (step || foot) * 0.08 * Math.sin(stroke * 2);
          part.position.z = foot ? -0.8 : -0.53;
          part.rotation.x = step
            ? 1.38 + step * 0.2 * Math.sin(stroke * 2)
            : 0.2;
        } else if (part.position.y < 0.9) {
          part.position.set(0, 0.41, -0.17);
          part.rotation.x = 1.1;
        } else {
          part.position.y -= 0.36;
          part.position.z += 0.19;
        }
      } else if (step) {
        part.rotation.x = -step * swing * 0.48;
        part.position.z = step * swing * 0.1;
      } else if (foot) {
        part.position.z += foot * swing * 0.2;
        part.position.y += Math.max(0, foot * swing * 0.11);
      } else if (arm) {
        part.rotation.x = arm * swing * 0.58;
        part.position.z = -arm * swing * 0.12;
      }
    }
    hero.rotation.z = swimming
      ? 0.065 * Math.sin(stroke)
      : active
        ? 0.07 * Math.sin(t * 0.014)
        : 0;
    if (riding && ride.elapsed < 0.85) {
      // Pip approaches the ladder while the player climbs.
      const { pool } = ride;
      const start = slideAt(pool, 0);
      ride.pipStart ??= pip.position.clone();
      const f = ride.elapsed / 0.85;
      pip.position
        .set(
          pool.x + start.x,
          elevation(pool.x, pool.z) + 1.06,
          pool.z + start.z,
        )
        .lerp(ride.pipStart, 1 - f);
      pip.rotation.y = Math.atan2(
        pool.x + start.x - ride.pipStart.x,
        pool.z + start.z - ride.pipStart.z,
      );
      walkPip(Math.sin(f * 12));
      pawRipple.visible = false;
    } else if (riding) {
      const elapsed = ride.elapsed - 0.85;
      slidePose(pip, ride.pool, elapsed);
      walkPip(elapsed < 0.68 ? Math.sin(elapsed * 16) : 0);
      pawRipple.visible = false;
      if (elapsed >= 1.95) {
        splash(ride.pool, t, 0.69);
        ride = null;
      }
    } else if (climbing || (floor && !resting)) {
      pip.position.set(p.x - 0.26, p.y + 0.04, p.z + 0.15);
      pip.rotation.y = hero.rotation.y;
      walkPip(swing);
      pawRipple.visible = false;
      trail.length = 0;
    } else if (!resting) movePip(dt, t);
    else walkPip(0);
    if (walking && !active && !ride && !rest)
      localStorage.setItem("thinkle.position", JSON.stringify([p.x, p.z]));
    walking = active || !!ride;
    camera();
    onIdle(active || !!drag || dialog.open, t);
    updateSplash(t);
    renderer.render(scene, cam);
  }
  try {
    const [x, z] = JSON.parse(localStorage.getItem("thinkle.position"));
    if (Number.isFinite(x) && Number.isFinite(z) && walkable(x, z))
      p.set(x, paths.height(x, z), z);
  } catch {}
  movePip(0);
  camera();
  requestAnimationFrame(animate);
  return {
    camera,
    stop,
    climb,
    walkFloor,
    takeStairs,
    inTransit: () => !!flight,
    upstairs: () => floor > 0,
    floorPoint,
    location: () => ({ floor, houseId: house.id }),
    level: (item) => (house?.id === item.id ? floor : 0),
    checkHouse(items) {
      if (house) house = items.find((h) => h.id === house.id) ?? house;
      furnishings = floor
        ? items.filter((i) => i.houseId === house.id && i.floor === floor)
        : [];
      if (
        house &&
        (!items.includes(house) ||
          floor >= (house.floors || 1) ||
          (floor && !inside(p.x, p.z)))
      ) {
        leaveHouse();
        stop();
      }
      if (floor && !flight && !rest && !floorFree(p.x, p.z))
        p.copy(stairPoint(house, floor - 1, 1));
    },
    dragged: () => moved,
    setZoom: (n) => {
      zoom = n;
      camera();
    },
    go,
    useFurniture,
    swim: (pool) => visitPool(pool, false),
    slide: (pool) => visitPool(pool, true),
  };
}
