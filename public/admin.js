import { topics, progress } from "./learning.js";
let password;
const main = document.querySelector("main");
const form = document.querySelector("form");
const add = (el, t, text) => {
  const a = document.createElement(t);
  a.textContent = text;
  el.append(a);
  return a;
};
const button = (el, text, fn) => (add(el, "button", text).onclick = fn);
async function api(data) {
  const r = await fetch("/admin", {
    method: data ? "POST" : "GET",
    headers: { "X-Parent": password },
    body: JSON.stringify(data),
  });
  if (!r.ok)
    throw Error(
      "Controleer je wachtwoord en je verbinding met het thuisnetwerk. Bij een gewijzigde wereld, laad de pagina opnieuw.",
    );
  return r.json();
}
function select(el, options, value) {
  const box = add(el, "select", "");
  for (const n of options) add(box, "option", n);
  box.value = value;
  return box;
}
async function load(data) {
  try {
    if (data) await api(data);
    const { settings, plots, ideas, model } = await api();
    form.hidden = true;
    main.replaceChildren();
    button(main, "Afmelden", () => location.reload());
    const s = add(main, "section", "");
    add(s, "h2", "Uitnodigingen van Pip");
    add(
      s,
      "p",
      model
        ? "Taalmodel · MiniLM op de Mac mini"
        : "Lokale woordenlijst zonder taalmodel",
    );
    const requests = select(
      add(s, "label", "Taalmodel per minuut per apparaat"),
      [0, 5, 10, 20, 40, 60],
      settings.requests ?? 20,
    );
    add(
      s,
      "p",
      "Kies de onderwerpen die Pip aanbiedt. De speler kan zelf alle gereedschappen blijven gebruiken. Wijzigingen gelden na herladen.",
    );
    const checks = topics.map((t) => {
      const box = add(add(s, "label", t), "input", "");
      box.type = "checkbox";
      box.checked = settings.topics.includes(t);
      return box;
    });
    add(s, "hr", "");
    const mode = select(
      add(s, "label", "Intensiteit"),
      ["Uit", "Rustig", "Balans", "Focus"],
      settings.intensity,
    );
    const spacing = select(
      add(s, "label", "Herhaalinterval ×"),
      [1, 2, 3],
      settings.interval,
    );
    const verify = add(add(s, "label", "Controle aanmoedigen"), "input", "");
    verify.type = "checkbox";
    verify.checked = settings.verification;
    button(s, "Opslaan", () =>
      load({
        action: "settings",
        settings: {
          requests: +requests.value,
          intensity: mode.value,
          interval: +spacing.value,
          verification: verify.checked,
          topics: topics.filter((_, i) => checks[i].checked),
        },
      }),
    );
    const inbox = add(main, "section", "");
    add(inbox, "h2", "Bouwideeën (" + ideas.length + ")");
    for (const { feature, status } of ideas) {
      const r = add(inbox, "p", feature + " · " + status + " ");
      for (const v of ["Goedgekeurd", "Later", "Afgewezen"])
        button(r, v, () => load({ action: "review", feature, status: v }));
      button(r, "Exporteer", () => {
        const a = add(r, "a", "");
        a.href = URL.createObjectURL(
          new Blob([
            JSON.stringify({
              feature,
              status,
              request: prompt("Ontwikkelverzoek", feature),
              deployment: "separate parental review",
            }),
          ]),
        );
        a.download = "idee.json";
        a.click();
        URL.revokeObjectURL(a.href);
        a.remove();
      });
    }
    add(
      main,
      "p",
      "Laatste 500 gebeurtenissen per eiland. Zelf gecontroleerd betekent dat een telhulpmiddel vóór een hint is gebruikt. Dit zegt niets over intelligentie of beheersing.",
    );
    for (const p of plots) {
      const section = add(main, "section", "");
      add(section, "h2", "Eiland " + p.id.slice(0, 6) + " · versie " + p.rev);
      const t = add(section, "table", "");
      const header = add(t, "tr", "");
      for (const col of [
        "Onderwerp",
        "Gelukt",
        "Met hint",
        "Zelf gecontroleerd",
        "Overgeslagen",
        "Opnieuw vanaf",
      ])
        add(header, "th", col);
      for (const topic of topics) {
        const records = p.events.filter((e) => e.topic === topic);
        if (!records.length) continue;
        const next = progress(records, topic, settings.interval).next;
        const r = add(t, "tr", "");
        for (const value of [
          topic,
          records.filter((e) => e.type === "success").length,
          records.filter((e) => e.type === "success" && e.help).length,
          records.filter((e) => e.type === "inspect" && e.check === "zelf")
            .length,
          records.filter((e) => e.type === "skip").length,
          next ? new Date(next).toLocaleDateString("nl-NL") : "—",
        ])
          add(r, "td", value);
      }
      const log = add(section, "details", "");
      add(log, "summary", "Activiteit");
      for (const e of p.events.reverse())
        add(
          log,
          "div",
          [
            new Date(e.time).toLocaleString("nl-NL"),
            e.kind,
            e.topic,
            e.type,
          ].join(" · "),
        );
      button(
        section,
        "Wis leergegevens",
        () =>
          confirm("Alle leergegevens van dit eiland wissen?") &&
          load({ action: "delete", plot: p.id }),
      );
      if (p.versions.length) {
        const v = select(section, p.versions, p.versions[0]);
        button(
          section,
          "Herstel versie",
          () =>
            confirm("Sluit het spel eerst. Deze versie herstellen?") &&
            load({
              action: "restore",
              plot: p.id,
              rev: +v.value,
              expected: p.rev,
            }),
        );
      }
    }
  } catch (e) {
    alert(e.message);
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  password = form.querySelector("input").value;
  form.reset();
  load();
};
