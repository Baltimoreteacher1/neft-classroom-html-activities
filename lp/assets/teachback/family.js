// Teach-Back Postcard family view (/family/postcard/). Workstream B; contract: docs/teach-back-echo-contracts.md.
// The postcard is the URL fragment: decodePostcard() reads it on this device, the words come from the same-origin
// catalog, and nothing the family taps is sent or stored. The reflection and the Home Echo live in memory only:
// no localStorage, no network call carries a fragment, an index, a reflection or a code.
// Read-aloud uses the device voice only (speechSynthesis): the site's recorded-clip voice would request a per-text
// audio file, which would tell a server which words are on the postcard.
import { escapeHtml as esc, printOnly, readJson, uiLang } from "../lib.js";
import { decodePostcard, echoUrl, encodeEcho, LEVELS } from "./codec.js";

const root = document.querySelector("[data-pc-root]");
const region = root?.querySelector("[data-pc-card]");
const body = root?.querySelector("[data-pc-body]");
const live = root?.querySelector("[data-pc-live]");

const CATALOG = "/lp/assets/teachback/catalog.json";
const GRADES = ["K-1", "2-3", "4-5", "6-8"];
const REFLECT = [
  ["taught", "pcf.r.taught"],
  ["cognate", "pcf.r.cognate"],
  ["home-language", "pcf.r.home"],
  ["more-help", "pcf.r.help"],
];
const LANGS = [
  ["en", "pcf.l.en"],
  ["es", "pcf.l.es"],
  ["both", "pcf.l.both"],
  ["other", "pcf.l.other"],
];
const BAD = new Set(["version", "format", "checksum"]);

/* ---------- strings: both languages of a key, from the page's i18n block ---------- */
const dict = readJson("lp-i18n") || {};
const S = (key) => {
  const e = dict[key] || {};
  return { en: e.en || key, es: e.es || e.en || key };
};
const pair = (o) => o && typeof o.en === "string" && typeof o.es === "string";
const suggestAttr = ' data-suggest-es="postcards"';
/** A bilingual span pair; the root's data-fr-view decides which shows (site.css .fr-root rules). */
const bi = (o, suggest = false) =>
  `<span class="fr-bi"><span class="fr-en" lang="en">${esc(o.en)}</span><span class="fr-es" lang="es"${suggest ? suggestAttr : ""}>${esc(o.es)}</span></span>`;
const fill = (o, vars) => {
  const r = (t) => t.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  return { en: r(o.en), es: r(o.es) };
};
/** The language a label for assistive tech is read in: Spanish only when the view is Spanish. */
const one = (o) => (root.dataset.frView === "es" ? o.es : o.en);

/* ---------- reading language: EN / ES / both (the family pages' view pattern) ---------- */
function setView(view) {
  const v = ["en", "es", "bilingual"].includes(view) ? view : "en";
  root.dataset.frView = v;
  for (const b of root.querySelectorAll("[data-pc-mode]"))
    b.setAttribute("aria-pressed", String(b.dataset.pcMode === v));
  for (const b of root.querySelectorAll("[data-pc-say]")) b.setAttribute("aria-label", labelFor(b));
}
const viewFor = (lang) => ({ en: "en", es: "es", both: "bilingual" })[lang] || "en";
const siteView = () => (uiLang() === "es" ? "es" : "en");

/* ---------- read-aloud: device voice, en-US / es-US where the device has one ---------- */
const canSpeak = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
function say(text, lang) {
  if (!canSpeak || !text) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/_{2,}/g, "…"));
  const want = lang === "es" ? "es-US" : "en-US";
  const prefs = window.lpA11y?.get?.() || {};
  const named = lang === "es" ? prefs.voiceEs : prefs.voice;
  const voices = synth.getVoices();
  const v =
    voices.find((x) => named && x.name === named) ||
    voices.find((x) => x.lang.replace("_", "-") === want) ||
    voices.find((x) => x.lang.toLowerCase().startsWith(lang));
  if (v) u.voice = v;
  u.lang = v ? v.lang : want;
  if (prefs.rate) u.rate = prefs.rate;
  synth.speak(u);
}
const SPEAKER =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>';
function labelFor(b) {
  const o = S(b.dataset.pcSayLang === "es" ? "pcf.listen.es" : "pcf.listen.en");
  return `${one(o)}: ${b.dataset.pcSay}`;
}
const sayBtn = (text, lang) =>
  canSpeak
    ? `<button type="button" class="pc-say" data-pc-say="${esc(text)}" data-pc-say-lang="${lang}">${SPEAKER}<span aria-hidden="true">${lang.toUpperCase()}</span></button>`
    : "";

/* ---------- catalog: one fixed same-origin path, fetched once per page (no fragment, no query) ---------- */
let catalog = null;
function loadCatalog() {
  catalog ||= fetch(CATALOG, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then((c) => {
      if (!c || typeof c.entries !== "object") throw new Error("catalog shape");
      return c;
    })
    .catch((e) => {
      catalog = null; // a retry fetches again
      throw e;
    });
  return catalog;
}

/* ---------- messages: every reason has words, a way back, never a blank card ---------- */
function message(kind, { retry = false } = {}) {
  const hub = `<a class="btn secondary" href="/access-guide/families/">${bi(S("pcf.links.hub"))}</a>`;
  const again = retry
    ? `<button type="button" class="btn btn-primary" data-pc-retry>${bi(S("pcf.retry"))}</button>`
    : "";
  return `<div class="pc-msg pc-msg-${kind}" data-pc-state="${kind}">
  <h3>${bi(S(`pcf.err.${kind}.h`))}</h3>
  <p>${bi(S(`pcf.err.${kind}.p`), true)}</p>
  <p class="pc-actions">${again}${hub}</p>
</div>`;
}

/* ---------- the postcard ---------- */
const frameText = (entry, level) => {
  const f = entry.frames?.[LEVELS[level]];
  return Array.isArray(f) ? f[0] || "" : typeof f === "string" ? f : "";
};
function weekLabel(week) {
  return fill(S("pcf.card.week"), { w: String(Number(week.slice(2))), y: `20${week.slice(0, 2)}` });
}

function wordItem(w) {
  const cognate =
    w.cognate === true
      ? `<span class="pc-cognate" title="${esc(S("pcf.cognate.help").en)}">${bi(S("pcf.cognate"))}</span>`
      : "";
  return `<li class="pc-word">
  <span class="pc-w pc-w-en" lang="en"><span class="pc-w-text">${esc(w.en)}</span>${sayBtn(w.en, "en")}</span>
  <span class="pc-w pc-w-es" lang="es"><span class="pc-w-text">${esc(w.es)}</span>${sayBtn(w.es, "es")}</span>
  ${cognate}
</li>`;
}

// Test hooks shared with tools/lp/teachback-e2e.mjs (workstream F): data-tb + value on the reflection controls.
const TB = { reflection: "reflection", lang: "home-lang" };
const tbAttrs = (name, value) => {
  if (TB[name]) return ` data-tb="${TB[name]}" value="${esc(value)}"`;
  if (name === "done" && value === "1") return ' data-tb="completed"';
  return "";
};

function group(id, key, name, options, picked) {
  const btns = options
    .map(
      ([value, label]) =>
        `<button type="button" class="pc-pick" data-pc-pick="${name}" data-value="${esc(value)}"${tbAttrs(name, value)} aria-pressed="${String(value === picked)}">${bi(S(label))}</button>`,
    )
    .join("");
  return `<div class="pc-group pc-group-${name}" role="group" aria-labelledby="${id}">
  <h4 id="${id}">${bi(S(key))}</h4>
  <div class="pc-picks">${btns}</div>
</div>`;
}

function reflectionHtml(state) {
  const grades = [...GRADES.map((g) => [g, null]), ["none", "pcf.g.none"]];
  const gradeBtns = grades
    .map(
      ([value, label]) =>
        `<button type="button" class="pc-pick pc-pick-sm" data-pc-pick="grade" data-value="${value}" aria-pressed="${String(value === (state.grade || "none"))}">${label ? bi(S(label)) : esc(value.replace("-", "–"))}</button>`,
    )
    .join("");
  return `<section class="pc-reflect no-print" aria-labelledby="pc-reflect-h">
  <h3 id="pc-reflect-h">${bi(S("pcf.reflect.h"))}</h3>
  <p class="muted">${bi(S("pcf.reflect.p"), true)}</p>
  ${group(
    "pc-done-q",
    "pcf.done.q",
    "done",
    [
      ["1", "pcf.done.yes"],
      ["0", "pcf.done.no"],
    ],
    state.done ? "1" : "0",
  )}
  ${group("pc-r-q", "pcf.r.q", "reflection", REFLECT, state.reflection)}
  ${group("pc-l-q", "pcf.l.q", "lang", LANGS, state.lang)}
  <div class="pc-group" role="group" aria-labelledby="pc-g-q"><h4 id="pc-g-q">${bi(S("pcf.g.q"))}</h4><div class="pc-picks">${gradeBtns}</div></div>
  <p class="pc-actions"><button type="button" class="btn btn-primary pc-make" data-pc-make data-tb="make-echo">${bi(S("pcf.make"))}</button></p>
  <p class="pc-need" data-pc-need hidden>${bi(S("pcf.need"))}</p>
</section>
<section class="pc-echo" data-pc-echo aria-labelledby="pc-echo-h" hidden>
  <h3 id="pc-echo-h" tabindex="-1">${bi(S("pcf.echo.h"))}</h3>
  <p>${bi(S("pcf.echo.p"), true)}</p>
  <p class="pc-echo-code" data-pc-code data-tb="echo-code"></p>
  <div class="pc-qr" data-pc-qr data-tb="qr"></div>
  <p class="muted">${bi(S("pcf.echo.mem"), true)}</p>
  <p class="pc-actions no-print"><button type="button" class="btn secondary" data-pc-print>${bi(S("pcf.print"))}</button></p>
</section>`;
}

function postcardHtml(entry, pc, routine) {
  const words = pc.words.map((i) => entry.words[i]);
  const frame = frameText(entry, pc.level);
  const title = entry.title?.en || "";
  const href = typeof entry.href === "string" && /^\/(?!\/)/.test(entry.href) ? entry.href : "";
  const from = title
    ? ` · ${bi(S("pcf.card.from"))} ${href ? `<a href="${esc(href)}" lang="en">${esc(title)}</a>` : `<span lang="en">${esc(title)}</span>`}`
    : "";
  const q = pair(entry.question) ? entry.question : null;
  const steps = (routine?.steps || []).filter(pair);
  return `<p class="pc-meta">${bi(weekLabel(pc.week))}${from}</p>
<section class="pc-part pc-words-part" aria-labelledby="pc-words-h">
  <h3 id="pc-words-h">${bi(S("pcf.words.h"))}</h3>
  <ul class="pc-words">${words.map(wordItem).join("")}</ul>
</section>
${
  frame
    ? `<section class="pc-part" aria-labelledby="pc-frame-h">
  <h3 id="pc-frame-h">${bi(S("pcf.frame.h"))}</h3>
  <p class="pc-frame"><span lang="en">${esc(frame)}</span>${sayBtn(frame, "en")}</p>
  <p class="muted">${bi(S("pcf.frame.help"), true)}</p>
  <p class="muted fr-es" lang="es"${suggestAttr}>${esc(S("pcf.frame.esNote").es)}</p>
</section>`
    : ""
}
${
  steps.length
    ? `<section class="pc-part" aria-labelledby="pc-routine-h">
  <h3 id="pc-routine-h">${bi(pair(routine.title) ? routine.title : S("pcf.routine.h"))}</h3>
  <ol class="pc-routine">${steps.map((st) => `<li>${bi(st, true)}</li>`).join("")}</ol>
</section>`
    : ""
}
${
  q
    ? `<section class="pc-part pc-question" aria-labelledby="pc-q-h">
  <h3 id="pc-q-h">${bi(S("pcf.question.h"))}</h3>
  <p class="pc-q"><span class="fr-en" lang="en">${esc(q.en)}${sayBtn(q.en, "en")}</span><span class="fr-es" lang="es"${suggestAttr}>${esc(q.es)}${sayBtn(q.es, "es")}</span></p>
</section>`
    : ""
}
<section class="pc-part pc-praise" aria-labelledby="pc-praise-h">
  <h3 id="pc-praise-h">${bi(S("pcf.praise.h"))}</h3>
  <p>${bi(S("pcf.praise.p"), true)}</p>
  <p><strong>${bi(S("pcf.optional"), true)}</strong></p>
</section>`;
}

/* ---------- state: one postcard, its reflection and its Echo, in memory only ---------- */
let current = null; // { pc, entry, state }
let token = 0;

async function render() {
  const mine = ++token;
  current = null;
  region.hidden = false;
  body.setAttribute("aria-busy", "true");
  const done = (htmlText, view) => {
    if (mine !== token) return;
    body.innerHTML = htmlText;
    body.setAttribute("aria-busy", "false");
    if (view) setView(view);
    else setView(root.dataset.frView);
    // suggest.js adds one "Suggest a better translation" button per section to the Spanish just rendered.
    body.dispatchEvent(new CustomEvent("lp:suggest-es", { bubbles: true }));
  };
  let decoded;
  try {
    decoded = decodePostcard(location.hash);
  } catch {
    decoded = { ok: false, reason: "format" };
  }
  if (!decoded.ok) {
    root.dataset.pcFirst = "en";
    if (BAD.has(decoded.reason)) return done(message("bad"), "bilingual");
    return done(message("empty"), siteView());
  }
  const pc = decoded.postcard;
  root.dataset.pcFirst = pc.lang === "es" ? "es" : "en";
  let cat;
  try {
    cat = await loadCatalog();
  } catch {
    return done(message("load", { retry: true }), "bilingual");
  }
  if (mine !== token) return;
  const entry = cat.entries?.[pc.key];
  const ok =
    entry &&
    Array.isArray(entry.words) &&
    pc.words.every((i) => pair(entry.words[i]) && entry.words[i].en && entry.words[i].es);
  if (!ok) return done(message("missing"), "bilingual");
  const grade = GRADES.includes(entry.band) ? entry.band : null;
  current = { pc, entry, state: { done: true, reflection: null, lang: null, grade } };
  const routine = readJson("pc-data")?.routine;
  done(postcardHtml(entry, pc, routine) + reflectionHtml(current.state), viewFor(pc.lang));
}

function pick(btn) {
  if (!current) return;
  const { state } = current;
  const name = btn.dataset.pcPick;
  const value = btn.dataset.value;
  if (name === "done") state.done = value === "1";
  else if (name === "reflection") state.reflection = value;
  else if (name === "lang") state.lang = value;
  else if (name === "grade") state.grade = value === "none" ? null : value;
  for (const b of body.querySelectorAll(`[data-pc-pick="${name}"]`))
    b.setAttribute("aria-pressed", String(b === btn));
  // A changed answer makes the shown Echo stale: hide it until the family makes a new one.
  const echo = body.querySelector("[data-pc-echo]");
  if (echo && !echo.hidden) {
    echo.hidden = true;
    body.querySelector("[data-pc-code]").textContent = "";
    body.querySelector("[data-pc-qr]").textContent = "";
  }
  if (state.reflection && state.lang) body.querySelector("[data-pc-need]").hidden = true;
}

let qrModule = null;
const loadQr = () => {
  qrModule ||= import("/shared/qr/qr-code.mjs").catch(() => {
    qrModule = null;
    return null;
  });
  return qrModule;
};

async function makeEcho() {
  if (!current) return;
  const { pc, state } = current;
  const need = body.querySelector("[data-pc-need]");
  if (!state.reflection || !state.lang) {
    need.hidden = false;
    live.textContent = one(S("pcf.need"));
    return;
  }
  let code;
  try {
    code = encodeEcho({
      key: pc.key,
      week: pc.week,
      completed: state.done,
      lang: state.lang,
      reflection: state.reflection,
      grade: state.grade,
    });
  } catch {
    need.hidden = false;
    return;
  }
  const echo = body.querySelector("[data-pc-echo]");
  const groups = code
    .split("-")
    .map((g) => `<span class="pc-code-group">${esc(g)}</span>`)
    .join('<span class="pc-code-dash">-</span>');
  const spelled = code.replace(/-/g, " ").split("").join(" ").replace(/\s{3}/g, ", ");
  body.querySelector("[data-pc-code]").innerHTML =
    `<span class="visually-hidden">${esc(one(S("pcf.echo.code")))}: </span><span class="pc-code" aria-hidden="true" data-pc-code-text>${groups}</span><span class="visually-hidden">${esc(spelled)}</span>`;
  const qrBox = body.querySelector("[data-pc-qr]");
  qrBox.textContent = "";
  echo.hidden = false;
  live.textContent = `${one(S("pcf.echo.ready"))} ${spelled}`;
  echo.querySelector("#pc-echo-h")?.focus({ preventScroll: true });
  echo.scrollIntoView({ block: "start" });
  const qr = await loadQr();
  if (qr && current && body.contains(qrBox)) {
    try {
      qrBox.innerHTML = qr.qrSvg(echoUrl(location.origin, code), {
        px: 176,
        label: one(S("pcf.echo.qr")),
      });
    } catch {
      qrBox.textContent = "";
    }
  }
}

/* ---------- wiring ---------- */
if (root && region && body && live) {
  root.addEventListener("click", (e) => {
    const mode = e.target.closest("[data-pc-mode]");
    if (mode) return setView(mode.dataset.pcMode);
    const sayB = e.target.closest("[data-pc-say]");
    if (sayB) return say(sayB.dataset.pcSay, sayB.dataset.pcSayLang);
    const p = e.target.closest("[data-pc-pick]");
    if (p) return pick(p);
    if (e.target.closest("[data-pc-make]")) return makeEcho();
    if (e.target.closest("[data-pc-print]")) {
      const echo = body.querySelector("[data-pc-echo]");
      if (echo && !echo.hidden) printOnly(echo);
      return;
    }
    if (e.target.closest("[data-pc-retry]")) render();
  });
  document.addEventListener("lp:lang", (e) =>
    setView(
      e.detail?.lang === "es" ? "es" : root.dataset.frView === "bilingual" ? "bilingual" : "en",
    ),
  );
  window.addEventListener("hashchange", () => {
    if (canSpeak) window.speechSynthesis.cancel();
    render();
  });
  render().catch(() => {
    body.innerHTML = message("load", { retry: true });
    body.setAttribute("aria-busy", "false");
  });
}
