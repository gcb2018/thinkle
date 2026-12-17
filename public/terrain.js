export const places = {
  Thuis: [9, 11],
  Bos: [-44, 22],
  Meer: [-26, -19],
  Bergpad: [52, 1],
  Sneeuwtop: [52, -34],
  Strand: [5, 94],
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
  if (coast(x, z) < 0.4) return false;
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
  if (coast(x, z) < 9) return "Strand";
  if (x < -15) return "Bos";
  return "Weide";
}
// Integer grid, no diagonal jumps across cliffs. The same test guards keyboard travel.
export function route(from, to) {
  const { left, right, top, bottom } = bounds,
    w = right - left;
  const key = (x, z) => (z - top) * w + x - left;
  const xOf = (i) => (i % w) + left,
    zOf = (i) => Math.floor(i / w) + top;
  const origin = key(Math.round(from.x), Math.round(from.z)),
    goal = key(Math.round(to.x), Math.round(to.z));
  if (!walkable(to.x, to.z) || !walkable(Math.round(to.x), Math.round(to.z)))
    return [];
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
      if (!walkable(x, z) || !walkable((x + xOf(i)) / 2, (z + zOf(i)) / 2))
        continue;
      todo.push(k);
      prev[k] = i;
    }
  }
  return [];
}
