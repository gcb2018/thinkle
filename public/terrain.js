export const places = {
  Thuis: [9, 11],
  Bos: [-44, 22],
  Meer: [-26, -19],
  Bergpad: [52, 1],
  Sneeuwtop: [52, -34],
  Strand: [5, 94],
  Zee: [5, 105],
};
export const bounds = { left: -120, right: 140, top: -96, bottom: 112 };
export function coast(x, z) {
  const a = Math.atan2(z - 8, x - 10);
  return (
    (1 - Math.hypot((x - 10) / 116, (z - 8) / 91)) * 96 +
    3 * Math.sin(5 * a) +
    2 * Math.cos(9 * a) +
    1.4 * Math.sin(13 * a)
  );
}
export function mountain(x, z) {
  const r = Math.hypot(x - 52, z + 34);
  const t = Math.max(0, Math.min(1, (35 - r) / 23));
  const angle = Math.atan2(x - 52, z + 34);
  const path = Math.abs(angle - 0.46 * Math.sin(t * Math.PI)) * r < 2.6;
  const height =
    18 * t +
    (path
      ? 0
      : Math.sin(Math.PI * t) *
        (0.95 * Math.cos(angle * 8) + 0.57 * Math.cos(angle * 17)));
  return { r, path, height };
}
export const lake = (x, z) =>
  Math.hypot((x + 26) / 16, (z + 19) / 12) +
  0.045 * Math.sin(x * 0.45 + z * 0.26);
export function elevation(x, z) {
  const dist = coast(x, z);
  if (dist < 8) return Math.max(-2, (dist - 8) * 0.21);
  const m = mountain(x, z);
  if (m.r < 35) return m.height;
  return Math.max(-1.6, Math.min(0, (lake(x, z) - 1.12) * 6));
}
export function walkable(x, z) {
  // Keep the outside grid row free of routes so neighbours cannot wrap around.
  if (
    x < bounds.left + 1 ||
    x > bounds.right - 2 ||
    z < bounds.top + 1 ||
    z > bounds.bottom - 2
  )
    return false;
  const m = mountain(x, z);
  return m.r >= 35 || m.r <= 12 || m.path;
}
export function ground(o) {
  const y = elevation(o.x, o.z);
  if (y !== 0 && y !== 18) return false;
  for (let x = o.x; x <= o.x + o.w; x++)
    for (let z = o.z; z <= o.z + o.d; z++) {
      if (Math.abs(elevation(x, z) - y) > 0.001) return false;
    }
  return true;
}
export function region(x, z) {
  const m = mountain(x, z);
  if (m.r <= 12) return "Sneeuwtop";
  if (m.r < 35 || (Math.abs(x - 52) < 1.3 && z >= 1 && z < 18))
    return "Bergpad";
  if (lake(x, z) < 1.17) return "Meer";
  if (coast(x, z) < 0) return "Zee";
  if (coast(x, z) < 9) return "Strand";
  if (x < -15) return "Bos";
  return "Weide";
}
// Integer grid, no diagonal jumps across cliffs. The same test guards keyboard travel.
export function route(from, to, map) {
  const { left, right, top, bottom } = bounds,
    w = right - left;
  const key = (x, z) => (z - top) * w + x - left;
  const xOf = (i) => (i % w) + left,
    zOf = (i) => Math.floor(i / w) + top;
  const origin = key(Math.round(from.x), Math.round(from.z)),
    goal = key(Math.round(to.x), Math.round(to.z));
  const free = map?.free ?? walkable;
  if (!free(to.x, to.z) || !free(Math.round(to.x), Math.round(to.z))) return [];
  const prev = new Int32Array(w * (bottom - top)).fill(-1);
  prev[origin] = origin;
  const todo = [origin];
  for (let j = 0; j < todo.length; j++) {
    const i = todo[j];
    if (i === goal) {
      const steps = [];
      for (let k = i; k !== origin; k = prev[k])
        steps.push({ x: xOf(k), z: zOf(k) });
      return steps.reverse();
    }
    for (const delta of [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1]) {
      const k = i + delta;
      if (prev[k] !== -1) continue;
      const x = xOf(k),
        z = zOf(k);
      const a = i === origin ? from.x : xOf(i),
        b = i === origin ? from.z : zOf(i);
      if (
        !free(x, z) ||
        !free((x + a) / 2, (z + b) / 2) ||
        (map && i === origin && !map.clear(a, b, x, z))
      )
        continue;
      todo.push(k);
      prev[k] = i;
    }
  }
  return [];
}

// Keep the walking surface and the rendered floor in sync.
export const tileTop = 0.26;
export const poolLevel = 0.85;
// Saves use the world footprint. Meshes, doors and tile indices use local axes.
export function localSize(o) {
  return o.rot % 2 ? { w: o.d, d: o.w } : { w: o.w, d: o.d };
}
export function localPoint(o, x, z) {
  const a = x - o.x,
    b = z - o.z;
  switch (o.rot) {
    case 1:
      return { x: b, z: o.w - a };
    case 2:
      return { x: o.w - a, z: o.d - b };
    case 3:
      return { x: o.d - b, z: a };
    default:
      return { x: a, z: b };
  }
}
export const storeyHeight = 2.85;
export function stairRun(d) {
  return Math.min(3, d - 1);
}
// Switchback stairs share a landing but occupy separate lanes.
export function stairLane(w, level) {
  return Math.max(0.5, w - 0.55 - level);
}
export function stairPoint(house, level, f) {
  const { w, d } = localSize(house);
  const x = stairLane(w, level),
    z = 0.5 + stairRun(d) * (level % 2 ? f : 1 - f);
  const angle = ((house.rot || 0) * Math.PI) / 2;
  return {
    x:
      house.x +
      house.w / 2 +
      (x - w / 2) * Math.cos(angle) -
      (z - d / 2) * Math.sin(angle),
    z:
      house.z +
      house.d / 2 +
      (x - w / 2) * Math.sin(angle) +
      (z - d / 2) * Math.cos(angle),
    y: elevation(house.x, house.z) + tileTop + (level + f) * storeyHeight,
  };
}
export function slideAt(pool, t) {
  const { w, d } = localSize(pool);
  const { x, y, z } = slidePoint(w, d, t);
  const angle = (w >= d ? Math.PI / 2 : 0) - ((pool.rot || 0) * Math.PI) / 2;
  switch (pool.rot) {
    case 1:
      return { x: pool.w - z, z: x, y, angle };
    case 2:
      return { x: pool.w - x, z: pool.d - z, y, angle };
    case 3:
      return { x: z, z: pool.d - x, y, angle };
    default:
      return { x, y, z, angle };
  }
}
export function slidePoint(w, d, t) {
  const reach = Math.min(2.4, Math.max(w, d) * 0.68);
  const along = t * reach,
    across = Math.min(w, d) === 1 ? 0.5 : 1;
  return {
    x: w >= d ? along : across,
    z: w >= d ? across : along,
    y:
      poolLevel +
      0.12 +
      Math.min(1.25, reach * 0.65) * (1 - t * t * (3 - 2 * t)),
  };
}
export const cellKey = (x, z) => Math.floor(x) * 1024 + Math.floor(z);
// Align the doorway with a routing grid point even for odd depths.
export function doorway(depth) {
  const center = depth === 1 ? 0.5 : Math.floor(depth / 2);
  return {
    start: Math.max(0, center - 0.8),
    end: Math.min(depth, center + 0.8),
  };
}
export function walkingMap(trees = new Set()) {
  const cells = new Map();
  const key = cellKey;
  function rebuild(items) {
    cells.clear();
    for (const o of items) {
      if (o.floor) continue;
      for (let x = o.x - 1; x <= o.x + o.w; x++)
        for (let z = o.z - 1; z <= o.z + o.d; z++) {
          const k = key(x, z);
          if (!cells.has(k)) cells.set(k, []);
          cells.get(k).push(o);
        }
    }
  }
  function free(x, z) {
    if (!walkable(x, z)) return false;
    if (
      trees.has(key(x, z)) &&
      Math.hypot(x - Math.floor(x) - 0.5, z - Math.floor(z) - 0.5) < 0.49
    )
      return false;
    const nearby = cells.get(key(x, z));
    if (!nearby) return true;
    for (const o of nearby) {
      if (o.kind === "Pad" || o.kind === "Zwembad") continue;
      const a = x - o.x,
        b = z - o.z;
      if (o.kind === "Huis") {
        const { x: a, z: b } = localPoint(o, x, z);
        const { w, d } = localSize(o);
        if (Math.hypot(Math.max(-a, 0, a - w), b) < 0.39) return false;
        const { start, end } = doorway(d);
        if (
          Math.abs(a) < 0.39 &&
          b >= -0.39 &&
          b <= d + 0.39 &&
          (o.doorClosed || b < start + 0.39 || b > end - 0.39)
        )
          return false;
        continue;
      }
      if (o.kind === "Boom" || o.kind === "Lamp") {
        if (Math.hypot(a - 0.5, b - 0.5) < 0.49) return false;
        continue;
      }
      if (o.kind === "Tuin" && !o.fence) continue;
      if (Math.hypot(Math.max(-a, 0, a - o.w), Math.max(-b, 0, b - o.d)) < 0.39)
        return false;
    }
    return true;
  }
  function poolAt(x, z) {
    return cells
      .get(key(x, z))
      ?.find(
        (o) =>
          o.kind === "Zwembad" &&
          x > o.x + 0.04 &&
          z > o.z + 0.04 &&
          x < o.x + o.w - 0.04 &&
          z < o.z + o.d - 0.04,
      );
  }
  function surface(x, z) {
    if (poolAt(x, z)) return elevation(x, z) + poolLevel;
    if (lake(x, z) < 1) return -0.68;
    if (coast(x, z) < 0) return -1.6;
    return null;
  }
  function height(x, z) {
    const y = elevation(x, z);
    for (const o of cells.get(key(x, z)) || []) {
      if (o.kind === "Zwembad") {
        const edge = Math.min(x - o.x, z - o.z, o.x + o.w - x, o.z + o.d - z);
        if (edge >= -0.24 && edge <= 0.04) return y + 1.06;
      }
      if (
        x >= o.x &&
        x <= o.x + o.w &&
        z >= o.z &&
        z <= o.z + o.d &&
        ["Huis", "Pad", "Zwembad", "Tuin"].includes(o.kind)
      )
        return y + tileTop;
    }
    return y;
  }
  function clear(x, z, u, v) {
    const n = Math.max(1, Math.ceil(Math.hypot(u - x, v - z) / 0.12));
    for (let i = 1; i <= n; i++)
      if (!free(x + ((u - x) * i) / n, z + ((v - z) * i) / n)) return false;
    return true;
  }
  function nearest(x, z) {
    if (free(x, z)) return { x, z };
    for (let r = 0.5; r < 300; r += 0.5)
      for (let i = -r; i <= r; i += 0.5)
        for (const [a, b] of [
          [i, r],
          [i, -r],
          [r, i],
          [-r, i],
        ])
          if (free(x + a, z + b)) return { x: x + a, z: z + b };
    return { x, z };
  }
  return { rebuild, free, height, clear, nearest, poolAt, surface };
}
