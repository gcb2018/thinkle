import { a } from "./admin-language.js";
import { english, locale, switchLanguage } from "./language.js";
import { reports } from "./reports.js";
const ask = (text, value = "") => window.prompt(a(text), value);
const confirm = (text) => window.confirm(a(text));
import { difficulties, topics, progress } from "./learning.js";
let password;
const main = document.querySelector("main");
const form = document.querySelector("form");
const add = (el, t, text) => {
  const node = document.createElement(t);
  node.textContent = a(text);
  el.append(node);
  return node;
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
  for (const n of options) add(box, "option", n).value = n;
  box.value = value;
  return box;
}
let page = "Overzicht";
const aside = document.querySelector("aside");
const views = reports({
  main,
  api,
  add,
  button,
  select,
  ask,
  confirm,
  load,
  current: () => page,
});
const labels = Array.from(
  form.querySelectorAll("h1,p,button,small"),
  (node) => [node, node.textContent.trim().replace(/\s+/g, " ")],
);
function languagePicker(el) {
  const lang = add(el, "button", "");
  lang.type = "button";
  lang.className = "flag";
  lang.title = english ? "Nederlands" : "English";
  lang.setAttribute("aria-label", lang.title);
  const img = add(lang, "img", "");
  img.src = english ? "/nl.svg" : "/gb.svg";
  img.alt = "";
  lang.onclick = () => {
    switchLanguage();
    translateLogin();
    if (form.hidden) load();
  };
}
function translateLogin() {
  document.title = a("Thinkle · Ouders");
  document.documentElement.lang = english ? "en" : "nl";
  for (const [node, text] of labels) node.textContent = a(text);
  for (const attr of ["aria-label", "placeholder"])
    form.querySelector("input").setAttribute(attr, a("Ouderwachtwoord"));
  form.querySelector(".flag")?.remove();
  languagePicker(form);
}
translateLogin();
let timeout;
function resetTimer() {
  clearTimeout(timeout);
  if (password) timeout = setTimeout(() => location.reload(), 15 * 60 * 1000);
}
for (const type of ["pointerdown", "keydown"])
  window.addEventListener(type, resetTimer);
async function load(data) {
  try {
    if (data) await api(data);
    const result = await api();
    const { settings, plots, ideas, model, nicknames } = result;
    const player = (id) =>
      (nicknames[id] ? nicknames[id] + " · " : "") +
      a("Eiland ") +
      id.slice(0, 6);
    form.hidden = true;
    resetTimer();
    main.replaceChildren();
    aside.hidden = false;
    aside.replaceChildren();
    add(aside, "b", "Thinkle");
    languagePicker(aside);
    for (const [group, items] of [
      ["Statistieken", ["Overzicht", "Leerinzichten", "Spelers", "Apparaten"]],
      ["Spelbeheer", ["Leergegevens", "Bouwideeën", "Instellingen"]],
      ["Account", ["Afmelden"]],
    ]) {
      add(aside, "small", group);
      for (const item of items) {
        const btn = add(aside, "button", item);
        btn.dataset.icon = {
          Overzicht: "▦",
          Leerinzichten: "↗",
          Spelers: "♙",
          Apparaten: "▣",
          Leergegevens: "☷",
          Bouwideeën: "◇",
          Instellingen: "⚙",
          Afmelden: "↪",
        }[item];
        btn.setAttribute("aria-label", a(item));
        if (item === page) btn.setAttribute("aria-current", "page");
        btn.onclick = () => {
          if (item === "Afmelden") return location.reload();
          page = item;
          load();
        };
      }
    }
    const head = add(main, "header", "");
    add(head, "h1", page);
    if (page === "Leerinzichten") {
      button(head, "Verversen", () => load());
      return views.insights(result, player);
    }
    if (["Overzicht", "Spelers", "Apparaten"].includes(page)) {
      button(head, "Verversen", () => load());
      return views.analytics(result, player);
    }
    if (page === "Instellingen") {
      const s = add(main, "section", "");
      add(s, "h2", "Uitnodigingen van Pip");
      add(
        s,
        "p",
        model
          ? "Lokaal taalmodel · MiniLM"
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
      const difficulty = select(
        add(s, "label", "Rekenniveau"),
        difficulties,
        settings.difficulty ?? "Automatisch",
      );
      add(
        s,
        "p",
        "Opwarmen geeft korte sommen. Automatisch begint per onderwerp eenvoudig en geeft na een goed antwoord meer stappen. Uitdaging geeft meteen moeilijkere sommen. Dit geldt voor alle eilanden na herladen.",
      );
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
      add(s, "hr", "");
      const track = add(
        add(s, "label", "Speeltijd en leergegevens bijhouden"),
        "input",
        "",
      );
      track.type = "checkbox";
      track.checked = settings.analytics !== false;
      const retention = select(
        add(s, "label", "Bewaartermijn in dagen"),
        [7, 30, 90],
        settings.retention ?? 30,
      );
      add(s, "p", "Kortere termijnen verwijderen oudere gegevens direct.");
      button(s, "Opslaan", () =>
        load({
          action: "settings",
          settings: {
            analytics: track.checked,
            retention: +retention.value,
            difficulty: difficulty.value,
            requests: +requests.value,
            intensity: mode.value,
            interval: +spacing.value,
            verification: verify.checked,
            topics: topics.filter((_, i) => checks[i].checked),
          },
        }),
      );
      return;
    }
    if (page === "Bouwideeën") {
      const inbox = add(main, "section", "");
      add(inbox, "h2", a("Bouwideeën") + " (" + ideas.length + ")");
      for (const { feature, status } of ideas) {
        const r = add(inbox, "p", a(feature) + " · " + a(status) + " ");
        for (const v of ["Goedgekeurd", "Later", "Afgewezen"])
          button(r, v, () => load({ action: "review", feature, status: v }));
        button(r, "Exporteer", () => {
          const a = add(r, "a", "");
          a.href = URL.createObjectURL(
            new Blob([
              JSON.stringify({
                feature,
                status,
                request: ask("Ontwikkelverzoek", feature),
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
      if (!ideas.length) add(inbox, "p", "Nog geen ideeën ontvangen.");
      return;
    }
    add(
      main,
      "p",
      "Laatste 500 gebeurtenissen per eiland. Zelf gecontroleerd betekent dat een telhulpmiddel vóór een hint is gebruikt. Dit zegt niets over intelligentie of beheersing.",
    );
    for (const p of plots) {
      const section = add(main, "section", "");
      add(section, "h2", player(p.id) + " · " + a("versie ") + p.rev);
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
          next ? new Date(next).toLocaleDateString(locale) : "—",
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
            new Date(e.time).toLocaleString(locale),
            a(e.kind),
            a(e.topic),
            english
              ? e.type
              : {
                  start: "Start",
                  skip: "Overgeslagen",
                  success: "Goed",
                  retry: "Fout",
                  inspect: "Controle",
                  hint: "Hint",
                }[e.type],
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
    alert(a(e.message));
  }
}
form.onsubmit = (e) => {
  e.preventDefault();
  password = form.querySelector("input").value;
  form.reset();
  load();
};
