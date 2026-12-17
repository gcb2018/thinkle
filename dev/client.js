const $ = (id) => document.getElementById(id);
const errors = [];
function log(value) {
  const text = String(value)
    .replace(
      /(password|cookie|authorization|token|key)\s*[:=]\s*\S+/gi,
      "[redacted]",
    )
    .replace(/\b[a-f\d]{32,}\b/gi, "[redacted]");
  errors.push(text.slice(0, 320));
  if (errors.length > 8) errors.shift();
}
window.addEventListener("error", (e) => log(e.message));
window.addEventListener("unhandledrejection", (e) => log(e.reason));
const original = console.error;
console.error = (...args) => {
  log(args[0]);
  original.apply(console, args);
};
let paused = false,
  opening = false,
  capture,
  tab = "new",
  tool = "arrow",
  drag,
  annotations = [],
  records = [],
  sending = false;
const frame = window.requestAnimationFrame.bind(window);
const pending = [];
window.requestAnimationFrame = (fn) =>
  frame((t) => {
    if (paused) pending.push(fn);
    else fn(t);
  });
function pause() {
  window.dispatchEvent(new Event("blur"));
  paused = true;
}
function resume() {
  paused = false;
  pending.splice(0).forEach((fn) => frame(fn));
}
const game = await import("/dev/game.js");
document.body.insertAdjacentHTML(
  "beforeend",
  `
<div data-html2canvas-ignore id="devbar">
<button id="newNote">F1 · Report</button><button id="inbox">Inbox</button><button id="signOut">Sign out</button></div>
<div data-html2canvas-ignore hidden id="devNotice" role="status"></div>
<dialog id="report" data-html2canvas-ignore>
<div class="line"><strong id="reportTitle">Playtest note</strong><span class="spacer"></span><button id="switch">Inbox</button><button id="cancel">Esc ×</button></div>
<div id="compose">
<canvas id="photo"></canvas>
<div class="line" id="markup"><button data-tool="arrow" aria-pressed="true">↗ Arrow</button><button data-tool="circle">◯ Circle</button><button data-tool="box">□ Area</button><button id="undoMark">Undo</button></div>
<textarea maxlength="1200" id="note" rows="2" placeholder="What should change?"></textarea>
<div class="line"><button id="dictate">🎙 Dictate</button><span class="spacer"></span><button id="saveNote">Save for later</button><button class="send" id="fix">Fix now ↵</button></div>
<small>Shift+Enter for a new line. Save stays on this Mac mini. Fix now sends the note, screenshot, world, camera and recent errors to Factory for an agent to review and edit code.</small>
</div>
<div hidden id="reports"></div><p role="alert" id="problem"></p>
</dialog>`,
);
const dlg = $("report"),
  canvas = $("photo"),
  ctx = canvas.getContext("2d");
async function api(path, body) {
  const res = await fetch(
    "/dev/" + path,
    body
      ? {
          method: "POST",
          headers: {
            "X-Thinkle-Action": "playtest",
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (res.status === 401)
    throw Error("Session expired. Reload /dev and sign in.");
  const result = await res.json().catch(() => ({}));
  if (!res.ok)
    throw Error(
      result.error ||
        "Unable to complete that action. Check the connection and try again.",
    );
  return result;
}
function message(text) {
  $("problem").textContent = text;
}
function toast(text) {
  $("devNotice").textContent = text;
  $("devNotice").hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($("devNotice").hidden = true), 4200);
}
function uuid() {
  const a = crypto.getRandomValues(new Uint8Array(16));
  a[6] = 64 | (a[6] & 15);
  a[8] = 128 | (a[8] & 63);
  return Array.from(
    a,
    (v, i) =>
      ([4, 6, 8, 10].includes(i) ? "-" : "") + v.toString(16).padStart(2, "0"),
  ).join("");
}
function paint() {
  ctx.drawImage(capture.original, 0, 0);
  const w = canvas.width / 150;
  for (const { tool, x, y, u, v } of [
    ...annotations,
    ...(drag ? [drag] : []),
  ]) {
    ctx.beginPath();
    if (tool === "circle")
      ctx.ellipse(
        (x + u) / 2,
        (y + v) / 2,
        Math.abs(u - x) / 2,
        Math.abs(v - y) / 2,
        0,
        0,
        2 * Math.PI,
      );
    else if (tool === "box") ctx.rect(x, y, u - x, v - y);
    else {
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      const a = Math.atan2(v - y, u - x);
      for (const dir of [-0.5, 0.5]) {
        ctx.moveTo(u, v);
        ctx.lineTo(
          u - w * 4 * Math.cos(a + dir),
          v - w * 4 * Math.sin(a + dir),
        );
      }
    }
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = w * 1.35;
    ctx.stroke();
    ctx.strokeStyle = "#e42942";
    ctx.lineWidth = w * 0.78;
    ctx.stroke();
  }
}
function coords(e) {
  const r = canvas.getBoundingClientRect();
  return {
    u: ((e.clientX - r.left) * canvas.width) / r.width,
    v: ((e.clientY - r.top) * canvas.height) / r.height,
  };
}
canvas.onpointerdown = (e) => {
  const { u, v } = coords(e);
  drag = { tool, x: u, y: v, u, v };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag) {
    Object.assign(drag, coords(e));
    paint();
  }
};
canvas.onpointerup = (e) => {
  if (drag) {
    annotations.push({ ...drag, ...coords(e) });
    drag = null;
    paint();
  }
};
canvas.onpointercancel = () => {
  drag = null;
  paint();
};
$("undoMark").onclick = () => {
  annotations.pop();
  paint();
};
for (const b of document.querySelectorAll("[data-tool]"))
  b.onclick = () => {
    tool = b.dataset.tool;
    for (const item of document.querySelectorAll("[data-tool]"))
      item.setAttribute("aria-pressed", String(item === b));
  };
async function openNote() {
  if (opening || dlg.open) return;
  opening = true;
  pause();
  try {
    const { png, context } = game.captureFrame();
    const logs = [...errors];
    const scene = document.querySelector("body > canvas");
    scene.setAttribute("data-frame", "1");
    const original = await window.html2canvas(document.body, {
      scale: Math.min(1, 1600 / innerWidth, 1400 / innerHeight),
      logging: false,
      backgroundColor: "#aee6ee",
      onclone: async (doc) => {
        const image = doc.createElement("img");
        image.src = png;
        image.style.cssText =
          "display:block;width:" +
          innerWidth +
          "px;height:" +
          innerHeight +
          "px";
        doc.querySelector("[data-frame]").replaceWith(image);
        for (const button of doc.querySelectorAll("button")) {
          button.style.appearance = "none";
          button.style.boxShadow = "none";
        }

        await image.decode();
      },
    });
    capture = {
      id: uuid(),
      context: { ...context, errors: logs },
      original,
    };
    canvas.width = original.width;
    canvas.height = original.height;
    annotations = [];
    drag = null;
    paint();
    $("note").value = "";
    dlg.showModal();
    showTab("new");
  } catch (e) {
    resume();
    toast("Capture failed: " + e.message);
  } finally {
    opening = false;
  }
}
const status = {
  saved: "Saved locally",
  unsent: "Release failed",
  ready: "Queued",
  spec: "Investigating",
  build: "Implementing",
  review: "Reviewing",
  decision: "Checking",
  "needs-human": "Needs review",
  failed: "Failed",
  processed: "Merged",
};
async function refresh() {
  const all = await api("notes");
  for (const n of all) {
    const prev = records.find((r) => r.id === n.id);
    if (
      prev &&
      prev.status !== n.status &&
      ["processed", "needs-human", "failed"].includes(n.status)
    )
      toast((status[n.status] || n.status) + " · " + n.note.slice(0, 52));
  }
  const changed = JSON.stringify(records) !== JSON.stringify(all);
  records = all;
  $("inbox").textContent = "Inbox · " + all.length;
  if (changed && tab === "inbox" && dlg.open) renderList();
}
function renderList() {
  const list = $("reports");
  list.replaceChildren();
  const add = (parent, tag, text) => {
    const a = document.createElement(tag);
    a.textContent = text;
    parent.append(a);
    return a;
  };
  if (!records.length) add(list, "p", "No notes yet. Press F1 while playing.");
  const drafts = records.filter((n) => !n.released);
  if (drafts.length > 1) {
    const selected = new Set();
    const send = add(list, "button", "Fix selected");
    send.disabled = true;
    send.onclick = async () => {
      if (!confirm("Queue " + selected.size + " separate Factory jobs?"))
        return;
      send.disabled = true;
      try {
        for (const id of selected) await api("release", { id });
      } catch (e) {
        message(e.message);
      } finally {
        await refresh();
        send.disabled = false;
      }
    };
    list.batch = selected;
    list.sendButton = send;
  } else list.batch = null;

  for (const n of records) {
    const row = add(list, "div", "");
    row.className = "item";
    const img = add(row, "img", "");
    img.src = "/dev/image/" + n.id;
    img.alt = "Captured frame";
    img.loading = "lazy";
    img.onclick = () => img.classList.toggle("full");
    if (!n.released && list.batch) {
      const box = add(row, "input", "");
      box.type = "checkbox";
      box.setAttribute("aria-label", "Select " + n.note.slice(0, 40));
      box.onchange = () => {
        if (box.checked) list.batch.add(n.id);
        else list.batch.delete(n.id);
        list.sendButton.disabled = !list.batch.size;
      };
    }
    add(row, "b", status[n.status] || n.status);
    add(
      row,
      "small",
      " · " +
        n.stamp
          .slice(0, 16)
          .replace("T", " ")
          .replace(/-(\d\d)$/, ":$1") +
        " UTC",
    );
    add(row, "p", n.note);
    if (n.job) add(row, "small", n.job);
    if (n.summary || n.error) add(row, "p", n.error || n.summary);
    if (n.sha) add(row, "small", " · " + n.sha.slice(0, 8) + " ");
    if (n.pr) {
      const a = add(row, "a", "Open PR #" + n.pr);
      a.href = "https://github.com/gcb2018/thinkle/pull/" + n.pr;
      a.target = "_blank";
      a.rel = "noopener";
    }
    if (!n.released)
      add(row, "button", "Fix now").onclick = async (e) => {
        e.target.disabled = true;
        try {
          await api("release", { id: n.id });
          await refresh();
        } catch (error) {
          message(error.message);
          e.target.disabled = false;
        }
      };
  }
}
function showTab(next) {
  tab = next;
  message("");
  $("compose").hidden = next !== "new";
  $("reports").hidden = next === "new";
  $("reportTitle").textContent = next === "new" ? "Playtest note" : "Inbox";
  $("switch").hidden = !capture;
  $("switch").textContent = next === "new" ? "Inbox" : "Back";
  if (next === "new") $("note").focus();
  else {
    renderList();
    refresh().catch((e) => message(e.message));
  }
}
$("switch").onclick = () => showTab(tab === "new" ? "inbox" : "new");
$("inbox").onclick = () => {
  pause();
  dlg.showModal();
  showTab("inbox");
};
$("newNote").onclick = openNote;
$("cancel").onclick = () => {
  if (!sending) closeReport();
};
dlg.oncancel = (e) => e.preventDefault();
function closeReport() {
  dlg.close();
  recognition?.abort();
  capture = null;
  resume();
}
$("signOut").onclick = async () => {
  await api("logout", {});
  location.replace("/");
};
async function submit(release) {
  if (sending || !capture) return;
  const note = $("note").value.trim();
  if (!note) return message("Describe what should change first.");
  sending = true;
  message("Saving…");
  try {
    const { id, context } = capture;
    await api("notes", {
      id,
      note,
      image: canvas.toDataURL(),
      context: { ...context, annotations },
    });
    if (release) {
      try {
        await api("release", { id });
      } catch (e) {
        closeReport();
        toast("Saved. Check Inbox for release status.");
        refresh().catch(() => {});
        return;
      }
    }
    closeReport();
    toast(release ? "Queued in Factory" : "Saved for later");
    refresh().catch(() => {});
  } catch (e) {
    message(e.message + " Check Inbox before retrying.");
  } finally {
    sending = false;
  }
}
$("saveNote").onclick = () => submit(false);
$("fix").onclick = () => submit(true);
let recognition;
$("dictate").onclick = () => {
  $("note").focus();
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech || !isSecureContext)
    return message(
      "Use Mac dictation here. Press the microphone key or choose Edit → Start Dictation.",
    );
  if (recognition) {
    recognition.stop();
    return;
  }
  recognition = new Speech();
  recognition.onresult = (e) => {
    if (dlg.open) $("note").value += e.results[0][0].transcript;
  };
  recognition.onerror = () =>
    message("Use the Mac microphone key to dictate in this field.");
  recognition.onend = () => {
    recognition = null;
    $("dictate").textContent = "🎙 Dictate";
  };
  recognition.start();
  $("dictate").textContent = "Stop";
};
window.addEventListener(
  "keydown",
  (e) => {
    if (e.key === "F1") {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat && !paused) openNote();
      return;
    }
    if (!paused) return;
    e.stopImmediatePropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      if (!sending && dlg.open) closeReport();
    } else if (
      e.key === "Enter" &&
      e.target === $("note") &&
      !e.shiftKey &&
      !e.isComposing
    ) {
      e.preventDefault();
      submit(true);
    }
  },
  true,
);
window.addEventListener(
  "pointerdown",
  (e) => {
    if (paused && !dlg.contains(e.target)) e.stopImmediatePropagation();
  },
  true,
);
refresh().catch(() => {});
setInterval(() => {
  if (!document.hidden) refresh().catch(() => {});
}, 12000);
