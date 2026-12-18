import { locale, format, tr } from "./language.js";
export const topics = [
  "Oppervlakte",
  "Omtrek",
  "Breuken",
  "Procenten",
  "Kommagetallen",
  "Geld",
  "Korting",
  "Delen",
  "Vermenigvuldigen",
];
export const difficulties = ["Opwarmen", "Automatisch", "Uitdaging"];
export function challenging(mode, successes) {
  return mode === "Uitdaging" || (mode !== "Opwarmen" && successes > 0);
}
export const defaults = {
  difficulty: "Automatisch",
  topics,
  intensity: "Rustig",
  interval: 1,
  verification: true,
};
export const number = (n) =>
  n.toLocaleString(locale, { maximumFractionDigits: 2 });
export const euros = (cents) =>
  (cents / 100).toLocaleString(locale, { style: "currency", currency: "EUR" });
export function parseCents(s) {
  const m = s.trim().match(/^€?\s*(\d{1,5})(?:[,.](\d{1,2}))?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] || "").padEnd(2, "0")) : null;
}
function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}
export function equivalent(k, n) {
  const div = gcd(k, n);
  const ratio = k / n;
  const exact = (100 * k) % n === 0;
  return [
    k + "/" + n,
    div > 1 && k !== 0 && k < n ? "= " + k / div + "/" + n / div : "",
    (exact ? "=" : "≈") + " " + number(ratio),
    (exact ? "=" : "≈") + " " + number(100 * ratio) + "%",
  ]
    .filter(Boolean)
    .join(" ");
}
export function targets(n, topic) {
  const counts = Array.from({ length: n - 1 }, (_, i) => i + 1).filter(
    (k) => topic === "Breuken" || (k * 100) % n === 0,
  );
  return counts.sort((a, b) => n / gcd(a, n) - n / gcd(b, n) || a - b);
}
export function label(k, n, topic) {
  const d = gcd(k, n);
  return topic === "Breuken"
    ? k / d + "/" + n / d
    : topic === "Procenten"
      ? number((k * 100) / n) + "%"
      : number(k / n);
}
export function progress(events, topic, interval = 1) {
  const records = events.filter((e) => e.topic === topic);
  let steps = 0,
    next = 0,
    last = "",
    skips = 0;
  for (const e of records) {
    if (e.type === "skip") {
      skips++;
      continue;
    }
    if (!["success", "retry"].includes(e.type)) continue;
    skips = 0;
    if (e.type === "retry" || e.help) steps = Math.max(0, steps - 1);
    else if (e.time >= next) steps = Math.min(3, steps + 1);
    next = e.time + [1, 1, 2, 3][steps] * 86400000 * interval;
    last = e.kind;
  }
  return { steps, next, last, skips };
}
export function suggest(events, settings, available, kind, now = Date.now()) {
  const candidates = settings.topics
    .filter((t) => available.includes(t))
    .map((topic) => ({ topic, ...progress(events, topic, settings.interval) }));
  const priority = (t) =>
    t.next > now ? 4 : t.next ? (t.last === kind ? 1 : 0) : 2;
  // Prefer a new activity's natural hook when no earlier concept is due.
  const order =
    kind === "Tuin"
      ? ["Breuken", "Procenten"]
      : kind === "Pizza"
        ? ["Geld", "Delen"]
        : ["Oppervlakte", "Omtrek"];
  candidates.sort(
    (a, b) =>
      [...order, ...settings.topics].indexOf(a.topic) -
      [...order, ...settings.topics].indexOf(b.topic),
  );
  return candidates
    .filter((t) => t.next <= now)
    .sort((a, b) => priority(a) - priority(b))[0];
}

// Amounts are in cents. Each price divides evenly across all shares and discounts.
export function challenge(topic, item, round) {
  const people = 3 + (round % 4);
  const n = people * (2 + (round % 3));
  const price = round % 9 === 0 ? 275 : 100 + 25 * (round % 9);
  const cost = n * price;
  const values = { item, n, price: euros(price), people };
  const subtotal = n + " × " + euros(price);
  function task(question, hint, answer, formula, extra = {}) {
    return {
      question: format(question, { ...values, ...extra }),
      hint: tr(hint),
      answer,
      formula,
      explanation:
        formula +
        " = " +
        (topic === "Vermenigvuldigen" ? answer : euros(answer)),
    };
  }
  switch (topic) {
    case "Geld": {
      const cash = (Math.floor(cost / 1000) + 1) * 1000;
      return task(
        "Je koopt {n} {item} voor {price} per stuk. Je betaalt met {cash}. Hoeveel krijg je terug?",
        "Bereken eerst de totale prijs. Trek die af van wat je betaalt.",
        cash - cost,
        euros(cash) + " − (" + subtotal + ")",
        { cash: euros(cash) },
      );
    }
    case "Delen":
      return task(
        "{people} vrienden kopen samen {n} {item} voor {price} per stuk. Ze delen de kosten eerlijk. Wat betaalt ieder?",
        "Bereken de totale prijs en deel die door het aantal vrienden.",
        cost / people,
        "(" + subtotal + ") ÷ " + people,
      );
    case "Vermenigvuldigen": {
      const size = 4 + (round % 6),
        away = 5 + (round % 7);
      return task(
        "Pip heeft {n} groepjes van {size} {item}. Pip geeft er {away} weg. Hoeveel blijven er over?",
        "Vermenigvuldig eerst. Trek er daarna af wat Pip weggeeft.",
        n * size - away,
        n + " × " + size + " − " + away,
        { size, away },
      );
    }
    case "Korting": {
      const discount = [10, 20, 25, 30][round % 4];
      const full = n * 200;
      return task(
        "{n} {item} kosten {price} per stuk. Je krijgt {discount}% korting op het totaal. Wat betaal je?",
        "Bereken de prijs zonder korting. Bereken dan de korting en trek die af.",
        (full * (100 - discount)) / 100,
        n + " × " + euros(200) + " × " + (100 - discount) + "%",
        { price: euros(200), discount },
      );
    }
  }
}
