// Conference Kit: the parts a family uses around and during the meeting. Loaded by family-resources.js.
//   • "What is on your mind?" topics that check this grade's matching questions
//   • the teachers the family will meet (role + optional name and time), one notes card each
//   • the family's own questions inside each subject
//   • meeting notes: per question a quick answer (Doing well / Getting there / Needs help / Follow up) and a few words,
//     plus grade-tailored prompts per teacher (going well, working on, help at home, ...)
//   • a plain-text summary to copy, share or text, and .ics calendar files for the meeting and the follow-up
// Everything is stored on this device only (store -> localStorage). No network calls, no native dialogs.
import { initConferenceExtras } from "./conference-extras.js";
import { $, $$, store, toast } from "./lib.js";

const NOTES_KEY = "family-conference-notes-v1";
const DRAFT_KEY = "family-conference-draft-v1";
const ALL = ["ela", "math", "science", "social", "esol", "sel"];
const T = {
  pick: { en: "Pick questions", es: "Elegir preguntas" },
  none: {
    en: "No questions picked for this teacher yet. You can still write notes below.",
    es: "Todavía no eligió preguntas para este maestro. Igual puede escribir notas abajo.",
  },
  notes: { en: "A few words (optional)", es: "Unas palabras (opcional)" },
  remove: { en: "Remove", es: "Quitar" },
  teacher: { en: "My child's teacher", es: "El maestro de mi hijo(a)" },
  addFirst: {
    en: "No teachers added yet. Notes below go to your child's main teacher.",
    es: "Aún no agregó maestros. Las notas de abajo son para el maestro principal.",
  },
  mine: { en: "My question", es: "Mi pregunta" },
  readyQs: { en: "Questions ready: {n}", es: "Preguntas listas: {n}" },
  copied: {
    en: "Copied. Paste it in a text, note or email.",
    es: "Copiado. Péguelo en un mensaje, nota o correo.",
  },
  needDate: {
    en: "Add the date first (step 1, Conference details, for the meeting; step 5 for the follow-up).",
    es: "Primero agregue la fecha (paso 1, Datos de la conferencia, para la reunión; paso 5 para el seguimiento).",
  },
  plan: { en: "Our plan", es: "Nuestro plan" },
  school: { en: "School will", es: "La escuela hará" },
  home: { en: "At home we will", es: "En casa haremos" },
  contact: { en: "Stay in touch", es: "Comunicación" },
  follow: { en: "Follow-up", es: "Seguimiento" },
  other: { en: "Other notes", es: "Otras notas" },
  title: { en: "Conference notes", es: "Notas de la conferencia" },
  meetTitle: { en: "Family–teacher conference", es: "Conferencia familia–maestro" },
  followTitle: { en: "Follow up with the teacher", es: "Seguimiento con el maestro" },
  empty: {
    en: "Your summary appears here as you fill in the steps.",
    es: "Su resumen aparece aquí a medida que completa los pasos.",
  },
};

const root = $(".fr-conf-root");
const dataEl = document.getElementById("cn-data");
let DATA = {};
try {
  DATA = dataEl ? JSON.parse(dataEl.textContent || "{}") : {};
} catch {
  DATA = {};
}

// i-Ready placements, class grade and score questions (step 1), recalled at the meeting (step 4) and in the summary.
let SCORES = null;
try {
  SCORES = JSON.parse(document.getElementById("cn-scores")?.textContent || "null");
} catch {
  SCORES = null;
}
const placementText = (v) => {
  if (!SCORES || !v) return v || "";
  const p = [...SCORES.placements, SCORES.notSure].find((x) => x.en === v);
  return p ? L(p) : v;
};
const pickedScoreQs = () => {
  const ids = new Set($$("[data-fr-score-q]:checked", root).map((c) => c.dataset.frScoreQ));
  return (SCORES?.questions || []).filter((q) => ids.has(q.id));
};
/** The family's scores, class grade and score questions as label/value lines (empty values left out). */
export function scoreLines({ withTeacher = true } = {}) {
  if (!SCORES || !root) return [];
  const lines = [];
  for (const s of SCORES.subjects) {
    const place = placementText(field(s.placement));
    const score = field(s.score);
    if (place || score)
      lines.push({ label: L(s), value: [place, score].filter(Boolean).join(" · ") });
  }
  const cg = field(SCORES.fields.classGrade);
  if (cg) lines.push({ label: L(SCORES.classGrade), value: cg });
  for (const q of pickedScoreQs()) lines.push({ label: L(q), value: "" });
  const said = withTeacher ? field(SCORES.fields.teacherSaid) : "";
  if (said) lines.push({ label: L(SCORES.teacherSaid), value: said });
  return lines;
}
function renderScores() {
  if (!SCORES) return;
  // Option text follows the reading language; values stay English so a saved draft keeps its meaning.
  for (const s of SCORES.subjects) {
    for (const opt of $$(`[data-fr-field="${s.placement}"] option`, root))
      if (opt.value) opt.textContent = placementText(opt.value);
  }
  const recall = $("[data-cn-score-recall]", root);
  if (recall) {
    recall.replaceChildren(
      ...scoreLines({ withTeacher: false }).map((l) =>
        el("li", {}, l.value ? el("strong", { text: `${l.label}: ` }) : null, l.value || l.label),
      ),
    );
    recall.hidden = !recall.children.length;
  }
}

// Scans, progress meter and the big-screen view (conference-extras.js); set once its saved photos are read.
let extras = null;

const blank = () => ({ teachers: [], custom: [], answers: {}, cues: {}, concerns: [] });
let notes = { ...blank(), ...(store.get(NOTES_KEY, null) || {}) };
const save = () => store.set(NOTES_KEY, notes);

const grade = () => root?.dataset.frActiveGrade || "k-1";
const view = () => root?.dataset.frView || "en";
const G = () => DATA[grade()] || { roles: [], cues: [], quick: [], subjects: {}, questions: {} };
/** Text in the reading language; "en / es" when both are shown. */
export const L = (o) => {
  if (!o) return "";
  const v = view();
  if (v === "es") return o.es || o.en;
  if (v === "bilingual" && o.es && o.es !== o.en) return `${o.en} / ${o.es}`;
  return o.en;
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
/** Both languages as spans, so the page's own language CSS (and the "both" switch) applies. */
const biEl = (o) =>
  el(
    "span",
    { class: "fr-bi" },
    el("span", { class: "fr-en", lang: "en", text: o.en }),
    el("span", { class: "fr-es", lang: "es", text: o.es || o.en }),
  );
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const field = (k) =>
  store.get(DRAFT_KEY, null)?.fields?.[k]?.trim() ||
  $(`[data-fr-field="${k}"]`, root)?.value.trim() ||
  "";
const change = (input) => input.dispatchEvent(new Event("change", { bubbles: true }));

function questionText(id) {
  const q = G().questions[id];
  if (q) return { en: q.en, es: q.es, s: q.s };
  const c = notes.custom.find((x) => x.id === id);
  return c ? { en: c.text, es: c.text, s: c.subject, own: true } : null;
}
const pickedIds = () => {
  const panel = $(`[data-fr-step-pane="2"] [data-fr-grade-panel="${grade()}"]`, root);
  return panel ? $$("[data-fr-q]:checked", panel).map((c) => c.dataset.frQ) : [];
};
const teachersForGrade = () => notes.teachers.filter((t) => t.grade === grade());
function roleOf(t) {
  const r = G().roles.find((x) => x.id === t?.role);
  return r || { id: "main", en: T.teacher.en, es: T.teacher.es, subjects: ALL };
}
/** The cards shown at the meeting: one per teacher, or one for the main teacher when none were added. */
const meetingTeachers = () => {
  const list = teachersForGrade();
  return list.length
    ? list
    : [{ id: `main-${grade()}`, grade: grade(), role: "main", name: "", when: "" }];
};

// ---------- own questions ----------
function renderCustom() {
  for (const li of $$("[data-cn-own-item]", root)) li.remove();
  for (const c of notes.custom) {
    const list = $(`[data-cn-qlist="${c.grade}-${c.subject}"]`, root);
    if (!list) continue;
    const rm = el(
      "button",
      {
        type: "button",
        class: "cn-own-rm",
        "data-cn-own-rm": c.id,
        "aria-label": `${L(T.remove)}: ${c.text}`,
      },
      "×",
    );
    list.append(
      el(
        "li",
        { class: "fr-q-item cn-own-item", "data-fr-q-item": true, "data-cn-own-item": c.id },
        el(
          "label",
          { class: "fr-q-label" },
          el("input", { type: "checkbox", "data-fr-q": c.id }),
          el(
            "span",
            { class: "fr-q-text" },
            el("span", { class: "cn-own-tag" }, biEl(T.mine)),
            ` ${c.text}`,
          ),
        ),
        rm,
      ),
    );
  }
}
function addCustom(key) {
  const [g, subject] = key.split(":");
  const input = $(`[data-cn-own-input="${key}"]`, root);
  const text = input?.value.trim();
  if (!text) {
    input?.focus();
    return;
  }
  const c = { id: `own-${uid()}`, grade: g, subject, text: text.slice(0, 300) };
  notes.custom.push(c);
  save();
  renderCustom();
  input.value = "";
  // Restore every checkbox from the draft (re-rendering created fresh ones), then check the new one.
  const draft = store.get(DRAFT_KEY, null);
  const on = new Set(draft?.questions || []);
  for (const cb of $$("[data-cn-own-item] [data-fr-q]", root)) cb.checked = on.has(cb.dataset.frQ);
  const cb = $(`[data-fr-q="${c.id}"]`, root);
  if (cb) {
    cb.checked = true;
    change(cb);
  }
  refresh();
}

// ---------- topics ----------
/** "Questions ready: 6", under the topics, so one tap shows its result without leaving step 1. */
function renderReady() {
  const status = $("[data-cn-topic-status]", root);
  const n = pickedIds().length;
  const text = n ? L(T.readyQs).replaceAll("{n}", String(n)) : "";
  if (status && status.textContent !== text) status.textContent = text;
}
function syncConcerns() {
  for (const btn of $$("[data-cn-concern]", root)) {
    btn.setAttribute("aria-pressed", String(notes.concerns.includes(btn.dataset.cnConcern)));
  }
}
function toggleConcern(btn) {
  const id = btn.dataset.cnConcern;
  const on = !notes.concerns.includes(id);
  notes.concerns = on ? [...notes.concerns, id] : notes.concerns.filter((x) => x !== id);
  save();
  syncConcerns();
  const panel = $(`[data-fr-step-pane="2"] [data-fr-grade-panel="${grade()}"]`, root);
  const keep = new Set(
    notes.concerns
      .map((c) => $(`[data-cn-concern="${c}"]`, root)?.dataset.cnQs.split(" ") || [])
      .flat(),
  );
  let last = null;
  for (const q of btn.dataset.cnQs.split(" ")) {
    const cb = panel && $(`[data-fr-q="${q}"]`, panel);
    if (!cb) continue;
    if (on && !cb.checked) {
      cb.checked = true;
      last = cb;
    } else if (!on && cb.checked && !keep.has(q)) {
      cb.checked = false;
      last = cb;
    }
    const card = cb.closest("[data-fr-subject]");
    if (on && card && !card.classList.contains("is-open"))
      $("[data-fr-subj-toggle]", card)?.click();
  }
  if (last) change(last);
  refresh();
}

// ---------- teachers ----------
function renderTeachers() {
  const list = $("[data-cn-teacher-list]", root);
  if (!list) return;
  list.replaceChildren();
  const ts = teachersForGrade();
  if (!ts.length) list.append(el("li", { class: "cn-teacher-empty fr-hint" }, biEl(T.addFirst)));
  for (const t of ts) {
    const r = roleOf(t);
    list.append(
      el(
        "li",
        { class: "cn-teacher" },
        el(
          "span",
          { class: "cn-teacher-main" },
          el("strong", { text: t.name || L(r) }),
          t.name ? el("span", { class: "cn-teacher-role" }, biEl(r)) : null,
          t.when ? el("span", { class: "cn-teacher-when", text: t.when }) : null,
        ),
        el(
          "button",
          {
            type: "button",
            class: "btn secondary btn-sm no-print",
            "data-cn-rm-teacher": t.id,
            "aria-label": `${L(T.remove)} ${t.name || L(r)}`,
          },
          biEl(T.remove),
        ),
      ),
    );
  }
  for (const c of $$("[data-cn-teacher-count]", root)) c.textContent = String(ts.length);
}
function addTeacher() {
  const panel = $(`.cn-add-teacher [data-fr-grade-panel="${grade()}"]`, root);
  const role = $("[data-cn-role]:checked", panel || root)?.value || "main";
  const name = $("[data-cn-t-name]", root);
  const when = $("[data-cn-t-when]", root);
  notes.teachers.push({
    id: `t-${uid()}`,
    grade: grade(),
    role,
    name: (name?.value || "").trim().slice(0, 80),
    when: (when?.value || "").trim().slice(0, 80),
  });
  save();
  if (name) name.value = "";
  if (when) when.value = "";
  const r = roleOf(notes.teachers.at(-1));
  toast(`✓ ${notes.teachers.at(-1).name || L(r)}`);
  refresh();
}

// ---------- meeting notes ----------
const key = (t, q) => `${t}|${q}`;
function quickGroup(t, q, labelText) {
  const cur = notes.answers[key(t.id, q)]?.a || "";
  const group = el("div", { class: "cn-quick", role: "group", "aria-label": labelText });
  for (const a of G().quick) {
    group.append(
      el(
        "button",
        {
          type: "button",
          class: `cn-quick-btn cn-quick--${a.id}`,
          "aria-pressed": String(cur === a.id),
          "data-cn-quick": `${t.id}|${q}|${a.id}`,
        },
        biEl(a),
      ),
    );
  }
  return group;
}
function noteBox(id, value, attr, label, placeholder) {
  return el(
    "textarea",
    {
      id,
      rows: "1",
      class: "cn-note",
      [attr]: true,
      "aria-label": label,
      placeholder: placeholder || "",
    },
    value || "",
  );
}
function renderMeeting() {
  const host = $("[data-cn-meet]", root);
  if (!host) return;
  const picked = pickedIds();
  host.replaceChildren();
  const ts = meetingTeachers();
  ts.forEach((t, ti) => {
    const r = roleOf(t);
    const subjects = new Set(r.subjects || ALL);
    const qs = picked.filter((id) => subjects.has(questionText(id)?.s));
    const head = el(
      "summary",
      { class: "cn-meet-head" },
      el(
        "span",
        { class: "cn-meet-name" },
        el("strong", { text: t.name || L(r) }),
        t.name ? el("span", { class: "cn-teacher-role" }, biEl(r)) : null,
        t.when ? el("span", { class: "cn-teacher-when", text: t.when }) : null,
      ),
      el("span", { class: "cn-meet-count", "data-cn-meet-count": t.id }),
    );
    const card = el("details", { class: "cn-meet-card", "data-cn-meet-card": t.id }, head);
    if (ti === 0 || ts.length === 1) card.open = true;
    const body = el("div", { class: "cn-meet-body" });
    if (!qs.length) {
      body.append(
        el(
          "p",
          { class: "fr-hint" },
          biEl(T.none),
          " ",
          el(
            "button",
            { type: "button", class: "btn secondary btn-sm no-print", "data-fr-step-btn": "2" },
            biEl(T.pick),
          ),
        ),
      );
    }
    const ol = el("ol", { class: "cn-q-notes" });
    qs.forEach((q, i) => {
      const qt = questionText(q);
      const id = `cn-n-${t.id}-${i}`;
      const qLabel = `${qt.own ? `${L(T.mine)}: ` : ""}${qt.en}`;
      ol.append(
        el(
          "li",
          { class: "cn-q-note" },
          el(
            "p",
            { class: "cn-q" },
            qt.own ? el("span", { class: "cn-own-tag" }, biEl(T.mine)) : null,
            qt.own ? ` ${qt.en}` : biEl(qt),
          ),
          quickGroup(t, q, qLabel),
          noteBox(
            id,
            notes.answers[key(t.id, q)]?.n,
            "data-cn-qnote",
            `${L(T.notes)} — ${qLabel}`,
            L(T.notes),
          ),
        ),
      );
      ol.lastChild.querySelector("textarea").dataset.cnKey = key(t.id, q);
    });
    if (qs.length) body.append(ol);
    const cues = el("div", { class: "cn-cues" });
    for (const c of G().cues) {
      const id = `cn-c-${t.id}-${c.id}`;
      const ta = noteBox(id, notes.cues[key(t.id, c.id)], "data-cn-cue", L(c), L(c.hint));
      ta.dataset.cnKey = key(t.id, c.id);
      cues.append(el("div", { class: "cn-cue" }, el("label", { for: id }, biEl(c)), ta));
    }
    body.append(cues);
    card.append(body);
    host.append(card);
  });
  for (const ta of $$("textarea.cn-note", host)) grow(ta);
  countNotes();
}
function grow(ta) {
  ta.style.height = "auto";
  ta.style.height = `${Math.min(ta.scrollHeight + 2, 320)}px`;
}
function countNotes() {
  let total = 0;
  for (const t of meetingTeachers()) {
    const n =
      Object.entries(notes.answers).filter(
        ([k, v]) => k.startsWith(`${t.id}|`) && (v.a || v.n?.trim()),
      ).length +
      Object.entries(notes.cues).filter(([k, v]) => k.startsWith(`${t.id}|`) && v.trim()).length;
    total += n;
    const c = $(`[data-cn-meet-count="${t.id}"]`, root);
    if (c) c.textContent = n ? `✓ ${n}` : "";
  }
  for (const c of $$("[data-cn-note-count]", root)) c.textContent = String(total);
}

// ---------- summary, share, calendar ----------
const fmtDate = (v) => {
  if (!v) return "";
  const d = new Date(v.length === 10 ? `${v}T12:00` : v);
  if (Number.isNaN(d.getTime())) return v;
  const opts = v.length === 10 ? { dateStyle: "full" } : { dateStyle: "full", timeStyle: "short" };
  return new Intl.DateTimeFormat(view() === "es" ? "es" : "en", opts).format(d);
};
/** Lines for the meeting notes, also used by the Word file and email in family-resources.js. */
export function meetingLines() {
  const lines = [];
  const quick = Object.fromEntries(G().quick.map((a) => [a.id, a]));
  for (const t of meetingTeachers()) {
    const who = t.name ? `${t.name} (${L(roleOf(t))})` : L(roleOf(t));
    for (const [k, v] of Object.entries(notes.answers)) {
      const [tid, q] = k.split("|");
      if (tid !== t.id || !(v.a || v.n?.trim())) continue;
      const qt = questionText(q);
      if (!qt) continue;
      const value = [v.a ? L(quick[v.a]) : "", v.n?.trim() || ""].filter(Boolean).join(" — ");
      lines.push({ label: `${who} · ${L(qt)}`, value });
    }
    for (const c of G().cues) {
      const v = notes.cues[key(t.id, c.id)]?.trim();
      if (v) lines.push({ label: `${who} · ${L(c)}`, value: v });
    }
  }
  return lines;
}
export function summaryText() {
  const out = [];
  const g = G().label;
  const child = field("child");
  out.push([L(T.title), g ? L(g) : "", child].filter(Boolean).join(" · "));
  const date = fmtDate(field("date"));
  if (date) out.push(date);
  const scores = scoreLines();
  if (scores.length)
    out.push(
      "",
      L(SCORES.title),
      ...scores.map((l) => (l.value ? `• ${l.label}: ${l.value}` : `• ${l.label}`)),
    );
  const docs = extras?.summary();
  if (docs) out.push("", L(extras.docsLabel), `• ${docs}`);
  const quick = Object.fromEntries(G().quick.map((a) => [a.id, a]));
  const picked = pickedIds();
  for (const t of meetingTeachers()) {
    const r = roleOf(t);
    const subjects = new Set(r.subjects || ALL);
    const block = [];
    for (const q of picked.filter((id) => subjects.has(questionText(id)?.s))) {
      const v = notes.answers[key(t.id, q)] || {};
      const ans = [v.a ? L(quick[v.a]) : "", v.n?.trim() || ""].filter(Boolean).join(" — ");
      block.push(`• ${L(questionText(q))}${ans ? `\n   → ${ans}` : ""}`);
    }
    for (const c of G().cues) {
      const v = notes.cues[key(t.id, c.id)]?.trim();
      if (v) block.push(`• ${L(c)}: ${v}`);
    }
    if (block.length)
      out.push(
        "",
        `${t.name ? `${t.name} — ` : ""}${L(r)}${t.when ? ` (${t.when})` : ""}`,
        ...block,
      );
  }
  const plan = [
    [T.school, field("planSchool")],
    [T.home, field("planHome")],
    [T.contact, field("planContact")],
    [T.follow, fmtDate(field("planFollowup"))],
    [T.other, field("meetingNotes")],
  ].filter(([, v]) => v);
  if (plan.length) out.push("", L(T.plan), ...plan.map(([k, v]) => `• ${L(k)}: ${v}`));
  return out.length > 2 || plan.length || docs ? out.join("\n") : "";
}
function renderSummary() {
  renderScores();
  const pre = $("[data-cn-summary]", root);
  if (pre) pre.textContent = summaryText() || L(T.empty);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = el("textarea", { class: "visually-hidden", readonly: true });
    ta.value = text;
    document.body.append(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
  toast(L(T.copied));
}
const icsEsc = (s) =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");
const icsStamp = (d) =>
  d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
const localStamp = (v) => v.replace(/[-:]/g, "").slice(0, 13).padEnd(13, "0") + "00";
function downloadIcs(kind) {
  const v = field(kind === "meeting" ? "date" : "planFollowup");
  if (!v) {
    toast(L(T.needDate));
    $(`[data-fr-field="${kind === "meeting" ? "date" : "planFollowup"}"]`, root)?.focus();
    return;
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//The Language Page//Conference Kit//EN",
    "BEGIN:VEVENT",
    `UID:${uid()}@thelanguagepage.com`,
    `DTSTAMP:${icsStamp(new Date())}`,
  ];
  if (kind === "meeting" && v.includes("T")) {
    const start = new Date(v);
    const end = new Date(start.getTime() + 30 * 60000);
    const pad = (n) => String(n).padStart(2, "0");
    const loc = (d) =>
      `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
    lines.push(
      `DTSTART:${localStamp(v)}`,
      `DTEND:${loc(end)}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT60M",
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEsc(L(T.meetTitle))}`,
      "END:VALARM",
    );
  } else {
    const d = v.slice(0, 10).replace(/-/g, "");
    const next = new Date(`${v.slice(0, 10)}T12:00`);
    next.setDate(next.getDate() + 1);
    lines.push(
      `DTSTART;VALUE=DATE:${d}`,
      `DTEND;VALUE=DATE:${next.toISOString().slice(0, 10).replace(/-/g, "")}`,
    );
  }
  const summary = kind === "meeting" ? L(T.meetTitle) : L(T.followTitle);
  const desc =
    kind === "meeting"
      ? pickedIds()
          .map((q) => `• ${L(questionText(q))}`)
          .join("\n")
      : summaryText();
  lines.push(
    `SUMMARY:${icsEsc(summary)}`,
    `DESCRIPTION:${icsEsc(desc.slice(0, 1800))}`,
    "END:VEVENT",
    "END:VCALENDAR",
  );
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
  const url = URL.createObjectURL(blob);
  const a = el("a", {
    href: url,
    download: kind === "meeting" ? "conference.ics" : "conference-follow-up.ics",
    class: "visually-hidden",
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function refresh() {
  if (!root) return;
  syncConcerns();
  renderTeachers();
  renderMeeting();
  renderSummary();
  for (const card of $$("[data-fr-subject]", root)) {
    const n = $$("[data-fr-q]:checked", card).length;
    const badge = $("[data-cn-subj-picked]", card);
    if (badge) badge.textContent = n ? `✓ ${n}` : "";
  }
  extras?.readiness();
}
export function clearNotes() {
  extras?.clear();
  notes = blank();
  store.remove(NOTES_KEY);
  renderCustom();
  refresh();
}

/** Called once by family-resources.js before it restores the saved draft (own questions must exist first). */
export function initConferenceNotes() {
  if (!root) return;
  // One-time move of the old single "Teacher(s)" text field into the teacher list.
  const old = store.get(DRAFT_KEY, null)?.fields?.teacher?.trim();
  if (old && !notes.teachers.length && !notes.migrated) {
    notes.teachers.push({
      id: `t-${uid()}`,
      grade: store.get("family-resources-grade", "k-1"),
      role: "main",
      name: old.slice(0, 80),
      when: "",
    });
  }
  notes.migrated = true;
  save();
  renderCustom();
  // Closed cards do not print their contents; open them all for the printed sheet.
  window.addEventListener("beforeprint", () => {
    for (const d of $$(".cn-meet-card, .cn-ref, .cn-opt", root)) d.open = true;
  });
  initConferenceExtras({
    root,
    L,
    pickedQuestions: () =>
      pickedIds()
        .map(questionText)
        .filter(Boolean)
        .map((q) => ({ en: q.en, es: q.es })),
    onChange: () => renderSummary(),
  })
    .then((x) => {
      extras = x;
      refresh();
    })
    .catch(() => {});
  const share = $("[data-cn-share]", root);
  if (share && navigator.share) share.hidden = false;

  root.addEventListener("click", async (e) => {
    const t = e.target;
    const concern = t.closest("[data-cn-concern]");
    if (concern) return toggleConcern(concern);
    const phrase = t.closest("[data-cn-copy-en]");
    if (phrase) {
      const en = phrase.getAttribute("data-cn-copy-en") || "";
      const es = phrase.getAttribute("data-cn-copy-es") || "";
      return copy(`${en}\n${es}`.trim());
    }
    if (t.closest("[data-cn-add-teacher]")) return addTeacher();
    const rmT = t.closest("[data-cn-rm-teacher]");
    if (rmT) {
      notes.teachers = notes.teachers.filter((x) => x.id !== rmT.dataset.cnRmTeacher);
      save();
      return refresh();
    }
    const own = t.closest("[data-cn-own-add]");
    if (own) return addCustom(own.dataset.cnOwnAdd);
    const rmOwn = t.closest("[data-cn-own-rm]");
    if (rmOwn) {
      const cb = $(`[data-fr-q="${rmOwn.dataset.cnOwnRm}"]`, root);
      notes.custom = notes.custom.filter((x) => x.id !== rmOwn.dataset.cnOwnRm);
      save();
      if (cb) {
        cb.checked = false;
        change(cb);
      }
      renderCustom();
      return refresh();
    }
    const quick = t.closest("[data-cn-quick]");
    if (quick) {
      const [tid, q, a] = quick.dataset.cnQuick.split("|");
      const k = key(tid, q);
      const cur = notes.answers[k] || {};
      notes.answers[k] = { ...cur, a: cur.a === a ? "" : a };
      save();
      for (const b of $$(`[data-cn-quick^="${tid}|${q}|"]`, root))
        b.setAttribute("aria-pressed", String(b === quick && notes.answers[k].a === a));
      countNotes();
      renderSummary();
      return;
    }
    if (t.closest("[data-cn-copy]")) return copy(summaryText() || L(T.empty));
    if (t.closest("[data-cn-share]")) {
      try {
        await navigator.share({ title: L(T.title), text: summaryText() });
      } catch {
        // the family closed the share sheet
      }
      return;
    }
    const ics = t.closest("[data-cn-ics]");
    if (ics) return downloadIcs(ics.dataset.cnIcs);
  });
  root.addEventListener("keydown", (e) => {
    const input = e.target.closest?.("[data-cn-own-input]");
    if (input && e.key === "Enter") {
      e.preventDefault();
      addCustom(input.dataset.cnOwnInput);
    }
    if (e.target.closest?.("[data-cn-t-name], [data-cn-t-when]") && e.key === "Enter") {
      e.preventDefault();
      addTeacher();
    }
  });
  root.addEventListener("input", (e) => {
    const ta = e.target.closest?.("[data-cn-qnote], [data-cn-cue]");
    if (ta) {
      const k = ta.dataset.cnKey;
      if (ta.hasAttribute("data-cn-qnote"))
        notes.answers[k] = { ...(notes.answers[k] || {}), n: ta.value };
      else notes.cues[k] = ta.value;
      save();
      grow(ta);
      countNotes();
      renderSummary();
      return;
    }
    if (e.target.closest?.("[data-fr-field]")) renderSummary();
  });
  root.addEventListener("change", (e) => {
    if (e.target.closest?.("[data-fr-score-q], select[data-fr-field]")) renderSummary();
    if (e.target.closest?.("[data-fr-q]")) {
      // Keep notes typed so far; re-render only when the meeting step is not being typed in.
      if (root.dataset.frStep !== "4") renderMeeting();
      refreshBadges();
      renderSummary();
    }
  });
}
function refreshBadges() {
  renderReady();
  for (const card of $$("[data-fr-subject]", root)) {
    const badge = $("[data-cn-subj-picked]", card);
    const n = $$("[data-fr-q]:checked", card).length;
    if (badge) badge.textContent = n ? `✓ ${n}` : "";
  }
}
