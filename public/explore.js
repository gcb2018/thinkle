import * as T from "./three.module.js";
import {
  places,
  bounds,
  elevation,
  region,
  walkable,
  route,
  lake,
} from "./terrain.js";
const $ = (id) => document.getElementById(id);
export function explore({
  hero,
  pip,
  scene,
  cam,
  renderer,
  island,
  say,
  follow,
  onWalk,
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
  scene.add(ripple);
  let stride = 0;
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
  function stop() {
    waypoints = [];
    pointer.visible = false;
  }
  function go(x, z) {
    const path = route(p, { x, z });
    if (!path.length) {
      if (Math.hypot(p.x - x, p.z - z) > 1)
        say(
          "Daar is het te steil of te diep. Kies het gouden bergpad of een plek op het eiland.",
        );
      return false;
    }
    onWalk();
    waypoints = path;
    const end = path.at(-1);
    pointer.position.set(end.x, elevation(end.x, end.z) + 0.16, end.z);
    pointer.visible = true;
    return true;
  }
  const map = $("atlas");
  function paintMap() {
    const ctx = map.getContext("2d");
    ctx.drawImage(island.map, 0, 0, map.width, map.height);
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
      const args = [name, (x - bounds.left) * 2 + 8, (z - bounds.top) * 2 - 4];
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
    button.textContent = name;
    button.onclick = () => {
      dialog.close();
      go(x, z);
    };
    $("landmarks").append(button);
  }
  $("view").onclick = () => {
    top = !top;
    $("view").textContent = top ? "◇ Verkennen" : "⌗ Bovenaanzicht";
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
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    moved = false;
  };
  canvas.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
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
    const k = e.key.toLowerCase();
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
    if (!manual) {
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
    if (!walkable(x, z)) return false;
    p.x = x;
    p.z = z;
    return true;
  }
  function animate(t) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.17, (t - previous) / 1000);
    if (dt < (walking || keys.size || drag || waypoints.length ? 0.016 : 0.06))
      return;
    previous = t;
    const x = axis("arrowright", "d") - axis("arrowleft", "a"),
      z = axis("arrowdown", "s") - axis("arrowup", "w");
    let dx = x * Math.cos(yaw) + z * Math.sin(yaw),
      dz = z * Math.cos(yaw) - x * Math.sin(yaw);
    if (waypoints.length) {
      const dest = waypoints[0];
      dx = dest.x - p.x;
      dz = dest.z - p.z;
    }
    const len = Math.hypot(dx, dz),
      travel = Math.min(len, dt * (lake(p.x, p.z) < 1 ? 3.5 : 7));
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
    const active = Math.hypot(p.x - startX, p.z - startZ) > 0.0001;
    if (waypoints.length) {
      if (Math.hypot(p.x - waypoints[0].x, p.z - waypoints[0].z) < 0.001) {
        const end = waypoints.shift();
        p.x = end.x;
        p.z = end.z;
      } else if (!active) {
        stop();
        say("Zo lukt het niet. Kies een andere plek op het pad.");
      }
      if (!waypoints.length) pointer.visible = false;
    }
    const zone = region(p.x, p.z);
    if ($("zone").textContent !== zone) $("zone").textContent = zone;
    const water = lake(p.x, p.z) < 1;
    p.y =
      elevation(p.x, p.z) + (active ? 0.09 * Math.abs(Math.sin(t * 0.014)) : 0);
    if (active) hero.rotation.y = Math.atan2(dx, dz);
    else if (walking || drag) hero.rotation.y = yaw;
    ripple.visible = water;
    if (water) {
      ripple.position.set(p.x, -0.62, p.z);
      ripple.scale.setScalar(1 + ((t % 1600) / 1600) * 0.8);
      ripple.material.opacity = 1 - (t % 1600) / 1600;
    }
    stride += travel * 2.7;
    const swing = active ? Math.sin(stride) : 0;
    for (const part of hero.children) {
      const { step, foot, arm } = part.userData;
      if (step) {
        part.rotation.x = -step * swing * 0.48;
        part.position.z = step * swing * 0.1;
      }
      if (foot) {
        part.position.z = 0.07 + foot * swing * 0.2;
        part.position.y = 0.1 + Math.max(0, foot * swing * 0.11);
      }
      if (arm) {
        part.rotation.x = arm * swing * 0.58;
        part.position.z = -arm * swing * 0.12;
      }
    }
    hero.rotation.z = active ? 0.07 * Math.sin(t * 0.014) : 0;
    pip.rotation.y = yaw;
    pip.position.set(
      p.x + 1.12 * Math.cos(yaw),
      p.y + 1.48 + 0.12 * Math.sin(t / 410) + (water ? 0.65 : 0),
      p.z - 1.12 * Math.sin(yaw),
    );
    if (walking && !active)
      localStorage.setItem("thinkle.position", JSON.stringify([p.x, p.z]));
    walking = active;
    camera();
    onIdle(active || !!drag || dialog.open, t);
    renderer.render(scene, cam);
  }
  try {
    const [x, z] = JSON.parse(localStorage.getItem("thinkle.position"));
    if (Number.isFinite(x) && Number.isFinite(z) && walkable(x, z))
      p.set(x, elevation(x, z), z);
  } catch {}
  camera();
  requestAnimationFrame(animate);
  return {
    camera,
    stop,
    dragged: () => moved,
    setZoom: (n) => {
      zoom = n;
      camera();
    },
    go,
  };
}
