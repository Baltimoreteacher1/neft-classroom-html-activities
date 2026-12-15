// One learning module (/strategies/modules/<id>/): an interactive self-check with feedback and retry, reflection and
// classroom-task notes saved on this device, "mark complete" once the self-check was tried, and a printable personal
// completion record. Progress: store.state.modules[id] = {started, completed, quiz: {answers, score, date}, reflection, task}.
import { BASE, L, esc, fail, live, loadReference, mount, store, t } from "../ui.js";
import { announce, debounce, isQuiet, printPages, quietUpdate } from "./fam-common.js";

const el = mount("module");
const id = document.querySelector("[data-ss-module]")?.dataset.ssModule || "";
const quizBox = document.querySelector("[data-ss-quiz]");
const reflectBox = document.querySelector("[data-ss-reflect]");
const taskSection = document.querySelector('[data-i18n="ss.mod.task"]')?.closest("section");
let mod;
let sel = [];
let checked = false;

const prog = () => store.state.modules?.[id] || {};
const day = (iso) => (iso ? String(iso).slice(0, 10) : "");
function save(patch) {
  return quietUpdate((st) => {
    st.modules[id] = { ...(st.modules[id] || {}), ...patch };
    return st;
  });
}

/* ---------- self-check ---------- */

function quizHtml() {
  const q = mod.selfCheck;
  const last = prog().quiz;
  const score = q.reduce((n, item, i) => n + (sel[i] === item.answer ? 1 : 0), 0);
  return `<form class="ss-fam-quiz" data-ss-fam-quiz novalidate>
${last ? `<p class="muted">${esc(t("ss.fam.mod.last", { score: last.score, m: q.length, date: day(last.date) }))}</p>` : ""}
${q
  .map((item, i) => {
    const ok = sel[i] === item.answer;
    const fb = !checked
      ? ""
      : `<p class="ss-fam-fb ${ok ? "ss-fam-ok" : "ss-fam-no"}" id="ss-q${i}-fb"><strong>${esc(t(ok ? "ss.fam.mod.right" : "ss.fam.mod.wrong"))}</strong> ${ok ? "" : esc(t("ss.fam.mod.answerIs", { answer: L(item.choices)[item.answer] }))} ${esc(L(item.why) || "")}</p>`;
    return `<fieldset${checked ? ` aria-describedby="ss-q${i}-fb"` : ""}><legend>${i + 1}. ${esc(L(item.prompt))}</legend>${L(
      item.choices,
    )
      .map(
        (c, j) =>
          `<label class="check"><input type="radio" name="ss-q${i}" value="${j}"${sel[i] === j ? " checked" : ""}${checked ? " disabled" : ""}> <span>${esc(c)}</span></label>`,
      )
      .join("")}${fb}</fieldset>`;
  })
  .join("")}
<div class="btn-row">${checked ? `<button type="button" class="btn secondary" data-ss-retry>${esc(t("ss.fam.mod.retry"))}</button>` : `<button type="submit" class="btn">${esc(t("ss.fam.mod.checkBtn"))}</button>`}</div>
<p role="status" data-ss-quiz-status>${checked ? esc(t("ss.fam.mod.score", { n: score, m: q.length })) : ""}</p>
</form>`;
}

function renderQuiz(focusSel) {
  if (!quizBox) return;
  quizBox.innerHTML = quizHtml();
  const form = quizBox.querySelector("form");
  form.querySelectorAll("input[type=radio]").forEach((r) =>
    r.addEventListener("change", () => {
      sel[Number(r.name.slice(4))] = Number(r.value);
    }),
  );
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const missing = mod.selfCheck.findIndex((_, i) => typeof sel[i] !== "number");
    if (missing >= 0) {
      announce(
        form.querySelector("[data-ss-quiz-status]"),
        t("ss.fam.mod.answerAll", { n: missing + 1 }),
      );
      form.querySelector(`input[name=ss-q${missing}]`)?.focus();
      return;
    }
    const score = mod.selfCheck.reduce((n, item, i) => n + (sel[i] === item.answer ? 1 : 0), 0);
    checked = true;
    save({ quiz: { answers: [...sel], score, date: new Date().toISOString() } });
    renderQuiz("[data-ss-retry]");
    renderRecord();
  });
  form.querySelector("[data-ss-retry]")?.addEventListener("click", () => {
    sel = [];
    checked = false;
    renderQuiz("input[name=ss-q0]");
  });
  if (focusSel) quizBox.querySelector(focusSel)?.focus();
}

/* ---------- reflection and classroom task ---------- */

let prompts = [];
function renderNotes() {
  const status = '<p class="muted" role="status" data-ss-note-status></p>';
  if (reflectBox) {
    const list = reflectBox.previousElementSibling;
    if (!prompts.length && list?.tagName === "UL")
      prompts = [...list.querySelectorAll("li")].map((li) => li.textContent.trim());
    if (list?.tagName === "UL") list.hidden = true;
    const typed = [...reflectBox.querySelectorAll("[data-ref]")].map((x) => x.value);
    const saved = typed.length ? typed : Array.isArray(prog().reflection) ? prog().reflection : [prog().reflection || ""];
    reflectBox.innerHTML = `<p class="muted">${esc(t("ss.fam.mod.reflectNote"))}</p>${(prompts.length
      ? prompts
      : [t("ss.fam.mod.reflectOne")]
    )
      .map(
        (p, i) =>
          `<div class="field"><label for="ss-ref-${i}">${esc(p)}</label><textarea id="ss-ref-${i}" data-ref="${i}" maxlength="4000">${esc(saved[i] || "")}</textarea></div>`,
      )
      .join("")}${status}`;
    const st = reflectBox.querySelector("[data-ss-note-status]");
    const store1 = debounce(() => {
      const vals = [...reflectBox.querySelectorAll("[data-ref]")].map((x) => x.value);
      announce(st, t(save({ reflection: vals }) ? "ss.fam.mod.notesSaved" : "ss.fam.saveFail"));
    }, 600);
    reflectBox.querySelectorAll("textarea").forEach((x) => x.addEventListener("input", store1));
  }
  if (taskSection) {
    let box = taskSection.querySelector("[data-ss-fam-task]");
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-ss-fam-task", "");
      taskSection.append(box);
    }
    box.innerHTML = `<div class="field"><label for="ss-task">${esc(t("ss.fam.mod.taskLabel"))}</label><span class="hint" id="ss-task-h">${esc(t("ss.fam.mod.taskHint"))}</span><textarea id="ss-task" maxlength="4000" aria-describedby="ss-task-h">${esc(prog().task || "")}</textarea></div>${status}`;
    const st = box.querySelector("[data-ss-note-status]");
    box.querySelector("textarea").addEventListener(
      "input",
      debounce(
        (e) =>
          announce(
            st,
            t(save({ task: e.target.value }) ? "ss.fam.mod.notesSaved" : "ss.fam.saveFail"),
          ),
        600,
      ),
    );
  }
}

/* ---------- completion ---------- */

function recordHtml(name) {
  const p = prog();
  const reflection = (Array.isArray(p.reflection) ? p.reflection : [p.reflection || ""])
    .map((txt, i) => ({ q: prompts[i] || "", a: String(txt || "").trim() }))
    .filter((x) => x.a);
  return `<div class="ss-sheet ss-fam-record"><h2>${esc(t("ss.fam.mod.recordTitle"))}</h2>
<p class="ss-sheet-meta">${name ? `<span>${esc(name)}</span>` : ""}<span>${esc(t("ss.fam.mod.recordDate", { date: day(p.completed) }))}</span></p>
<h3>${esc(L(mod.title))}</h3>
<p>${esc(t("ss.fam.mod.recordScore", { n: p.quiz?.score ?? 0, m: mod.selfCheck.length, date: day(p.quiz?.date) }))}</p>
<h3>${esc(t("ss.mod.reflect"))}</h3>
${reflection.length ? reflection.map((x) => `${x.q ? `<p><strong>${esc(x.q)}</strong></p>` : ""}<p>${esc(x.a).replace(/\n/g, "<br>")}</p>`).join("") : `<p>${esc(t("ss.fam.mod.noReflection"))}</p>`}
${p.task ? `<h3>${esc(t("ss.fam.mod.taskLabel"))}</h3><p>${esc(p.task).replace(/\n/g, "<br>")}</p>` : ""}
<p><strong>${esc(t("ss.fam.mod.statement"))}</strong></p></div>`;
}

function renderRecord(focusSel) {
  if (!el) return;
  const p = prog();
  const tried = Boolean(p.quiz);
  const nameVal = el.querySelector("#ss-rec-name")?.value || "";
  el.innerHTML = `<section class="card ss-fam-complete" aria-labelledby="ss-done-h"><h2 id="ss-done-h">${esc(t("ss.fam.mod.finish"))}</h2>
${
  p.completed
    ? `<p>${esc(t("ss.fam.mod.completedOn", { date: day(p.completed) }))}</p>
<div class="field"><label for="ss-rec-name">${esc(t("ss.fam.mod.nameLabel"))}</label><span class="hint" id="ss-rec-name-h">${esc(t("ss.fam.mod.nameHint"))}</span><input type="text" id="ss-rec-name" maxlength="80" autocomplete="off" aria-describedby="ss-rec-name-h" value="${esc(nameVal)}"></div>
<p class="muted">${esc(t("ss.fam.mod.statement"))}</p>
<div class="btn-row"><button type="button" class="btn" data-ss-rec-print>${esc(t("ss.fam.mod.printRecord"))}</button><button type="button" class="btn ghost" data-ss-undo>${esc(t("ss.fam.mod.undo"))}</button></div>`
    : `${tried ? "" : `<p class="note" id="ss-done-need">${esc(t("ss.fam.mod.needCheck"))}</p>`}
<div class="btn-row"><button type="button" class="btn" data-ss-complete${tried ? "" : ' disabled aria-describedby="ss-done-need"'}>${esc(t("ss.fam.mod.markDone"))}</button></div>`
}
<p><a href="${BASE}modules/">${esc(t("ss.fam.mod.back"))}</a></p>
<p class="muted" role="status" data-ss-done-status></p></section>`;
  el.querySelector("[data-ss-complete]")?.addEventListener("click", () => {
    if (!prog().quiz) return;
    const ok = save({ completed: new Date().toISOString() });
    renderRecord("#ss-rec-name");
    announce(
      el.querySelector("[data-ss-done-status]"),
      t(ok ? "ss.fam.mod.markedDone" : "ss.fam.saveFail"),
    );
  });
  el.querySelector("[data-ss-undo]")?.addEventListener("click", () => {
    save({ completed: "" });
    renderRecord("[data-ss-complete]");
    announce(el.querySelector("[data-ss-done-status]"), t("ss.fam.mod.undone"));
  });
  el.querySelector("[data-ss-rec-print]")?.addEventListener("click", () =>
    printPages([recordHtml(el.querySelector("#ss-rec-name").value.trim())]),
  );
  if (focusSel) el.querySelector(focusSel)?.focus();
}

function render() {
  if (isQuiet() || !mod) return;
  renderQuiz();
  renderNotes();
  renderRecord();
}

loadReference()
  .then((ref) => {
    mod = ref.modules.find((m) => m.id === id);
    if (!mod) throw new Error(`module ${id} not in reference`);
    if (!prog().started) save({ started: new Date().toISOString() });
    live(render);
    render();
  })
  .catch((e) => fail(el, e));
