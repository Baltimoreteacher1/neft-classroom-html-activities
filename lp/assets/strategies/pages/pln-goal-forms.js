// Goals page forms: create/edit a language goal and record a piece of evidence. Each returns HTML and a reader that
// validates up front and returns {value, errors: [{field, msg}]}.
import { RATINGS } from "../engine.js";
import { esc, L, t, today } from "../ui.js";
import { isIsoDate, options } from "./pln-common.js";

export const KINDS = ["work", "observation", "conversation", "practice"];
const KLU = ["Narrate", "Inform", "Explain", "Argue"];
const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];

/** The two editable goal starters for a domain and Key Language Use, as i18n keys. */
export const starterKeys = (domain, klu) =>
  [1, 2].map((n) => `ss.pln.goal.st.${domain}.${klu}.${n}`);

export function goalFormHtml(goal, students, ref, index) {
  const g = {
    studentId: "",
    domain: "Speaking",
    klu: "Explain",
    text: "",
    criteria: "",
    due: "",
    strategy: "",
    ...(goal || {}),
  };
  const strategies = index
    .filter((a) => a.domains.includes(g.domain))
    .sort((a, b) => L(a.title).localeCompare(L(b.title)));
  const sid = goal?.id || "new";
  return `<form class="card pln-goal-form" data-goal-form="${esc(sid)}" novalidate>
<h3>${esc(t(goal?.id ? "ss.pln.goal.edit" : "ss.pln.goal.new"))}</h3>
<p class="ss-warn">${esc(t("ss.pln.goal.names"))}</p>
<div class="ss-errors" tabindex="-1" role="alert" data-goal-errors hidden></div>
<div class="ss-grid-2">
<div class="field"><label for="g-student-${sid}">${esc(t("ss.pln.goal.f.student"))}</label><select id="g-student-${sid}" name="studentId" required><option value="">${esc(t("ss.pln.choose"))}</option>${students
    .map(
      (s) =>
        `<option value="${esc(s.id)}"${s.id === g.studentId ? " selected" : ""}>${esc(s.alias)}</option>`,
    )
    .join("")}</select></div>
<div class="field"><label for="g-domain-${sid}">${esc(t("ss.pln.f.domain"))}</label><select id="g-domain-${sid}" name="domain" data-goal-refresh>${options(ref, "domains", g.domain)}</select></div>
<div class="field"><label for="g-klu-${sid}">${esc(t("ss.pln.f.klu"))}</label><select id="g-klu-${sid}" name="klu" data-goal-refresh>${options(ref, "keyLanguageUses", g.klu)}</select></div>
<div class="field"><label for="g-due-${sid}">${esc(t("ss.pln.goal.f.due"))}</label><input type="date" id="g-due-${sid}" name="due" value="${esc(g.due)}" required></div>
</div>
<fieldset class="field pln-starters"><legend>${esc(t("ss.pln.goal.f.starters"))}</legend>
${starterKeys(g.domain, g.klu)
  .map(
    (k, i) =>
      `<p>${esc(t(k))} <button type="button" class="btn small secondary" data-starter="${esc(k)}" aria-label="${esc(t("ss.pln.goal.useStarter.aria", { n: i + 1 }))}">${esc(t("ss.pln.goal.useStarter"))}</button></p>`,
  )
  .join("")}</fieldset>
<div class="field"><label for="g-text-${sid}">${esc(t("ss.pln.goal.f.text"))}</label><span class="hint">${esc(t("ss.pln.goal.f.text.hint"))}</span><textarea id="g-text-${sid}" name="text" rows="2" maxlength="300" required>${esc(g.text)}</textarea></div>
<input type="hidden" name="starter" value="${esc(g.starter || "")}">
<div class="field"><label for="g-criteria-${sid}">${esc(t("ss.pln.goal.f.criteria"))}</label><span class="hint">${esc(t("ss.pln.goal.f.criteria.hint"))}</span><textarea id="g-criteria-${sid}" name="criteria" rows="2" maxlength="300" required>${esc(g.criteria)}</textarea></div>
<div class="field"><label for="g-strategy-${sid}">${esc(t("ss.pln.goal.f.strategy"))}</label><select id="g-strategy-${sid}" name="strategy"><option value="">${esc(t("ss.pln.none"))}</option>${strategies
    .map(
      (a) =>
        `<option value="${esc(a.slug)}"${a.slug === g.strategy ? " selected" : ""}>${esc(L(a.title))}</option>`,
    )
    .join("")}</select></div>
<div class="btn-row"><button type="submit" class="btn">${esc(t("ss.pln.goal.save"))}</button><button type="button" class="btn ghost" data-goal-cancel>${esc(t("ss.pln.cancel"))}</button></div>
</form>`;
}

export function readGoalForm(form, students, index) {
  const v = Object.fromEntries(new FormData(form));
  const sid = form.dataset.goalForm;
  const errors = [];
  const f = (n) => `g-${n}-${sid}`;
  if (!students.some((s) => s.id === v.studentId))
    errors.push({ field: f("student"), msg: t("ss.pln.goal.err.student") });
  if (!DOMAINS.includes(v.domain)) errors.push({ field: f("domain"), msg: t("ss.pln.err.domain") });
  if (!KLU.includes(v.klu)) errors.push({ field: f("klu"), msg: t("ss.pln.err.klu") });
  const text = String(v.text || "")
    .trim()
    .slice(0, 300);
  const criteria = String(v.criteria || "")
    .trim()
    .slice(0, 300);
  if (!text) errors.push({ field: f("text"), msg: t("ss.pln.goal.err.text") });
  if (!criteria) errors.push({ field: f("criteria"), msg: t("ss.pln.goal.err.criteria") });
  if (!isIsoDate(v.due)) errors.push({ field: f("due"), msg: t("ss.pln.goal.err.due") });
  const strategy = index.some((a) => a.slug === v.strategy) ? v.strategy : "";
  const starter = /^ss\.pln\.goal\.st\.[A-Za-z]+\.[A-Za-z]+\.[12]$/.test(v.starter || "")
    ? v.starter
    : "";
  return {
    value: {
      studentId: v.studentId,
      domain: v.domain,
      klu: v.klu,
      text,
      criteria,
      due: v.due,
      strategy,
      starter,
    },
    errors,
  };
}

const evLabel = (e) => `${e.date} · ${t(`ss.pln.goal.kind.${e.kind || "work"}`)}`;

export function evidenceFormHtml(goal) {
  const id = goal.id;
  const prev = [...(goal.evidence || [])].sort((a, b) => b.date.localeCompare(a.date));
  return `<form class="pln-ev-form" data-ev-form="${esc(id)}" novalidate>
<h4>${esc(t("ss.pln.goal.ev.add"))}</h4>
<div class="ss-errors" tabindex="-1" role="alert" data-ev-errors hidden></div>
<div class="ss-grid-2">
<div class="field"><label for="ev-date-${esc(id)}">${esc(t("ss.pln.f.date"))}</label><input type="date" id="ev-date-${esc(id)}" name="date" value="${today()}" required></div>
<div class="field"><label for="ev-kind-${esc(id)}">${esc(t("ss.pln.goal.ev.kind"))}</label><select id="ev-kind-${esc(id)}" name="kind" data-ev-kind>${KINDS.map((k) => `<option value="${k}">${esc(t(`ss.pln.goal.kind.${k}`))}</option>`).join("")}</select></div>
<div class="field"><label for="ev-rating-${esc(id)}">${esc(t("ss.pln.goal.ev.rating"))}</label><select id="ev-rating-${esc(id)}" name="rating" aria-describedby="ev-rating-hint-${esc(id)}"><option value="">${esc(t("ss.pln.choose"))}</option>${RATINGS.map((r) => `<option value="${r}">${esc(t(`ss.pln.goal.rating.${r}`))}</option>`).join("")}</select>
<span class="hint" id="ev-rating-hint-${esc(id)}" data-ev-rating-hint>${esc(t("ss.pln.goal.ev.rating.hint"))}</span></div>
<div class="field"><label for="ev-rev-${esc(id)}">${esc(t("ss.pln.goal.ev.revOf"))}</label><select id="ev-rev-${esc(id)}" name="revisionOf"><option value="">${esc(t("ss.pln.none"))}</option>${prev
    .map((e) => `<option value="${esc(e.id || e.date)}">${esc(evLabel(e))}</option>`)
    .join("")}</select></div>
</div>
<div class="field"><label for="ev-note-${esc(id)}">${esc(t("ss.pln.goal.ev.note"))}</label><textarea id="ev-note-${esc(id)}" name="note" rows="2" maxlength="500"></textarea></div>
<div class="field"><label for="ev-fb-${esc(id)}">${esc(t("ss.pln.goal.ev.feedback"))}</label><textarea id="ev-fb-${esc(id)}" name="feedback" rows="2" maxlength="500"></textarea></div>
<div class="btn-row"><button type="submit" class="btn">${esc(t("ss.pln.goal.ev.save"))}</button><button type="button" class="btn ghost" data-ev-cancel>${esc(t("ss.pln.cancel"))}</button></div>
</form>`;
}

/** Practice tasks are recorded as practice and never carry a rating: only rated evidence moves a goal. */
export function readEvidence(form, goal) {
  const v = Object.fromEntries(new FormData(form));
  const id = goal.id;
  const errors = [];
  if (!isIsoDate(v.date)) errors.push({ field: `ev-date-${id}`, msg: t("ss.pln.goal.err.date") });
  const kind = KINDS.includes(v.kind) ? v.kind : "work";
  const rating = kind === "practice" ? null : RATINGS.includes(v.rating) ? v.rating : null;
  if (kind !== "practice" && !rating)
    errors.push({ field: `ev-rating-${id}`, msg: t("ss.pln.goal.err.rating") });
  const prevOk = (goal.evidence || []).some((e) => (e.id || e.date) === v.revisionOf);
  return {
    value: {
      date: v.date,
      kind,
      rating,
      note: String(v.note || "")
        .trim()
        .slice(0, 500),
      feedback: String(v.feedback || "")
        .trim()
        .slice(0, 500),
      revisionOf: prevOk ? v.revisionOf : "",
    },
    errors,
  };
}

/** Text for an evidence entry's "revision of" link (ids, or the dated links older saves carry). */
export function revisionLabel(goal, ref) {
  const e = (goal.evidence || []).find((x) => (x.id || x.date) === ref);
  return e ? evLabel(e) : ref;
}
