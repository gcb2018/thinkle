export function decorate(o, block, ball) {
  const { w, d, kind, color, parts = [] } = o;
  const sphere = (x, y, z, r, c) => block(x, y, z, r, r, r, c, ball);
  if (kind === "Pizza") {
    block(1, 0.79, 1, 1.96, 0.21, 1.96, "#bc764b");
    for (const x of [0.25, 1.75])
      for (const z of [0.25, 1.75])
        block(x, 0.56, z, 0.14, 0.56, 0.14, "#754a36");
    block(1, 0.94, 1, 1.88, 0.18, 1.88, "#faad37", ball);
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI * 0.2;
      sphere(
        1 + Math.sin(a) * 0.61,
        1.03,
        1 + Math.cos(a) * 0.61,
        0.3,
        parts.includes(j) ? "#ffef9a" : "#d84435",
      );
    }
    return true;
  }
  if (kind === "Lamp") {
    block(0.5, 1.3, 0.5, 0.13, 1.85, 0.13, "#34445c");
    sphere(0.5, 2.24, 0.5, 0.78, color);
    sphere(0.5, 2.56, 0.5, 0.21, "#ffd44a");
    return true;
  }
  if (kind === "Bed" || kind === "Tafel" || kind === "Bank") {
    block(w / 2, 0.84, d / 2, w - 0.05, 0.36, d - 0.04, color);
    const a = o.rot || 0;
    if (kind === "Bank") {
      block(
        w / 2 + (a === 1 ? 0.37 : a === 3 ? -0.37 : 0),
        1.2,
        d / 2 + (a === 0 ? -0.37 : a === 2 ? 0.37 : 0),
        a % 2 ? 0.24 : w,
        0.76,
        a % 2 ? d : 0.24,
        color,
      );
      for (let j of [0.12, 1.88])
        block(
          a % 2 ? 0.5 : j,
          1,
          a % 2 ? j : 0.5,
          a % 2 ? 0.94 : 0.23,
          0.56,
          a % 2 ? 0.23 : 0.94,
          color,
        );
    }
    if (kind === "Bed")
      block(
        w / 2 + (a === 1 ? 0.61 : a === 3 ? -0.61 : 0),
        1.1,
        d / 2 + (a === 0 ? -0.61 : a === 2 ? 0.61 : 0),
        a % 2 ? 0.57 : 0.86,
        0.24,
        a % 2 ? 0.86 : 0.57,
        "#fffada",
      );
    if (kind === "Tafel")
      block(w / 2, 1.19, d / 2, 0.33, 0.32, 0.33, "#f9d998");
    if (o.design)
      for (let i = 0; i < 5; i++)
        sphere(
          0.2 + ((i + 0.5) * (w - 0.4)) / 5,
          1.04,
          d / 2,
          0.13,
          o.design & (1 << i) ? "#ffed8e" : "#ffe5f2",
        );
    return true;
  }
  if (kind === "Huis") {
    for (let f = 1; f < (o.floors || 1); f++) {
      const y = f * 1.52;
      block(w / 2, y + 0.05, d / 2, w, 0.13, d, "#faefd6");
      block(w / 2, y + 0.82, 0, w, 1.45, 0.14, color);
      block(0, y + 0.82, d / 2, 0.14, 1.45, d, color);
      for (let j = 1; j < w; j += 2)
        block(j, y + 1, 0.08, 0.92, 0.78, 0.08, "#78bfde");
    }
  }
  return false;
}
export function design(o, i, x, z, block, ball) {
  const marked = o.parts?.includes(i);
  if (o.kind === "Tuin" && marked) {
    block(x, 0.55, z, 0.09, 0.79, 0.09, "#30784a");
    for (let j = 0; j < 5; j++)
      block(
        x + 0.19 * Math.sin(j * 1.257),
        1,
        z + 0.19 * Math.cos(j * 1.257),
        0.32,
        0.19,
        0.32,
        i % 2 ? "#ff7395" : "#fff7dd",
        ball,
      );
    block(x, 1.09, z, 0.21, 0.17, 0.21, "#ffc822", ball);
  } else if (marked || o.pattern === "sterren") {
    for (let a of [0, Math.PI / 2])
      block(x, 0.31, z, 0.14, 0.05, 0.68, "#ffe267").rotation.y = a;
    block(x, 0.32, z, 0.32, 0.09, 0.32, "#fff8a4").rotation.y = 0.785;
  } else if (o.pattern === "stippen")
    block(x, 0.31, z, 0.45, 0.05, 0.45, "#fff6de", ball);
  else if (o.pattern === "strepen")
    block(x, 0.31, z, 0.25, 0.05, 0.94, "#faf1f4");
  else if (o.pattern === "ruit" && (Math.floor(x) + Math.floor(z)) % 2)
    block(x, 0.31, z, 0.63, 0.05, 0.63, "#fff1c8").rotation.y = 0.785;
}
export function wardrobe(hero, shape, ball, look) {
  const colors = [
    "#603b3e",
    "#f3bf58",
    "#bd6942",
    "#323247",
    "#a870d5",
    "#eb758e",
  ];
  const shirts = [
    "#ee5975",
    "#57bfa9",
    "#ffaa69",
    "#617bcf",
    "#e99bdb",
    "#ffd955",
  ];
  const skin = [
    "#ffc397",
    "#a75f44",
    "#6a3728",
    "#ffd5bf",
    "#da9666",
    "#e4aa80",
  ];
  hero.clear();
  for (const a of [-1, 1]) {
    shape(hero, a * 0.16, 0.23, 0, 0.24, 0.44, 0.27, "#33466b").userData.step =
      a;
    shape(hero, a * 0.16, 0.1, 0.07, 0.29, 0.19, 0.4, "#fff").userData.foot = a;
    shape(
      hero,
      a * 0.36,
      0.68,
      0,
      0.2,
      0.4,
      0.3,
      skin[look.skin],
      ball,
    ).userData.arm = a;
    if (look.style % 3 !== 1)
      shape(
        hero,
        a * 0.42,
        look.style % 3 ? 1.13 : 1.4,
        -0.14,
        0.42,
        look.style % 3 ? 0.9 : 0.45,
        0.46,
        colors[look.hair],
        ball,
      );
    shape(hero, a * 0.15, 1.18, 0.37, 0.075, 0.113, 0.07, "#322b39", ball);
  }
  shape(hero, 0, 0.65, 0, 0.73, 0.77, 0.62, shirts[look.shirt], ball);
  shape(hero, 0, 1.21, 0, 0.85, 0.82, 0.8, skin[look.skin], ball);
  shape(hero, 0, 1.43, -0.09, 0.94, 0.65, 0.88, colors[look.hair], ball);
  if (look.hat) {
    shape(hero, 0, 1.72, 0, 1, 0.21, 1, shirts[look.hat], ball);
    shape(hero, 0, 1.85, 0, 0.69, 0.36, 0.69, shirts[look.hat], ball);
  }
}
// A reproducible tile stamp. Store the seed in the project instead of image bytes.
export function stamp(T, seed) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 96;
  const c = canvas.getContext("2d");
  c.translate(48, 48);
  const points = 4 + (seed % 5);
  c.fillStyle = ["#fff5cd", "#ff9e80", "#ddd4ff", "#ffdb52"][seed % 4];
  for (let j = 0; j < points; j++) {
    c.rotate((Math.PI * 2) / points);
    c.beginPath();
    c.ellipse(0, 22, 6 + (seed % 5), 18, 0, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = "#fff9e3";
  c.beginPath();
  c.arc(0, 0, 11, 0, Math.PI * 2);
  c.fill();
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
}
