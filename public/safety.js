import { fits, area } from "./math.js";
export const kinds = [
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
];
export const swatches = [
  "#39ced3",
  "#528de5",
  "#ff85ac",
  "#ad87eb",
  "#ffce55",
  "#69bf79",
  "#edd3ad",
];
export const integer = (n, min, max) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
export function validItem(o) {
  if (
    !o ||
    !kinds.includes(o.kind) ||
    !integer(o.id, 1, Number.MAX_SAFE_INTEGER) ||
    !integer(o.w, 1, 16) ||
    !integer(o.d, 1, 14) ||
    !integer(o.x, -120, 139) ||
    !integer(o.z, -96, 111) ||
    !integer(o.n, 0, area(o))
  )
    return false;
  if (o.small !== kinds.indexOf(o.kind) > 2 || !swatches.includes(o.color))
    return false;
  if (o.small && (o.w > 3 || o.d > 3)) return false;
  if (
    Object.keys(o).some(
      (k) =>
        ![
          "id",
          "kind",
          "w",
          "d",
          "x",
          "z",
          "small",
          "n",
          "color",
          "floors",
          "rot",
          "design",
          "pattern",
          "parts",
          "fence",
          "roof",
        ].includes(k),
    )
  )
    return false;
  if (o.roof != null && (o.kind !== "Huis" || typeof o.roof !== "boolean"))
    return false;
  if (o.fence != null && (o.kind !== "Tuin" || typeof o.fence !== "boolean"))
    return false;
  if (o.floors != null && (!integer(o.floors, 1, 3) || o.kind !== "Huis"))
    return false;
  if (
    o.pattern != null &&
    !["stippen", "strepen", "sterren", "ruit", "effen", "bloem"].includes(
      o.pattern,
    )
  )
    return false;
  if (o.design != null && !integer(o.design, 1, 65535)) return false;
  if (
    o.parts != null &&
    (!Array.isArray(o.parts) ||
      o.parts.length > 224 ||
      !o.parts.every((i) =>
        integer(i, 0, (o.kind === "Pizza" ? 10 : area(o)) - 1),
      ) ||
      new Set(o.parts).size !== o.parts.length)
  )
    return false;
  if (
    o.parts &&
    o.kind !== "Pizza" &&
    o.kind !== "Tuin" &&
    o.kind !== "Huis" &&
    o.kind !== "Zwembad"
  )
    return false;
  if (o.rot != null && !integer(o.rot, 0, 3)) return false;
  return true;
}
export function validWorld(s) {
  return (
    s &&
    Object.keys(s).every((k) =>
      ["version", "rev", "items", "look"].includes(k),
    ) &&
    (s.version === undefined || s.version === 1) &&
    Array.isArray(s.items) &&
    s.items.length <= 160 &&
    new Set(s.items.map((o) => o?.id)).size === s.items.length &&
    s.items.every((o) => validItem(o) && fits(o, s.items)) &&
    (!s.look ||
      ["hair", "shirt", "style", "skin", "hat"].every((k) =>
        integer(s.look[k], 0, 5),
      ))
  );
}
