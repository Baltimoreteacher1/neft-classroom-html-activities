// Conference Kit extras, loaded by conference-notes.js:
//   • document scans: a family photographs a report card, test or note, labels it, and shows it at the meeting
//   • a "Your progress" meter that turns on as the family finishes each part of the kit
//   • the big-screen "Show my questions" view for the table
// Photos are shrunk in the browser and kept in this browser's IndexedDB only. Nothing is uploaded. If storage is off
// (private mode) the photos still work for this visit and the page says so.
import { $, $$, toast } from "./lib.js";

const DB = "lp-conference-scans";
const STORE = "scans";
const MAX_SCANS = 12;
const MAX_SIDE = 1800;

const LABELS = [
  { id: "report", en: "Report card", es: "Boleta de calificaciones" },
  { id: "test", en: "Test or scores", es: "Examen o puntajes" },
  { id: "note", en: "Note from school", es: "Nota de la escuela" },
  { id: "other", en: "Other", es: "Otro" },
];
const T = {
  saved: {
    en: "Saved on this phone. Tap what it is.",
    es: "Guardado en este teléfono. Toque qué es.",
  },
  full: {
    en: `You can keep ${MAX_SCANS} photos. Remove one to add another.`,
    es: `Puede guardar ${MAX_SCANS} fotos. Quite una para agregar otra.`,
  },
  fail: {
    en: "That photo did not work. Try again in better light.",
    es: "Esa foto no funcionó. Intente de nuevo con mejor luz.",
  },
  temp: {
    en: "This browser cannot keep photos after you close the page.",
    es: "Este navegador no puede guardar las fotos después de cerrar la página.",
  },
  view: { en: "Look at", es: "Ver" },
  turn: { en: "Turn", es: "Girar" },
  remove: { en: "Remove", es: "Quitar" },
  docs: { en: "Documents", es: "Documentos" },
  noQs: {
    en: "Pick questions in step 2. They show up here.",
    es: "Elija preguntas en el paso 2. Aparecen aquí.",
  },
  start: { en: "Tap one thing to start.", es: "Toque una cosa para empezar." },
  more: { en: "done. Keep going!", es: "listos. ¡Siga adelante!" },
  ready: {
    en: "You are ready for the meeting! 🎉",
    es: "¡Está listo(a) para la reunión! 🎉",
  },
};

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v === true ? "" : String(v));
  }
  for (const k of kids) if (k != null) n.append(k);
  return n;
};
const biEl = (o) =>
  el(
    "span",
    { class: "fr-bi" },
    el("span", { class: "fr-en", lang: "en", text: o.en }),
    el("span", { class: "fr-es", lang: "es", text: o.es || o.en }),
  );
const uid = () => `s-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// ---------- storage ----------
let persistent = true;
function openDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error("no indexedDB"));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: "id" });
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function dbDo(mode, fn) {
  const d = await openDb();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => {
      d.close();
      resolve(req?.result);
    };
    t.onerror = () => reject(t.error);
  });
}
const dbSave = (rec) =>
  dbDo("readwrite", (s) =>
    s.put({ id: rec.id, label: rec.label, blob: rec.blob, at: rec.at }),
  ).catch(() => {
    persistent = false;
  });
const dbRemove = (id) => dbDo("readwrite", (s) => s.delete(id)).catch(() => {});
const dbClear = () => dbDo("readwrite", (s) => s.clear()).catch(() => {});

// ---------- image work ----------
async function bitmapOf(blob) {
  if (globalThis.createImageBitmap) {
    try {
      return await createImageBitmap(blob, { imageOrientation: "from-image" });
    } catch {
      // fall through to the <img> route
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
}
const toJpeg = (canvas) =>
  new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.82),
  );
/** Shrink a photo so twelve of them stay small, and fix the way the phone was held. */
async function shrink(file) {
  const bmp = await bitmapOf(file);
  const w = bmp.width || bmp.naturalWidth;
  const h = bmp.height || bmp.naturalHeight;
  const k = Math.min(1, MAX_SIDE / Math.max(w, h));
  const c = el("canvas");
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  return toJpeg(c);
}
async function turned(blob) {
  const bmp = await bitmapOf(blob);
  const c = el("canvas");
  c.width = bmp.height || bmp.naturalHeight;
  c.height = bmp.width || bmp.naturalWidth;
  const g = c.getContext("2d");
  g.translate(c.width, 0);
  g.rotate(Math.PI / 2);
  g.drawImage(bmp, 0, 0);
  bmp.close?.();
  return toJpeg(c);
}

// ---------- the module ----------
/** ctx: { root, L(text object), pickedQuestions() -> [{en,es}], onChange() } */
export async function initConferenceExtras(ctx) {
  const { root } = ctx;
  let scans = []; // { id, label, blob, url, at }
  let viewing = 0;

  const labelOf = (id) => LABELS.find((l) => l.id === id) || LABELS[3];
  const setUrl = (s) => {
    if (s.url) URL.revokeObjectURL(s.url);
    s.url = URL.createObjectURL(s.blob);
  };
  const status = (msg) => {
    for (const p of $$("[data-cx-scan-status]", root)) p.textContent = msg ? ctx.L(msg) : "";
  };

  function chipRow(s) {
    const row = el("div", {
      class: "cx-label-row",
      role: "radiogroup",
      "aria-label": ctx.L(T.docs),
    });
    for (const l of LABELS) {
      row.append(
        el(
          "button",
          {
            type: "button",
            class: "cx-label-btn",
            role: "radio",
            "aria-checked": String(s.label === l.id),
            "data-cx-label": `${s.id}|${l.id}`,
          },
          biEl(l),
        ),
      );
    }
    return row;
  }
  function card(s, i, manage) {
    const name = ctx.L(labelOf(s.label));
    const thumb = el(
      "button",
      {
        type: "button",
        class: "cx-thumb",
        "data-cx-view": s.id,
        "aria-label": `${ctx.L(T.view)}: ${name} ${i + 1}`,
      },
      el("img", { src: s.url, alt: "", loading: "lazy" }),
    );
    const li = el("li", { class: "cx-scan" }, thumb);
    const side = el("div", { class: "cx-scan-side" });
    if (manage) {
      side.append(chipRow(s));
      side.append(
        el(
          "div",
          { class: "cx-scan-acts" },
          el(
            "button",
            { type: "button", class: "btn secondary btn-sm", "data-cx-turn": s.id },
            biEl(T.turn),
          ),
          el(
            "button",
            {
              type: "button",
              class: "btn secondary btn-sm",
              "data-cx-remove": s.id,
              "aria-label": `${ctx.L(T.remove)}: ${name} ${i + 1}`,
            },
            biEl(T.remove),
          ),
        ),
      );
    } else {
      side.append(el("strong", { class: "cx-scan-name" }, biEl(labelOf(s.label))));
    }
    li.append(side);
    return li;
  }
  function render() {
    for (const host of $$("[data-cx-scans]", root)) {
      const manage = host.dataset.cxScans === "manage";
      const list = $("[data-cx-scan-list]", host);
      list.replaceChildren(...scans.map((s, i) => card(s, i, manage)));
      const empty = $("[data-cx-scan-empty]", host);
      if (empty) empty.hidden = scans.length > 0;
    }
    const print = $("[data-cx-print-scans]", root);
    if (print) {
      print.replaceChildren(
        ...(scans.length ? [el("h3", {}, biEl(T.docs))] : []),
        ...scans.map((s) =>
          el(
            "figure",
            { class: "cx-print-fig" },
            el("img", { src: s.url, alt: "" }),
            el("figcaption", {}, biEl(labelOf(s.label))),
          ),
        ),
      );
    }
    ctx.onChange?.();
  }

  async function addFiles(files) {
    for (const f of [...files]) {
      if (!f.type.startsWith("image/")) continue;
      if (scans.length >= MAX_SCANS) {
        status(T.full);
        break;
      }
      try {
        const blob = await shrink(f);
        const rec = { id: uid(), label: "other", blob, at: Date.now() };
        setUrl(rec);
        scans.push(rec);
        await dbSave(rec);
        status(persistent ? T.saved : T.temp);
        render();
      } catch {
        status(T.fail);
      }
    }
  }

  // viewer
  const viewer = $("[data-cx-viewer]", root.ownerDocument);
  const open = (d) => (d.showModal ? d.showModal() : d.setAttribute("open", ""));
  const close = (d) => (d.close ? d.close() : d.removeAttribute("open"));
  function show(i) {
    if (!scans.length) return close(viewer);
    viewing = (i + scans.length) % scans.length;
    const s = scans[viewing];
    $("[data-cx-viewer-img]", viewer).src = s.url;
    $("[data-cx-viewer-title]", viewer).textContent =
      `${ctx.L(labelOf(s.label))} · ${viewing + 1}/${scans.length}`;
  }
  const big = $("[data-cx-big]", root.ownerDocument);
  function showBig() {
    const qs = ctx.pickedQuestions();
    const list = $("[data-cx-big-list]", big);
    list.replaceChildren(
      ...(qs.length
        ? qs.map((q) =>
            el(
              "li",
              { class: "cx-big-q" },
              el("span", { class: "cx-big-en", lang: "en", text: q.en }),
              q.es && q.es !== q.en
                ? el("span", { class: "cx-big-es", lang: "es", text: q.es })
                : null,
            ),
          )
        : [el("li", { class: "cx-big-q" }, biEl(T.noQs))]),
    );
    open(big);
  }

  root.addEventListener("change", (e) => {
    const input = e.target.closest?.("[data-cx-file]");
    if (!input) return;
    const files = [...input.files];
    input.value = "";
    addFiles(files);
  });
  root.addEventListener("click", async (e) => {
    const t = e.target;
    const v = t.closest("[data-cx-view]");
    if (v) {
      show(scans.findIndex((s) => s.id === v.dataset.cxView));
      return open(viewer);
    }
    const lab = t.closest("[data-cx-label]");
    if (lab) {
      const [id, label] = lab.dataset.cxLabel.split("|");
      const s = scans.find((x) => x.id === id);
      if (s) {
        s.label = label;
        await dbSave(s);
        render();
      }
      return;
    }
    const turn = t.closest("[data-cx-turn]");
    if (turn) {
      const s = scans.find((x) => x.id === turn.dataset.cxTurn);
      if (s) {
        s.blob = await turned(s.blob);
        setUrl(s);
        await dbSave(s);
        render();
      }
      return;
    }
    const rm = t.closest("[data-cx-remove]");
    if (rm) {
      const i = scans.findIndex((x) => x.id === rm.dataset.cxRemove);
      if (i >= 0) {
        URL.revokeObjectURL(scans[i].url);
        await dbRemove(scans[i].id);
        scans.splice(i, 1);
        render();
      }
      return;
    }
    if (t.closest("[data-cx-show-open]")) return showBig();
  });
  viewer.addEventListener("click", async (e) => {
    const t = e.target;
    if (t.closest("[data-cx-viewer-close]") || t === viewer) return close(viewer);
    if (t.closest("[data-cx-viewer-prev]")) return show(viewing - 1);
    if (t.closest("[data-cx-viewer-next]")) return show(viewing + 1);
    if (t.closest("[data-cx-viewer-turn]")) {
      const s = scans[viewing];
      s.blob = await turned(s.blob);
      setUrl(s);
      await dbSave(s);
      show(viewing);
      render();
    }
  });
  big.addEventListener("click", (e) => {
    if (e.target.closest("[data-cx-big-close]") || e.target === big) close(big);
  });

  // ---------- progress meter ----------
  const READY = ["topic", "questions", "child", "notes", "plan"];
  let wasComplete = false;
  function readiness() {
    const f = (k) => $(`[data-fr-field="${k}"]`, root)?.value.trim();
    const done = {
      topic: !!$("[data-cn-concern][aria-pressed='true']", root),
      questions: !!$("[data-fr-q]:checked", root),
      child: !!$("[data-fr-talk]:checked", root),
      notes: Number($("[data-cn-note-count]", root)?.textContent || 0) > 0,
      plan: !!(f("planSchool") || f("planHome")),
    };
    let n = 0;
    for (const id of READY) {
      const on = done[id];
      if (on) n++;
      $(`[data-cx-ready="${id}"]`, root)?.classList.toggle("is-done", on);
    }
    const bar = $("[data-cx-ready-bar]", root);
    bar?.setAttribute("aria-valuenow", String(n));
    $("[data-cx-ready-fill]", root)?.style.setProperty("--cx-pct", `${(n / READY.length) * 100}%`);
    const msg = $("[data-cx-ready-msg]", root);
    if (msg) {
      msg.replaceChildren(
        n === READY.length
          ? biEl(T.ready)
          : n === 0
            ? biEl(T.start)
            : el("span", {}, `${n}/${READY.length} `, biEl(T.more)),
      );
    }
    root.querySelector(".cx-ready")?.classList.toggle("is-complete", n === READY.length);
    if (n === READY.length && !wasComplete) toast(ctx.L(T.ready));
    wasComplete = n === READY.length;
  }
  let timer = 0;
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(readiness, 80);
  };
  for (const type of ["click", "change", "input"]) root.addEventListener(type, soon);

  // load what was saved on a past visit
  try {
    const saved = await dbDo("readonly", (s) => s.getAll());
    scans = (saved || []).sort((a, b) => a.at - b.at).map((r) => ({ ...r }));
    for (const s of scans) setUrl(s);
  } catch {
    persistent = false;
  }
  render();
  readiness();

  return {
    /** One line for the summary, e.g. "Report card ×2, Other". */
    summary() {
      if (!scans.length) return "";
      const counts = LABELS.map((l) => [l, scans.filter((s) => s.label === l.id).length]).filter(
        ([, n]) => n,
      );
      return counts.map(([l, n]) => `${ctx.L(l)}${n > 1 ? ` ×${n}` : ""}`).join(", ");
    },
    async clear() {
      for (const s of scans) URL.revokeObjectURL(s.url);
      scans = [];
      await dbClear();
      status(null);
      render();
      readiness();
    },
    readiness,
    docsLabel: T.docs,
  };
}
