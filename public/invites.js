import { tr } from "./language.js";
import { food } from "./math.js";
import { available } from "./studio.js";
const $ = (id) => document.getElementById(id);
export function invitations({ learning, pip, cam, objects, open, start }) {
  const bubble = $("invite");
  let lastAction = performance.now(),
    next = lastAction + 14000,
    expires = 0,
    index = 0,
    current = null,
    lastTopic = "";
  const cooldown = { Rustig: 105000, Balans: 65000, Focus: 35000 };
  function hide() {
    bubble.hidden = true;
    current = null;
  }
  function busy() {
    lastAction = performance.now();
    hide();
  }
  function soon() {
    busy();
    next = Math.min(next, lastAction + 3500);
  }
  function show(o, topic) {
    const text = {
      Breuken:
        o?.kind === "Tuin"
          ? tr("Zullen we een deel van je tuin vol bloemen zetten?")
          : o?.kind === "Pizza"
            ? tr("Wil je een stukje pizza met me delen?")
            : tr("Maken we een sterrenpatroon op een deel van de vloer?"),
      Geld: tr("Wat kost onze bestelling bij de pizzeria?"),
      Delen: tr("Delen we de rekening van onze pizza?"),
      Vermenigvuldigen: tr(
        "Help je de borden voor ons pizzafeest klaarzetten?",
      ),
      Korting: tr("Er is korting op pizza! Wat betalen we nu?"),
      Procenten:
        o?.kind === "Tuin"
          ? tr("Kun je een percentage van de tuin laten bloeien?")
          : o?.kind === "Pizza"
            ? tr("Welk percentage van de pizza zullen we delen?")
            : tr("Versier je een percentage van de vloer?"),
      Kommagetallen: tr("Ik heb een kommagetal. Kun jij dat deel laten zien?"),
      Oppervlakte:
        tr("Hoeveel vierkante tegels passen er precies in je ") +
        tr(o?.kind || "").toLowerCase() +
        "?",
      Omtrek:
        o?.kind === "Tuin"
          ? tr("Hoeveel hek hebben we nodig om de tuin?")
          : tr("Hoelang wordt een lint om je ") +
            tr(o?.kind || "").toLowerCase() +
            "?",
    };
    if (food[o?.kind] && o.kind !== "Pizza") {
      const name = tr(food[o.kind].unit);
      text.Breuken =
        tr("Welke ") + name + tr(" mag ik? Zullen we eerlijk delen?");
      text.Procenten =
        tr("Welk percentage van de ") + name + tr(" geef je mij?");
      text.Geld = tr("Hoeveel kosten de ") + name + tr(" samen?");
      text.Delen = tr("Delen we de rekening voor de ") + name + "?";
      text.Vermenigvuldigen =
        tr("Hoeveel ") + name + tr(" hebben we voor alle borden nodig?");
      text.Korting =
        tr("De ") + name + tr(" zijn in de aanbieding! Wat betaal je nu?");
    }
    current = { o, topic };
    $("prompt").textContent = o
      ? text[topic]
      : topic === "Tuin"
        ? tr("Zullen we hier een bloementuin aanleggen?")
        : tr("Zin in een pizzafeest op het eiland?");
    $("accept").onclick = () => {
      hide();
      if (o) open(o, topic);
      else start(topic);
    };
    $("later").onclick = () => {
      if (o) learning.decline(o, topic);
      hide();
    };
    bubble.hidden = false;
    expires = performance.now() + 24000;
    lastTopic = topic;
    next = performance.now() + cooldown[learning.settings.intensity];
  }
  function ask(o) {
    const list = available(o);
    show(o, list[index++ % list.length]);
  }
  function idle(blocked, t) {
    if (blocked) {
      if (current) hide();
      lastAction = t;
      return;
    }
    if (current && t >= expires) hide();
    if (
      !current &&
      t >= next &&
      t - lastAction > 3200 &&
      learning.settings.intensity !== "Uit"
    ) {
      next = t + 8000;
      const list = objects().filter((o) => !o.small || food[o.kind]);
      for (const o of list) {
        const opt = available(o);
        const choice =
          learning.opportunity(
            o,
            opt.filter((x) => x !== lastTopic),
          ) || learning.opportunity(o, opt);
        if (choice) {
          show(o, choice.topic);
          break;
        }
      }
      if (!list.length && learning.settings.topics.length)
        show(null, index++ % 2 ? "Pizza" : "Tuin");
    }
    if (!current) return;
    if (current.placed) return;
    current.placed = true;
    const v = pip.getWorldPosition(pip.position.clone()).project(cam);
    bubble.style.left =
      Math.max(138, Math.min(innerWidth - 150, ((v.x + 1) * innerWidth) / 2)) +
      "px";
    bubble.style.top =
      Math.max(
        212,
        Math.min(innerHeight - 140, ((1 - v.y) * innerHeight) / 2 - 26),
      ) + "px";
  }
  return { idle, busy, soon, ask };
}
