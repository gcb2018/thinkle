import { extras, furnish, treats } from "./catalog.js";
import {
  poolLevel,
  slidePoint,
  storeyHeight,
  stairRun,
  stairLane,
} from "./terrain.js";
import { food } from "./math.js";

export function decorate(o, block, ball, ring, motions) {
  const { w, d, kind, color, parts = [] } = o;
  const sphere = (x, y, z, r, c) => block(x, y, z, r, r, r, c, ball);
  if (extras[kind] && !extras[kind].seat) {
    furnish(o, block, ball, motions);
    return true;
  }
  if (food[kind]) {
    block(1, 0.79, 1, 1.96, 0.21, 1.96, "#bc764b");
    for (const x of [0.25, 1.75])
      for (const z of [0.25, 1.75])
        block(x, 0.42, z, 0.14, 0.56, 0.14, "#754a36");
    if (kind !== "Pizza") {
      block(1, 0.93, 1, 1.93, 0.08, 1.34, "#fff4d8");
      for (let i = 0; i < 10; i++) {
        const x = 0.26 + 0.37 * (i % 5),
          z = i < 5 ? 0.69 : 1.31;
        const piece = (y, w, h, d, c, geo = ball) => {
          const mesh = block(x, y, z, w, h, d, c, geo);
          mesh.userData.index = i;
          return mesh;
        };
        const marked = parts.includes(i);
        if (marked) piece(0.98, 0.37, 0.055, 0.5, "#ffd338");
        const icing = marked ? "#ffe37a" : color;
        if (treats[kind]) {
          const layer = (y, width, height, col) =>
            piece(y, width, height, width, col);
          switch (kind) {
            case "Appels":
            case "Peren":
            case "Aardbeien": {
              const pear = kind === "Peren",
                berry = kind === "Aardbeien";
              layer(
                1.14,
                0.31,
                0.33,
                pear ? "#a8cd4e" : berry ? "#fb4765" : "#e33c30",
              );
              if (pear) layer(1.26, 0.21, 0.24, "#a8cd4e");
              piece(
                pear ? 1.39 : 1.31,
                0.19,
                0.067,
                0.09,
                "#40983f",
              ).rotation.z = 0.46;
              if (berry)
                for (const side of [-1, 1])
                  piece(1.16, 0.036, 0.05, 0.03, "#fff4bf").position.set(
                    x + side * 0.06,
                    1.16,
                    z + 0.14,
                  );
              break;
            }
            case "Watermeloen":
              layer(1.04, 0.36, 0.15, "#41894a");
              layer(1.09, 0.32, 0.12, "#eaffad");
              layer(1.13, 0.28, 0.1, "#fa5464");
              for (const side of [-1, 1])
                layer(1.18, 0.032, 0.03, "#372536").position.x += 0.06 * side;
              break;
            case "Hamburgers":
            case "Broodjes":
              layer(1.04, 0.34, 0.13, "#dfa45b");
              layer(1.11, 0.36, 0.07, "#73b742");
              layer(
                1.17,
                0.32,
                0.1,
                kind === "Hamburgers" ? "#774333" : "#e95046",
              );
              layer(1.26, 0.35, 0.15, "#f3b35d");
              break;
            case "Sushi":
              piece(1.09, 0.27, 0.21, 0.43, "#fff5dd");
              piece(1.18, 0.29, 0.11, 0.45, "#fc865d");
              piece(1.15, 0.3, 0.2, 0.11, "#214f42");
              break;
            case "Pannenkoeken":
              for (let j = 0; j < 3; j++)
                layer(
                  1.035 + j * 0.06,
                  0.36,
                  0.083,
                  j % 2 ? "#cd7542" : "#efac54",
                );
              layer(1.21, 0.11, 0.045, "#ffdf67");
              break;
            case "IJsjes":
              layer(1.09, 0.2, 0.25, "#d5914e");
              layer(1.26, 0.28, 0.26, icing);
              layer(1.4, 0.21, 0.17, "#fff1c8");
              break;
            case "Macarons":
              layer(1.05, 0.34, 0.13, icing);
              layer(1.12, 0.3, 0.09, "#fff5de");
              layer(1.19, 0.34, 0.13, icing);
              break;
          }
        } else if (kind === "Donuts") {
          piece(1.055, 1, 1, 1, "#c37738", ring).rotation.x = -Math.PI / 2;
          piece(1.09, 0.99, 0.99, 0.91, icing, ring).rotation.x = -Math.PI / 2;
        } else if (kind === "Cupcakes") {
          piece(1.07, 0.31, 0.29, 0.31, "#ae6240");
          piece(1.2, 0.34, 0.21, 0.34, icing);
          piece(1.32, 0.11, 0.11, 0.11, "#c32f4f");
        } else {
          piece(1.04, 0.35, 0.14, 0.35, marked ? "#ffe37a" : "#d9944d");
          for (const [a, b] of [
            [-0.07, -0.04],
            [0.07, -0.04],
            [0, 0.085],
          ]) {
            const chip = piece(1.1, 0.057, 0.04, 0.057, "#60382a");
            chip.position.x += a;
            chip.position.z += b;
          }
        }
      }
      return true;
    }
    block(1, 0.94, 1, 1.88, 0.18, 1.88, "#faad37", ball);
    for (let j = 0; j < 10; j++) {
      const a = j * Math.PI * 0.2;
      sphere(
        1 + Math.sin(a) * 0.61,
        1.03,
        1 + Math.cos(a) * 0.61,
        0.3,
        parts.includes(j) ? "#ffef9a" : "#d84435",
      ).userData.index = j;
    }
    return true;
  }
  if (kind === "Lamp") {
    block(0.5, 1.18, 0.5, 0.13, 2.09, 0.13, "#34445c");
    sphere(0.5, 2.24, 0.5, 0.78, color);
    sphere(0.5, 2.56, 0.5, 0.21, "#ffd44a");
    return true;
  }
  if (
    kind === "Bed" ||
    kind === "Tafel" ||
    kind === "Bank" ||
    extras[kind]?.seat
  ) {
    for (const x of [0.16, w - 0.16])
      for (const z of [0.16, d - 0.16])
        block(x, 0.41, z, 0.15, 0.52, 0.15, "#754a36");
    block(w / 2, 0.84, d / 2, w - 0.05, 0.36, d - 0.04, color);
    if (kind === "Bank" || extras[kind]?.seat) {
      block(w / 2, 1.2, d / 2 - 0.37, w, 0.76, 0.24, color);
      if (kind !== "Stoel" && kind !== "Parkbank")
        for (const x of [0.12, w - 0.12])
          block(x, 1, 0.5, 0.23, 0.56, 0.94, color);
    }
    if (kind === "Bed")
      block(w / 2, 1.1, d / 2 - 0.61, 0.86, 0.24, 0.57, "#fffada");
    if (kind === "Tafel")
      block(w / 2, 1.19, d / 2, 0.33, 0.32, 0.33, "#f9d998");
    if (o.design && !extras[kind])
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
      const y = f * storeyHeight;
      const floorBlock = (...args) => {
        const mesh = block(...args);
        mesh.userData.level = f;
        return mesh;
      };
      // Leave the incoming flight visible through an opening, with solid landings.
      const lane = stairLane(w, f - 1);
      const near = Math.min(0.91, d * 0.43),
        far = 1 + stairRun(d) - near;
      const slab = (x, z, width, depth) => {
        if (width > 0.001 && depth > 0.001)
          floorBlock(
            x + width / 2,
            y + 0.195,
            z + depth / 2,
            width,
            0.13,
            depth,
            "#faefd6",
          );
      };
      slab(0, 0, lane - 0.46, d);
      slab(lane + 0.46, 0, w - lane - 0.46, d);
      slab(lane - 0.46, 0, 0.92, near);
      slab(lane - 0.46, far, 0.92, d - far);
      floorBlock(
        w / 2,
        y + 0.08 + storeyHeight / 2,
        0,
        w,
        storeyHeight,
        0.14,
        color,
      );
      floorBlock(
        0,
        y + 0.08 + storeyHeight / 2,
        d / 2,
        0.14,
        storeyHeight,
        d,
        color,
      );
      for (let j = 1; j < w; j += 2)
        floorBlock(j, y + 1.65, 0.08, 0.92, 1.15, 0.08, "#78bfde");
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

// One shared water surface for all pools. World coordinates keep ripples
// the same size as the pool is resized.
export function poolWater(T) {
  const plane = new T.PlaneGeometry(1, 1);
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec2 point;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        point=world.xz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 point;
      void main(){
        float x=point.x, z=point.y;
        float wave=sin(z*13.+sin(x*3.+time)+time)+sin(x*5.-time+z*2.);
        float glint=smoothstep(1.67,1.98,wave);
        vec3 color=mix(vec3(0.01,0.42,0.77),vec3(0.86,1.,1.),glint);
        gl_FragColor=vec4(color,0.47+wave*0.045+glint*0.32);
        #include <colorspace_fragment>
      }`,
  });
  return {
    update(t) {
      material.uniforms.time.value = t * 0.001;
    },
    draw(group, block, w, d, rim, showSlide) {
      for (const side of [-1, 1]) {
        const x = w / 2 + side * (w / 2 + 0.1),
          z = d / 2 + side * (d / 2 + 0.1);
        block(x, 0.48, d / 2, 0.2, 0.96, d, "#278da6");
        block(w / 2, 0.48, z, w + 0.4, 0.96, 0.2, "#278da6");
        block(x, 1, d / 2, 0.28, 0.12, d, rim);
        block(w / 2, 1, z, w + 0.48, 0.12, 0.28, rim);
      }
      if (showSlide) {
        const alongX = w >= d;
        const top = slidePoint(w, d, 0);
        const piece = (x, y, z, length, h, width, color) => {
          const mesh = block(
            x,
            y,
            z,
            alongX ? length : width,
            h,
            alongX ? width : length,
            color,
          );
          mesh.userData.slide = true;
          return mesh;
        };
        for (const side of [-1, 1]) {
          const offset = side * 0.35;
          piece(
            top.x + (alongX ? -0.26 : offset),
            top.y / 2 + 0.16,
            top.z + (alongX ? offset : -0.26),
            0.075,
            top.y + 0.32,
            0.075,
            "#237a9c",
          );
        }
        for (let y = 0.23; y < top.y; y += 0.32)
          piece(
            top.x + (alongX ? -0.26 : 0),
            y,
            top.z + (alongX ? 0 : -0.26),
            0.16,
            0.075,
            0.68,
            "#fff0ad",
          );
        piece(top.x, top.y, top.z, 0.58, 0.12, 0.79, "#ffaa32");
        for (let i = 0; i < 8; i++) {
          const a = slidePoint(w, d, i / 8),
            b = slidePoint(w, d, (i + 1) / 8);
          const run = Math.hypot(b.x - a.x, b.z - a.z),
            rise = b.y - a.y;
          for (const side of [-1, 0, 1]) {
            const offset = side * 0.36;
            const mesh = piece(
              (a.x + b.x) / 2 + (alongX ? 0 : offset),
              (a.y + b.y) / 2 + (side ? 0.11 : 0),
              (a.z + b.z) / 2 + (alongX ? offset : 0),
              Math.hypot(run, rise) + 0.04,
              side ? 0.22 : 0.1,
              side ? 0.085 : 0.72,
              side ? "#f46b31" : "#ffcf47",
            );
            if (alongX) mesh.rotation.z = Math.atan2(rise, run);
            else mesh.rotation.x = -Math.atan2(rise, run);
          }
        }
      }
      const water = new T.Mesh(plane, material);
      water.rotation.x = -Math.PI / 2;
      water.position.set(w / 2, poolLevel, d / 2);
      water.scale.set(w, d, 1);
      water.raycast = () => {};
      group.add(water);
    },
  };
}
