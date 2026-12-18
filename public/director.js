import { defaults, progress, suggest } from "./learning.js";
export async function director(headers) {
  const { settings = defaults, events = [] } = await fetch("/profile", {
    headers,
  })
    .then((r) => r.json())
    .catch(() => ({}));
  let active,
    muted,
    previous = 0;
  const session = Array.from(crypto.getRandomValues(new Uint32Array(2))).join(
    "-",
  );
  const send = (path, data) =>
    fetch(path, { method: "POST", headers, body: JSON.stringify(data) }).catch(
      () => {},
    );
  let sequence = 0,
    previousAnswer;
  function record(type, details = {}) {
    if (!active) return;
    const event = { ...active, ...details, type, time: Date.now(), session };
    events.push(event);
    if (settings.analytics !== false) send("/event", event);
  }
  function skip() {
    if (active && !active.done) {
      record("skip");
      muted = active.id;
    }
    active = null;
  }
  function start(o, topic, hard = false, declined = false) {
    skip();
    previousAnswer = undefined;
    active = {
      task: ++sequence,
      hard,
      declined,
      id: o.id,
      kind: o.kind,
      topic,
      help: 0,
      check: "geen",
      done: false,
    };
    record("start");
  }
  function result(pass, actual, expected) {
    if (!active || active.done) return;
    record(pass ? "success" : "retry", {
      direction: pass ? "correct" : actual < expected ? "low" : "high",
      changed:
        previousAnswer === undefined ? undefined : previousAnswer !== actual,
    });
    previousAnswer = actual;
    active.done = pass;
  }
  function hint() {
    if (active) {
      active.help = Math.min(5, active.help + 1);
      record("hint");
    }
  }
  function check() {
    if (active && !active.done && active.check === "geen") {
      active.check = active.help ? "geholpen" : "zelf";
      record("inspect");
    }
  }
  function opportunity(o, available) {
    if (muted === o.id || settings.intensity === "Uit") return;
    if (muted !== o.id) muted = null;
    const delay = { Rustig: 180000, Balans: 90000, Focus: 40000 }[
      settings.intensity
    ];
    if (Date.now() - previous < delay) return;
    const picked = suggest(events, settings, available, o.kind);
    if (!picked) return;
    previous = Date.now();
    return picked;
  }
  function decline(o, t) {
    start(o, t, false, true);
    skip();
  }
  return {
    settings,
    start,
    result,
    hint,
    check,
    skip,
    opportunity,
    decline,
    successes: (topic) =>
      events.filter((e) => e.topic === topic && e.type === "success").length,
    stats: (t) => progress(events, t, settings.interval),
    proposal: (feature) => send("/proposal", { feature }),
  };
}
