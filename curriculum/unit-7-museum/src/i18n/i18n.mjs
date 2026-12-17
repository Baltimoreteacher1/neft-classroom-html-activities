// English and Spanish rendering. A message is a string key, { k, p } with parameters, or { raw: { en, es } }
// from the word-problem bank. Parameters may be numbers, exact rationals, points or other messages.
import { formatPt, formatQ } from "../math/rational.mjs";
import en from "./en.json" with { type: "json" };
import es from "./es.json" with { type: "json" };

const TABLES = { en, es };
const LANG_KEY = "nt-lang"; // the site-wide language choice (engine/core/i18n.js)
let lang = "en";

export const getLang = () => lang;
export function setLang(next, { persist = true } = {}) {
  lang = next === "es" ? "es" : "en";
  if (typeof document !== "undefined") document.documentElement.lang = lang;
  if (persist) {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      /* private mode: the choice lasts for this visit */
    }
  }
}
export function storedLang() {
  try {
    return localStorage.getItem(LANG_KEY) === "es" ? "es" : "en";
  } catch {
    return "en";
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function param(v, L) {
  if (v === null || v === undefined) return "";
  if (typeof v !== "object") return String(v);
  if (v.q) return formatQ(v.q, v.as);
  if (v.pt) return formatPt(v.pt, v.as);
  return text(v, L);
}

/** Plain text, for labels, speech and aria. */
export function text(msg, L = lang) {
  if (msg === null || msg === undefined) return "";
  if (msg.raw) return msg.raw[L].replace(/(^|[\s(|,=$])-(?=\d)/g, "$1−");
  const key = typeof msg === "string" ? msg : msg.k;
  const p = typeof msg === "string" ? {} : (msg.p ?? {});
  const line = TABLES[L][key] ?? TABLES.en[key];
  if (line === undefined) throw new Error(`missing string: ${key}`);
  return line.replace(/\{(\w+)\}/g, (_, name) => param(p[name], L));
}

/** HTML with stacked fractions and a spoken form for absolute-value bars. */
export function html(msg, L = lang) {
  const absWord = TABLES[L]["sr.abs"];
  return esc(text(msg, L))
    .replace(/\|([^|]{1,12})\|/g, (_, x) => `<span class="abs"><span class="sr-only">${absWord} ${x}</span><span aria-hidden="true">|${x}|</span></span>`)
    .replace(/(?:(\d+) )?(\d+)\/(\d+)/g, (_, w, n, d) => {
      const stack = `<span class="fr"><span class="sr-only">${w ? " " : ""}${n}/${d}</span><span class="fr-n" aria-hidden="true">${n}</span><span class="fr-d" aria-hidden="true">${d}</span></span>`;
      return w ? `<span class="nw">${w}${stack}</span>` : stack;
    });
}

export const hasKey = (k) => k in en;
export const tables = TABLES;
