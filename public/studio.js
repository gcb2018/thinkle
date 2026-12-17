import { localSize } from "./terrain.js";
import { extras } from "./catalog.js";
import { targets, label, equivalent, euros, parseCents } from "./learning.js";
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
  const objects = plurals[o.kind];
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
    ? meal.unit
    : pizza
      ? "punten"
      : garden
        ? "bloemen"
        : "sterren";
  const name =
    objects ||
    (snack ? meal.unit : pizza ? "pizza" : garden ? "tuin" : "vloer");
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
    info.textContent = selected.size + " van " + whole + " · " + unit;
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
    if (topic === "Korting")
      return (
        (snack ? "De hele schaal kost " : "De hele pizza kost ") +
        euros(cost) +
        ". Vandaag krijg je " +
        discount +
        "% korting. Wat betaal je nu?"
      );
    if (topic === "Geld")
      return (
        quantity +
        " " +
        (objects || meal.unit) +
        " kosten " +
        euros(price) +
        " per stuk. Wat betaal je samen?"
      );
    if (topic === "Delen")
      return (
        (objects
          ? "Een set " + objects + " kost "
          : snack
            ? "De schaal kost "
            : "De pizza kost ") +
        euros(cost) +
        ". Jullie delen de rekening met " +
        groups +
        " personen. Hoeveel betaalt ieder?"
      );
    if (topic === "Vermenigvuldigen" && objects)
      return (
        quantity +
        (extras[o.kind]?.outside || ["Boom", "Pad"].includes(o.kind)
          ? " tuinen krijgen elk 2 "
          : " huizen krijgen elk 2 ") +
        objects +
        ". Hoeveel " +
        objects +
        " zijn dat samen?"
      );
    if (topic === "Vermenigvuldigen")
      return (
        quantity +
        " borden krijgen elk 2 " +
        (snack ? unit : "tomaatjes") +
        ". Hoeveel heb je nodig?"
      );
    if (topic === "Breuken" && turn % 4 === 3 && whole % 5 === 0)
      return "Kies twee keer 1/5 van de " + name + ".";
    const target = label(goal, whole, topic);
    if (snack) return "Kies " + target + " van de " + unit + " voor Pip.";
    return pizza
      ? "Kies " + target + " van de pizza voor Pip."
      : garden
        ? "Plant bloemen op " + target + " van je tuin."
        : "Maak een sterrenpatroon op " + target + " van de vloer.";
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
        return say("Vul een bedrag of aantal in, bijvoorbeeld 2,50 of 4.");
      expected = topic === "Vermenigvuldigen" ? quantity * 2 : goalPrice;
    }
    solved = actual === expected;
    learning.result(solved);
    if (solved) update();
    flash(
      solved,
      solved ? "Dat klopt!" : actual < expected ? "Nog te weinig" : "Te veel",
      (m) => {
        if (pizza || money) return m.position.y > 1;
        const i = m.userData.index;
        return i != null && (actual === 0 || selected.has(i));
      },
    );
    grid.dataset.result = solved ? "yes" : "no";
    setTimeout(() => delete grid.dataset.result, 1500);
    if (solved) {
      const explanation =
        topic === "Korting"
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
      say("Gelukt! " + explanation);
      checkBtn.remove();
      if (answer) answer.disabled = true;
      btn(row(), "Nog een idee", () => {
        turn++;
        init();
      });
    } else {
      say(
        money
          ? (actual < expected ? "Dat is te weinig. " : "Dat is te veel. ") +
              (topic === "Delen"
                ? "Zijn alle delen even groot?"
                : "Bekijk de groepjes nog eens.")
          : actual < goal
            ? "Je hebt nog te weinig gekozen. Klik er iets bij."
            : "Je hebt te veel gekozen. Klik iets weg.",
      );
    }
  }
  function hint() {
    if (solved) return say("Sla je ontwerp op of probeer iets anders.");
    learning.hint();
    assist++;
    if (money) {
      if (topic === "Korting") {
        say(
          assist === 1
            ? "Bereken eerst hoeveel geld er af gaat."
            : "Verdeel de prijs in " +
                100 / discount +
                " gelijke delen. Haal er één af.",
        );
        return;
      }
      if (topic === "Delen")
        say(
          "Verdeel het bedrag in " +
            groups +
            " gelijke delen. Reken in centen.",
        );
      else say("Begin met twee groepjes. Hoeveel groepjes komen er nog bij?");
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
      "Verdeel het geheel in " +
        denom +
        " gelijke groepen. Ik heb de eerste groep omlijnd.",
    );
    for (let i = 0; i < whole / denom; i++)
      grid.children[i].classList.add("sample");
    if (assist >= 2)
      say(
        "Eén groep heeft " +
          whole / denom +
          " vakjes. Je zoekt " +
          label(goal, whole, "Breuken") +
          " van het geheel.",
      );
  }
  function init() {
    document.getElementById("feedback").hidden = true;
    order();
    learning.start(o, topic);
    selected.clear();
    solved = false;
    assist = 0;
    preview = false;
    goal =
      topic === "Breuken" && turn % 4 === 3 && whole % 5 === 0
        ? (2 * whole) / 5
        : choices[turn % choices.length];
    panel.replaceChildren();
    add("small", topic + " · " + name);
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
        "Kies eerst één vakje. Met Vergelijk zie je hoeveel dat is.",
      );
    say(question.textContent);
    grid = add("div", "");
    grid.className = pizza ? "pizza" : "patch";
    grid.style.setProperty("--cols", snack ? 5 : localSize(o).w);
    if (snack) grid.classList.add("snacks");
    if (meal || !money)
      for (let i = 0; i < whole; i++) {
        const b = btn(grid, snack ? meal.icon : "", () => toggle(i));
        b.setAttribute(
          "aria-label",
          (snack ? "Stuk " : pizza ? "Punt " : "Vak ") + (i + 1),
        );
        if (pizza) b.style.setProperty("--i", i);
        if (money) {
          b.disabled = true;
          if (i < (["Delen", "Korting"].includes(topic) ? 10 : quantity))
            selected.add(i);
        }
      }
    if (topic === "Korting") {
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
          ? objects || (snack ? unit : "tomaatjes")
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
        say("De balk laat jouw deel van het geheel zien.");
      });
    if (!money)
      btn(row(), meal ? "Serveer" : "Bewaar ontwerp", () =>
        finish([...selected]),
      );
    btn(panel, "Verder spelen", leave);
  }
  init();
  return { toggle, hint };
}
