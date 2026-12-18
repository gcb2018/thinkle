import { english } from "./language.js";
const t = (nl, en) => (english ? en : nl);
const avatars = [
  "Pip",
  t("Konijn", "Rabbit"),
  t("Beer", "Bear"),
  "Panda",
  t("Vos", "Fox"),
  t("Hond", "Dog"),
];
const image = (i) => "/avatar-" + i + ".svg";
const ids = () =>
  Array.from(
    new Set([
      localStorage.plot,
      ...JSON.parse(localStorage.getItem("thinkle.islands") || "[]"),
    ]),
  ).filter((id) => /^[a-f0-9]{32}$/.test(id));
function element(parent, tag, text = "", className = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = className;
  parent.append(el);
  return el;
}
function button(parent, label, fn, cls = "") {
  const el = element(parent, "button", label, cls);
  el.type = "button";
  el.onclick = fn;
  return el;
}
function avatar(parent, i) {
  const pic = element(parent, "img");
  pic.alt = "";
  pic.src = image(i);
  return pic;
}
export async function playerHeaders() {
  const switcher = document.getElementById("switchPlayer");
  switcher.textContent = t("Wissel speler", "Switch player");
  switcher.onclick = () => {
    if (
      !confirm(
        t(
          "Is alles opgeslagen? Het spel wordt opnieuw geladen.",
          "Is everything saved? The game will reload.",
        ),
      )
    )
      return;
    sessionStorage.removeItem("thinkle.player");
    sessionStorage.removeItem("thinkle.active");
    location.reload();
  };
  const active = sessionStorage.getItem("thinkle.active");
  const key = sessionStorage.getItem("thinkle.player");
  if (
    active &&
    performance.getEntriesByType("navigation")[0]?.type === "reload"
  ) {
    const headers = { "X-Plot": active, ...(key ? { "X-Player": key } : {}) };
    if ((await fetch("/access", { headers })).ok) return headers;
  }
  sessionStorage.removeItem("thinkle.active");
  sessionStorage.removeItem("thinkle.player");
  const dialog = element(document.body, "dialog", "", "picker");
  dialog.oncancel = (e) => e.preventDefault();
  dialog.setAttribute("aria-labelledby", "pickTitle");
  const top = element(dialog, "div", "", "pickTop");
  const brand = element(top, "strong", "Thinkle");
  brand.prepend(
    Object.assign(document.createElement("img"), { src: "/logo.svg", alt: "" }),
  );
  const language = button(
    top,
    "",
    () => {
      localStorage.setItem("thinkle.language", english ? "nl" : "en");
      sessionStorage.removeItem("thinkle.active");
      location.reload();
    },
    "flag",
  );
  language.title = english ? "Nederlands" : "English";
  language.setAttribute("aria-label", language.title);
  language.append(
    Object.assign(document.createElement("img"), {
      src: english ? "/nl.svg" : "/gb.svg",
      alt: "",
    }),
  );
  const body = element(dialog, "div", "", "pickBody");
  const footer = element(dialog, "div", "", "pickFooter");
  element(footer, "a", t("Voor ouders", "For parents")).href = "/admin";
  const error = element(dialog, "div", "", "pickError");
  error.setAttribute("role", "alert");
  dialog.tabIndex = -1;
  dialog.showModal();
  dialog.focus();
  return new Promise((resolve) => {
    function enter({ id, key }) {
      const known = ids();
      localStorage.plot = id;
      localStorage.setItem(
        "thinkle.islands",
        JSON.stringify([...new Set([...known, id])]),
      );
      sessionStorage.setItem("thinkle.active", id);
      if (key) sessionStorage.setItem("thinkle.player", key);
      else sessionStorage.removeItem("thinkle.player");
      dialog.remove();
      resolve({ "X-Plot": id, ...(key ? { "X-Player": key } : {}) });
    }
    function title(label) {
      body.replaceChildren();
      error.textContent = "";
      element(body, "h1", label).id = "pickTitle";
    }
    let busy = false;
    async function join(data) {
      if (busy) return;
      busy = true;
      try {
        const r = await fetch("/join", {
          method: "POST",
          body: JSON.stringify(data),
        });
        if (!r.ok) throw Error();
        const result = await r.json();
        if (data.code) return await local(result.id);
        enter(result);
      } catch {
        error.textContent = t(
          "Controleer de code of probeer het over een minuut opnieuw.",
          "Check the code or try again in a minute.",
        );
      } finally {
        busy = false;
      }
    }
    function field(label, placeholder, submit, pin = false) {
      title(label);
      const form = element(body, "form", "", "pickForm");
      const input = element(form, "input");
      input.placeholder = placeholder;
      input.setAttribute("aria-label", placeholder);
      input.required = true;
      input.maxLength = pin ? 8 : 32;
      if (pin) {
        input.type = "password";
        input.inputMode = "numeric";
        input.pattern = "[0-9]{4,8}";
      }
      const play = element(form, "button", t("Spelen", "Play"), "pickGo");
      form.onsubmit = (e) => {
        e.preventDefault();
        if (input.value.trim()) submit(input.value.trim());
        if (pin) input.value = "";
      };
      button(body, t("Terug", "Back"), list, "pickBack");
      input.focus();
      return { form, play };
    }
    function unlock(name, data) {
      field(name, "PIN", (pin) => join({ ...data, pin }), true);
    }
    async function local(id) {
      const r = await fetch("/access", { headers: { "X-Plot": id } });
      if (r.ok) return enter({ id });
      if (r.status === 403)
        return unlock(t("Eiland ", "Island ") + id.slice(0, 6), { id });
      if (r.status === 410) {
        const remaining = ids().filter((x) => x !== id);
        if (localStorage.plot === id) localStorage.removeItem("plot");
        localStorage.setItem("thinkle.islands", JSON.stringify(remaining));
        sessionStorage.removeItem("thinkle.pending." + id);
        return list();
      }
      error.textContent = t("Geen verbinding", "Connection unavailable");
    }
    function create() {
      let selected = 0;
      const { form, play } = field(
        t("Nieuwe speler", "New player"),
        t("Bijnaam", "Nickname"),
        (name) => join({ create: true, name, avatar: selected }),
      );
      const choices = element(form, "div", "", "pickChoices");
      form.prepend(choices);
      avatars.forEach((name, i) => {
        const b = button(choices, "", () => {
          selected = i;
          Array.from(choices.children).forEach((el, j) =>
            el.setAttribute("aria-pressed", j === i),
          );
        });
        b.setAttribute("aria-label", name);
        b.setAttribute("aria-pressed", i === 0);
        avatar(b, i);
      });
      form.insertBefore(
        element(
          form,
          "small",
          t(
            "Kies een bijnaam. Iedereen op dit thuisnetwerk kan dit eiland openen tot een ouder een pincode instelt.",
            "Use a nickname. Anyone on this home network can open this island until a parent sets a PIN.",
          ),
        ),
        play,
      );
    }
    async function list() {
      title(t("Wie speelt er?", "Who’s playing?"));
      const grid = element(body, "div", "", "pickGrid");
      let players;
      try {
        const response = await fetch("/players");
        if (!response.ok) throw Error();
        players = await response.json();
      } catch {
        return button(grid, t("Opnieuw proberen", "Retry"), list, "pickGo");
      }
      const localOnly = ids().filter(
        (id) => !players.some((p) => p.island === id.slice(0, 6)),
      );
      for (const id of localOnly)
        players.push({
          id,
          island: id.slice(0, 6),
          avatar: parseInt(id.slice(0, 2), 16) % 6,
        });
      for (const player of players) {
        const name = player.nickname || t("Eiland ", "Island ") + player.island;
        const b = button(
          grid,
          "",
          () =>
            player.id
              ? local(player.id)
              : player.locked
                ? unlock(name, { ref: player.ref })
                : join({ ref: player.ref }),
          "pickTile",
        );
        avatar(b, player.avatar);
        element(b, "span", name);
        if (player.locked) element(b, "small", "PIN");
      }
      const add = button(grid, "", create, "pickTile");
      element(add, "i", "+").setAttribute("aria-hidden", "true");
      element(add, "span", t("Nieuwe speler", "New player"));
      button(
        body,
        t("Koppel met code", "Link with code"),
        () =>
          field(
            t("Eiland koppelen", "Link an island"),
            t("Koppelcode", "Link code"),
            (code) => join({ code: code.toLowerCase() }),
          ),
        "pickBack",
      );
    }
    list();
  });
}
