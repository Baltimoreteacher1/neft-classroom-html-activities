// Hands-on Math Models, Grades 1-4. One manipulative is open at a time and runs Predict -> Build -> Check -> Explain.
// The model modules own all mathematics (../manip/*.model.js); this file only shows their state, passes moves to
// them and saves the work on this device.
import { getLang, setLang, t } from "../i18n.js";
import { MODELS, modelById } from "../manip/registry.js";
import { mountView } from "../manip/view.js";
import { freshWork, load, paramsOf, profileId, recordEvidence, save } from "./store.js";

const $ = (id) => document.getElementById(id);
const esc = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];

const title = (id) =>
  ({
    counting: t("Counting objects"),
    "ten-frame": t("Ten-frames"),
    "number-bond": t("Number bonds"),
    "number-path": t("Number path"),
    story: t("Addition and subtraction stories"),
    "make-ten": t("Make a ten"),
    compare: t("More, fewer or equal"),
    bundling: t("Bundle and unbundle"),
    multidigit: t("Add and subtract with regrouping"),
    "equal-groups": t("Equal groups"),
    array: t("Arrays"),
    sharing: t("Fair sharing"),
    area: t("Area model"),
    "fraction-strips": t("Fraction strips"),
    "fraction-line": t("Fractions on a number line"),
  })[id];
const gradeText = (grades) =>
  grades.length === 1
    ? t("Grade {g}", { g: grades[0] })
    : t("Grades {a}-{b}", { a: grades[0], b: grades.at(-1) });

const profile = profileId();
const params = new URLSearchParams(location.search);
if (params.get("lang") === "es" || params.get("lang") === "en")
  setLang(params.get("lang"), { persist: false });
let record = load(profile);
if (modelById(params.get("model"))) record.open = params.get("model");

let model = modelById(record.open);
let work = record.models[model.id] ?? freshWork(model, 1, newSeed());
let problem = paramsOf(model, work);
let feedback = null; // { ok, text } for the last check, shown until the next change

function announce(message) {
  const region = $("mp-live");
  region.textContent = "";
  window.setTimeout(() => {
    region.textContent = message;
  }, 40);
}

function persist() {
  record = { ...record, open: model.id, models: { ...record.models, [model.id]: work } };
  const ok = save(record, profile);
  $("mp-storage").hidden = ok;
  $("mp-storage").textContent = ok
    ? ""
    : t("This device could not save your work. It stays here until you leave the page.");
}

function openWork(next) {
  work = next;
  problem = paramsOf(model, work);
  feedback = null;
  view.clearPick();
  $("mp-picked").textContent = "";
  persist();
  renderAll();
}

const view = mountView($("mp-view"), {
  dispatch(action) {
    const next = model.act(problem, work.state, action);
    if (next === work.state) return view.render(model.scene(problem, work.state, t));
    work = { ...work, state: next };
    if (feedback && !feedback.ok) feedback = { ...feedback, stale: true };
    persist();
    renderBuild();
    announce(model.explain(problem, work.state, t));
  },
  onPick(name) {
    $("mp-picked").textContent = name
      ? t("Picked: {name}. Now choose where one piece goes. Press Escape to let go.", { name })
      : "";
    if (name) announce($("mp-picked").textContent);
  },
});

// Keep keyboard focus on the same control when a panel is redrawn.
function keepFocus(fn) {
  const el = document.activeElement;
  const key =
    el && el !== document.body
      ? ["id", "data-act", "data-open", "data-grade", "data-word", "data-step"]
          .map((a) => el.getAttribute(a) && `[${a}="${CSS.escape(el.getAttribute(a))}"]`)
          .find(Boolean)
      : null;
  const radio =
    el?.type === "radio" ? `input[name="${el.name}"][value="${CSS.escape(el.value)}"]` : null;
  fn();
  const back = (radio && document.querySelector(radio)) || (key && document.querySelector(key));
  if (back && !back.disabled && back !== document.activeElement)
    back.focus({ preventScroll: true });
}

function translateStatic() {
  document.documentElement.lang = getLang();
  for (const el of document.querySelectorAll("[data-i18n]")) {
    el.dataset.i18nEn ||= el.textContent.replace(/\s+/g, " ").trim();
    el.textContent = t(el.dataset.i18nEn);
  }
  document.querySelector(".mp-tabs").setAttribute("aria-label", t("Grade bands"));
  $("mp-lang").textContent = getLang() === "es" ? "English" : "Español";
  $("mp-lang").lang = getLang() === "es" ? "en" : "es";
  document.title = `${t("Hands-on Math Models")} | ${t("EduWonderLab Math Fluency Lab")}`;
}

function renderList() {
  for (const chip of document.querySelectorAll("[data-grade]"))
    chip.setAttribute("aria-pressed", String(Number(chip.dataset.grade) === record.grade));
  const shown = MODELS.filter((m) => record.grade === 0 || m.grades.includes(record.grade));
  $("mp-list").innerHTML = shown
    .map((m) => {
      const solved = record.models[m.id]?.solved ?? 0;
      return `<li><button type="button" class="mp-item" data-open="${m.id}" ${m.id === model.id ? 'aria-current="true"' : ""}><span class="mp-item-name">${esc(title(m.id))}</span><span class="mp-item-meta">${esc(gradeText(m.grades))}${solved ? ` · ${esc(t("{n} solved", { n: solved }))}` : ""}</span></button></li>`;
    })
    .join("");
}

const STEPS = () => [
  ["predict", t("Predict")],
  ["build", t("Build and check")],
  ["explain", t("Explain")],
];
function renderHead() {
  $("mp-work-h").textContent = title(model.id);
  $("mp-level").innerHTML = Array.from(
    { length: model.levels },
    (_, i) =>
      `<option value="${i + 1}" ${work.level === i + 1 ? "selected" : ""}>${esc(t("Level {n}", { n: i + 1 }))}</option>`,
  ).join("");
  const steps = STEPS();
  const at = steps.findIndex(([id]) => id === work.stage);
  $("mp-steps").innerHTML = steps.map(
    ([id, name], i) =>
      `<li ${i === at ? 'aria-current="step"' : ""} class="${i < at ? "is-done" : i === at ? "is-now" : ""}"><span>${esc(name)}</span>${i < at ? ` <span class="mp-sr">${esc(t("(finished)"))}</span>` : i === at ? ` <span class="mp-sr">${esc(t("(now)"))}</span>` : ""}</li>`,
  ).join("");
  $("mp-prompt").textContent = model.prompt(problem, t);
}

// Predict: a guess before touching the model. Models whose answer is a position ask a where-will-it-be question.
function renderPredict() {
  const form = $("mp-predict");
  form.hidden = work.stage !== "predict";
  if (form.hidden) return;
  const choice = model.predict?.(problem, t);
  const first = model.fields(problem, t)[0];
  let body;
  if (choice)
    body = `<fieldset class="mp-choices"><legend>${esc(choice.label)}</legend>${choice.choices.map((c) => `<label><input type="radio" name="pv" value="${c.value}" ${work.prediction.pv === c.value ? "checked" : ""}/> ${esc(c.label)}</label>`).join("")}</fieldset>`;
  else if (first.choices)
    body = `<fieldset class="mp-choices"><legend>${esc(t("My guess:"))} ${esc(first.label)}</legend>${first.choices.map((c) => `<label><input type="radio" name="pv" value="${c.value}" ${work.prediction.pv === c.value ? "checked" : ""}/> ${esc(c.label)}</label>`).join("")}</fieldset>`;
  else
    body = `<label class="mp-field"><span>${esc(t("My guess:"))} ${esc(first.label)}</span><input id="mp-guess" name="pv" type="text" inputmode="numeric" autocomplete="off" maxlength="7" value="${esc(work.prediction.pv ?? "")}"/></label>`;
  form.innerHTML = `<h3>${esc(t("Predict"))}</h3><p class="mp-help">${esc(t("Before you move anything, make a guess. A guess does not need to be right."))}</p>${body}<div class="mp-row"><button type="submit" class="mp-btn" data-act="predict">${esc(t("Save my guess and build"))}</button><button type="button" class="mp-btn mp-btn-quiet" data-act="skip-predict">${esc(t("Skip the guess"))}</button></div>`;
}

function fieldHtml(f) {
  const value = work.answer[f.name] ?? "";
  if (f.choices)
    return `<fieldset class="mp-choices"><legend>${esc(f.label)}</legend>${f.choices.map((c) => `<label><input type="radio" name="${f.name}" value="${c.value}" ${value === c.value ? "checked" : ""}/> ${esc(c.label)}</label>`).join("")}</fieldset>`;
  return `<label class="mp-field"><span>${esc(f.label)}</span><input id="mp-a-${f.name}" name="${f.name}" type="text" inputmode="numeric" autocomplete="off" maxlength="7" value="${esc(value)}"/></label>`;
}

function renderBuild() {
  $("mp-build").hidden = work.stage === "predict";
  if ($("mp-build").hidden) return;
  keepFocus(() => {
    view.render(model.scene(problem, work.state, t));
    $("mp-actions").innerHTML = model
      .actions(problem, work.state, t)
      .map(
        (a) =>
          `<button type="button" class="mp-btn mp-btn-quiet" data-act="${a.id}" ${a.disabled ? "disabled" : ""}>${esc(a.label)}</button>`,
      )
      .join("");
    const pieces = model.work?.(problem, work.state, t) ?? [];
    $("mp-partials").innerHTML = pieces.length
      ? `<p class="mp-help">${esc(t("Type the area of each part."))}</p>${pieces.map((w) => `<label class="mp-field mp-field-inline"><span>${esc(w.label)}</span><input data-part="${w.key}" id="mp-part-${w.key}" type="text" inputmode="numeric" maxlength="7" value="${esc(w.value)}"/><span class="mp-mark">${w.status === "ok" ? `✓ ${esc(t("matches its part"))}` : w.status === "check" ? `✗ ${esc(t("check this part"))}` : ""}</span></label>`).join("")}`
      : "";
    $("mp-explain").textContent = model.explain(problem, work.state, t);
    renderAnswer();
  });
}

function renderAnswer() {
  const form = $("mp-answer");
  const fields = model.fields(problem, t);
  const hints = model.hints(problem, t).slice(0, work.hints);
  const fb = feedback
    ? `<p class="mp-feedback ${feedback.ok ? "is-ok" : "is-miss"}"><strong>${esc(feedback.ok ? t("Yes!") : t("Not yet."))}</strong> ${esc(feedback.text)}${feedback.stale ? ` <em>${esc(t("You changed the model. Check again when you are ready."))}</em>` : ""}</p>`
    : "";
  form.innerHTML = `<h3>${esc(t("Check"))}</h3>
    ${fields.length ? fields.map(fieldHtml).join("") : `<p class="mp-help">${esc(t("Your answer is the model itself. Set it up, then check."))}</p>`}
    <div class="mp-row">
      <button type="submit" class="mp-btn" data-act="check" ${work.done ? "disabled" : ""}>${esc(t("Check my answer"))}</button>
      <button type="button" class="mp-btn mp-btn-quiet" data-act="hint" ${work.hints >= 3 || work.done ? "disabled" : ""}>${esc(work.hints ? t("Another hint") : t("Show a hint"))}</button>
    </div>
    ${fb}
    ${hints.length ? `<ol class="mp-hints" aria-label="${esc(t("Hints"))}">${hints.map((h) => `<li>${esc(h)}</li>`).join("")}</ol>` : ""}`;
}

function renderReflect() {
  const box = $("mp-reflect");
  box.hidden = work.stage !== "explain";
  if (box.hidden) return;
  const frame = model.frame(problem, t);
  const mine = record.sentences.filter((s) => s.model === model.id).slice(-3);
  const truth = model.predictTruth
    ? model.predictTruth(problem)
    : String(Object.values(model.solve(problem))[0]);
  const guess = work.prediction.pv;
  const reflection =
    guess === undefined || guess === ""
      ? t("You skipped the guess this time.")
      : guess.trim() === truth
        ? t("Your guess matched what the model showed.")
        : t("Your guess was different. The model helped you find out.");
  box.innerHTML = `<h3>${esc(t("Explain"))}</h3>
    <p>${esc(reflection)}</p>
    <p class="mp-help">${esc(t("Finish the sentence in your own words. You can use the word bank."))}</p>
    <p class="mp-frame">${esc(frame.stem)}</p>
    <div class="mp-row" role="group" aria-label="${esc(t("Word bank"))}">${frame.bank.map((w, i) => `<button type="button" class="mp-chip" data-word="${i}">${esc(w)}</button>`).join("")}</div>
    <label class="mp-field"><span>${esc(t("My sentence"))}</span><textarea id="mp-sentence" rows="3" maxlength="400"></textarea></label>
    <div class="mp-row">
      <button type="button" class="mp-btn mp-btn-quiet" data-act="save-sentence">${esc(t("Save my sentence"))}</button>
      <button type="button" class="mp-btn" data-act="new">${esc(t("Try a new problem like this one"))}</button>
      ${work.level < model.levels ? `<button type="button" class="mp-btn mp-btn-quiet" data-act="level-up">${esc(t("Try the next level"))}</button>` : ""}
    </div>
    ${mine.length ? `<h4>${esc(t("My saved sentences"))}</h4><ul class="mp-saved">${mine.map((s) => `<li>${esc(s.text)}</li>`).join("")}</ul>` : ""}`;
}

function renderAll() {
  keepFocus(() => {
    translateStatic();
    renderList();
    renderHead();
    renderPredict();
    renderBuild();
    renderReflect();
  });
}

function check() {
  const result = model.check(problem, work.state, work.answer, t);
  if (result.code !== "unreadable") recordEvidence({ model, work, correct: result.ok }, profile);
  if (result.ok) {
    work = { ...work, done: true, stage: "explain", solved: work.solved + 1 };
    feedback = { ok: true, text: t("Your answer matches the model.") };
  } else {
    work = { ...work, attempts: result.code === "unreadable" ? work.attempts : work.attempts + 1 };
    feedback = {
      ok: false,
      text: `${result.message} ${result.code === "unreadable" ? "" : t("Change the model or your answer, then check again.")}`.trim(),
    };
  }
  persist();
  renderAll();
  announce(`${result.ok ? t("Yes!") : t("Not yet.")} ${feedback.text}`);
  if (result.ok) $("mp-reflect").querySelector("textarea")?.focus();
}

function act(id) {
  if (id === "skip-predict" || id === "predict") {
    work = { ...work, stage: "build", prediction: id === "predict" ? work.prediction : {} };
    persist();
    renderAll();
    $("mp-view").querySelector("[tabindex='0']")?.focus();
    return;
  }
  if (id === "hint") {
    work = { ...work, hints: Math.min(3, work.hints + 1) };
    persist();
    renderAnswer();
    announce(model.hints(problem, t)[work.hints - 1]);
    return;
  }
  // A new problem keeps the count of problems this learner has solved with this model.
  if (id === "new") return openWork({ ...freshWork(model, work.level, newSeed()), solved: work.solved });
  if (id === "level-up")
    return openWork({ ...freshWork(model, Math.min(model.levels, work.level + 1), newSeed()), solved: work.solved });
  if (id === "save-sentence") {
    const text = $("mp-sentence").value.trim();
    if (!text) return announce(t("Write a sentence first."));
    record = {
      ...record,
      sentences: [
        ...record.sentences,
        { at: Date.now(), model: model.id, text: text.slice(0, 400) },
      ].slice(-20),
    };
    persist();
    renderReflect();
    announce(t("Sentence saved on this device."));
    return;
  }
  // Everything else is a model move from a button (the keyboard and tap path for the drawing).
  const next = model.act(problem, work.state, { type: id });
  if (next !== work.state) {
    work = { ...work, state: next };
    if (feedback && !feedback.ok) feedback = { ...feedback, stale: true };
    persist();
    renderBuild();
    announce(model.explain(problem, work.state, t));
  }
}

document.addEventListener("click", (event) => {
  const open = event.target.closest("[data-open]");
  if (open) {
    model = modelById(open.dataset.open);
    work = record.models[model.id] ?? freshWork(model, 1, newSeed());
    openWork(work);
    $("mp-work").focus();
    return;
  }
  const grade = event.target.closest("[data-grade]");
  if (grade) {
    record = { ...record, grade: Number(grade.dataset.grade) };
    persist();
    keepFocus(renderList);
    return;
  }
  const word = event.target.closest("[data-word]");
  if (word) {
    const box = $("mp-sentence");
    box.value =
      `${box.value}${box.value && !box.value.endsWith(" ") ? " " : ""}${word.textContent.trim()}`.slice(
        0,
        400,
      );
    return;
  }
  const button = event.target.closest("button[data-act]");
  if (button && button.type !== "submit") act(button.dataset.act);
});

document.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.id === "mp-predict") act("predict");
  if (event.target.id === "mp-answer" && !work.done) check();
});

document.addEventListener("input", (event) => {
  const el = event.target;
  if (el.closest("#mp-predict") && el.name === "pv")
    work = { ...work, prediction: { pv: el.value.slice(0, 12) } };
  else if (el.closest("#mp-answer") && el.name)
    work = { ...work, answer: { ...work.answer, [el.name]: el.value.slice(0, 12) } };
  else if (el.dataset.part) {
    work = {
      ...work,
      state: model.act(problem, work.state, {
        type: "field",
        key: el.dataset.part,
        value: el.value,
      }),
    };
    persist();
    // Redraw on change (not every keystroke) so the caret stays put while typing.
    return;
  } else return;
  persist();
});
document.addEventListener("change", (event) => {
  if (event.target.id === "mp-level")
    return openWork({ ...freshWork(model, Number(event.target.value), newSeed()), solved: work.solved });
  if (event.target.dataset.part) {
    renderBuild();
    announce(model.explain(problem, work.state, t));
  }
});

$("mp-lang").addEventListener("click", () => {
  setLang(getLang() === "es" ? "en" : "es");
  renderAll();
  announce(getLang() === "es" ? t("Language: Spanish.") : t("Language: English."));
});

// The Grades 5-8 tab appears only when that page has been published next to this one.
fetch("./g5-8/", { method: "HEAD" })
  .then((res) => {
    if (res.ok && (res.headers.get("content-type") ?? "").includes("html"))
      $("mp-tab-58").hidden = false;
  })
  .catch(() => {});

persist();
renderAll();
document.documentElement.dataset.mpReady = "1";
