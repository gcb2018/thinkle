// Legacy events have no exercise identifier. Only aggregate their known outcomes.
export function summarize(events) {
  const tasks = new Map();
  const stats = {
    right: 0,
    wrong: 0,
    changed: 0,
    same: 0,
    skips: 0,
    legacySkips: 0,
    declined: 0,
    unanswered: 0,
    afterError: 0,
    first: 0,
    answered: 0,
    recovered: 0,
    withoutHint: 0,
    errors: 0,
    checked: 0,
    help: 0,
    started: 0,
    low: 0,
    high: 0,
  };
  for (const e of events) {
    if (e.type === "success") stats.right++;
    if (e.type === "retry") stats.wrong++;
    if (e.type === "skip") {
      if (e.declined) stats.declined++;
      else {
        stats.skips++;
        if (!e.task) stats.legacySkips++;
      }
    }
    if (!e.task || e.declined) continue;
    const key = e.session + "/" + e.task;
    if (!tasks.has(key)) tasks.set(key, []);
    tasks.get(key).push(e);
    if (e.changed === true) stats.changed++;
    if (e.changed === false) stats.same++;
    if (e.direction === "low") stats.low++;
    if (e.direction === "high") stats.high++;
  }
  for (const rows of tasks.values()) {
    if (!rows.some((e) => e.type === "start")) continue;
    stats.started++;
    const solved = rows.some((e) => e.type === "success");
    const wrong = rows.some((e) => e.type === "retry");
    if (rows.some((e) => e.check === "zelf")) stats.checked++;
    if (rows.some((e) => e.help)) stats.help++;
    if (wrong || solved) stats.answered++;
    if (wrong) stats.errors++;
    if (solved && wrong && !rows.some((e) => e.help)) stats.withoutHint++;
    if (solved) stats[wrong ? "recovered" : "first"]++;
    if (rows.some((e) => e.type === "skip"))
      stats[wrong ? "afterError" : "unanswered"]++;
  }
  return stats;
}
