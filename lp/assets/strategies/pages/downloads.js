// /strategies/downloads/: several pages as one Word file or one PDF, free and with no sign-in. Everything is built in this
// browser from what is already here: the week plans saved on this device, the public letter templates, and the
// conference guides' text. Nothing is sent anywhere. Word files use the export bundle every other Word download uses; the
// PDF is the same model as a print sheet.
import { download } from "../../lib.js";
import { conferenceSet, docHtml, LETTER_LANGS, letterSet, weekPacket } from "../bundle-model.js";
import { mergeLetter } from "../engine.js";
import { loadTitles } from "../plan-titles.js";
import { esc, fail, L, loadReference, mount, store, t, today, uiLang } from "../ui.js";
import { addDays } from "../week-model.js";
import { ws } from "../ws.js";
import { keepFocus } from "./pln-common.js";


const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const SUPPORTS = ["pictures", "frames", "independent"];
/** What the teacher picked. Kept here because the page redraws its markup after every action. */
const picks = { week: "", bands: [], lang: "en" };
let conference;
const locale = () => (uiLang() === "es" ? "es" : "en-US");

const plans = () =>
  ws.state.plans.toSorted((a, b) => String(b.weekOf).localeCompare(String(a.weekOf)));
const weekName = (p) =>
  p.title ||
  t("ss.bun.week.of", {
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
        `<button type="button" class="btn ${f === "docx" ? "" : "secondary"}" data-act="bundle" data-kind="${kind}" data-format="${f}" data-focus="bundle-${kind}-${f}"${disabled ? " disabled" : ""}>${esc(t(`ss.bun.${f}`))}</button>`,
    )
    .join("")}</div>`;
const option = (value, label, chosen) =>
  `<option value="${esc(value)}"${value === chosen ? " selected" : ""}>${esc(label)}</option>`;

function weekPart() {
  const list = plans();
  if (!list.length)
    return `<p>${esc(t("ss.bun.week.none"))} <a href="/strategies/week/">${esc(t("ss.bun.week.go"))}</a></p><div class="note"><p><strong>${esc(t("ss.bun.sample.title"))}</strong></p><p>${esc(t("ss.bun.sample.lead"))}</p>${buttons("sample")}</div>`;
  if (!list.some((p) => p.id === picks.week)) picks.week = list[0].id;
  return `<div class="field"><label for="bun-week">${esc(t("ss.bun.week.pick"))}</label><select id="bun-week" data-pick="week">${list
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
      `<label class="check"><input type="checkbox" data-pick="bands" value="${id}"${picks.bands.includes(id) ? " checked" : ""}> <span>${esc(t("ss.bun.conf.band", { band: label }))}</span></label>`,
  ).join("");
  return `<fieldset><legend>${esc(t("ss.bun.conf.pick"))}</legend>${boxes}</fieldset><p class="muted">${esc(t("ss.bun.conf.allHint"))}</p>${buttons("conf")}`;
}
function lettersPart() {
  return `<div class="field"><label for="bun-lang">${esc(t("ss.bun.letters.pick"))}</label><select id="bun-lang" data-pick="lang">${LETTER_LANGS.map(
    (code) => option(code, t(`ss.bun.lang.${code}`), picks.lang),
  ).join(
    "",
  )}</select></div><p class="muted">${esc(t("ss.bun.letters.hint"))}</p>${buttons("letters")}`;
}

/** One card per bundle. */
function cards() {
  const part = (id, title, body) =>
    `<section class="card bun-card" aria-labelledby="${id}"><h2 id="${id}" tabindex="-1">${esc(t(title))}</h2>${body}</section>`;
  return `<div class="bun-grid">${part("bun-week-h", "ss.bun.week.title", weekPart())}${part("bun-conf-h", "ss.bun.conf.title", conferencePart())}${part("bun-let-h", "ss.bun.letters.title", lettersPart())}</div>${readyPart()}`;
}

/** The files already made and shipped: the real first page of each, page count, size, languages, both formats. */
function readyPart() {
  if (!ready) return "";
  if (ready === "failed") return `<p class="note">${esc(t("ss.bun.ready.fail"))}</p>`;
  const item = (f) => {
    const title = t(`ss.bun.file.${f.kind}`);
    const band = f.band ? t("ss.bun.ready.grades", { band: f.band.toUpperCase().replace("-", "–") }) : "";
    const link = (ext, kb) =>
      `<a class="btn small ${ext === "pdf" ? "secondary" : ""}" href="/lp/assets/downloads/${f.id}.${ext}" download aria-label="${esc(t("ss.bun.ready.open", { title: `${title} ${band}`.trim(), fmt: ext.toUpperCase(), kb }))}">${ext.toUpperCase()}</a>`;
    return `<li class="bun-file"><img src="/lp/assets/downloads/previews/${f.id}.webp" width="360" height="466" loading="lazy" decoding="async" alt="${esc(t("ss.bun.ready.alt", { title: `${title} ${band}`.trim() }))}"><h3>${esc(title)}</h3><p class="muted">${esc([band, t("ss.bun.ready.pages", { n: f.pages }), t("ss.bun.ready.langs")].filter(Boolean).join(" · "))}</p><div class="btn-row">${link("docx", f.docxKB)}${link("pdf", f.pdfKB)}</div></li>`;
  };
  return `<section class="bun-ready" aria-labelledby="bun-ready-h"><h2 id="bun-ready-h" tabindex="-1">${esc(t("ss.bun.ready.title"))}</h2><p class="muted">${esc(t("ss.bun.ready.lede"))}</p><ul class="bun-files">${ready.map(item).join("")}</ul></section>`;
}

/** A form control in the card changed: remember the choice. */
function pick(target) {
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
  const find = await loadTitles();
  const about = (i) => {
    if (i.kind === "lesson") {
      const l = ws.state.lessons.find((x) => x.id === i.ref);
      return l && { t: l.title.en, u: "/strategies/lesson/" };
    }
    if (i.kind === "draft") {
      const d = ws.state.drafts.find((x) => x.id === i.ref);
      return d && { t: L(d.title), u: "/strategies/curriculum/" };
    }
    return find(i.kind, i.ref);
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
          title: a?.t || t("ss.bun.week.missing"),
          support: SUPPORTS.includes(i.support) ? t(`ss.bun.support.${i.support}`) : "",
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
      langName: t(`ss.bun.lang.${picks.lang}`),
    },
    t,
  );
}

/** A week with placeholder activities, so an empty browser still shows what a week packet looks like. */
function sampleModel() {
  const lang = locale();
  const monday = new Date();
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const days = [0, 1, 2, 3, 4].map((d) => {
    const day = new Date(monday);
    day.setDate(monday.getDate() + d);
    return {
      label: day.toLocaleDateString(lang, { weekday: "long", month: "short", day: "numeric" }),
      items: [{ title: t(`ss.bun.sample.d${d + 1}`), support: "", minutes: 15, href: "", note: "" }],
    };
  });
  return weekPacket(
    { name: t("ss.bun.sample.name"), weekOf: today(), note: t("ss.bun.sample.note"), days },
    t,
  );
}

/** The document model for one bundle. Throws when it cannot be built; the page says so in words. */
async function bundleModel(kind) {
  if (kind === "week") return weekModel();
  if (kind === "sample") return sampleModel();
  if (kind === "letters") return lettersModel();
  if (kind === "conf") return conferenceSet(await loadConference(), picks.bands, t);
  throw new Error(`unknown bundle ${kind}`);
}

/** Word: the shared export bundle's makeDocx. Resolves false when the bundle cannot be loaded. */
async function saveDocx(doc) {
  const mod = await import("/lp/assets/strategies/export.bundle.js").catch(() => null);
  if (typeof mod?.makeDocx !== "function") return false;
  const out = await mod.makeDocx({ title: doc.title, sections: doc.sections });
  download(`${doc.filename}.docx`, out instanceof Blob ? out : new Blob([out], { type: DOCX }));
  return true;
}

/** The print sheet that replaces the page while it is open, so "Save as PDF" gives the bundle alone. */
const sheet = (doc) => `<section class="bun-sheet" aria-labelledby="bun-sheet-h">
<div class="btn-row no-print"><button type="button" class="btn" data-act="sheet-print">${esc(t("ss.bun.print"))}</button><button type="button" class="btn secondary" data-act="sheet-close">${esc(t("ss.bun.close"))}</button></div>
<p class="note no-print">${esc(t("ss.bun.pdfHint"))}</p>
<h1 id="bun-sheet-h" class="bun-sheet-title" tabindex="-1">${esc(doc.title)}</h1>
${docHtml(doc)}
</section>`;

/** The manifest of shipped files: an array when loaded, "failed" when not, null until asked. */
let ready = null;
const el = mount("downloads");
const status = document.querySelector("[data-bun-status]");
const ui = { sheet: null, opener: "", busy: false, failed: false };

/** `focus` names the control to land on when the one just used is gone. */
function render(focus) {
  keepFocus(() => {
    el.innerHTML = `${ui.failed ? `<p class="note amber">${esc(t("ss.bun.failed"))}</p>` : ""}${ui.sheet ? sheet(ui.sheet) : cards()}`;
  });
  if (focus) el.querySelector(focus)?.focus();
}

/** Make one bundle. Word saves a file; PDF opens the print sheet. */
async function make({ kind, format }) {
  if (ui.busy) return;
  ui.busy = true;
  ui.failed = false;
  let said = "ss.bun.saved";
  let focus;
  try {
    const doc = await bundleModel(kind);
    if (format === "pdf") {
      ui.sheet = doc;
      ui.opener = `[data-focus="bundle-${kind}-pdf"]`;
      said = "ss.bun.sheetOpen";
      focus = "#bun-sheet-h";
    } else if (!(await saveDocx(doc))) throw new Error("no word export");
  } catch {
    ui.failed = true;
    said = "ss.bun.failed";
  }
  ui.busy = false;
  render(focus);
  status.textContent = t(said);
}

const ACTIONS = {
  bundle: (button) => make(button.dataset),
  "sheet-print": () => window.print(),
  "sheet-close"() {
    ui.sheet = null;
    render(ui.opener);
  },
};

try {
  el.addEventListener("click", (e) => {
    const button = e.target.closest("[data-act]");
    ACTIONS[button?.dataset.act]?.(button);
  });
  el.addEventListener("change", (e) => {
    if (e.target.dataset.pick) pick(e.target);
  });
  document.addEventListener("lp:lang", () => render());
  render();
  fetch("/lp/assets/downloads/previews/manifest.json")
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((m) => (ready = m.files))
    .catch(() => (ready = "failed"))
    .finally(() => !ui.sheet && render());
} catch (err) {
  fail(el, err);
}
