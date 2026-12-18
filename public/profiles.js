import { english } from "./language.js";
const t = (nl, en) => (english ? en : nl);
const remember = (id) => {
  const ids = JSON.parse(localStorage.getItem("thinkle.islands") || "[]");
  if (!ids.includes(id)) ids.push(id);
  localStorage.setItem("thinkle.islands", JSON.stringify(ids));
  return ids;
};
function fresh() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
async function join(data) {
  const r = await fetch("/join", {
    method: "POST",
    body: JSON.stringify(data),
  });
  if (r.ok) return r.json();
  alert(
    t(
      "Ongeldige code. Probeer het over een minuut opnieuw.",
      "Invalid code. Try again in a minute.",
    ),
  );
}
export async function playerHeaders() {
  const id = (localStorage.plot ||= fresh());
  const ids = remember(id);
  const headers = { "X-Plot": id };
  const dialog = document.createElement("dialog");
  dialog.className = "profiles";
  document.body.append(dialog);
  function element(tag, text) {
    const el = document.createElement(tag);
    el.textContent = text;
    dialog.append(el);
    return el;
  }
  function action(label, fn) {
    element("button", label).onclick = fn;
  }
  function change(next) {
    if (!next) return;
    sessionStorage.removeItem("thinkle.player");
    localStorage.plot = next;
    location.reload();
  }
  function choose() {
    dialog.replaceChildren();
    element("h2", t("Kies je eiland", "Choose your island"));
    for (const island of ids)
      action(
        (island === id ? "✓ " : "") +
          t("Eiland ", "Island ") +
          island.slice(0, 6),
        () => change(island),
      );
    action(t("Nieuw eiland", "New island"), () => change(fresh()));
    action(t("Koppel met code", "Link with code"), async () => {
      const code = prompt(t("Code van je ouder", "Code from a parent"))
        ?.trim()
        .toLowerCase();
      if (code) change((await join({ code }))?.id);
    });
    element("a", t("Voor ouders", "For parents")).href = "/parents";
    if (!dialog.open) dialog.showModal();
  }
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
    document.getElementById("settings").close();
    choose();
  };
  if (sessionStorage.getItem("thinkle.player"))
    headers["X-Player"] = sessionStorage.getItem("thinkle.player");
  const access = await fetch("/access", { headers });
  if (access.status === 410) {
    localStorage.setItem(
      "thinkle.islands",
      JSON.stringify(ids.filter((value) => value !== id)),
    );
    sessionStorage.removeItem("thinkle.pending." + id);
    localStorage.removeItem("plot");
    sessionStorage.removeItem("thinkle.player");
    location.reload();
    return new Promise(() => {});
  }
  if (access.status === 403) {
    await new Promise((resolve) => {
      dialog.oncancel = (e) => e.preventDefault();
      element(
        "h2",
        t("Pincode voor eiland ", "PIN for island ") + id.slice(0, 6),
      );
      const input = element("input", "");
      input.type = "password";
      input.inputMode = "numeric";
      input.maxLength = 8;
      input.placeholder = "PIN";
      const unlock = async () => {
        const result = await join({ id, pin: input.value });
        input.value = "";
        if (!result) return;
        sessionStorage.setItem("thinkle.player", result.key);
        headers["X-Player"] = result.key;
        dialog.close();
        dialog.oncancel = null;
        resolve();
      };
      input.onkeydown = (e) => {
        if (e.key === "Enter") unlock();
      };
      action(t("Spelen", "Play"), unlock);
      action(t("Ander eiland", "Another island"), choose);
      dialog.showModal();
    });
  }
  return headers;
}
