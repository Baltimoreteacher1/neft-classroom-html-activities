// "Make a postcard for home": the Teach-Back Postcard builder on practice set and unit pages.
// The page carries its own catalog entry in #tb-source (tools/lp/site/postcards.mjs), so nothing is fetched. The postcard
// is a URL fragment made by the shared codec; it never reaches a server, and nothing is stored on this device.
import { copyText, printOnly, readJson, tr } from "../lib.js";
import { qrSvg } from "../../../shared/qr/qr-code.mjs";
import { encodePostcard, isoWeek, LEVELS, postcardUrl } from "./codec.js";

const root = document.querySelector("[data-tb-builder]");
const source = readJson("tb-source");
const strings = readJson("lp-i18n") || {};

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
/** Languages shown on the card: always English and Spanish, the family's chosen language first. */
const cardLangs = (lang) => (lang === "es" ? ["es", "en"] : ["en", "es"]);
/** One {en, es} text, as one line per language on the card. */
const pair = (obj, langs, tag = "p", cls = "") =>
  langs
    .filter((l) => obj?.[l])
    .map(
      (l) => `<${tag} lang="${l}" class="tb-${l}${cls ? ` ${cls}` : ""}">${esc(obj[l])}</${tag}>`,
    )
    .join("");
const label = (key, langs) => pair(strings[key], langs, "span", "tb-label-part");

function state() {
  const words = [...root.querySelectorAll('input[name="tb-word"]:checked')].map((i) =>
    Number(i.value),
  );
  const level = Number(
    root.querySelector('input[name="tb-level"]:checked')?.value || source.defaultLevel,
  );
  const lang = root.querySelector('input[name="tb-lang"]:checked')?.value || "both";
  return { words, level, lang };
}

/** The postcard link for the current choices, or null until exactly 3 words are picked. */
function postcard({ words, level, lang }) {
  if (words.length !== 3) return null;
  const fragment = encodePostcard({ key: source.key, words, level, week: isoWeek(), lang });
  return { fragment, url: postcardUrl(source.origin, fragment) };
}

function cardHtml(s, pc) {
  const { entry, routine } = source;
  const langs = cardLangs(s.lang);
  const words = s.words
    .map((i) => entry.words[i])
    .map((w) => {
      const parts = langs.map((l) => `<span lang="${l}" class="tb-w-${l}">${esc(w[l])}</span>`);
      const cog =
        w.cognate === true ? ` <span class="tb-cog">${label("pcb.cognate", langs)}</span>` : "";
      return `<li>${parts.join('<span class="tb-sep" aria-hidden="true"> · </span>')}${cog}</li>`;
    })
    .join("");
  const steps = routine.steps.map((st) => `<li>${pair(st, langs, "span")}</li>`).join("");
  const short = pc.url.replace(/^https?:\/\//, "");
  return `<div class="tb-card-head"><p class="tb-card-title">${label("pc.title", langs)}</p>
<p class="tb-card-meta"><span lang="en">${esc(entry.title.en)}</span> · ${langs.map((l) => `<span lang="${l}">${esc(entry.topic[l])}</span>`).join(" / ")}</p></div>
<div class="tb-card-body"><div class="tb-col">
<h4 class="tb-card-h">${label("pcb.cardWords", langs)}</h4><ul class="tb-words">${words}</ul>
<h4 class="tb-card-h">${label("pcb.cardSentence", langs)}</h4><p class="tb-frame" lang="en">${esc(entry.frames[LEVELS[s.level]])}</p>
<h4 class="tb-card-h">${label("pcb.cardQuestion", langs)}</h4>${pair(entry.question, langs, "p", "tb-question")}
${pair(routine.praise, langs, "p", "tb-praise")}${pair(routine.optional, langs, "p", "tb-optional")}
</div><div class="tb-col">
<h4 class="tb-card-h">${pair(routine.title, langs, "span", "tb-label-part")}</h4><ol class="tb-steps">${steps}</ol>
${pair(routine.languageNote, langs, "p", "tb-note")}
<div class="tb-card-foot"><div class="tb-qr" data-tb="qr">${qrSvg(pc.url, { px: 132, label: tr("pcb.qrLabel", "QR code for the postcard link") })}</div>
<div><p class="tb-scan">${label("pcb.cardScan", langs)}</p><p class="tb-link"><a data-tb="share-link" href="${esc(pc.url)}">${esc(short)}</a></p></div></div>
</div></div>`;
}

/** Plain text for a phone message: one line in the family's language (or the bilingual line), then the link. */
function smsText(s, pc) {
  const picked = s.words.map((i) => source.entry.words[i]);
  const words =
    s.lang === "both"
      ? picked.map((w) => `${w.en}/${w.es}`).join(", ")
      : picked.map((w) => w[s.lang]).join(", ");
  return `${source.sms[s.lang].replace("{words}", words)}\n${pc.url}`;
}

const els = {
  open: root?.querySelector("[data-tb-open]"),
  panel: root?.querySelector("[data-tb-panel]"),
  card: root?.querySelector("[data-tb-card]"),
  pick: root?.querySelector("[data-tb-pick]"),
  status: root?.querySelector("[data-tb-status]"),
  sms: root?.querySelector("[data-tb-sms]"),
  actions: root
    ? [...root.querySelectorAll("[data-tb-share],[data-tb-print],[data-tb-copy-sms]")]
    : [],
};
let current = null;
const say = (msg) => {
  els.status.textContent = msg;
};

function render() {
  const s = state();
  current = postcard(s);
  els.pick.textContent =
    s.words.length === 3
      ? ""
      : tr("pcb.pickThree", "Pick exactly 3 words.").replace("{n}", s.words.length);
  for (const b of els.actions) b.disabled = !current;
  if (!current) {
    els.card.innerHTML = "";
    els.sms.value = "";
    return;
  }
  els.card.innerHTML = cardHtml(s, current);
  els.sms.value = smsText(s, current);
}

async function share() {
  if (!current) return;
  const title = strings["pc.title"]?.en || "A postcard from school";
  if (navigator.share) {
    try {
      await navigator.share({ title, text: els.sms.value.split("\n")[0], url: current.url });
      say(tr("pcb.shared", "Shared."));
      return;
    } catch (e) {
      if (e?.name === "AbortError") return; // the teacher closed the share sheet
    }
  }
  say(
    (await copyText(current.url))
      ? tr("pcb.linkCopied", "Link copied.")
      : tr("pcb.copyFail", "Could not copy."),
  );
}

/** The printable half-sheet: a copy of the card in its own body-level node, printed alone (lib.js printOnly). */
function print() {
  if (!current) return;
  let sheet = document.querySelector(".tb-print-sheet");
  if (!sheet) {
    sheet = document.createElement("div");
    sheet.className = "tb-print-sheet";
    sheet.hidden = true;
    document.body.append(sheet);
  }
  sheet.innerHTML = `<div class="tb-card tb-card--print">${els.card.innerHTML}</div>`;
  printOnly(sheet);
}

if (root && source?.entry) {
  els.open.hidden = false;
  // Opening is one-way: pressing the button again re-makes the card instead of hiding the panel.
  els.open.addEventListener("click", () => {
    els.panel.hidden = false;
    els.open.setAttribute("aria-expanded", "true");
    render();
  });
  els.panel.addEventListener("change", (e) => {
    if (e.target.matches("input")) render();
  });
  root.querySelector("[data-tb-share]").addEventListener("click", share);
  root.querySelector("[data-tb-print]").addEventListener("click", print);
  root.querySelector("[data-tb-copy-sms]").addEventListener("click", async () => {
    say(
      (await copyText(els.sms.value))
        ? tr("pcb.smsCopied", "Text copied.")
        : tr("pcb.copyFail", "Could not copy."),
    );
  });
  document.addEventListener("lp:lang", () => {
    if (!els.panel.hidden) render();
  });
}
