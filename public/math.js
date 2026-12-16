export const area = (o) => o.w * o.d;
export const edge = (o) => 2 * (o.w + o.d);
export const gaps = (o) => Math.max(0, area(o) - o.n);
export function fits(o, items) {
  return (
    o.x >= 0 &&
    o.z >= 0 &&
    o.x + o.w <= 20 &&
    o.z + o.d <= 16 &&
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
