// Math Museum gallery: live sliders, lens, hints, comparison, EN/ES, optional speech, notes, local collection.
import { ORDER, ROOMS, exhibit, unitFor, valuesFor } from "./models.mjs";
const STORE = "ewl-math-exhibits-v1";
// Regional tag on purpose: family pages hide every [lang="es"] node while their own language is English, and the gallery has its own switch.
const LANG_TAG = { en: "en", es: "es-419" };
const COPY = {
  en: { context: "Lesson", rooms: "Rooms", room: "Room", view: "Exhibit", change: "Explore", one: "Look", two: "Change it", three: "Explain it", lens: "Math lens", compare: "Save a before view", clear: "Clear before view", listen: "Listen", stop: "Stop", answer: "Your answer", check: "Check", hint: "Need a hint?", note: "My note", placeholder: "Write what you noticed.", collect: "Keep this exhibit", collection: "My collection", close: "Notes you keep stay on this device.", download: "Download my notes", saved: "Saved on this device.", memory: "Saving is off in this browser; notes last until you leave.", match: "Your answer matches the model.", retry: "Try another strategy and look again.", number: "Enter a number or a fraction like 3/4.", needNote: "Write a few words first.", kept: "Kept in your collection.", empty: "Nothing kept yet.", before: "Before", frame: "Sentence starter:", talk: "Talk about it", table: "Input and output", x: "x", y: "y", art: "Original illustrations made for EduWonderLab.", intro: "Change the exhibit, watch the math move, then explain what you see.", speech: "Speech is not available here." },
  es: { context: "Lección", rooms: "Salas", room: "Sala", view: "Exhibición", change: "Explora", one: "Observa", two: "Cámbialo", three: "Explícalo", lens: "Lente matemática", compare: "Guardar vista anterior", clear: "Borrar vista anterior", listen: "Escuchar", stop: "Detener", answer: "Tu respuesta", check: "Comprobar", hint: "¿Necesitas una pista?", note: "Mi nota", placeholder: "Escribe lo que notaste.", collect: "Guardar esta exhibición", collection: "Mi colección", close: "Las notas que guardes quedan en este dispositivo.", download: "Descargar mis notas", saved: "Guardado en este dispositivo.", memory: "Guardar está desactivado en este navegador; las notas duran hasta que salgas.", match: "Tu respuesta coincide con el modelo.", retry: "Prueba otra estrategia y mira de nuevo.", number: "Escribe un número o una fracción como 3/4.", needNote: "Primero escribe unas palabras.", kept: "Guardado en tu colección.", empty: "Aún no hay nada guardado.", before: "Antes", frame: "Para empezar:", talk: "Conversa", table: "Entrada y salida", x: "x", y: "y", art: "Ilustraciones originales hechas para EduWonderLab.", intro: "Cambia la exhibición, mira cómo se mueve la matemática y explica lo que ves.", speech: "La voz no está disponible aquí." },
};
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function parseNumber(text) {
  const s = String(text).trim();
  if (!/^-?\d+(\.\d+)?(\/\d+(\.\d+)?)?$/.test(s) && !/^-?\.\d+$/.test(s)) return null;
  const parts = s.split("/").map(Number);
  const n = parts.length === 2 ? parts[0] / parts[1] : parts[0];
  return Number.isFinite(n) ? n : null;
}
export function openMuseum(host, context) {
  // Family pages let a family pick one language and remove the other, so there the gallery follows the page and shows no switch.
  const pageLanguage = context.where === "family";
  let lang = context.lang === "es" ? "es" : "en";
  let unit = unitFor(context.lesson, context.unit);
  let lens = false, before = null, feedback = "", speech = null, memory = false, dirty = false, pending = null, guess = "";
  const lesson = String(context.lesson || `unit-${unit}`).slice(0, 40);
  let store = readStore();
  let values = ROOMS[unit].start.slice(), note = "";
  const t = (k) => COPY[lang][k];
  const tr = (p) => p[lang];
  const key = () => `${lesson}:${unit}`;
  const model = () => exhibit(unit, values, lang, lens);

  function readStore() {
    const out = { drafts: {}, collection: {} };
    try {
      const v = JSON.parse(localStorage.getItem(STORE) || "null");
      if (v && typeof v === "object") for (const k of ["drafts", "collection"]) if (v[k] && typeof v[k] === "object" && !Array.isArray(v[k])) out[k] = v[k];
    } catch { /* unreadable storage starts empty */ }
    return out;
  }
  function restore() {
    const d = store.drafts[key()];
    values = valuesFor(unit, d?.values);
    note = typeof d?.note === "string" ? d.note.slice(0, 1600) : "";
    guess = "";
  }
  restore();
  // Re-read storage and merge only what this instance changed, so other open tabs keep their data.
  function save() {
    const status = () => { const s = host.querySelector("[data-mm-save]"); if (s) s.textContent = t(memory ? "memory" : "saved"); };
    if (!dirty && !pending) return status();
    const fresh = readStore();
    if (dirty) fresh.drafts[key()] = { values: values.slice(), note };
    if (pending) fresh.collection[pending.k] = pending.v;
    store = fresh;
    try { localStorage.setItem(STORE, JSON.stringify(fresh)); memory = false; dirty = false; pending = null; } catch { memory = true; }
    status();
  }
  function stop() {
    if (speech && "speechSynthesis" in window) { window.speechSynthesis.cancel(); }
    speech = null;
    const b = host.querySelector("[data-mm-listen]");
    if (b) b.textContent = t("listen");
  }
  function beforeHtml() {
    const m = exhibit(before.unit, before.values, lang, true);
    return `<div class="mm-before"><h3>${esc(t("before"))}</h3>${m.svg}<p>${esc(m.equation)}</p></div>`;
  }
  function tableHtml(m) {
    if (!m.table) return "";
    return `<table><caption>${esc(t("table"))}</caption><thead><tr><th scope="col">${esc(t("x"))}</th><th scope="col">${esc(t("y"))}</th></tr></thead><tbody>${m.table.map((r) => `<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join("")}</tbody></table>`;
  }
  function render() {
    stop();
    host.lang = LANG_TAG[lang];
    const r = ROOMS[unit], m = model();
    host.innerHTML = `<div class="mm-top"><div><p class="mm-eyebrow">${esc(t("context"))} ${esc(lesson)}</p><h2>${esc(tr(r.title))}</h2><p>${esc(tr(r.concept))}</p></div>${pageLanguage ? "" : `<div class="mm-languages" role="group" aria-label="Language / Idioma"><button type="button" data-mm-lang="en" aria-pressed="${lang === "en"}">EN</button><button type="button" data-mm-lang="es" aria-pressed="${lang === "es"}">ES</button></div>`}</div>
<p class="mm-intro">${esc(t("intro"))}</p><details class="mm-rooms"><summary>${esc(t("rooms"))}</summary><nav aria-label="${esc(t("rooms"))}">${ORDER.map((n) => `<button type="button" data-mm-room="${n}" aria-pressed="${unit === n}">${esc(t("room"))} ${n} · ${esc(tr(ROOMS[n].title))}</button>`).join("")}</nav></details>
<div class="mm-layout"><section class="mm-artwork" aria-label="${esc(t("view"))}"><div class="mm-stage" data-mm-stage>${m.svg}</div><div class="mm-tools"><button type="button" data-mm-lens aria-pressed="${lens}">${esc(t("lens"))}</button><button type="button" data-mm-compare>${esc(t(before ? "clear" : "compare"))}</button>${"speechSynthesis" in window ? `<button type="button" data-mm-listen>${esc(t("listen"))}</button>` : ""}</div><p class="mm-equation" data-mm-equation ${lens ? "" : "hidden"}>${esc(m.equation)}</p><p class="mm-guide" data-mm-notice>${esc(m.notice)}</p><div data-mm-before ${before ? "" : "hidden"}>${before ? beforeHtml() : ""}</div></section>
<section class="mm-workbench" aria-label="${esc(t("change"))}"><h3>1 · ${esc(t("one"))}</h3><p>${esc(m.notice)}</p><h3>2 · ${esc(t("two"))}</h3><div class="mm-sliders">${r.labels.map((label, i) => `<label>${esc(tr(label))} <output data-mm-output="${i}">${values[i]}</output><input type="range" data-mm-value="${i}" min="${r.min[i]}" max="${r.max[i]}" step="1" value="${values[i]}"></label>`).join("")}</div>
<form class="mm-prediction"><label><span data-mm-question>${esc(m.question)}</span><input name="prediction" aria-label="${esc(t("answer"))}" inputmode="decimal" autocomplete="off" maxlength="40" value="${esc(guess)}"></label><button type="submit">${esc(t("check"))}</button></form><p class="mm-feedback" role="status" data-mm-feedback>${esc(feedback)}</p><details class="mm-hint"><summary>${esc(t("hint"))}</summary><p data-mm-hint>${esc(m.hint)}</p></details><div data-mm-table>${tableHtml(m)}</div></section></div>
<section class="mm-label"><h3>3 · ${esc(t("three"))}</h3><p data-mm-frame>${esc(t("frame"))} ${esc(m.explain)}</p><label>${esc(t("note"))}<textarea data-mm-note rows="3" maxlength="1600" placeholder="${esc(t("placeholder"))}"></textarea></label><p class="mm-talk"><strong>${esc(t("talk"))}:</strong> <span data-mm-talk>${esc(m.talk)}</span></p><button type="button" data-mm-collect>${esc(t("collect"))}</button><p role="status" data-mm-kept></p></section>
<details class="mm-collection"><summary>${esc(t("collection"))} <span data-mm-count></span></summary><p>${esc(t("close"))}</p><div data-mm-collection></div><button type="button" data-mm-download>${esc(t("download"))}</button></details><p class="mm-save" data-mm-save>${esc(t(memory ? "memory" : "saved"))}</p><p class="mm-credit">${esc(t("art"))}</p>`;
    host.querySelector("[data-mm-note]").value = note;
    host.querySelectorAll("[data-mm-lang]").forEach((b) => (b.onclick = () => setLanguage(b.dataset.mmLang)));
    host.querySelectorAll("[data-mm-room]").forEach((b) => (b.onclick = () => {
      save(); unit = Number(b.dataset.mmRoom); before = null; feedback = ""; restore(); render();
      const h = host.querySelector("h2"); h.tabIndex = -1; h.focus({ preventScroll: true });
    }));
    host.querySelectorAll("[data-mm-value]").forEach((el) => (el.oninput = () => {
      dirty = true; values[Number(el.dataset.mmValue)] = Number(el.value); feedback = ""; guess = "";
      host.querySelector("[name=prediction]").value = ""; host.querySelector("[data-mm-feedback]").textContent = "";
      updateModel(); save();
    }));
    host.querySelector("[data-mm-lens]").onclick = () => { lens = !lens; updateModel(); };
    host.querySelector("[data-mm-compare]").onclick = () => {
      before = before ? null : { unit, values: values.slice() };
      const el = host.querySelector("[data-mm-before]"); el.hidden = !before; el.innerHTML = before ? beforeHtml() : "";
      host.querySelector("[data-mm-compare]").textContent = t(before ? "clear" : "compare");
    };
    const listen = host.querySelector("[data-mm-listen]");
    if (listen) listen.onclick = () => {
      if (speech) return stop();
      const m2 = model();
      speech = new SpeechSynthesisUtterance(`${tr(ROOMS[unit].title)}. ${m2.notice} ${m2.question}`);
      speech.lang = lang === "es" ? "es-ES" : "en-US";
      speech.onend = () => { speech = null; listen.textContent = t("listen"); };
      speech.onerror = () => { speech = null; listen.textContent = t("listen"); host.querySelector("[data-mm-feedback]").textContent = t("speech"); };
      listen.textContent = t("stop"); window.speechSynthesis.speak(speech);
    };
    host.querySelector("form").onsubmit = (e) => {
      e.preventDefault(); guess = host.querySelector("[name=prediction]").value;
      const n = parseNumber(guess);
      feedback = t(n === null ? "number" : Math.abs(n - model().answer) < 1e-6 ? "match" : "retry");
      host.querySelector("[data-mm-feedback]").textContent = feedback;
    };
    host.querySelector("[data-mm-note]").oninput = (e) => { note = e.target.value; dirty = true; save(); host.querySelector("[data-mm-kept]").textContent = ""; };
    host.querySelector("[data-mm-collect]").onclick = () => {
      if (!note.trim()) { host.querySelector("[data-mm-kept]").textContent = t("needNote"); host.querySelector("[data-mm-note]").focus(); return; }
      dirty = true; pending = { k: key(), v: { unit, lesson, values: values.slice(), note } }; save(); collection();
      host.querySelector("[data-mm-kept]").textContent = t("kept");
    };
    host.querySelector("[data-mm-download]").onclick = download;
    collection();
  }
  function updateModel() {
    stop(); const m = model(); const q = (s) => host.querySelector(s);
    q("[data-mm-stage]").innerHTML = m.svg;
    const eq = q("[data-mm-equation]"); eq.hidden = !lens; eq.textContent = m.equation;
    q("[data-mm-lens]").setAttribute("aria-pressed", String(lens));
    q("[data-mm-question]").textContent = m.question; q("[data-mm-hint]").textContent = m.hint; q("[data-mm-notice]").textContent = m.notice;
    q("[data-mm-frame]").textContent = `${t("frame")} ${m.explain}`; q("[data-mm-talk]").textContent = m.talk; q("[data-mm-table]").innerHTML = tableHtml(m);
    values.forEach((v, i) => { q(`[data-mm-output="${i}"]`).textContent = v; });
  }
  const entries = () => Object.values(store.collection).filter((e) => e && ROOMS[e.unit] && typeof e.note === "string").slice(0, 120);
  function collection() {
    const all = entries();
    host.querySelector("[data-mm-count]").textContent = `(${all.length})`;
    const area = host.querySelector("[data-mm-collection]"); area.replaceChildren();
    if (!all.length) { area.textContent = t("empty"); return; }
    for (const e of all) {
      const a = document.createElement("article"), h = document.createElement("h3"), p = document.createElement("p"), q = document.createElement("p");
      h.textContent = `${e.lesson} · ${tr(ROOMS[e.unit].title)}`; p.textContent = e.note; q.textContent = exhibit(e.unit, e.values, lang, true).equation;
      a.append(h, p, q); area.append(a);
    }
  }
  function download() {
    save(); store = readStore();
    const drafts = Object.entries(store.drafts).filter(([, d]) => d && typeof d.note === "string" && d.note.trim()).map(([k, d]) => { const n = Number(k.split(":").at(-1)); return ROOMS[n] ? `${k}\n${tr(ROOMS[n].title)}\n${exhibit(n, d.values, lang, true).equation}\n${d.note}` : ""; }).filter(Boolean);
    const kept = entries().map((e) => `${e.lesson} · ${tr(ROOMS[e.unit].title)}\n${exhibit(e.unit, e.values, lang, true).equation}\n${e.note}`);
    const blob = new Blob([`${t("collection")}\n\n${[...drafts, ...kept].join("\n\n") || t("empty")}`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = "my-math-exhibits.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // External language updates never move focus; a click on the in-gallery switch restores it to the replacement button.
  function setLanguage(value) {
    const next = value === "es" ? "es" : "en";
    if (next === lang) return;
    save();
    const hadFocus = host.contains(document.activeElement) && document.activeElement?.hasAttribute?.("data-mm-lang");
    lang = next; feedback = ""; render();
    if (hadFocus) host.querySelector(`[data-mm-lang="${lang}"]`)?.focus({ preventScroll: true });
  }
  window.addEventListener("pagehide", stop);
  render();
  return { setLanguage, stop };
}
