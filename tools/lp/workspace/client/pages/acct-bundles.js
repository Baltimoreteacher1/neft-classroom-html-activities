// The "Bundled downloads" card on the preview account page. Shown only when the server reports bundle_exports for a
// signed-in account (bundlesVisible); otherwise it is not in the page at all. Everything is built in this browser
// from what is already here: the week plans saved on this device, the public letter templates, and the conference
// guides' text. Nothing is sent anywhere. Word files use the export bundle every other Word download uses; the PDF is
// the same model as a print sheet.
import { download } from "../../lib.js";
import { mergeLetter } from "../engine.js";
import { esc, L, loadIndex, loadReference, store, t, today, uiLang } from "../ui.js";
import { addDays } from "../week-model.js";
import { loadCatalog, ws } from "../ws.js";
import {
  bundlesVisible,
  conferenceSet,
  docHtml,
  LETTER_LANGS,
  letterSet,
  weekPacket,
} from "./acct-bundle-model.js";

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const SUPPORTS = ["pictures", "frames", "independent"];
/** What the teacher picked. Kept here because the page redraws its markup after every action. */
export const picks = { week: "", bands: [], lang: "en" };
let conference;
const locale = () => (uiLang() === "es" ? "es" : "en-US");

const plans = () =>
  ws.state.plans.toSorted((a, b) => String(b.weekOf).localeCompare(String(a.weekOf)));
const weekName = (p) =>
  p.title ||
  t("ss.acct.bun.week.of", {
    date: new Date(`${p.weekOf || today()}T12:00:00`).toLocaleDateString(locale(), {
      month: "long",
      day: "numeric",
    }),
  });
const loadConference = () =>
  (conference ||= fetch("/lp/assets/strategies/conference-set.json").then((r) => {
    if (!r.ok) throw new Error(`conference set ${r.status}`);
    return r.json();
  }));

const buttons = (kind, disabled = false) =>
  `<div class="btn-row">${["docx", "pdf"]
    .map(
      (f) =>
        `<button type="button" class="btn ${f === "docx" ? "" : "secondary"}" data-act="bundle" data-kind="${kind}" data-format="${f}" data-focus="bundle-${kind}-${f}"${disabled ? " disabled" : ""}>${esc(t(`ss.acct.bun.${f}`))}</button>`,
    )
    .join("")}</div>`;
const option = (value, label, chosen) =>
  `<option value="${esc(value)}"${value === chosen ? " selected" : ""}>${esc(label)}</option>`;

function weekPart() {
  const list = plans();
  if (!list.length)
    return `<p>${esc(t("ss.acct.bun.week.none"))} <a href="/strategies/week/">${esc(t("ss.acct.bun.week.go"))}</a></p>`;
  if (!list.some((p) => p.id === picks.week)) picks.week = list[0].id;
  return `<div class="field"><label for="acct-bun-week">${esc(t("ss.acct.bun.week.pick"))}</label><select id="acct-bun-week" data-pick="week">${list
    .map((p) => option(p.id, weekName(p), picks.week))
    .join("")}</select></div>${buttons("week")}`;
}
const BANDS = [
  ["k-1", "K–1"],
  ["2-3", "2–3"],
  ["4-5", "4–5"],
  ["6-8", "6–8"],
];
function conferencePart() {
  const boxes = BANDS.map(
    ([id, label]) =>
      `<label class="check"><input type="checkbox" data-pick="bands" value="${id}"${picks.bands.includes(id) ? " checked" : ""}> <span>${esc(t("ss.acct.bun.conf.band", { band: label }))}</span></label>`,
  ).join("");
  return `<fieldset><legend>${esc(t("ss.acct.bun.conf.pick"))}</legend>${boxes}</fieldset><p class="muted">${esc(t("ss.acct.bun.conf.allHint"))}</p>${buttons("conf")}`;
}
function lettersPart() {
  return `<div class="field"><label for="acct-bun-lang">${esc(t("ss.acct.bun.letters.pick"))}</label><select id="acct-bun-lang" data-pick="lang">${LETTER_LANGS.map(
    (code) => option(code, t(`ss.acct.bun.lang.${code}`), picks.lang),
  ).join(
    "",
  )}</select></div><p class="muted">${esc(t("ss.acct.bun.letters.hint"))}</p>${buttons("letters")}`;
}

/** The card, or "" when this account does not have bundled downloads. */
export function bundles(me) {
  if (!bundlesVisible(me)) return "";
  const part = (id, title, body) =>
    `<h3 id="${id}">${esc(t(title))}</h3><div role="group" aria-labelledby="${id}">${body}</div>`;
  return `<section class="card acct-card" aria-labelledby="acct-bun-h"><h2 id="acct-bun-h" tabindex="-1">${esc(t("ss.acct.bun.title"))}</h2><p>${esc(t("ss.acct.bun.body"))}</p>${part("acct-bun-week-h", "ss.acct.bun.week.title", weekPart())}${part("acct-bun-conf-h", "ss.acct.bun.conf.title", conferencePart())}${part("acct-bun-let-h", "ss.acct.bun.letters.title", lettersPart())}</section>`;
}

/** A form control in the card changed: remember the choice. */
export function pick(target) {
  const key = target.dataset.pick;
  if (key === "bands")
    picks.bands = Array.from(
      target.closest("fieldset").querySelectorAll("input:checked"),
      (i) => i.value,
    );
  else if (key in picks) picks[key] = target.value;
}

async function weekModel() {
  const plan = ws.state.plans.find((p) => p.id === picks.week);
  if (!plan) throw new Error("no plan");
  const [cat, strat, packs] = await Promise.allSettled([
    loadCatalog(),
    loadIndex(),
    fetch("/lp/assets/strategies/packs.json").then((r) => (r.ok ? r.json() : [])),
  ]);
  const rows = new Map();
  for (const r of cat.value || []) rows.set(r.id, { t: r.t, u: r.u, min: r.min });
  for (const r of strat.value || [])
    rows.set(`strategy:${r.slug}`, {
      t: r.title?.en || r.t?.en || r.slug,
      u: `/strategies/${r.slug}/`,
    });
  for (const r of packs.value || [])
    rows.set(`pack:${r.id}`, { t: L(r.t || r.title), u: `/strategies/packs/${r.id}/` });
  const about = (i) => {
    if (i.kind === "lesson") {
      const l = ws.state.lessons.find((x) => x.id === i.ref);
      return l && { t: l.title.en, u: "/strategies/lesson/" };
    }
    if (i.kind === "draft") {
      const d = ws.state.drafts.find((x) => x.id === i.ref);
      return d && { t: L(d.title), u: "/strategies/curriculum/" };
    }
    return rows.get(i.kind === "pack" ? `pack:${i.ref}` : i.ref) || rows.get(`strategy:${i.ref}`);
  };
  const lang = locale();
  const days = [0, 1, 2, 3, 4].map((d) => ({
    label: new Date(`${addDays(plan.weekOf, d)}T12:00:00`).toLocaleDateString(lang, {
      weekday: "long",
      month: "short",
      day: "numeric",
    }),
    items: plan.items
      .filter((i) => i.day === d)
      .map((i) => {
        const a = about(i);
        return {
          title: a?.t || t("ss.acct.bun.week.missing"),
          support: SUPPORTS.includes(i.support) ? t(`ss.acct.bun.support.${i.support}`) : "",
          minutes: a?.min || 0,
          href: a?.u ? new URL(a.u, location.origin).href : "",
          note: i.note,
        };
      }),
  }));
  return weekPacket({ name: weekName(plan), weekOf: plan.weekOf, note: plan.note, days }, t);
}

async function lettersModel() {
  const { letters } = await loadReference();
  const d = store.state.prefs.letterDefaults || {};
  const values = {
    teacherName: d.teacherName,
    schoolName: d.schoolName,
    contact: d.contact,
    date: new Date().toLocaleDateString(picks.lang === "en" ? "en-US" : picks.lang),
  };
  return letterSet(
    {
      templates: letters.templates,
      lang: picks.lang,
      values,
      merge: mergeLetter,
      langName: t(`ss.acct.bun.lang.${picks.lang}`),
    },
    t,
  );
}

/** The document model for one bundle. Throws when it cannot be built; the page says so in words. */
export async function bundleModel(kind) {
  if (kind === "week") return weekModel();
  if (kind === "letters") return lettersModel();
  if (kind === "conf") return conferenceSet(await loadConference(), picks.bands, t);
  throw new Error(`unknown bundle ${kind}`);
}

/** Word: the shared export bundle's makeDocx. Resolves false when the bundle cannot be loaded. */
export async function saveDocx(doc) {
  const mod = await import("/lp/assets/strategies/export.bundle.js").catch(() => null);
  if (typeof mod?.makeDocx !== "function") return false;
  const out = await mod.makeDocx({ title: doc.title, sections: doc.sections });
  download(`${doc.filename}.docx`, out instanceof Blob ? out : new Blob([out], { type: DOCX }));
  return true;
}

/** The print sheet that replaces the page while it is open, so "Save as PDF" gives the bundle alone. */
export const sheet = (doc) => `<section class="acct-sheet" aria-labelledby="acct-sheet-h">
<div class="btn-row no-print"><button type="button" class="btn" data-act="sheet-print">${esc(t("ss.acct.bun.print"))}</button><button type="button" class="btn secondary" data-act="sheet-close">${esc(t("ss.acct.quote.close"))}</button></div>
<p class="note no-print">${esc(t("ss.acct.bun.pdfHint"))}</p>
<h1 id="acct-sheet-h" class="acct-sheet-title" tabindex="-1">${esc(doc.title)}</h1>
${docHtml(doc)}
</section>`;
