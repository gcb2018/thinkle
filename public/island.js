import * as T from "./three.module.js";
import { coast, lake, mountain, elevation, bounds } from "./terrain.js";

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
        decorations.push({ rows, mesh });
      }
    }
  const sea = new T.Mesh(
    new T.PlaneGeometry(900, 900),
    new T.MeshBasicMaterial({ color: "#329cbb" }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -1.63;
  base.add(sea);
  let previous = "";
  function clearPlots(plots) {
    const sig = plots.map((o) => [o.x, o.z, o.w, o.d].join()).join(";");
    if (sig === previous) return;
    previous = sig;
    for (const { mesh, rows } of decorations) {
      rows.forEach(({ x, y, z, w, h, d, anchorX: a, anchorZ: b }, i) => {
        const covered = plots.some(
          (o) =>
            a >= o.x - 0.5 &&
            a <= o.x + o.w + 0.5 &&
            b >= o.z - 0.5 &&
            b <= o.z + o.d + 0.5,
        );
        mesh.setMatrixAt(
          i,
          covered
            ? matrix.makeScale(0, 0, 0)
            : matrix.makeScale(w, h, d).setPosition(x, y, z),
        );
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  return { tiles, clearPlots, map };
}
