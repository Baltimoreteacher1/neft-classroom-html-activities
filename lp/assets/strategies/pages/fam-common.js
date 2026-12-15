// Shared helpers for the family and records pages (letters, forms, export, modules, families): the nickname warning,
// the review badge, a print host that prints only what it holds, and quiet saves that do not re-render the page.
import { printOnly } from "../../lib.js";
import { esc, store, t } from "../ui.js";

let quiet = false;
/** Save a change without the store's re-render (used while someone is typing, so focus and caret stay put). */
export function quietUpdate(fn) {
  quiet = true;
  try {
    return store.update(fn);
  } finally {
    quiet = false;
  }
}
/** True while a quiet save runs: renders called by live() skip that change. */
export const isQuiet = () => quiet;

/** The standing warning for every place a student can be named. */
export const nickWarn = (id = "ss-fam-nick") =>
  `<p class="ss-warn" id="${id}">${esc(t("ss.fam.nick"))}</p>`;

/** "Needs human review" badge for translated content. */
export const reviewBadge = () =>
  `<span class="badge ss-review">${esc(t("ss.review.badge"))}</span>`;

/** Wait-then-run for typing saves. */
export function debounce(fn, ms = 400) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
}

/** Put a short message in a live region (cleared first, so a repeat is announced again). */
export function announce(el, msg) {
  if (!el) return;
  el.textContent = "";
  requestAnimationFrame(() => {
    el.textContent = msg;
  });
}

/** Print only the given pages. Each page is an HTML string; pages are separated by page breaks. */
export function printPages(pagesHtml) {
  let host = document.querySelector("[data-ss-fam-print]");
  if (!host) {
    host = document.createElement("div");
    host.className = "ss-fam-print";
    host.setAttribute("data-ss-fam-print", "");
    host.hidden = true;
    (document.querySelector("main") || document.body).append(host);
  }
  host.innerHTML = pagesHtml.map((p) => `<div class="ss-fam-page">${p}</div>`).join("");
  printOnly(host);
}

/** Read a picked file as text, refusing anything over `maxBytes`. */
export function readFileText(file, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error("nofile"));
    if (file.size > maxBytes) return reject(new Error("toobig"));
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ""));
    r.onerror = () => reject(r.error || new Error("read"));
    r.readAsText(file);
  });
}

/** A safe id fragment for element ids built from content ids. */
export const idPart = (s) => String(s).replace(/[^a-z0-9-]/gi, "-");

/**
 * A class picker that remembers the choice in prefs without re-rendering the page (so keyboard focus stays on it).
 * With `all`, an "All classes" option (value "") comes first. Returns the current choice.
 */
export function classPicker(box, onChange, { all = false, id = "ss-fam-class" } = {}) {
  const sections = store.sections();
  const pref = store.state.prefs.section;
  const cur = all ? (sections.includes(pref) ? pref : "") : sections.includes(pref) ? pref : sections[0] || "";
  const opts = [...(all ? [["", t("ss.fam.allClasses")]] : []), ...sections.map((s) => [s, s])];
  box.innerHTML = `<div class="field"><label for="${id}">${esc(t("ss.class.pick"))}</label><select id="${id}">${opts
    .map(([v, l]) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`)
    .join("")}</select></div>`;
  box.querySelector("select").addEventListener("change", (e) => {
    const v = e.target.value;
    if (v)
      quietUpdate((st) => {
        st.prefs.section = v;
        return st;
      });
    onChange?.(v);
  });
  return cur;
}
