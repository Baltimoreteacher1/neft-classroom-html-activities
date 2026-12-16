// Shared browser helpers for Strategy Studio pages: the one store, the catalog index, translated text with
// parameters, the demo banner, and small render helpers. Page scripts in ./pages/ import from here.
import { $, escapeHtml, readJson, tr, uiLang } from "../lib.js";
import { createStore } from "./data.js";
import { demoSeed } from "./demo.js";

export { $, escapeHtml as esc, tr, uiLang };
export const BASE = "/strategies/";
export const store = createStore(undefined, demoSeed);
/** Today's date in the teacher's own time zone (YYYY-MM-DD), so evening use does not jump to tomorrow. */
export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Translated text with {name} parameters filled. Falls back to the key's English, then to `fallback`. */
export function t(key, params = {}, fallback = "") {
  const s = tr(key, fallback) || fallback || key;
  return s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? `{${k}}`);
}
/** The language of content (en/es) for the current interface language: anything but Spanish shows English. */
export const contentLang = () => (uiLang() === "es" ? "es" : "en");
/** Text from a bilingual content object. */
export const L = (o) => (o && typeof o === "object" ? (o[contentLang()] ?? o.en ?? "") : (o ?? ""));

let indexPromise;
/** The catalog index (one row per strategy). Same-origin static file, cached by the browser. */
export function loadIndex() {
  indexPromise ||= fetch("/lp/assets/strategies/index.json").then((r) => {
    if (!r.ok) throw new Error(`index ${r.status}`);
    return r.json();
  });
  return indexPromise;
}
let refPromise;
/** Taxonomy, supports matrix + lesson sequence, letters, forms, home activities, module summaries. */
export function loadReference() {
  refPromise ||= fetch("/lp/assets/strategies/reference.json").then((r) => {
    if (!r.ok) throw new Error(`reference ${r.status}`);
    return r.json();
  });
  return refPromise;
}
const detailCache = new Map();
/** Full data for one strategy (steps, scaffolds, organizers, missions, practice links). */
export function loadActivity(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return Promise.reject(new Error("bad slug"));
  if (!detailCache.has(slug))
    detailCache.set(
      slug,
      fetch(`/lp/assets/strategies/data/${slug}.json`).then((r) => {
        if (!r.ok) throw new Error(`activity ${r.status}`);
        return r.json();
      }),
    );
  return detailCache.get(slug);
}

/** The app mount on a page (`data-ss-app="<id>"`), cleared of its loading line. */
export function mount(id) {
  const el = document.querySelector(`[data-ss-app="${id}"]`);
  el?.querySelector("[data-ss-loading]")?.remove();
  return el;
}
/** Show an error in a mount instead of a blank tool. */
export function fail(el, err) {
  console.error(err);
  if (el)
    el.innerHTML = `<p class="note amber">${escapeHtml(t("ss.err.load", {}, "This tool could not load. Reload the page to try again."))}</p>`;
}

/** Re-run a render when the language changes or the store changes (other tab included). */
export function live(render) {
  document.addEventListener("lp:lang", () => render());
  store.subscribe(() => render());
  addEventListener("storage", (e) => {
    if (e.key && /^(lp:strategies|accessTeacher:v1:)/.test(e.key)) staleNotice();
  });
}

/** Another tab saved Strategy Studio data: say so and offer a reload, instead of reloading under the teacher's typing. */
function staleNotice() {
  if (document.querySelector("[data-ss-stale]")) return;
  const n = document.createElement("div");
  n.className = "note amber ss-demo-banner no-print";
  n.setAttribute("data-ss-stale", "");
  n.setAttribute("role", "status");
  n.innerHTML = `<p>${escapeHtml(t("ss.stale.msg"))} <button type="button" class="btn ghost">${escapeHtml(t("ss.stale.reload"))}</button></p>`;
  n.querySelector("button").addEventListener("click", () => location.reload());
  document.querySelector("main")?.prepend(n);
}

/** Small source label for a level: official / teacher / estimate, always visible next to the number. */
export function sourceBadge(src) {
  if (!src) return "";
  const k = {
    official: "ss.src.official",
    teacher: "ss.src.teacher",
    estimate: "ss.src.estimate",
    mean: "ss.src.mean",
    evidence: "ss.src.evidence",
  }[src.source];
  return `<span class="ss-src ss-src-${src.source}" title="${escapeHtml(t(`${k}.d`, {}, ""))}">${escapeHtml(t(k, {}, src.source))}</span>`;
}
export const levelText = (src) =>
  src && typeof src.value === "number" ? src.value.toFixed(1) : "—";

/** The class picker every class tool shares; remembers the choice in prefs. Returns the chosen section. */
export function sectionPicker(el, onChange) {
  const sections = store.sections();
  const cur = sections.includes(store.state.prefs.section)
    ? store.state.prefs.section
    : sections[0] || "";
  if (!sections.length) return "";
  el.innerHTML = `<div class="field ss-section-pick"><label for="ss-section">${escapeHtml(t("ss.class.pick"))}</label><select id="ss-section">${sections
    .map(
      (s) =>
        `<option value="${escapeHtml(s)}"${s === cur ? " selected" : ""}>${escapeHtml(s)}</option>`,
    )
    .join("")}</select></div>`;
  el.querySelector("select").addEventListener("change", (e) => {
    store.update((st) => {
      st.prefs.section = e.target.value;
      return st;
    });
    onChange?.(e.target.value);
  });
  return cur;
}

/** The demo banner (shown on every page while demo mode is on), with a way out. */
export function demoBanner() {
  document.querySelector("[data-ss-demo-banner]")?.remove();
  if (!store.demo) return;
  const main = document.querySelector("main");
  const b = document.createElement("div");
  b.className = "note amber ss-demo-banner no-print";
  b.setAttribute("data-ss-demo-banner", "");
  b.innerHTML = `<p>${escapeHtml(t("ss.demo.on"))} <button type="button" class="btn ghost" data-ss-demo-end>${escapeHtml(t("ss.demo.end"))}</button></p>`;
  b.querySelector("button").addEventListener("click", () => {
    store.setDemo(false);
    location.reload();
  });
  main?.prepend(b);
}
/** ?demo=1 on any Strategy Studio URL turns demo mode on (synthetic class, memory only). */
if (new URLSearchParams(location.search).get("demo") === "1" && !store.demo) store.setDemo(true);
document.addEventListener("DOMContentLoaded", demoBanner);
if (document.readyState !== "loading") demoBanner();

/** Plain empty state with an action link. */
export const empty = (msgKey, href, linkKey) =>
  `<div class="empty empty--start"><p>${escapeHtml(t(msgKey))}</p><p class="empty-actions"><a class="btn" href="${BASE}?demo=1">${escapeHtml(t("ss.demo.sample"))}</a>${href ? ` <a class="btn secondary" href="${href}">${escapeHtml(t(linkKey))}</a>` : ""}</p><p class="empty-note">${escapeHtml(t("ss.demo.note"))}</p></div>`;

/** Download text as a file (CSV/JSON/HTML). */
export function saveFile(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
/** Embedded JSON data block by id. */
export const pageData = (id) => readJson(id);
export { $ as q };
