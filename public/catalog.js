// Display names double as the existing Dutch save and chat vocabulary.
export const extras = {
  Stoel: { icon: "🪑", plural: "stoelen", seat: true },
  Fauteuil: { icon: "🛋", plural: "fauteuils", seat: true },
  Boekenkast: { icon: "📚", plural: "boekenkasten", w: 2 },
  Bureau: { icon: "✏️", plural: "bureaus", w: 2 },
  Televisie: { icon: "📺", plural: "televisies", w: 2 },
  Koelkast: { icon: "🧊", plural: "koelkasten" },
  Fornuis: { icon: "🍳", plural: "fornuizen" },
  Badkuip: { icon: "🛁", plural: "badkuipen", w: 2 },
  Kamerplant: { icon: "🪴", plural: "kamerplanten" },
  Bloemenvaas: { icon: "💐", plural: "bloemenvazen" },
  Aquarium: { icon: "🐠", plural: "aquariums" },
  Spiegel: { icon: "🪞", plural: "spiegels" },
  Klok: { icon: "🕰", plural: "klokken" },
  Teddybeer: { icon: "🧸", plural: "teddyberen" },
  Gitaar: { icon: "🎸", plural: "gitaren" },
  Speelgoedkist: { icon: "🧸", plural: "speelgoedkisten" },
  Parasol: { icon: "⛱️", plural: "parasols", outside: true, w: 2, d: 2 },
  Parkbank: {
    icon: "🪑",
    plural: "parkbanken",
    outside: true,
    w: 2,
    seat: true,
  },
  Bloemenhek: { icon: "🌷", plural: "bloemenhekken", outside: true },
  Fontein: { icon: "⛲", plural: "fonteinen", outside: true, w: 2, d: 2 },
  Tent: { icon: "⛺", plural: "tenten", outside: true, w: 2, d: 2 },
  Kampvuur: { icon: "🔥", plural: "kampvuren", outside: true },
  Vogelhuisje: { icon: "🐦", plural: "vogelhuisjes", outside: true },
  Zonnebloem: { icon: "🌻", plural: "zonnebloemen", outside: true },
  Cactus: { icon: "🌵", plural: "cactussen", outside: true },
  Voetbaldoel: { icon: "⚽", plural: "voetbaldoelen", outside: true, w: 3 },
  Kaptafel: { icon: "💄", plural: "kaptafels", w: 2 },
  Kattenmand: { icon: "🐾", plural: "kattenmanden" },
  Magnetron: { icon: "🍲", plural: "magnetrons" },
  Vaatwasser: { icon: "🍽️", plural: "vaatwassers" },
  Broodrooster: { icon: "🍞", plural: "broodroosters" },
  Blender: { icon: "🥤", plural: "blenders" },
  Koffiezetapparaat: { icon: "☕", plural: "koffiezetapparaten" },
  Wasmachine: { icon: "🫧", plural: "wasmachines" },
  Droger: { icon: "🧺", plural: "drogers" },
  Wasmand: { icon: "🧺", plural: "wasmanden" },
  Strijkplank: { icon: "👕", plural: "strijkplanken", w: 2 },
  Zandbak: { icon: "🪣", plural: "zandbakken", outside: true, w: 2, d: 2 },
};
export const treats = {
  Appels: { icon: "🍎", unit: "appels" },
  Aardbeien: { icon: "🍓", unit: "aardbeien" },
  Peren: { icon: "🍐", unit: "peren" },
  Watermeloen: { icon: "🍉", unit: "stukken watermeloen" },
  Hamburgers: { icon: "🍔", unit: "hamburgers" },
  Broodjes: { icon: "🥪", unit: "broodjes" },
  Sushi: { icon: "🍣", unit: "stukjes sushi" },
  Pannenkoeken: { icon: "🥞", unit: "pannenkoeken" },
  IJsjes: { icon: "🍦", unit: "ijsjes" },
  Macarons: { icon: "🍬", unit: "macarons" },
};

// Coordinates are relative to the centre of the object's footprint.
export function furnish(o, block, ball, motions) {
  const { kind, color: c, w, d } = o;
  const box = (x, y, z, a, b, h, col = c) =>
    block(w / 2 + x, y, d / 2 + z, a, b, h, col);
  const oval = (x, y, z, a, b, h, col = c) =>
    block(w / 2 + x, y, d / 2 + z, a, b, h, col, ball);
  const white = "#fff4dd",
    dark = "#33405a",
    wood = "#a96140",
    green = "#469758",
    blue = "#60cdf4",
    gold = "#ffcb4d",
    red = "#ee6541";
  const sides = [-1, 1];
  const legs = () => {
    for (const x of sides)
      for (const z of sides)
        box(x * (w / 2 - 0.14), 0.56, z * 0.32, 0.12, 0.8, 0.12, wood);
  };
  const bloom = (x, y, z, col) => {
    box(x, (y + 0.35) / 2, z, 0.05, y - 0.35, 0.05, green);
    for (let i = 0; i < 6; i++)
      oval(
        x + Math.sin((i * Math.PI) / 3) * 0.14,
        y + Math.cos((i * Math.PI) / 3) * 0.14,
        z,
        0.18,
        0.18,
        0.1,
        col,
      );
    oval(x, y, z + 0.04, 0.2, 0.2, 0.1, wood);
  };
  switch (kind) {
    case "Boekenkast":
      box(0, 1.22, -0.32, 1.93, 2.1, 0.1, wood);
      for (const side of sides) box(side * 0.92, 1.22, 0, 0.1, 2.1, 0.7);
      for (let i = 0; i < 4; i++) {
        box(0, 0.3 + i * 0.63, 0, 1.92, 0.1, 0.72);
        if (i < 3)
          for (let j = 0; j < 7; j++) {
            const h = 0.32 + ((i + j) % 3) * 0.09;
            box(
              -0.74 + j * 0.24,
              0.35 + i * 0.63 + h / 2,
              0.05,
              0.2,
              h,
              0.41,
              [blue, red, white, gold, green][(i + j) % 5],
            );
          }
      }
      break;
    case "Bureau":
    case "Televisie":
      legs();
      box(0, 0.97, 0, 1.94, 0.13, 0.9);
      box(0, 1.16, -0.14, 0.14, 0.26, 0.12, dark);
      {
        const screen = kind === "Bureau" ? 1.03 : 1.75;
        box(0, 1.56, -0.17, screen, screen * 0.6, 0.13, dark);
        box(0, 1.56, -0.09, screen - 0.09, screen * 0.6 - 0.09, 0.04, blue);
        if (kind === "Bureau") box(0, 1.07, 0.22, 0.73, 0.06, 0.24, white);
        else {
          // A sailboat crossing the bay.
          box(0, 1.22, -0.061, 1.62, 0.24, 0.018, "#247cc5");
          oval(-0.57, 1.83, -0.05, 0.23, 0.23, 0.03, gold);
          const hull = oval(0, 1.34, -0.03, 0.47, 0.14, 0.05, red);
          const mast = box(0, 1.54, -0.03, 0.027, 0.41, 0.035, wood);
          const sail = box(0.1, 1.57, -0.03, 0.17, 0.24, 0.04, white);
          sail.rotation.z = 0.28;
          motions.push((t) => {
            const x = w / 2 + 0.535 * Math.sin(t * 0.00075),
              bob = 0.035 * Math.sin(t * 0.004);
            hull.position.set(x, 1.34 + bob, d / 2 - 0.03);
            mast.position.set(x, 1.54 + bob, d / 2 - 0.03);
            sail.position.set(x + 0.105, 1.57 + bob, d / 2 - 0.03);
          });
        }
      }
      break;
    case "Kaptafel":
      legs();
      box(0, 0.96, 0, 1.94, 0.22, 0.91);
      box(0, 1.09, 0, 1.98, 0.07, 0.94, white);
      oval(0, 1.76, -0.32, 1.24, 1.44, 0.14, gold);
      oval(0, 1.76, -0.27, 1.08, 1.29, 0.13, "#bde7f5");
      box(0.1, 1.85, -0.2, 0.06, 0.63, 0.02, white).rotation.z = -0.48;
      for (const side of sides) {
        box(side * 0.49, 0.96, 0.46, 0.89, 0.17, 0.035, white);
        oval(side * 0.49, 0.96, 0.5, 0.09, 0.09, 0.08, gold);
        for (let i = 0; i < 5; i++) {
          const a = i * 0.57;
          oval(
            side * 0.58 * Math.sin(a),
            1.76 + 0.68 * Math.cos(a),
            -0.23,
            0.1,
            0.1,
            0.1,
            "#fff9c0",
          );
        }
      }
      oval(-0.67, 1.26, 0.12, 0.25, 0.28, 0.23, "#fc89b9");
      box(-0.67, 1.42, 0.12, 0.1, 0.1, 0.1, gold);
      box(0.69, 1.22, 0.15, 0.12, 0.2, 0.12, dark);
      oval(0.69, 1.36, 0.15, 0.1, 0.16, 0.1, red);
      oval(0.36, 1.16, 0.19, 0.33, 0.08, 0.29, "#ed89b3");
      break;
    case "Kattenmand":
      oval(0, 0.31, 0, 0.99, 0.32, 0.97, wood);
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 9;
        oval(
          0.415 * Math.cos(a),
          0.42,
          0.39 * Math.sin(a),
          0.18,
          Math.sin(a) > 0.7 ? 0.17 : 0.39,
          0.18,
          i % 2 ? "#db985f" : "#edb974",
        );
      }
      oval(0, 0.46, 0, 0.86, 0.22, 0.79);
      oval(0, 0.57, 0.04, 0.18, 0.024, 0.14, white);
      for (const x of [-0.12, 0, 0.12])
        oval(x, 0.565, -0.09, 0.075, 0.026, 0.08, white);
      break;
    case "Wasmachine":
    case "Droger":
    case "Vaatwasser":
      box(0, 0.74, 0, 0.96, 1.15, 0.92, white);
      box(0, 1.15, 0.46, 0.95, 0.22, 0.04);
      box(-0.22, 1.15, 0.49, 0.3, 0.11, 0.03, dark);
      for (const x of [0.18, 0.34]) oval(x, 1.15, 0.49, 0.1, 0.1, 0.04, white);
      if (kind === "Vaatwasser") {
        box(0, 0.63, 0.46, 0.91, 0.79, 0.036, "#c1d9e3");
        box(0, 0.92, 0.49, 0.59, 0.06, 0.06, dark);
      } else {
        oval(0, 0.63, 0.47, 0.76, 0.76, 0.09, dark);
        oval(
          0,
          0.63,
          0.5,
          0.63,
          0.63,
          0.09,
          kind === "Droger" ? "#ffc387" : blue,
        );
        for (const side of sides) {
          const cloth = oval(
            0,
            0.63,
            0.54,
            0.29,
            0.17,
            0.06,
            side > 0 ? white : c,
          );
          motions.push((t) => {
            const a = t * 0.0018 + side * 1.25;
            cloth.position.x = w / 2 + 0.145 * Math.sin(a);
            cloth.position.y = 0.63 + 0.14 * Math.cos(a);
            cloth.rotation.z = -a;
          });
        }
        if (kind === "Droger")
          for (let i = 0; i < 2; i++)
            box(0, 1.38 + 0.12 * i, 0, 0.74, 0.12, 0.54, i ? c : gold);
      }
      break;
    case "Magnetron":
    case "Broodrooster":
    case "Blender":
    case "Koffiezetapparaat":
      box(0, 0.64, 0, 0.92, 0.95, 0.87);
      box(0, 1.13, 0, 0.99, 0.08, 0.95, white);
      box(0, 0.87, 0.45, 0.39, 0.05, 0.05, gold);
      if (kind === "Magnetron") {
        box(0, 1.46, 0, 0.94, 0.57, 0.71, white);
        box(-0.1, 1.46, 0.36, 0.63, 0.44, 0.03, dark);
        box(-0.1, 1.46, 0.38, 0.48, 0.31, 0.02, "#547590");
        for (const y of [1.36, 1.56])
          oval(0.33, y, 0.37, 0.14, 0.14, 0.08, dark);
      } else if (kind === "Broodrooster") {
        box(0, 1.39, 0, 0.68, 0.44, 0.52, "#f38166");
        for (const side of sides) {
          box(0, 1.62, side * 0.115, 0.58, 0.03, 0.09, dark);
          box(0, 1.71, side * 0.115, 0.43, 0.18, 0.07, "#ffce87");
          oval(0, 1.8, side * 0.115, 0.5, 0.16, 0.07, "#d49042");
        }
      } else if (kind === "Blender") {
        box(0, 1.33, 0, 0.48, 0.32, 0.45, dark);
        oval(0, 1.33, 0.23, 0.1, 0.1, 0.06, red);
        box(0, 1.79, 0, 0.4, 0.59, 0.38, "#9fdded");
        box(0, 1.69, 0, 0.41, 0.37, 0.39, "#f990ad");
        box(0, 2.1, 0, 0.49, 0.09, 0.46, dark);
        box(0.28, 1.85, 0, 0.16, 0.28, 0.09, white);
      } else {
        box(0, 1.53, -0.19, 0.61, 0.69, 0.26, dark);
        box(0, 1.84, 0, 0.66, 0.25, 0.61, dark);
        box(0, 1.71, 0.18, 0.1, 0.15, 0.1, gold);
        oval(0, 1.37, 0.19, 0.37, 0.37, 0.34, white);
        oval(0.19, 1.39, 0.19, 0.15, 0.14, 0.08, white);
        oval(0, 1.5, 0.19, 0.26, 0.055, 0.24, wood);
      }
      break;
    case "Wasmand":
      box(0, 0.56, 0, 0.86, 0.79, 0.72);
      for (let i = 0; i < 4; i++)
        box(0, 0.4 + 0.17 * i, 0, 0.91, 0.06, 0.77, white);
      for (let i = 0; i < 3; i++)
        oval(
          (i - 1) * 0.22,
          1,
          0.09 * Math.cos(i),
          0.42,
          0.38,
          0.51,
          [blue, gold, white][i],
        );
      break;
    case "Strijkplank":
      for (const side of sides)
        box(0, 0.65, 0, 0.08, 1.49, 0.36, white).rotation.z = side * 0.86;
      oval(0, 1.14, 0, 1.98, 0.19, 0.77);
      oval(0.44, 1.29, 0, 0.55, 0.17, 0.32, dark);
      oval(0.5, 1.39, 0, 0.35, 0.26, 0.25, white);
      break;
    case "Koelkast":
      box(0, 1.23, 0, 0.91, 2.13, 0.83);
      box(0, 1.58, 0.42, 0.91, 0.04, 0.04, dark);
      for (const y of [1.24, 1.89])
        box(-0.31, y, 0.45, 0.06, 0.34, 0.07, white);
      box(0.13, 1.87, 0.43, 0.25, 0.31, 0.02, gold).rotation.z = 0.2;
      break;
    case "Fornuis":
      box(0, 0.71, 0, 0.95, 1.08, 0.89);
      box(0, 0.65, 0.45, 0.73, 0.52, 0.04, dark);
      for (const x of sides)
        for (const z of sides)
          oval(x * 0.22, 1.26, z * 0.21, 0.32, 0.06, 0.32, dark);
      for (const x of [-0.28, 0, 0.28])
        oval(x, 1.1, 0.46, 0.1, 0.1, 0.09, white);
      break;
    case "Badkuip":
      oval(0, 0.62, 0, 1.98, 0.89, 0.98);
      oval(0, 0.98, 0, 1.95, 0.24, 0.98, white);
      oval(0, 1.05, 0, 1.67, 0.14, 0.78, blue);
      for (let i = 0; i < 5; i++)
        oval(
          -0.51 + i * 0.21,
          1.15,
          0.12 * Math.cos(i),
          0.18,
          0.17,
          0.18,
          white,
        );
      break;
    case "Kamerplant":
    case "Bloemenvaas":
      oval(0, 0.52, 0, 0.68, 0.74, 0.68);
      if (kind === "Kamerplant")
        for (let i = -2; i <= 2; i++)
          oval(
            i * 0.12,
            1.05,
            0.13 * Math.cos(i),
            0.28,
            0.98,
            0.24,
            i % 2 ? green : "#93c551",
          ).rotation.z = -i * 0.31;
      else {
        bloom(-0.23, 1.18, 0, red);
        bloom(0, 1.52, -0.05, gold);
        bloom(0.23, 1.14, 0.08, "#cc86e6");
      }
      break;
    case "Aquarium":
      box(0, 0.54, 0, 0.91, 0.75, 0.72);
      box(0, 1.3, 0, 0.94, 0.78, 0.81, "tankWater");
      box(0, 0.92, 0, 0.95, 0.055, 0.82, dark);
      for (const side of sides) {
        box(0, 1.7, 0.395 * side, 0.96, 0.045, 0.04, dark);
        box(0.46 * side, 1.7, 0, 0.04, 0.045, 0.8, dark);
        const tint = side > 0 ? red : gold;
        const body = oval(0, 1.3, 0, 0.35, 0.21, 0.17, tint);
        const tail = oval(0, 1.3, 0, 0.12, 0.19, 0.09, tint);
        const eyes = sides.map(() =>
          oval(0, 1.3, 0, 0.049, 0.049, 0.049, dark),
        );
        const bubble = oval(0, 1, 0, 0.06, 0.06, 0.06, white);
        motions.push((time) => {
          const t = time * 0.001 + (o.id % 17);
          const phase = t * (side > 0 ? 0.98 : 0.76) + side;
          const a = Math.atan2(0.32 * Math.sin(phase), Math.cos(phase));
          const dx = Math.cos(a),
            dz = Math.sin(a);
          const x = w / 2 + 0.19 * Math.sin(phase),
            y = 1.3 + side * 0.13 + 0.04 * Math.sin(phase * 2),
            z = d / 2 + side * 0.13 - 0.061 * Math.cos(phase);
          body.position.set(x, y, z);
          body.rotation.y = tail.rotation.y = -a;
          const wag = 0.036 * Math.sin(10 * t);
          tail.position.set(
            x - 0.19 * dx - wag * dz,
            y,
            z - 0.19 * dz + wag * dx,
          );
          for (let i = 0; i < 2; i++) {
            const offset = sides[i] * 0.062;
            eyes[i].position.set(
              x + 0.095 * dx - offset * dz,
              y + 0.043,
              z + 0.095 * dz + offset * dx,
            );
          }
          const rise = (t * 0.42 + side * 0.25) % 1;
          bubble.position.set(
            w / 2 + side * 0.35 + 0.025 * Math.sin(t * 5),
            0.96 + 0.69 * rise,
            d / 2,
          );
          bubble.scale.setScalar(0.075 * Math.sin(Math.PI * rise));
        });
      }
      break;
    case "Klok":
    case "Spiegel":
      box(0, 0.3, 0, 0.68, 0.27, 0.41);
      box(0, 0.83, 0, 0.12, 1.15, 0.12, wood);
      {
        const h = kind === "Klok" ? 0.9 : 1.57;
        oval(0, 1.47, 0, 0.95, h, 0.22);
        oval(
          0,
          1.47,
          0.06,
          0.82,
          h - 0.15,
          0.2,
          kind === "Klok" ? white : blue,
        );
      }
      if (kind === "Klok") {
        const hands = [0.19, 0.28, 0.32].map((length, i) =>
          box(
            0,
            1.47,
            0.18 + i * 0.02,
            i === 2 ? 0.023 : 0.045,
            length,
            0.021,
            i === 2 ? red : dark,
          ),
        );
        let last;
        motions.push(() => {
          const second = Math.floor(Date.now() / 1000);
          if (second === last) return;
          last = second;
          const now = new Date();
          const minutes = now.getMinutes() + now.getSeconds() / 60;
          [
            (now.getHours() + minutes / 60) / 12,
            minutes / 60,
            now.getSeconds() / 60,
          ].forEach((turn, i) => {
            const hand = hands[i],
              a = turn * 2 * Math.PI;
            hand.rotation.z = -a;
            hand.position.x = w / 2 + (Math.sin(a) * hand.scale.y) / 2;
            hand.position.y = 1.47 + (Math.cos(a) * hand.scale.y) / 2;
          });
        });
      } else box(0.08, 1.68, 0.16, 0.07, 0.58, 0.02, white).rotation.z = -0.42;
      break;
    case "Teddybeer":
      oval(0, 0.59, 0, 0.62, 0.86, 0.6);
      oval(0, 1.11, 0, 0.78, 0.71, 0.69);
      for (const side of sides) {
        oval(side * 0.28, 1.39, 0, 0.31, 0.3, 0.2);
        oval(side * 0.14, 1.17, 0.32, 0.08, 0.08, 0.08, dark);
        oval(side * 0.28, 0.36, 0.21, 0.36, 0.34, 0.39);
      }
      oval(0, 1.03, 0.33, 0.31, 0.2, 0.16, white);
      oval(0, 1.07, 0.41, 0.12, 0.08, 0.08, dark);
      break;
    case "Gitaar":
      oval(0, 0.49, 0, 0.78, 0.64, 0.28);
      oval(0, 0.85, 0, 0.59, 0.56, 0.28);
      box(0, 1.36, 0, 0.14, 1.1, 0.1, wood);
      box(0, 1.95, 0, 0.22, 0.3, 0.1);
      oval(0, 0.75, 0.135, 0.21, 0.21, 0.035, dark);
      for (const x of [-0.04, 0, 0.04])
        box(x, 1.14, 0.16, 0.012, 1.63, 0.01, white);
      break;
    case "Speelgoedkist":
      box(0, 0.49, 0, 0.95, 0.64, 0.82);
      box(0, 0.86, 0, 0.99, 0.11, 0.88, wood);
      box(0, 0.67, 0.43, 0.19, 0.24, 0.05, gold);
      for (let i = 0; i < 3; i++)
        box(
          (i - 1) * 0.28,
          1.04,
          0,
          0.26,
          0.26,
          0.26,
          [blue, red, gold][i],
        ).rotation.y = i * 0.26;
      break;
    case "Parasol":
      box(0, 1.21, 0, 0.1, 2.12, 0.1, wood);
      oval(0, 0.27, 0, 0.75, 0.24, 0.75, white);
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        oval(
          0.48 * Math.sin(a),
          2.13,
          0.48 * Math.cos(a),
          0.75,
          0.36,
          1.08,
          i % 2 ? white : c,
        ).rotation.y = a;
      }
      oval(0, 2.32, 0, 0.54, 0.24, 0.54);
      break;
    case "Bloemenhek":
      for (const y of [0.48, 0.83]) box(0, y, -0.1, 1, 0.1, 0.09, wood);
      for (const x of [-0.375, -0.125, 0.125, 0.375]) {
        box(x, 0.65, -0.04, 0.17, 0.89, 0.1, white);
        box(x, 1.08, -0.04, 0.12, 0.12, 0.095, white).rotation.z = Math.PI / 4;
      }
      bloom(-0.24, 0.74, 0.12, c);
      bloom(0.24, 0.57, 0.15, red);
      break;
    case "Fontein":
      oval(0, 0.43, 0, 1.97, 0.56, 1.97);
      oval(0, 0.62, 0, 1.79, 0.26, 1.79, blue);
      oval(0, 1, 0, 0.35, 1.04, 0.35, white);
      oval(0, 1.42, 0, 1.12, 0.29, 1.12);
      {
        const plume = oval(0, 1.67, 0, 0.18, 0.58, 0.18, blue);
        motions.push((t) => {
          plume.scale.y = 0.61 + 0.17 * Math.sin(t * 0.004);
        });
        for (let i = 0; i < 4; i++) {
          const dx = Math.cos((i * Math.PI) / 2),
            dz = Math.sin((i * Math.PI) / 2);
          const ripple = oval(
            0.74 * dx,
            0.698,
            0.74 * dz,
            0.2,
            0.028,
            0.2,
            "#baf6ff",
          );
          const drops = Array.from({ length: 5 }, (_, j) =>
            oval(0, 1.7, 0, 0.105, 0.15, 0.105, j % 2 ? blue : "#acf4ff"),
          );
          motions.push((time) => {
            const t = time * 0.0011 + i * 0.17;
            ripple.scale.x = ripple.scale.z = 0.09 + 0.19 * ((t * 5) % 1);
            for (let j = 0; j < drops.length; j++) {
              const f = (t + j / drops.length) % 1,
                r = 0.055 + 0.685 * f;
              drops[j].position.set(
                w / 2 + dx * r,
                1.65 + 2.55 * f - 3.51 * f * f,
                d / 2 + dz * r,
              );
            }
          });
        }
      }
      break;
    case "Tent":
      for (const side of sides)
        box(side * 0.46, 0.94, 0, 0.11, 1.85, 1.89).rotation.z = side * 0.55;
      box(0, 1.68, 0, 0.13, 0.13, 1.98, wood);
      for (let i = 0; i < 9; i++)
        box(0, 0.25 + i * 0.16, -0.9, 1.71 - i * 0.19, 0.17, 0.05, white);
      break;
    case "Kampvuur":
      for (const side of sides)
        box(0, 0.32, 0, 0.21, 0.21, 1.01, wood).rotation.y = side * 0.78;
      {
        const flame = oval(0, 0.81, 0, 0.52, 0.94, 0.53, red);
        const core = oval(0, 0.67, 0.19, 0.38, 0.67, 0.32, gold);
        motions.push((time) => {
          const t = time * 0.001 + (o.id % 23);
          const pulse = 0.08 * Math.sin(8 * t) + 0.045 * Math.sin(13 * t);
          flame.scale.y = 0.94 + pulse;
          flame.position.y = 0.81 + pulse / 2;
          flame.rotation.z = 0.115 * Math.sin(4 * t) + 0.05 * Math.cos(9 * t);
          core.scale.y = 0.67 + 0.07 * Math.sin(11 * t + 1);
          core.position.y = 0.34 + core.scale.y / 2;
          core.position.x = 0.5 + 0.04 * Math.sin(5 * t);
        });
      }
      break;
    case "Vogelhuisje":
      box(0, 0.94, 0, 0.12, 1.55, 0.12, wood);
      box(0, 1.72, 0, 0.72, 0.66, 0.65);
      oval(0, 1.77, 0.33, 0.27, 0.27, 0.04, dark);
      for (const side of sides)
        box(side * 0.22, 2.15, 0, 0.56, 0.1, 0.84, red).rotation.z =
          -side * 0.5;
      break;
    case "Zonnebloem":
      bloom(0, 1.59, 0, gold);
      for (const side of sides)
        oval(side * 0.18, 0.87, 0, 0.53, 0.16, 0.19, green).rotation.z =
          side * 0.5;
      oval(0, 0.36, 0, 0.6, 0.4, 0.6);
      break;
    case "Cactus":
      oval(0, 0.96, 0, 0.42, 1.61, 0.42, green);
      oval(0, 1.74, 0, 0.26, 0.21, 0.26);
      for (const side of sides) {
        oval(side * 0.24, 0.9, 0, 0.47, 0.21, 0.24, green);
        oval(side * 0.34, 1.11, 0, 0.22, 0.65, 0.23, green);
      }
      break;
    case "Voetbaldoel":
      for (const side of sides)
        box(side * 1.41, 0.98, 0.26, 0.12, 1.67, 0.12, white);
      box(0, 1.81, 0.26, 2.94, 0.13, 0.13, white);
      for (let i = -5; i <= 5; i++)
        box(i * 0.26, 0.98, -0.23, 0.024, 1.59, 0.024, white);
      for (let i = 0; i < 7; i++)
        box(0, 0.26 + i * 0.24, -0.23, 2.82, 0.024, 0.024, white);
      oval(0, 0.4, 0.22, 0.47, 0.47, 0.47);
      break;
    case "Zandbak":
      box(0, 0.3, 0, 1.93, 0.27, 1.93, "#f1cc86");
      for (const side of sides) {
        box(side * 0.93, 0.4, 0, 0.13, 0.48, 1.98, wood);
        box(0, 0.4, side * 0.93, 1.98, 0.48, 0.13, wood);
      }
      box(0.36, 0.64, 0.1, 0.4, 0.43, 0.42);
      oval(-0.34, 0.48, -0.24, 0.68, 0.49, 0.66, "#ffdf9b");
      break;
  }
}
