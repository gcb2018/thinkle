// Local, closed vocabulary. A request can select an installed action but cannot provide code.
export const proposals = [
  "Achtbaan",
  "Dieren",
  "Winkel",
  "Dansvloer",
  "Fiets",
  "Kasteel",
];
const aliases = {
  Zwembad: ["zwemmen", "bad", "pool"],
  Huis: ["bouwen", "woning", "slaapkamer", "kamer", "huisje"],
  Tuin: ["bloemen", "bloementuin", "tuintje", "planten"],
  Donuts: ["donut"],
  Koekjes: ["koek", "koekje"],
  Cupcakes: ["cupcake"],
  Pizza: ["feestje", "pizzeria", "pizzafeest"],
  Bank: ["sofa", "zitten"],
  Lamp: ["licht", "lampje"],
  Bed: ["slapen"],
  Kaptafel: ["makeup", "makeuptafel", "opmaaktafel", "schminktafel"],
  Kattenmand: ["poezenmand", "kattenmandje", "kattenbed", "mandje"],
  Magnetron: ["microgolf", "microwave", "microgolfoven"],
  Droger: ["wasdroger", "droogkast"],
  Vaatwasser: ["afwasmachine"],
  Koffiezetapparaat: ["koffiemachine"],
  Boom: ["appelboom"],
  Tafel: ["eten"],
  Pad: ["weggetje"],
};
export function parse(s, kinds, colors) {
  const words = s.toLowerCase().split(/[^a-zà-ÿ]+/);
  const feature = proposals.find((f) => words.includes(f.toLowerCase()));
  const kind =
    kinds.find((k) => words.includes(k.toLowerCase())) ||
    kinds.find((k) => aliases[k]?.some((w) => words.includes(w)));
  const c = Object.entries(colors).find(([name]) => words.includes(name))?.[1];
  const pattern = ["sterren", "strepen", "ruit", "stippen", "effen"].find((w) =>
    s.includes(w),
  );
  return { kind, c, pattern, feature };
}
const projects = {
  feest: {
    title: "Pizzafeest",
    base: "Pizza",
    items: [
      ["Bank", 0, 2],
      ["Lamp", 2, 0],
      ["Bank", 0, -1],
    ],
  },
  salon: {
    title: "Leeshoek",
    base: "Bank",
    items: [
      ["Lamp", -1, 0],
      ["Tafel", 0, 1],
    ],
  },
  strand: {
    title: "Zwemfeest",
    base: "Zwembad",
    items: [
      ["Bank", 0, -2],
      ["Lamp", 2, -2],
      ["Pizza", 3, -3],
    ],
  },
  tuinfeest: {
    title: "Tuinfeest",
    base: "Tuin",
    items: [
      ["Pizza", 0, -2],
      ["Lamp", 2, -2],
      ["Bank", 3, -1],
    ],
  },
};
export const projectFor = (key) =>
  Object.hasOwn(projects, key) ? projects[key] : null;
export function additions(o, project) {
  return (project?.items || []).map(([kind, x, z], i) => {
    const lamp = kind === "Lamp";
    return {
      kind,
      ...(o.floor ? { floor: o.floor, houseId: o.houseId } : {}),
      x: o.x + x,
      z: o.z + z,
      w: lamp ? 1 : 2,
      d: kind === "Pizza" || kind === "Tafel" ? 2 : 1,
      small: true,
      n: lamp ? 1 : kind === "Bank" ? 2 : 4,
      id: o.id + 10000000 + i,
      color: lamp ? "#ffce55" : o.color,
      design: ((o.design + i) % 65535) + 1,
    };
  });
}
