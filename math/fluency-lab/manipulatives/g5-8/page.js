// Page controller for /math/fluency-lab/manipulatives/g5-8/: predict → use the model → check (misconception
// feedback and a hint ladder, never the answer) → explain with a sentence frame → an analogous new problem.
// Saves on this device like the rest of the Fluency Lab, and to the shared Save & Resume panel when present.
import { answerMode, getManipulative, MANIPULATIVES, mountManipulative } from "./index.js";
import { say } from "./model-kit.js";
import { UI } from "./strings.js";

const STORE_KEY = "ewl-fluency-manip-g58-v1";
const LANG_KEY = "ewl-fluency-lang-v1"; // the Fluency Lab's own language choice (lang-state.js)
const $ = (sel) => document.querySelector(sel);
const esc = (v) =>
  String(v)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

let storageOk = true;
function read(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    storageOk = false;
    return fallback;
  }
}
function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    storageOk = false;
  }
}

const params = new URLSearchParams(location.search);
let lang = ["en", "es"].includes(params.get("lang"))
  ? params.get("lang")
  : read(LANG_KEY, "en") === "es"
    ? "es"
    : "en";
const t = (k) => say(UI[k], lang);
const newSeed = () => 1 + Math.floor(Math.random() * 2147483000);

let store = sanitize(read(STORE_KEY, null));
function sanitize(data) {
  const ok = data && typeof data === "object" && data.items && typeof data.items === "object";
  const out = ok ? data : { current: MANIPULATIVES[0].id, items: {} };
  if (!MANIPULATIVES.some((m) => m.id === out.current)) out.current = MANIPULATIVES[0].id;
  if (params.get("m") && MANIPULATIVES.some((m) => m.id === params.get("m")))
    out.current = params.get("m");
  return out;
}
function item(id) {
  const { model } = getManipulative(id);
  let it = store.items[id];
  if (!it || typeof it.seed !== "number") {
    const problem = model.generate(newSeed());
    it = {
      seed: problem.seed,
      state: model.start(problem),
      stage: "predict",
      prediction: "",
      answer: "",
      explanation: "",
      misses: 0,
      solved: 0,
    };
    store.items[id] = it;
    save();
  }
  return it;
}
const save = () => write(STORE_KEY, store);

let ui = null;

function renderLibrary() {
  const byGrade = [5, 6, 7, 8].map((g) => ({
    g,
    list: MANIPULATIVES.filter((m) => m.grade === g),
  }));
  $("#library-title").textContent = t("library");
  $("#library").innerHTML = byGrade
    .map(
      ({ g, list }) =>
        `<section class="mlib-grade" aria-labelledby="g${g}"><h3 id="g${g}">${esc(t("grade"))} ${g}</h3><ul>${list
          .map((m) => {
            const solved = store.items[m.id]?.solved || 0;
            const cur = m.id === store.current;
            return `<li><button type="button" class="mlib-chip" data-pick="${m.id}" aria-pressed="${cur}">${esc(say(m.model.title, lang))}${solved ? ` <span class="mlib-done">✓ ${solved} <span class="sr-only">${esc(t("solved"))}</span></span>` : ""}</button></li>`;
          })
          .join("")}</ul></section>`,
    )
    .join("");
}

function renderWorkspace(focusSel) {
  const id = store.current;
  const { model, view } = getManipulative(id);
  const it = item(id);
  const problem = model.generate(it.seed);
  const mode = answerMode(model, problem);
  const locked = it.stage === "predict";
  const answerField =
    mode === "typed"
      ? `<label for="answer" class="mw-label">${esc(t("answerLabel"))}</label><p class="mw-help" id="answer-help">${esc(t("answerHelp"))}</p><input id="answer" class="mw-input" autocomplete="off" inputmode="text" aria-describedby="answer-help" value="${esc(it.answer)}"${locked ? " disabled" : ""}>`
      : mode === "choice"
        ? `<fieldset class="mw-choices"><legend class="mw-label">${esc(t("choiceLegend"))}</legend>${model
            .choices(problem)
            .map(
              (c) =>
                `<label class="mw-choice"><input type="radio" name="choice" value="${c.value}"${it.answer === c.value ? " checked" : ""}${locked ? " disabled" : ""}> ${esc(say(c.label, lang))}</label>`,
            )
            .join("")}</fieldset>`
        : `<p class="mw-help">${esc(t("stateHelp"))}</p>`;
  const hints = model.hints.slice(0, Math.min(it.misses, 2));
  const feedback = it.lastCode
    ? `<p class="mw-fb ${it.lastCode === "right" ? "is-right" : "is-wrong"}"><span class="mw-fb-icon" aria-hidden="true">${it.lastCode === "right" ? "✓" : "↻"}</span> ${esc(it.lastCode === "right" ? t("right") : say(model.feedback[it.lastCode] || UI[it.lastCode] || UI.general, lang))}</p>${it.lastCode !== "right" ? `<p class="mw-help">${esc(t("revise"))}</p>` : ""}${it.lastCode !== "right" ? hints.map((h, i) => `<p class="mw-hint"><strong>${esc(t("hint"))} ${i + 1}:</strong> ${esc(say(h, lang))}</p>`).join("") : ""}`
    : "";
  const done = it.stage === "explain" || it.stage === "done";
  $("#workspace").innerHTML = `
    <header class="mw-head"><p class="mw-grade">${esc(t("grade"))} ${model.grade}</p><h2 id="mw-title" tabindex="-1">${esc(say(model.title, lang))}</h2><p class="mw-prompt">${esc(say(model.prompt(problem), lang))}</p></header>
    <section class="mw-step" aria-labelledby="s1"><h3 id="s1">${esc(t("step1"))}</h3>
      <p>${esc(say(model.predict, lang))}</p>
      ${locked ? `<label for="prediction" class="mw-label">${esc(t("predictLabel"))}</label><textarea id="prediction" class="mw-input" rows="2">${esc(it.prediction)}</textarea><button type="button" class="mw-btn" id="predict-save">${esc(t("predictSave"))}</button><p class="mw-help" id="predict-need">${esc(t("predictNeed"))}</p>` : `<p class="mw-saved"><strong>${esc(t("predictSaved"))}</strong> ${esc(it.prediction)}</p>`}
    </section>
    <section class="mw-step" aria-labelledby="s2"><h3 id="s2">${esc(t("step2"))}</h3><div id="model-host" class="mw-model${locked ? " is-locked" : ""}"></div></section>
    <section class="mw-step" aria-labelledby="s3"><h3 id="s3">${esc(t("step3"))}</h3>${answerField}
      <button type="button" class="mw-btn mw-primary" id="check"${locked || done ? " disabled" : ""}>${esc(t("check"))}</button>
      <div id="feedback" role="status" aria-live="polite">${feedback}</div>
    </section>
    ${done ? `<section class="mw-step" aria-labelledby="s4"><h3 id="s4">${esc(t("step4"))}</h3><p class="mw-compare"><strong>${esc(t("compare"))}</strong> ${esc(it.prediction)}</p><p class="mw-frame"><strong>${esc(t("explainFrame"))}</strong> ${esc(say(model.frame, lang))}</p><label for="explanation" class="mw-label">${esc(t("explainLabel"))}</label><textarea id="explanation" class="mw-input" rows="3">${esc(it.explanation || "")}</textarea><button type="button" class="mw-btn" id="explain-save">${esc(t("explainSave"))}</button><p class="mw-help" id="explain-status" role="status">${it.stage === "done" ? esc(t("explainSaved")) : ""}</p><button type="button" class="mw-btn mw-primary" id="next">${esc(t("next"))}</button></section>` : ""}`;
  ui = mountManipulative($("#model-host"), model, view, problem, it.state, {
    lang,
    disabled: locked || done,
    onChange(next) {
      it.state = next;
      save();
      ui.update(problem, next, lang, locked || done);
    },
  });
  if (focusSel) document.querySelector(focusSel)?.focus();
}

function renderAll(focusSel) {
  document.documentElement.lang = lang;
  document.title = `${t("title")} · EduWonderLab`;
  $("#page-title").textContent = t("title");
  $("#page-lead").textContent = t("lead");
  $("#back-link").textContent = `← ${t("back")}`;
  $("#early-link").textContent = t("earlyModels");
  $("#lang-btn").textContent = t("langBtn");
  $("#lang-btn").setAttribute("lang", lang === "es" ? "en" : "es");
  $("#save-note").textContent = storageOk ? t("saveNote") : t("storageOff");
  renderLibrary();
  renderWorkspace(focusSel);
}

document.addEventListener("click", (e) => {
  const pick = e.target.closest("[data-pick]");
  if (pick) {
    store.current = pick.dataset.pick;
    save();
    renderAll("#mw-title");
    return;
  }
  const id = store.current;
  const it = item(id);
  const { model } = getManipulative(id);
  const problem = model.generate(it.seed);
  if (e.target.closest("#predict-save")) {
    const text = $("#prediction").value.trim();
    if (!text) {
      $("#prediction").setAttribute("aria-invalid", "true");
      $("#prediction").focus();
      return;
    }
    it.prediction = text.slice(0, 400);
    it.stage = "work";
    save();
    renderWorkspace(
      "#model-host .mv-step:not([disabled]), #model-host .mv-act, #model-host [data-h]",
    );
  } else if (e.target.closest("#check")) {
    const mode = answerMode(model, problem);
    const response =
      mode === "typed"
        ? $("#answer").value
        : mode === "choice"
          ? document.querySelector('input[name="choice"]:checked')?.value || ""
          : "";
    it.answer = response.slice(0, 60);
    const r = model.check(problem, it.state, response);
    if (r.ok) {
      it.lastCode = "right";
      it.stage = "explain";
      it.solved += 1;
    } else {
      it.lastCode = r.code === "unreadable" ? "unreadable" : r.code || "general";
      if (r.code !== "unreadable") it.misses += 1;
    }
    save();
    renderLibrary();
    renderWorkspace(r.ok ? "#explanation" : "#check");
  } else if (e.target.closest("#explain-save")) {
    it.explanation = $("#explanation").value.trim().slice(0, 800);
    it.stage = "done";
    save();
    renderWorkspace("#explain-status");
  } else if (e.target.closest("#next")) {
    const fresh = model.generate(newSeed());
    store.items[id] = {
      seed: fresh.seed,
      state: model.start(fresh),
      stage: "predict",
      prediction: "",
      answer: "",
      explanation: "",
      misses: 0,
      solved: it.solved,
    };
    save();
    renderWorkspace("#mw-title");
  } else if (e.target.closest("#lang-btn")) {
    lang = lang === "es" ? "en" : "es";
    write(LANG_KEY, lang);
    renderAll("#lang-btn");
  }
});

document.addEventListener("input", (e) => {
  const it = item(store.current);
  if (e.target.id === "prediction") {
    it.prediction = e.target.value.slice(0, 400);
    e.target.removeAttribute("aria-invalid");
  }
  if (e.target.id === "answer") it.answer = e.target.value.slice(0, 60);
  if (e.target.id === "explanation") it.explanation = e.target.value.slice(0, 800);
  save();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.id === "answer") $("#check")?.click();
});

// The shared Save & Resume panel (resume codes) carries this page's whole store.
function hookSaveResume() {
  const api = window.NeftSaveResume;
  if (!api?.registerStateProvider) return false;
  api.registerStateProvider(() => ({ manipulativesG58: store }));
  api.registerStateRestorer?.((data) => {
    if (data?.manipulativesG58) {
      store = sanitize(data.manipulativesG58);
      save();
      renderAll();
    }
  });
  return true;
}
if (!hookSaveResume()) window.addEventListener("load", hookSaveResume, { once: true });

renderAll();
