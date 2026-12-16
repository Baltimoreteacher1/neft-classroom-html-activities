// TWR Writing Studio — four Hochman-Method labs integrated into the Writing area.
// Data comes from the AI Studio export (lang/language-studio-data.js). Feedback is a checklist against
// the mentor sentence and the task's own rules; it never grades. Drafts save on this device under the
// lab's storage prefix so the site Save/Resume code carries them.
import { crumbsHTML } from "../components.js";
import {
  TWR_BBS_PROMPTS,
  TWR_COMBINING_PROMPTS,
  TWR_EXPANSION_PROMPTS,
  TWR_SPO_TEMPLATES,
} from "../lang/language-studio-data.js";
import { studioArtHTML } from "../lang/studio-art.js";
import { BASE, announce, ensureStylesheet, html, icon, storage, wordCount } from "../util.js";

const KEY = "accessPracticeLab:v1:language-studio:twr";
const LABS = [
  { id: "bbs", icon: "writing", title: "Because / But / So", blurb: "Turn a plain fact into a sentence that shows cause, contrast, or result." },
  { id: "expansion", icon: "growth", title: "Kernel Expansion", blurb: "Grow a short kernel sentence with who, when, where and why details." },
  { id: "combining", icon: "conversation", title: "Appositives & Combining", blurb: "Join two short sentences into one precise, graceful sentence." },
  { id: "spo", icon: "library", title: "Single-Paragraph Outline", blurb: "Plan a paragraph with T.S., supporting details and a concluding sentence." },
];
const BANDS = ["2–3", "4–5", "6–8"];
const BAND_OF = { "2-3": "2–3", "3-5": "4–5", "6-8": "6–8" };

let S = { lab: "bbs", band: "4–5", drafts: {} };
let shown = false;

function load() {
  try {
    const saved = JSON.parse(storage.get(KEY) || "null");
    if (saved && typeof saved === "object") S = { ...S, ...saved, drafts: saved.drafts || {} };
  } catch { /* defaults */ }
}
function save() { try { storage.set(KEY, JSON.stringify(S)); } catch { /* volatile */ } }
const draft = (id) => S.drafts[id] || {};
function setDraft(id, patch) { S.drafts[id] = { ...draft(id), ...patch }; save(); }

const STOP = new Set("a an the and or but so because of to in on at for with from by as is are was were be been being this that these those it its he she they them his her their we you i my your our not no do does did have has had will would can could should may might must".split(/\s+/));
const words = (t) => String(t || "").toLowerCase().match(/[a-z']+/g)?.filter((w) => !STOP.has(w)) || [];
function overlap(target, text) {
  const want = new Set(words(target));
  const got = new Set(words(text));
  if (!want.size) return 0;
  let n = 0;
  for (const w of want) if (got.has(w)) n++;
  return n / want.size;
}
function checklist(items, text) {
  const t = String(text || "").toLowerCase();
  const wc = wordCount(text);
  return items.map((it) => ({ label: it.label, ok: it.test({ t, wc, text }) }));
}
function checklistHTML(name, items) {
  return html`<ul class="lsx-check" aria-label="${name}">${items.map(
    (i) => html`<li class="${i.ok ? "is-ok" : ""}">${i.ok ? icon("check") : icon("x")} ${i.label}</li>`,
  )}</ul>`;
}
function bandChips() {
  return html`<div class="lsx-bands no-print" role="group" aria-label="Grade band">
    ${BANDS.map((b) => html`<button type="button" class="lsx-chip${S.band === b ? " is-on" : ""}" data-lsxs-band="${b}" aria-pressed="${S.band === b ? "true" : "false"}">Grades ${b}</button>`)}
  </div>`;
}

/* ── Because / But / So ─────────────────────────────────────────────────────── */
function bbs() {
  const items = TWR_BBS_PROMPTS.filter((p) => p.gradeBand === S.band);
  const prompt = items[0] || TWR_BBS_PROMPTS[0];
  const d = draft(prompt.id);
  const checks = d.checked
    ? checklist([
        { label: "Keeps the original statement", test: ({ t }) => words(prompt.stem).every((w) => t.includes(w)) },
        { label: "Uses the conjunction you chose", test: ({ t }) => t.includes("because") || t.includes("but") || t.includes("so") },
        { label: "Adds at least six new words", test: ({ wc }) => wc >= wordCount(prompt.stem) + 6 },
        { label: "Ends with a full stop", test: ({ text }) => /[.!?]\s*$/.test(String(text).trim()) },
      ], d.because)
    : [];
  return html`
    <p class="lsx-lead">Take one true fact. Add a conjunction to show <strong>why</strong> it matters, <strong>what</strong> goes against it, or <strong>what happens</strong> next.</p>
    <div class="lsx-pair">
      <div class="lsx-work">
        <p class="lsx-frame-label">Starter statement</p>
        <p class="lsx-statin">${prompt.stem}</p>
        <p class="lsx-frame-label">Word bank</p>
        <ul class="lsx-bank">${prompt.vocabularyBank.map((w) => html`<li>${w}</li>`)}</ul>
        <label class="lsx-field"><span>Write a <strong>because</strong> sentence</span>
          <textarea rows="2" data-lsxs-draft="${prompt.id}:because">${d.because || ""}</textarea></label>
        <label class="lsx-field"><span>Write a <strong>but</strong> sentence</span>
          <textarea rows="2" data-lsxs-draft="${prompt.id}:but">${d.but || ""}</textarea></label>
        <label class="lsx-field"><span>Write a <strong>so</strong> sentence</span>
          <textarea rows="2" data-lsxs-draft="${prompt.id}:so">${d.so || ""}</textarea></label>
        <div class="row-actions no-print"><button type="button" class="btn btn-primary" data-lsxs-bbs-check="${prompt.id}">${icon("check")} Check my because sentence</button></div>
        ${d.checked ? checklistHTML("Because sentence self-check", checks) : ""}
      </div>
      <aside class="lsx-mentor">
        <p class="lsx-frame-label">${icon("sparkle")} Example sentences: open these after you try</p>
        <details><summary>Because</summary><p>${prompt.mentorBecause}</p></details>
        <details><summary>But</summary><p>${prompt.mentorBut}</p></details>
        <details><summary>So</summary><p>${prompt.mentorSo}</p></details>
      </aside>
    </div>`;
}

/* ── Kernel Expansion ──────────────────────────────────────────────────────── */
function expansion() {
  const items = TWR_EXPANSION_PROMPTS.filter((p) => p.gradeBand === S.band);
  const prompt = items[0] || TWR_EXPANSION_PROMPTS[0];
  const d = draft(prompt.id);
  const lines = prompt.questionWords.map((q) => ({ ...q, val: (d[q.key] || "") }));
  const checks = d.checked
    ? checklist([
        { label: "Keeps the kernel sentence", test: ({ t }) => words(prompt.kernel).every((w) => t.includes(w)) },
        ...prompt.questionWords.map((q) => ({ label: `Answers “${q.label}”`, test: ({ t }) => words(d[q.key]).some((w) => t.includes(w)) })),
        { label: "Grows past 14 words", test: ({ wc }) => wc >= 14 },
      ], d.expanded)
    : [];
  return html`
    <p class="lsx-lead">Start with a very short sentence. Write a note for each question. Then join your notes to make one longer sentence.</p>
    <div class="lsx-pair">
      <div class="lsx-work before-pair">
        <p class="lsx-frame-label">Kernel</p><p class="lsx-statin">${prompt.kernel}</p>
        <div class="lsx-notes">
          ${lines.map((q) => html`<label class="lsx-note"><span>${q.label}</span><small>${q.hint}</small>
            <textarea rows="1" data-lsxs-note="${prompt.id}:${q.key}" placeholder="${q.sampleNote}">${q.val}</textarea></label>`)}
        </div>
        <label class="lsx-field">Your expanded sentence
          <textarea rows="3" data-lsxs-draft="${prompt.id}:expanded">${d.expanded || ""}</textarea></label>
        <div class="row-actions no-print"><button type="button" class="btn btn-primary" data-lsxs-exp-check="${prompt.id}">${icon("check")} Check my sentence</button></div>
        ${d.checked ? checklistHTML("Expansion self-check", checks) : ""}
      </div>
      <aside class="lsx-mentor">
        <p class="lsx-frame-label">${icon("sparkle")} Mentor</p>
        <details><summary>Show a full expanded sentence</summary><p>${prompt.mentorExpanded}</p></details>
      </aside>
    </div>`;
}

/* ── Appositives & Combining ───────────────────────────────────────────────── */
function combining() {
  const items = TWR_COMBINING_PROMPTS.filter((p) => p.gradeBand === S.band);
  const prompt = items[0] || TWR_COMBINING_PROMPTS[0];
  const d = draft(prompt.id);
  return html`
    <p class="lsx-lead">Read the two short sentences. Join them to make one sentence. Keep both ideas.</p>
    <div class="lsx-pair">
      <div class="lsx-work">
        <p class="lsx-frame-label">Technique</p><p class="lsx-statin">${prompt.technique}</p>
        <ul class="lsx-two">${prompt.shortSentences.map((s) => html`<li>${s}</li>`)}</ul>
        <fieldset class="lsx-quiz"><legend>Choose the best combined sentence</legend>
          ${prompt.connectorOptions.map((o, i) => {
            const picked = d.pick === i;
            const right = o === prompt.mentorCombined;
            return html`<button type="button" class="lsx-opt${picked ? (right ? " is-right" : " is-wrong") : ""}" data-lsxs-combine="${prompt.id}:${i}">${o}</button>`;
          })}
        </fieldset>
        ${d.pick != null ? html`<p class="lsx-fb${prompt.connectorOptions[d.pick] === prompt.mentorCombined ? " is-right" : " is-wrong"}">${prompt.connectorOptions[d.pick] === prompt.mentorCombined ? html`${icon("check")} Yes. ${prompt.ruleTip}` : html`Almost. ${prompt.ruleTip} Check the comma placement and try again.`}</p>` : ""}
      </div>
      <aside class="lsx-mentor"><p class="lsx-frame-label">${icon("info")} Rule</p><p>${prompt.ruleTip}</p></aside>
    </div>`;
}

/* ── Single-Paragraph Outline ──────────────────────────────────────────────── */
function spo() {
  const items = TWR_SPO_TEMPLATES.filter((p) => p.gradeBand === S.band);
  const prompt = items[0] || TWR_SPO_TEMPLATES[0];
  const d = draft(prompt.id);
  const details = d.details || prompt.sampleDetails.map(() => "");
  const ready = Boolean(d.ts && d.cs && details.some((x) => String(x).trim()));
  return html`
    <p class="lsx-lead">Plan first. Then write. A paragraph needs a topic sentence, details, and a last sentence.</p>
    <div class="lsx-spo">
      <p class="lsx-spo-prompt"><strong>Prompt:</strong> ${prompt.promptTitle}</p>
      <label class="lsx-field">T.S. — Topic Sentence
        <textarea rows="2" data-lsxs-spo="${prompt.id}:ts" placeholder="${prompt.sampleTs}">${d.ts || ""}</textarea></label>
      <p class="lsx-frame-label">Details (write short notes; arrows are okay)</p>
      <ol class="lsx-details">${details.map((v, i) => html`<li><label>Detail ${i + 1}
        <textarea rows="1" data-lsxs-spo="${prompt.id}:detail:${i}" placeholder="${prompt.sampleDetails[i] || ""}">${v || ""}</textarea></label></li>`)}</ol>
      <label class="lsx-field">C.S. — Concluding Sentence
        <textarea rows="2" data-lsxs-spo="${prompt.id}:cs" placeholder="${prompt.sampleCs}">${d.cs || ""}</textarea></label>
      <div class="row-actions no-print">
        <button type="button" class="btn btn-primary" data-lsxs-spo-save="${prompt.id}">${icon("save")} Save outline</button>
        <button type="button" class="btn" data-print>${icon("print")} Print outline</button>
      </div>
      ${d.savedAt && ready ? html`<p class="lsx-fb is-right">${icon("check")} Your plan is saved on this device. Use it to write your paragraph. Then open the Writing Studio to make it better.</p>` : ""}
      <details class="lsx-mentor"><summary>Show a sample outline</summary>
        <p><strong>T.S.</strong> ${prompt.sampleTs}</p>
        <ul>${prompt.sampleDetails.map((x) => html`<li>${x}</li>`)}</ul>
        <p><strong>C.S.</strong> ${prompt.sampleCs}</p>
      </details>
    </div>`;
}

const BODY = { bbs, expansion, combining, spo };

export async function render(ctx) {
  await Promise.all([ensureStylesheet("language-studio.css"), ensureStylesheet("studio-art.css")]);
  if (!shown) { load(); shown = true; }
  if (!S.bandSet) { S.band = BAND_OF[ctx.band] || "4–5"; S.bandSet = true; }
  const lab = LABS.find((l) => l.id === S.lab) || LABS[0];
  return {
    title: "TWR Writing Studio",
    html: html`
      ${crumbsHTML([["Lab", `${BASE}/?grades=${ctx.band}`], ["Writing", `${BASE}/write?grades=${ctx.band}`], ["TWR Studio", null]])}
      <section class="lsx-hero lsx-hero-slim">
        <div class="lsx-hero-copy">
          <p class="lsx-eyebrow">Writing · The Writing Revolution method</p>
          <h1>TWR Writing Studio</h1>
          <p>Four ways to build sentences and paragraphs. Pick one. Write on the page. Then look at the example and check your work.</p>
          ${bandChips()}
        </div>
      </section>
      <nav class="lsx-labs" aria-label="Writing labs">
        ${LABS.map((l) => html`<button type="button" class="lsx-lab${S.lab === l.id ? " is-on" : ""}" data-lsxs-lab="${l.id}" aria-pressed="${S.lab === l.id ? "true" : "false"}"><span class="lsx-lab-ico">${icon(l.icon)}</span><strong>${l.title}</strong></button>`)}
      </nav>
      <section class="lsx-panel" aria-labelledby="lxTwrTitle">
        <header class="lsx-panel-head"><h2 id="lxTwrTitle">${lab.title}</h2><p>${lab.blurb}</p></header>
        ${studioArtHTML(`${lab.id}:${S.band}`, { grades: ctx.band })}
        ${BODY[S.lab]()}
      </section>
      <p class="lsx-tip">${icon("info")} The checklist shows what is on your page. It is not a grade. Your teacher decides how well you did.</p>`,
  };
}

export function onClick(e, ctx) {
  const t = e.target;
  const lab = t.closest("[data-lsxs-lab]");
  if (lab) { S.lab = lab.dataset.lsxsLab; save(); ctx.rerender(); return true; }
  const band = t.closest("[data-lsxs-band]");
  if (band) { S.band = band.dataset.lsxsBand; save(); ctx.rerender(); return true; }
  const bbs = t.closest("[data-lsxs-bbs-check]");
  if (bbs) { setDraft(bbs.dataset.lsxsBbsCheck, { checked: true }); announce("Self-check ready."); ctx.rerender(); return true; }
  const exp = t.closest("[data-lsxs-exp-check]");
  if (exp) { setDraft(exp.dataset.lsxsExpCheck, { checked: true }); announce("Self-check ready."); ctx.rerender(); return true; }
  const comb = t.closest("[data-lsxs-combine]");
  if (comb) {
    const [pid, idx] = comb.dataset.lsxsCombine.split(":");
    setDraft(pid, { pick: Number(idx) });
    const prompt = TWR_COMBINING_PROMPTS.find((p) => p.id === pid);
    announce(prompt?.connectorOptions[Number(idx)] === prompt?.mentorCombined ? "Correct combining." : "Not yet. Read the rule and try again.");
    ctx.rerender();
    return true;
  }
  const spoSave = t.closest("[data-lsxs-spo-save]");
  if (spoSave) { setDraft(spoSave.dataset.lsxsSpoSave, { savedAt: new Date().toISOString() }); announce("Outline saved on this device."); ctx.rerender(); return true; }
  return false;
}

export function onInput(e, ctx) {
  const ta = e.target;
  const dr = ta.closest("[data-lsxs-draft]");
  if (dr) { const [pid, slot] = dr.dataset.lsxsDraft.split(":"); setDraft(pid, { [slot]: ta.value, checked: false }); return; }
  const note = ta.closest("[data-lsxs-note]");
  if (note) { const [pid, key] = note.dataset.lsxsNote.split(":"); setDraft(pid, { [key]: ta.value, checked: false }); return; }
  const spo = ta.closest("[data-lsxs-spo]");
  if (spo) {
    const parts = spo.dataset.lsxsSpo.split(":");
    const pid = parts[0];
    if (parts[1] === "detail") {
      const cur = draft(pid);
      const details = [...(cur.details || TWR_SPO_TEMPLATES.find((p) => p.id === pid)?.sampleDetails.map(() => "") || [])];
      details[Number(parts[2])] = ta.value;
      setDraft(pid, { details });
    } else {
      setDraft(pid, { [parts[1]]: ta.value });
    }
    ctx; // no re-render on each keystroke: keep focus
  }
}

export function unmount() { /* nothing to release */ }
