export async function connect(headers, status) {
  const get = async () => {
    const r = await fetch("/save", {
      headers,
      signal: AbortSignal.timeout(6000),
    });
    if (!r.ok) throw Error("Eiland niet beschikbaar");
    return r.json();
  };
  let state;
  try {
    state = (await get()) || { rev: 0, items: [] };
  } catch (e) {
    status.textContent = "Verbinding weg. Herlaad om opnieuw te proberen.";
    throw e;
  }
  let rev = state.rev,
    queue = Promise.resolve(),
    blocked = false,
    pending = 0;
  window.addEventListener("beforeunload", (event) => {
    if (pending || blocked) {
      event.preventDefault();
      event.returnValue = true;
    }
  });
  function save() {
    if (blocked) return;
    const version = ++rev;
    const body = JSON.stringify({ ...state, rev: version });
    pending++;
    status.textContent = "Opslaan…";
    queue = queue.then(async () => {
      if (blocked) return;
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
            pending--;
            if (!pending) status.textContent = "✓ Opgeslagen";
            return;
          }
          if (
            r.status === 409 ||
            r.status === 422 ||
            r.status === 413 ||
            r.status === 403
          ) {
            blocked = true;
            status.textContent =
              r.status === 409
                ? "Ander tabblad gewijzigd. Herlaad om te vergelijken."
                : "Niet opgeslagen. Bewaar een kopie.";
            const button = document.createElement("button");
            button.textContent = "Kopie";
            button.onclick = () => {
              const link = document.createElement("a");
              link.href = URL.createObjectURL(
                new Blob([JSON.stringify(state)], { type: "application/json" }),
              );
              link.download = "eiland.json";
              link.click();
              URL.revokeObjectURL(link.href);
            };
            status.append(button);
            return;
          }
        } catch {}
        status.textContent = "Nog niet opgeslagen · opnieuw verbinden…";
        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(8000, 500 * 2 ** attempt)),
        );
      }
    });
  }
  return { state, save, revision: () => rev };
}
