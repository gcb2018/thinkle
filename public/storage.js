import { tr } from "./language.js";
export async function connect(headers, status, button) {
  const get = async () => {
    const r = await fetch("/save", {
      headers,
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) throw Error(tr("Eiland niet beschikbaar"));
    return (await r.json()) || { rev: 0, items: [] };
  };
  button.disabled = true;
  let remote;
  try {
    remote = await get();
  } catch (e) {
    status.textContent = tr("Verbinding weg. Herlaad om opnieuw te proberen.");
    throw e;
  }

  // Keep unconfirmed edits across refreshes without mixing two open tabs.
  const key = "thinkle.pending." + headers["X-Plot"];
  let backup;
  try {
    backup = JSON.parse(sessionStorage.getItem(key));
  } catch {}
  const state = backup?.state ?? remote;
  let confirmed = backup?.confirmed ?? remote.rev;
  let edits = 0,
    dirty = false,
    running = false,
    conflict = false;
  function remember() {
    try {
      if (dirty)
        sessionStorage.setItem(key, JSON.stringify({ confirmed, state }));
      else sessionStorage.removeItem(key);
    } catch {
      // The unload warning still protects the tab when storage is unavailable.
    }
  }
  window.addEventListener("beforeunload", (event) => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  });

  function save() {
    edits++;
    dirty = true;
    remember();
    if (!running && !conflict) flush();
  }

  async function flush() {
    running = true;
    button.disabled = true;
    status.classList.remove("saved");
    status.textContent = tr("Opslaan…");
    try {
      while (dirty) {
        const version = edits;
        const body = JSON.stringify({ ...state, rev: confirmed + 1 });
        // Retry the same revision if the acknowledgement was lost.
        for (let attempt = 0; ; attempt++) {
          try {
            const r = await fetch("/save", {
              method: "PUT",
              headers,
              body,
              signal: AbortSignal.timeout(6000),
            });
            if (
              r.ok ||
              (r.status === 409 && JSON.stringify(await get()) === body)
            ) {
              confirmed++;
              dirty = edits !== version;
              remember();
              break;
            }
            if (r.status === 409) {
              conflict = true;
              status.textContent = tr("Eiland elders gewijzigd. Kies Bewaar.");
              return;
            }
            if ([403, 413, 422].includes(r.status)) {
              status.textContent = tr("Niet opgeslagen. Probeer Bewaar.");
              return;
            }
          } catch {}
          status.textContent = tr("Nog niet opgeslagen · opnieuw verbinden…");
          await new Promise((resolve) =>
            setTimeout(resolve, Math.min(8000, 500 * 2 ** attempt)),
          );
        }
      }
      status.textContent = tr("✓ Opgeslagen");
      status.classList.add("saved");
    } finally {
      running = false;
      button.disabled = false;
    }
  }
  button.onclick = async () => {
    if (running) return;
    if (conflict) {
      button.disabled = true;
      try {
        const latest = await get();
        if (
          !confirm(
            tr(
              "Dit eiland is ook ergens anders veranderd. Wil je die veranderingen vervangen door het eiland in dit tabblad?",
            ),
          )
        )
          return;
        confirmed = latest.rev;
        conflict = false;
      } catch {
        status.textContent = tr("Geen verbinding. Probeer Bewaar opnieuw.");
        return;
      } finally {
        button.disabled = false;
      }
    }
    save();
  };
  button.disabled = false;
  if (backup) save();
  return { state, save, revision: () => edits };
}
