import { tr, format } from "./language.js";
import { localSize } from "./terrain.js";
import { extras } from "./catalog.js";
import {
  challenging,
  challenge,
  targets,
  label,
  equivalent,
  euros,
  parseCents,
} from "./learning.js";
import { food, partsCount } from "./math.js";
export { partsCount };
const plurals = {
  ...Object.fromEntries(Object.entries(extras).map(([k, v]) => [k, v.plural])),
  Lamp: "lampen",
  Boom: "bomen",
  Tafel: "tafels",
  Bank: "banken",
  Bed: "bedden",
  Pad: "paden",
};
export function available(o) {
  if (plurals[o.kind]) return ["Geld", "Vermenigvuldigen", "Delen"];
  const n = partsCount(o);
  const list = food[o.kind]
    ? ["Geld", "Delen", "Vermenigvuldigen", "Korting"]
    : ["Oppervlakte", "Omtrek"];
  if (n > 1) list.push("Breuken");
  if (targets(n, "Procenten").length) list.push("Procenten", "Kommagetallen");
  return list;
}
export function activity(o, topic, ctx) {
  const objects = tr(plurals[o.kind]);
  const meal = food[o.kind],
    snack = meal && o.kind !== "Pizza";
  const pizza = o.kind === "Pizza",
    garden = o.kind === "Tuin";
  const {
    btn,
    add,
    row,
    learning,
    say,
    draw,
    marks,
    flash,
    finish,
    leave,
    panel,
  } = ctx;
  const whole = partsCount(o),
    stats = learning.stats(topic);
  const money = ["Geld", "Vermenigvuldigen", "Delen", "Korting"].includes(
    topic,
  );
  const choices = targets(whole, topic);
  let turn = stats.skips >= 2 ? 0 : stats.steps;
  let selected = new Set(),
    goal,
    solved = false,
    assist = 0,
    grid,
    info,
    answer,
    legend,
    preview,
    question,
    checkBtn;
  const unit = snack
    ? tr(meal.unit)
    : pizza
      ? tr("punten")
      : garden
        ? tr("bloemen")
        : tr("sterren");
  const name =
    objects ||
    (snack
      ? tr(meal.unit)
      : pizza
        ? "pizza"
        : garden
          ? tr("tuin")
          : tr("vloer"));
  let hard, problem, taken;
  let price, quantity, cost, groups, goalPrice, discount;
  function order() {
    price = [250, 125, 175, 350][turn % 4];
    quantity = [4, 6, 3, 8][turn % 4];
    cost =
      topic === "Korting"
        ? [1000, 2000, 1600, 1200][turn % 4]
        : price * quantity;
    groups = [2, 5][turn % 2];
    discount = [10, 25, 50, 20][turn % 4];
    goalPrice =
      topic === "Delen"
        ? cost / groups
        : topic === "Korting"
          ? (cost * (100 - discount)) / 100
          : cost;
  }
  const update = () => {
    marks.clear();
    for (const i of selected) marks.add(i);
    for (const [i, b] of [...grid.children].entries()) {
      b.classList.toggle("picked", selected.has(i));
      b.setAttribute("aria-pressed", String(selected.has(i)));
    }
    info.textContent = selected.size + tr(" van ") + whole + " · " + unit;
    legend.textContent =
      solved || preview ? equivalent(selected.size, whole) : "";
    if (legend.textContent) {
      const track = add("div", "", legend);
      track.className = "track";
      const bar = add("div", "", track);
      bar.style.width = (selected.size / whole) * 100 + "%";
      const ends = add("small", "", legend);
      ends.style = "display:flex;justify-content:space-between";
      add("span", "0", ends);
      add("span", "1", ends);
    }
    draw();
  };
  function toggle(i) {
    if (money || solved || i < 0 || i >= whole) return;
    selected.has(i) ? selected.delete(i) : selected.add(i);
    preview = false;
    update();
  }
  function prompt() {
    if (problem) return problem.question;
    if (hard)
      return format(
        meal
          ? "Pip eet {part} van de {item}. Kies alles wat overblijft."
          : "Pip gebruikt {part} van het geheel. Kies alle vakjes die overblijven.",
        { part: label(taken, whole, topic), item: name },
      );
    if (topic === "Korting")
      return (
        (snack ? tr("De hele schaal kost ") : tr("De hele pizza kost ")) +
        euros(cost) +
        tr(". Vandaag krijg je ") +
        discount +
        tr("% korting. Wat betaal je nu?")
      );
    if (topic === "Geld")
      return (
        quantity +
        " " +
        (objects || tr(meal.unit)) +
        tr(" kosten ") +
        euros(price) +
        tr(" per stuk. Wat betaal je samen?")
      );
    if (topic === "Delen")
      return (
        (objects
          ? tr("Een set ") + objects + tr(" kost ")
          : snack
            ? tr("De schaal kost ")
            : tr("De pizza kost ")) +
        euros(cost) +
        tr(". Jullie delen de rekening met ") +
        groups +
        tr(" personen. Hoeveel betaalt ieder?")
      );
    if (topic === "Vermenigvuldigen" && objects)
      return (
        quantity +
        (extras[o.kind]?.outside || ["Boom", "Pad"].includes(o.kind)
          ? tr(" tuinen krijgen elk 2 ")
          : tr(" huizen krijgen elk 2 ")) +
        objects +
        tr(". Hoeveel ") +
        objects +
        tr(" zijn dat samen?")
      );
    if (topic === "Vermenigvuldigen")
      return (
        quantity +
        tr(" borden krijgen elk 2 ") +
        (snack ? unit : tr("tomaatjes")) +
        tr(". Hoeveel heb je nodig?")
      );
    if (topic === "Breuken" && turn % 4 === 3 && whole % 5 === 0)
      return tr("Kies twee keer 1/5 van de ") + name + ".";
    const target = label(goal, whole, topic);
    if (snack)
      return tr("Kies ") + target + tr(" van de ") + unit + tr(" voor Pip.");
    return pizza
      ? tr("Kies ") + target + tr(" van de pizza voor Pip.")
      : garden
        ? tr("Plant bloemen op ") + target + tr(" van je tuin.")
        : tr("Maak een sterrenpatroon op ") + target + tr(" van de vloer.");
  }
  function verify() {
    if (solved) return;
    let actual = selected.size,
      expected = goal;
    if (money) {
      actual =
        topic === "Vermenigvuldigen"
          ? Number(answer.value)
          : parseCents(answer.value);
      if (
        !answer.value.trim() ||
        actual === null ||
        actual < 0 ||
        !Number.isInteger(actual)
      )
        return say(tr("Vul een bedrag of aantal in, bijvoorbeeld 2,50 of 4."));
      expected =
        problem?.answer ??
        (topic === "Vermenigvuldigen" ? quantity * 2 : goalPrice);
    }
    solved = actual === expected;
    learning.result(solved, actual, expected);
    if (solved) update();
    flash(
      solved,
      solved
        ? tr("Dat klopt!")
        : actual < expected
          ? tr("Nog te weinig")
          : tr("Te veel"),
      (m) => {
        if (pizza || money) return m.position.y > 1;
        const i = m.userData.index;
        return i != null && (actual === 0 || selected.has(i));
      },
    );
    grid.dataset.result = solved ? "yes" : "no";
    setTimeout(() => delete grid.dataset.result, 1500);
    if (solved) {
      const explanation = problem
        ? problem.explanation
        : topic === "Korting"
          ? euros(cost) +
            " − " +
            euros(cost - goalPrice) +
            " = " +
            euros(goalPrice)
          : topic === "Delen"
            ? euros(cost) + " ÷ " + groups + " = " + euros(goalPrice)
            : topic === "Geld"
              ? quantity + " × " + euros(price) + " = " + euros(cost)
              : money
                ? quantity + " × 2 = " + expected
                : equivalent(goal, whole);
      say(tr("Gelukt! ") + explanation);
      checkBtn.remove();
      if (answer) answer.disabled = true;
      btn(row(), tr("Nog een idee"), () => {
        turn++;
        init();
      });
    } else {
      say(
        problem
          ? problem.hint
          : money
            ? (actual < expected
                ? tr("Dat is te weinig. ")
                : tr("Dat is te veel. ")) +
              (topic === "Delen"
                ? tr("Zijn alle delen even groot?")
                : tr("Bekijk de groepjes nog eens."))
            : actual < goal
              ? tr("Je hebt nog te weinig gekozen. Klik er iets bij.")
              : tr("Je hebt te veel gekozen. Klik iets weg."),
      );
    }
  }
  function hint() {
    if (solved) return say(tr("Sla je ontwerp op of probeer iets anders."));
    learning.hint();
    assist++;
    if (problem)
      return say(assist === 1 ? problem.hint : problem.formula + " = ?");
    if (hard && assist === 1)
      return say(
        tr("Bereken eerst hoeveel Pip neemt. Trek dat af van het geheel."),
      );
    if (money) {
      if (topic === "Korting") {
        say(
          assist === 1
            ? tr("Bereken eerst hoeveel geld er af gaat.")
            : tr("Verdeel de prijs in ") +
                100 / discount +
                tr(" gelijke delen. Haal er één af."),
        );
        return;
      }
      if (topic === "Delen")
        say(
          tr("Verdeel het bedrag in ") +
            groups +
            tr(" gelijke delen. Reken in centen."),
        );
      else
        say(tr("Begin met twee groepjes. Hoeveel groepjes komen er nog bij?"));
      if (assist === 2)
        add(
          "p",
          topic === "Delen"
            ? euros(cost) + " ÷ " + groups + " = ?"
            : quantity +
                " × " +
                (topic === "Geld" ? euros(price) : "2") +
                " = ?",
        );
      return;
    }
    const denom = Number(label(goal, whole, "Breuken").split("/")[1]);
    say(
      tr("Verdeel het geheel in ") +
        denom +
        tr(" gelijke groepen. Ik heb de eerste groep omlijnd."),
    );
    for (let i = 0; i < whole / denom; i++)
      grid.children[i].classList.add("sample");
    if (assist >= 2)
      say(
        tr("Eén groep heeft ") +
          whole / denom +
          tr(" vakjes. Je zoekt ") +
          label(goal, whole, "Breuken") +
          tr(" van het geheel."),
      );
  }
  function init() {
    document.getElementById("feedback").hidden = true;
    const wins = learning.successes(topic);
    hard = challenging(learning.settings.difficulty, wins);
    problem =
      hard && money ? challenge(topic, objects || tr(meal.unit), wins) : null;
    order();
    learning.start(o, topic, hard);
    selected.clear();
    solved = false;
    assist = 0;
    preview = false;
    goal =
      topic === "Breuken" && turn % 4 === 3 && whole % 5 === 0
        ? (2 * whole) / 5
        : choices[turn % choices.length];
    if (hard && !money) {
      taken = choices[wins % choices.length];
      goal = whole - taken;
    }
    panel.replaceChildren();
    if (hard) add("strong", tr("Uitdaging") + " · ");
    add("small", tr(topic) + " · " + name);
    add(
      "h2",
      snack || objects
        ? o.kind
        : pizza
          ? "Pizzafeest"
          : garden
            ? "Bloementuin"
            : "Sterrenvloer",
    );
    question = add("p", prompt());
    if (stats.skips >= 2 && !money)
      add(
        "small",
        tr("Kies eerst één vakje. Met Vergelijk zie je hoeveel dat is."),
      );
    say(question.textContent);
    grid = add("div", "");
    grid.className = pizza ? "pizza" : "patch";
    grid.style.setProperty("--cols", snack ? 5 : localSize(o).w);
    if (snack) grid.classList.add("snacks");
    if (!problem && (meal || !money))
      for (let i = 0; i < whole; i++) {
        const b = btn(grid, snack ? meal.icon : "", () => toggle(i));
        b.setAttribute(
          "aria-label",
          (snack ? tr("Stuk ") : pizza ? tr("Punt ") : tr("Vak ")) + (i + 1),
        );
        if (pizza) b.style.setProperty("--i", i);
        if (money) {
          b.disabled = true;
          if (i < (["Delen", "Korting"].includes(topic) ? 10 : quantity))
            selected.add(i);
        }
      }
    if (problem) grid.hidden = true;
    else if (topic === "Korting") {
      const r = row();
      add("span", euros(cost), r);
      add("b", "−" + discount + "%", r);
    } else if (money && topic !== "Delen") {
      const g = add("div", "");
      g.className = "plates";
      for (let i = 0; i < quantity; i++)
        add(
          "span",
          topic === "Geld"
            ? euros(price)
            : snack
              ? meal.icon.repeat(2)
              : objects
                ? "••"
                : "🍅🍅",
          g,
        );
    }
    info = add("small", "");
    if (money) {
      info.hidden = true;
      const r = row();
      answer = add("input", "", r);
      answer.id = "priceAnswer";
      answer.inputMode = "decimal";
      answer.placeholder = "?";
      add(
        "span",
        topic === "Vermenigvuldigen"
          ? objects ||
              (snack ? unit : problem ? tr(meal.unit) : tr("tomaatjes"))
          : "euro",
        r,
      );
      answer.onkeydown = (e) => {
        if (e.key === "Enter") verify();
      };
    }
    legend = add("div", "");
    legend.className = "legend";
    update();
    const r = row();
    checkBtn = btn(r, "Controleer", verify, "go");
    if (!money)
      btn(r, "Vergelijk", () => {
        learning.check();
        preview = true;
        update();
        say(tr("De balk laat jouw deel van het geheel zien."));
      });
    if (!money)
      btn(row(), meal ? "Serveer" : tr("Bewaar ontwerp"), () =>
        finish([...selected]),
      );
    btn(panel, tr("Verder spelen"), leave);
  }
  init();
  return { toggle, hint };
}
