// Count foreground time for up to one minute after each interaction.
export function trackPlay(headers) {
  const ua = navigator.userAgent;
  const device =
    /iPad|Tablet/i.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua))
      ? "Tablet"
      : /Mobile|iPhone/i.test(ua)
        ? "Telefoon"
        : "Computer";
  let last = performance.now(),
    until = last,
    pending = 0;
  function tick() {
    const now = performance.now();
    pending += Math.max(0, Math.min(now, until) - last);
    last = now;
  }
  function active() {
    if (document.hidden) return;
    tick();
    until = last + 60000;
  }
  function flush() {
    tick();
    const seconds = Math.floor(pending / 1000);
    if (!seconds) return;
    pending -= seconds * 1000;
    fetch("/playtime", {
      method: "POST",
      headers,
      keepalive: true,
      body: JSON.stringify({ seconds, device }),
    }).catch(() => {});
  }
  for (const event of ["pointerdown", "keydown", "wheel", "pointermove"])
    window.addEventListener(
      event,
      (e) => {
        if (event !== "pointermove" || e.buttons) active();
      },
      { passive: true, capture: true },
    );
  function pause() {
    flush();
    until = last;
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("pagehide", pause);
  setInterval(flush, 15000);
}
