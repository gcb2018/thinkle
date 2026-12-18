import { summarize } from "./insights.js";
import { difficulties, topics, progress } from "./learning.js";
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
let page = "Overzicht";
const aside = document.querySelector("aside");
const duration = (s) =>
  s < 60
    ? s + " s"
    : s < 3600
      ? Math.floor(s / 60) + " min"
      : Math.floor(s / 3600) + " u " + Math.floor((s % 3600) / 60) + " min";
const sum = (rows) => rows.reduce((n, r) => n + r.seconds, 0);
const date = (t) =>
  new Date(t).toLocaleString("nl-NL", {
    dateStyle: "short",
    timeStyle: "short",
  });
function table(parent, columns) {
  const t = add(parent, "table", "");
  const header = add(t, "tr", "");
  for (const col of columns) add(header, "th", col);
  return (values) => {
    const row = add(t, "tr", "");
    for (const v of values) add(row, "td", v);
    return row;
  };
}
function analytics({ activity, plots, nicknames }, player) {
  const ids = [
    ...new Set([
      ...activity.map((r) => r.plot),
      ...plots.map((p) => p.id),
      ...Object.keys(nicknames),
    ]),
  ];
  const section = add(main, "section", "");
  if (page === "Spelers") {
    add(section, "h2", "Spelers per eiland");
    add(
      section,
      "p",
      "Eén eiland hoort bij één browserprofiel. Spelers die dit delen, verschijnen samen. De bijnaam is alleen voor ouders.",
    );
    const row = table(section, [
      "Speler",
      "Speeltijd · 30 dagen",
      "Laatst actief",
      "Beheer",
    ]);
    for (const id of ids) {
      const rows = activity.filter((r) => r.plot === id);
      const tr = row([
        player(id),
        duration(sum(rows)),
        rows.length ? date(rows[0].seen) : "—",
      ]);
      const cell = add(tr, "td", "");
      button(cell, "Bijnaam", () => {
        const name = prompt(
          "Bijnaam (max. 32 tekens, leeg om te wissen)",
          nicknames[id] || "",
        );
        if (name === null) return;
        if (name.length > 32) return alert("Gebruik maximaal 32 tekens.");
        load({ action: "nickname", plot: id, name });
      });
      if (rows.length)
        button(
          cell,
          "Wis speeltijd",
          () =>
            confirm("Speeltijd en apparaatgegevens van dit eiland wissen?") &&
            load({ action: "clearPlaytime", plot: id }),
        );
    }
    if (!ids.length) add(section, "p", "Nog geen eilanden.");
    return;
  }
  if (page === "Apparaten") {
    add(section, "h2", "Gebruik per apparaattype · 30 dagen");
    add(
      section,
      "p",
      "Het spel schat het type apparaat via de browser. Er worden geen unieke apparaten gevolgd.",
    );
    const row = table(section, [
      "Type",
      "Speler",
      "Speeltijd",
      "Laatst actief",
    ]);
    for (const type of ["Computer", "Tablet", "Telefoon"]) {
      for (const id of ids) {
        const rows = activity.filter((r) => r.plot === id && r.device === type);
        if (rows.length)
          row([type, player(id), duration(sum(rows)), date(rows[0].seen)]);
      }
    }
    if (!activity.length)
      add(section, "p", "Nog geen apparaten geregistreerd.");
    return;
  }
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = d.toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });
    return {
      label:
        i === 6
          ? "Vandaag"
          : d.toLocaleDateString("nl-NL", {
              weekday: "short",
              timeZone: "Europe/Madrid",
            }),
      rows: activity.filter((r) => r.day === key),
    };
  });
  const week = days.flatMap((d) => d.rows);
  const cards = document.createElement("div");
  cards.className = "cards";
  main.insertBefore(cards, section);
  for (const [label, value] of [
    ["Vandaag", duration(sum(days[6].rows))],
    ["Laatste 7 dagen", duration(sum(week))],
    ["Actieve eilanden · 7 d", new Set(week.map((r) => r.plot)).size],
  ]) {
    const metric = add(cards, "div", label);
    metric.className = "metric";
    add(metric, "strong", value);
  }
  add(section, "h2", "Speeltijd per dag");
  const chart = add(section, "div", "");
  chart.className = "chart";
  const peak = Math.max(1, ...days.map((d) => sum(d.rows)));
  for (const { label, rows } of days) {
    const day = add(chart, "div", duration(sum(rows)));
    day.className = "day";
    const bar = add(day, "div", "");
    bar.className = "bar";
    bar.style.height = (120 * sum(rows)) / peak + "px";
    add(day, "div", label);
  }
  add(
    section,
    "p",
    "Speeltijd telt na invoer zolang het spel zichtbaar is en stopt na één minuut zonder actie.",
  );
  const recent = add(main, "section", "");
  add(recent, "h2", "Recente activiteit");
  if (!activity.length)
    return add(
      recent,
      "p",
      "Nog geen speeltijd gemeten. Open het bijgewerkte spel en speel even om hier activiteit te zien.",
    );
  const row = table(recent, [
    "Speler",
    "Apparaat",
    "Speeltijd die dag",
    "Laatst actief",
  ]);
  for (const r of activity.slice(0, 10))
    row([player(r.plot), r.device, duration(r.seconds), date(r.seen)]);
}
let selectedIsland,
  daysBack = 7;
function insights({ plots, activity }, player) {
  const ids = [
    ...new Set([...plots.map((p) => p.id), ...activity.map((r) => r.plot)]),
  ];
  const filters = add(main, "section", "");
  if (!ids.length)
    return add(
      filters,
      "p",
      "Nog geen spelers. Speel een spel om hier resultaten te zien.",
    );
  const picker = add(add(filters, "label", "Speler "), "select", "");
  picker.setAttribute("aria-label", "Speler");
  for (const id of ids) add(picker, "option", player(id)).value = id;
  if (ids.includes(selectedIsland)) picker.value = selectedIsland;
  const period = select(add(filters, "label", "Dagen "), [7, 30], daysBack);
  const report = add(main, "div", "");
  picker.onchange = period.onchange = render;
  function render() {
    report.replaceChildren();
    selectedIsland = picker.value;
    daysBack = Number(period.value);
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - daysBack + 1);
    const play = activity.filter(
      (r) =>
        r.plot === selectedIsland && r.day >= from.toLocaleDateString("sv-SE"),
    );
    const events = (
      plots.find((p) => p.id === selectedIsland)?.events || []
    ).filter((e) => e.time >= from);
    const s = summarize(events);
    const cards = add(report, "div", "");
    cards.className = "cards";
    for (const [label, value] of [
      ["Goed", s.right],
      ["Fout", s.wrong],
      ["Pogingen", s.right + s.wrong],
      ["Overgeslagen", s.skips],
      ["Speelbeurten", play.reduce((n, r) => n + r.visits, 0)],
      ["Speeldagen", new Set(play.map((r) => r.day)).size],
    ]) {
      add(add(cards, "div", label), "strong", value).parentElement.className =
        "metric";
    }
    add(
      report,
      "p",
      "Een nieuwe speelbeurt begint na 30 minuten pauze, bij een nieuw apparaattype of op een nieuwe dag. Tellingen beginnen bij de update. Per eiland blijven de laatste 500 leergebeurtenissen beschikbaar.",
    );
    if (!events.length)
      return add(report, "section", "Geen oefeningen in deze periode.");
    const math = add(report, "section", "");
    add(math, "h2", "Rekenen per onderwerp");
    const row = table(math, [
      "Onderwerp",
      "Niveau",
      "Goed",
      "Fout",
      "Pogingen",
      "Direct goed¹",
      "Hersteld²",
      "Overgeslagen",
    ]);
    for (const topic of new Set(events.map((e) => e.topic))) {
      for (const hard of [false, true, undefined]) {
        const group = events.filter(
          (e) => e.topic === topic && e.hard === hard && !e.declined,
        );
        if (!group.length) continue;
        const t = summarize(group);
        row([
          topic,
          hard === undefined ? "Onbekend" : hard ? "Uitdaging" : "Basis",
          t.right,
          t.wrong,
          t.right + t.wrong,
          ratio(t.first, t.answered),
          ratio(t.recovered, t.errors),
          t.skips,
        ]);
      }
    }
    add(
      math,
      "p",
      "¹ Goed bij de eerste poging van beantwoorde opgaven. ² Na een fout alsnog opgelost, eventueel met hulp. Een streepje betekent dat er geen vergelijkbare opgaven zijn.",
    );
    if (s.legacySkips)
      add(
        math,
        "p",
        s.legacySkips +
          " oudere overslagen kunnen ook geweigerde uitnodigingen zijn.",
      );
    const approach = add(report, "section", "");
    add(approach, "h2", "Hoe pakt je kind een opgave aan?");
    add(
      approach,
      "p",
      "Deze details zijn beschikbaar sinds de update. Alleen opgaven met een geregistreerde start tellen mee voor het verloop.",
    );
    const line = table(approach, ["Gedrag", "Aantal"]);
    for (const pair of [
      ["Uitnodiging afgewezen", s.declined],
      ["Opgaven gestart", s.started],
      ["Verlaten zonder antwoord", s.unanswered],
      ["Gestopt na een fout", s.afterError],
      ["Na een fout alsnog opgelost", ratio(s.recovered, s.errors)],
      ["Daarvan zonder hint", ratio(s.withoutHint, s.recovered)],
      ["Telhulpmiddel gebruikt vóór een hint", s.checked],
      ["Opgaven met hulp, ook automatische hints", s.help],
      ["Andere uitkomst ingediend bij volgende poging", s.changed],
      ["Dezelfde uitkomst opnieuw ingediend", s.same],
      ["Te laag / te hoog", s.low + " / " + s.high],
    ])
      line(pair);
    add(
      approach,
      "p",
      "Een opgave verlaten zegt niets over de reden. Een ander antwoord kan een nieuwe aanpak of een gok zijn. Vraag bijvoorbeeld samen na een fout ‘Wat heb je anders gedaan en hoe wist je dat het klopte?’",
    );
    const log = add(report, "section", "");
    add(log, "h2", "Recente fouten");
    const mistakes = events
      .filter((e) => e.type === "retry")
      .reverse()
      .slice(0, 15);
    if (!mistakes.length) return add(log, "p", "Geen fouten geregistreerd.");
    const mistake = table(log, [
      "Wanneer",
      "Onderwerp",
      "Spel",
      "Uitkomst",
      "Volgende poging",
    ]);
    for (const e of mistakes) {
      const next =
        e.task &&
        events
          .slice(events.indexOf(e) + 1)
          .find(
            (n) =>
              n.session === e.session &&
              n.task === e.task &&
              ["success", "retry", "skip"].includes(n.type),
          );
      mistake([
        date(e.time),
        e.topic,
        e.kind,
        { low: "Te laag", high: "Te hoog" }[e.direction] || "Onbekend",
        !next
          ? "—"
          : next.type === "success"
            ? "Goed"
            : next.type === "skip"
              ? "Gestopt"
              : next.changed
                ? "Anders, weer fout"
                : "Zelfde antwoord",
      ]);
    }
  }
  render();
}
function ratio(n, total) {
  return total ? n + " van " + total : "—";
}
async function load(data) {
  try {
    if (data) await api(data);
    const result = await api();
    const { settings, plots, ideas, model, nicknames } = result;
    const player = (id) =>
      (nicknames[id] ? nicknames[id] + " · " : "") + "Eiland " + id.slice(0, 6);
    form.hidden = true;
    main.replaceChildren();
    aside.hidden = false;
    aside.replaceChildren();
    add(aside, "b", "Thinkle");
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
        btn.setAttribute("aria-label", item);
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
      return insights(result, player);
    }
    if (["Overzicht", "Spelers", "Apparaten"].includes(page)) {
      button(head, "Verversen", () => load());
      return analytics(result, player);
    }
    if (page === "Instellingen") {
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
      button(s, "Opslaan", () =>
        load({
          action: "settings",
          settings: {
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
      add(section, "h2", player(p.id) + " · versie " + p.rev);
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
