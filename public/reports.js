import { summarize } from "./insights.js";
import { a } from "./admin-language.js";
import { locale } from "./language.js";
export function reports({
  main,
  api,
  add,
  button,
  select,
  ask,
  confirm,
  load,
  current,
}) {
  const duration = (s) =>
    s < 60
      ? s + " s"
      : s < 3600
        ? Math.floor(s / 60) + " min"
        : Math.floor(s / 3600) +
          " " +
          a("u") +
          " " +
          Math.floor((s % 3600) / 60) +
          " min";
  const sum = (rows) => rows.reduce((n, r) => n + r.seconds, 0);
  const date = (t) =>
    new Date(t).toLocaleString(locale, {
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
  function analytics({ activity, plots, nicknames, locks, visible }, player) {
    const ids = [
      ...new Set([
        ...activity.map((r) => r.plot),
        ...plots.map((p) => p.id),
        ...Object.keys(nicknames),
      ]),
    ];
    const section = add(main, "section", "");
    if (current() === "Spelers") {
      add(section, "h2", "Spelers per eiland");
      add(
        section,
        "p",
        "Nieuwe spelers verschijnen op het keuzescherm. Iedereen op dit thuisnetwerk kan zichtbare eilanden zonder pincode openen. Gebruik een bijnaam.",
      );
      button(section, "Nieuwe speler", () => {
        const name = ask("Bijnaam")?.trim();
        if (name && name.length <= 32) load({ action: "create", name });
      });
      button(section, "Eiland importeren", () => {
        const file = document.createElement("input");
        file.type = "file";
        file.accept = ".json";
        file.onchange = async () => {
          try {
            const { world } = JSON.parse(await file.files[0].text());
            if (!world) throw Error();
            const { id } = await api({ action: "import", world });
            alert(a("Eiland") + " " + id.slice(0, 6));
            load();
          } catch {
            alert(a("Ongeldig bestand"));
          }
        };
        file.click();
      });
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
          const name = ask(
            "Bijnaam (max. 32 tekens, leeg om te wissen)",
            nicknames[id] || "",
          );
          if (name === null) return;
          if (name.length > 32) return alert(a("Gebruik maximaal 32 tekens."));
          load({ action: "nickname", plot: id, name });
        });
        const shown = Object.hasOwn(visible, id);
        if (shown) {
          const change = add(tr.firstChild, "button", "");
          change.className = "changeAvatar";
          change.title = a("Volgende avatar");
          change.setAttribute("aria-label", change.title);
          const picture = add(change, "img", "");
          picture.src = "/avatar-" + visible[id] + ".svg";
          picture.alt = "";
          change.onclick = () =>
            load({
              action: "visibility",
              plot: id,
              visible: true,
              avatar: (visible[id] + 1) % 6,
            });
          tr.firstChild.prepend(change);
        }
        button(cell, shown ? "Verberg speler" : "Toon op keuzescherm", () =>
          load({ action: "visibility", plot: id, visible: !shown }),
        );
        button(cell, "Koppelcode", async () => {
          try {
            const { code } = await api({ action: "pair", plot: id });
            ask("Eenmalige code (10 minuten)", code);
          } catch (e) {
            alert(a(e.message));
          }
        });
        button(
          cell,
          locks.includes(id) ? "Pincode wijzigen" : "Pincode instellen",
          () => {
            const pin = ask("4–8 cijfers, leeg om te wissen");
            if (pin === null) return;
            if (pin && !/^\d{4,8}$/.test(pin))
              return alert(a("4–8 cijfers, leeg om te wissen"));
            load({ action: "pin", plot: id, pin });
          },
        );
        button(cell, "Exporteer", async () => {
          try {
            const data = await api({ action: "export", plot: id });
            const link = document.createElement("a");
            link.href = URL.createObjectURL(
              new Blob([JSON.stringify(data)], { type: "application/json" }),
            );
            link.download = "thinkle-" + id.slice(0, 6) + ".json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
          } catch (e) {
            alert(a(e.message));
          }
        });
        button(
          cell,
          "Verwijder speler",
          () =>
            confirm("Alle gegevens van dit eiland definitief wissen?") &&
            load({ action: "erase", plot: id }),
        );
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
    if (current() === "Apparaten") {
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
          const rows = activity.filter(
            (r) => r.plot === id && r.device === type,
          );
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
      const key = d.toLocaleDateString("sv-SE", {});
      return {
        label:
          i === 6
            ? "Vandaag"
            : d.toLocaleDateString(locale, {
                weekday: "short",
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
    picker.setAttribute("aria-label", a("Speler"));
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
          r.plot === selectedIsland &&
          r.day >= from.toLocaleDateString("sv-SE"),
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
            a(" oudere overslagen kunnen ook geweigerde uitnodigingen zijn."),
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
    return total ? n + " " + a("van") + " " + total : "—";
  }
  return { analytics, insights };
}
