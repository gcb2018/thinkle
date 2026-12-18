import { tr } from "./language.js";
import { extras, treats } from "./catalog.js";
import {
  ground,
  cellKey,
  doorway,
  stairRun,
  localSize,
  localPoint,
} from "./terrain.js";
export const area = (o) => o.w * o.d;
export const edge = (o) => 2 * (o.w + o.d);
export const gaps = (o) => Math.max(0, area(o) - o.n);
export function fits(o, items) {
  return (
    ground(o) &&
    !items.some((b) => {
      if (o.id === b.id || o.small || b.small) return false;
      const m = [o.kind, b.kind].includes("Zwembad") ? 1 : 0;
      return (
        o.x < b.x + b.w + m &&
        b.x < o.x + o.w + m &&
        o.z < b.z + b.d + m &&
        b.z < o.z + o.d + m
      );
    })
  );
}

// Apply to new placements, so older islands can still be opened and saved.
export function crossesHouse(o, items) {
  return items.some((other) => {
    if (o.id === other.id || other.floor) return false;
    const [house, part] = o.kind === "Huis" ? [o, other] : [other, o];
    if (house.kind !== "Huis" || !part.small || part.kind === "Pad")
      return false;
    const x = part.x - house.x,
      z = part.z - house.z;
    const overlaps =
      x < house.w && z < house.d && x + part.w > 0 && z + part.d > 0;
    return (
      overlaps &&
      (x < 0 || z < 0 || x + part.w > house.w || z + part.d > house.d)
    );
  });
}

export const food = {
  Pizza: { icon: "🍕", unit: "pizzapunten" },
  Koekjes: { icon: "🍪", unit: "koekjes" },
  Cupcakes: { icon: "🧁", unit: "cupcakes" },
  Donuts: { icon: "🍩", unit: "donuts" },
  ...treats,
};
export const partsCount = (o) => (food[o.kind] ? 10 : area(o));

// Keep each upstairs item attached to its house when the house moves or turns.
export function carryItem(item, before, after) {
  let x = item.x - before.x,
    z = item.z - before.z;
  let d = before.d,
    w = before.w;
  let next = { ...item };
  const turns = ((after.rot || 0) - (before.rot || 0) + 4) % 4;
  for (let i = 0; i < turns; i++) {
    [x, z] = [d - z - next.d, x];
    [w, d] = [d, w];
    next = turnItem(next);
  }
  return { ...next, x: after.x + x, z: after.z + z };
}

export function upstairsProblem(o, house, items) {
  if (!o.small) return tr("Bouw een huis, tuin of zwembad op de grond.");
  if (!house || house.kind !== "Huis" || !(house.floors > o.floor))
    return tr("Maak eerst de verdieping leeg.");
  if (
    o.x < house.x ||
    o.z < house.z ||
    o.x + o.w > house.x + house.w ||
    o.z + o.d > house.z + house.d
  )
    return tr("Blijf binnen de muren van deze verdieping.");
  const { w, d } = localSize(house);
  const a = localPoint(house, o.x, o.z),
    b = localPoint(house, o.x + o.w, o.z + o.d);
  for (
    let lane = o.floor - 1;
    lane <= o.floor && lane < house.floors - 1;
    lane++
  ) {
    const edge = w - lane;
    if (
      Math.max(a.x, b.x) > edge - 1 &&
      Math.min(a.x, b.x) < edge &&
      Math.min(a.z, b.z) < stairRun(d) + 1
    )
      return tr("Laat de trap en de overloop vrij.");
  }
  if (
    items.some(
      (b) =>
        b.id !== o.id &&
        b.houseId === o.houseId &&
        b.floor === o.floor &&
        o.x < b.x + b.w &&
        o.x + o.w > b.x &&
        o.z < b.z + b.d &&
        o.z + o.d > b.z,
    )
  )
    return tr("Hier staat al iets op deze verdieping.");
  return "";
}

export function placementProblem(o, items, trees) {
  if (o.floor)
    return upstairsProblem(
      o,
      items.find((h) => h.id === o.houseId),
      items,
    );
  if (!ground(o)) return tr("Kies vlak gras of de vlakke sneeuw op de top.");
  for (let x = o.x; x < o.x + o.w; x++)
    for (let z = o.z; z < o.z + o.d; z++)
      if (trees.has(cellKey(x, z)))
        return tr("Hier staat een boom. Kies een vrije plek.");
  if (crossesHouse(o, items))
    return tr("Zet elk voorwerp helemaal binnen of buiten het huis.");
  if (o.kind === "Huis" && o.floors > 1 && (o.w < 2 || o.d < 2))
    return tr("Maak het huis minstens 2 bij 2 voor de trap.");
  const before = items.find((b) => b.id === o.id);
  const resizingHouse =
    o.kind === "Huis" &&
    before &&
    before.x === o.x &&
    before.z === o.z &&
    (before.w !== o.w || before.d !== o.d);
  for (const b of items) {
    if (o.id === b.id) continue;
    if (b.floor) {
      if (o.kind === "Huis" && before && b.houseId === o.id) {
        const issue = upstairsProblem(carryItem(b, before, o), o, []);
        if (issue) return tr("Verplaats eerst de spullen boven. ") + issue;
      }
      continue;
    }
    if (resizingHouse && b.small) {
      const inside = (house) =>
        b.x >= house.x &&
        b.z >= house.z &&
        b.x + b.w <= house.x + house.w &&
        b.z + b.d <= house.z + house.d;
      if (inside(before) !== inside(o))
        return tr("Verplaats eerst het voorwerp dat in de weg staat.");
    }
    const space = o.kind === "Zwembad" || b.kind === "Zwembad" ? 1 : 0;
    if (
      o.x >= b.x + b.w + space ||
      b.x >= o.x + o.w + space ||
      o.z >= b.z + b.d + space ||
      b.z >= o.z + o.d + space
    )
      continue;
    if (space) return tr("Laat rond het zwembad één meter vrij.");
    const [house, part] = o.kind === "Huis" ? [o, b] : [b, o];
    if (
      house.kind === "Huis" &&
      part.small &&
      !extras[part.kind]?.outside &&
      !["Boom", "Pad"].includes(part.kind)
    ) {
      const { start, end } = doorway(localSize(house).d);
      const a = localPoint(house, part.x, part.z);
      const b = localPoint(house, part.x + part.w, part.z + part.d);
      const { w, d } = localSize(house);
      if (
        house.floors > 1 &&
        Math.max(a.x, b.x) > w - 1 &&
        Math.min(a.z, b.z) < stairRun(d) + 1
      )
        return tr("Laat de trap vrij.");
      if (
        Math.min(a.x, b.x) === 0 &&
        Math.min(a.z, b.z) < end &&
        Math.max(a.z, b.z) > start
      )
        return tr("Laat de deur vrij.");
      continue;
    }
    return tr("Hier staat al iets. Kies een vrije plek.");
  }
  return "";
}

// Always derive the preview from the saved layout, so shrinking then expanding
// in a single edit restores any temporarily cropped design.
export function turnItem(o) {
  return { ...o, w: o.d, d: o.w, rot: ((o.rot || 0) + 1) % 4 };
}
export function resizePlot(original, w, d, rot = original.rot) {
  const size = {
    w: Math.max(1, Math.min(rot % 2 ? 14 : 16, w)),
    d: Math.max(1, Math.min(rot % 2 ? 16 : 14, d)),
  };
  const n =
    original.kind === "Tuin" ? area(size) : Math.min(original.n, area(size));
  const result = { ...size, n };
  if (original.parts) {
    const from = localSize(original),
      to = localSize({ ...size, rot });
    result.parts = original.parts
      .filter((i) => i % from.w < to.w && Math.floor(i / from.w) < to.d)
      .map((i) => Math.floor(i / from.w) * to.w + (i % from.w));
  }
  return result;
}
