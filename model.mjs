import { homedir } from "node:os";
import { access } from "node:fs/promises";
const corpus = {
  Zwembad: [
    "Ik wil graag zwemmen",
    "Een plek om in het water te spelen",
    "Ik wil een duik nemen",
    "Maak een zwembad",
  ],
  Huis: [
    "Bouw een eigen woning",
    "Ik wil een plek om te wonen",
    "Kunnen we mijn slaapkamer maken?",
  ],
  Tuin: [
    "Een plek voor bloemen en planten",
    "Ik wil tuinieren",
    "Ik wil een moestuin maken",
  ],
  Boom: ["Ik wil appels plukken", "Een boom met fruit"],
  Bank: ["Een plekje om op te zitten", "Samen lekker op de bank"],
  Lamp: ["Het is donker hier ik wil meer licht", "Een lamp"],
  Pizza: [
    "Ik heb honger",
    "Kunnen we samen iets lekkers eten",
    "Een pizza bakken",
  ],
  Bed: ["Ik wil slapen", "Een slaapplekje maken"],
  feest: [
    "Organiseer een feestje met eten en drinken",
    "Ik wil een verjaardagsfeest met pizza en stoelen",
    "Samen picknicken",
  ],
  salon: [
    "Ik wil een gezellige zithoek",
    "Maak een leeshoekje",
    "Een knus hoekje met een boek",
  ],
  strand: [
    "Ik wil een vakantie aan het zwembad",
    "Een zwembad met een plek om te zitten",
    "Een zwembadfeest",
  ],
  tuinfeest: [
    "Een tuinfeest geven",
    "Een picknick tussen de bloemen",
    "Een tuin met een tafel en een bank",
  ],
  verras: [
    "Maak een mooi nieuw patroon",
    "Versier de vloer",
    "Ik wil iets bijzonders op de tegels",
  ],
  groter: [
    "Maak dit groter",
    "Kan je dit breder maken",
    "Er moet meer ruimte zijn",
  ],
  kleiner: ["Maak het kleiner", "Dit is te groot", "Kan dit wat smaller"],
  oppervlakte: [
    "Hoeveel tegels heb ik nodig",
    "Hoe groot is de vloer",
    "Hoeveel ruimte heb ik hier binnenin",
  ],
  omtrek: [
    "Hoe lang is de rand",
    "Hoeveel meter hek eromheen",
    "Hoe ver is het helemaal rond",
  ],
  breuken: [
    "Hoeveel is een half",
    "Ik wil leren over breuken",
    "Verdeel in gelijke stukken",
  ],
  procenten: ["Ik wil iets met procenten", "Hoeveel procent is dit"],
  hulp: ["Ik snap het niet", "Kun je me helpen", "Wat moet ik doen"],
  pauze: ["Ik wil stoppen", "Even pauze", "Ik ben het zat"],
  hoi: ["Hallo hoe gaat het", "Wie ben je", "Dag Pip", "Wat leuk"],
  nee: ["Ik wil geen huis", "Nee dat wil ik niet", "Laat maar"],
};
const pairs = Object.entries(corpus).flatMap(([name, sentences]) =>
  sentences.map((s) => [name, s]),
);
let embed,
  vectors,
  busy = false;
export async function init() {
  if (process.env.THINKLE_NO_MODEL === "1") throw Error("Disabled");
  const root = homedir() + "/.thinkle-models/";
  await access(root + "pip/onnx/model_quantized.onnx");
  const { env, pipeline } = await import("./ai/runtime.mjs");
  env.allowRemoteModels = false;
  env.localModelPath = root;
  const feature = await pipeline("feature-extraction", "pip", {
    dtype: "q8",
    local_files_only: true,
    session_options: { intraOpNumThreads: 2, interOpNumThreads: 1 },
  });
  embed = async (words) =>
    (await feature(words, { pooling: "mean", normalize: true })).tolist();
  vectors = await embed(pairs.map((v) => v[1]));
}
export function ready() {
  return Boolean(vectors);
}
export async function infer(text) {
  if (!vectors || busy) return null;
  busy = true;
  try {
    const [v] = await embed([text]);
    const scores = vectors
      .map((vec, i) => [
        pairs[i][0],
        vec.reduce((sum, n, j) => sum + n * v[j], 0),
      ])
      .sort((a, b) => b[1] - a[1]);
    const [name, score] = scores[0];
    return score >= 0.53 ? name : null;
  } finally {
    busy = false;
  }
}
