const originals = new WeakMap();
export function feedback(pass, text, group, filter = () => true) {
  const el = document.getElementById("feedback");
  el.dataset.outcome = pass ? "success" : "retry";
  el.textContent = (pass ? "✓  " : "↺  ") + text;
  el.hidden = false;
  clearTimeout(feedback.timer);
  feedback.timer = setTimeout(() => (el.hidden = true), 2300);
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.animate(
      pass
        ? [{ scale: 0.85 }, { scale: 1.08 }, { scale: 1 }]
        : [{ marginLeft: "-3px" }, { marginLeft: "3px" }, { marginLeft: 0 }],
      { duration: 380, easing: "ease-out" },
    );
  }
  const tinted = new Map(),
    affected = [];
  for (const mesh of group?.children || []) {
    if (!filter(mesh)) continue;
    if (!originals.has(mesh)) originals.set(mesh, mesh.material);
    const original = originals.get(mesh);
    if (!tinted.has(original)) {
      const temp = original.clone();
      temp.color.set(pass ? "#17c365" : "#ff414e");
      temp.emissive?.set(pass ? "#064a1b" : "#6f0f15");
      tinted.set(original, temp);
    }
    mesh.material = tinted.get(original);
    affected.push(mesh);
  }
  setTimeout(() => {
    for (const mesh of affected) {
      const original = originals.get(mesh);
      if (mesh.material === tinted.get(original)) mesh.material = original;
    }
    for (const material of tinted.values()) material.dispose();
  }, 1400);
}
