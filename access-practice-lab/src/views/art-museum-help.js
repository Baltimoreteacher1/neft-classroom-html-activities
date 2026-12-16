// The language-help panel of every art activity: the level picker, words to tap, sentence frames and an example.
// Content and level rules: src/art-museum/language-help.js. Tapping a word or frame puts it in the answer box; when the
// activity has no box, the button reads it aloud.
import { languageHelp } from "../art-museum/language-help.js";
import { html, raw } from "../util.js";

// Same names as the site's "My level" (shared/activity-tools/level.js), most help first.
const LEVELS = [
  { tier: 3, en: "Starter", es: "Inicial", whatEn: "Pictures, sound and Spanish", whatEs: "Imágenes, sonido y español" },
  { tier: 2, en: "Core", es: "Intermedio", whatEn: "Words and sentence starters", whatEs: "Palabras e inicios de oración" },
  { tier: 1, en: "Stretch", es: "Avanzado", whatEn: "Try it on your own first", whatEs: "Primero inténtalo sin ayuda" },
];
// What the student opened or closed stays that way when the page redraws.
const opened = new Map();

const hear = (I, text) =>
  html`<button type="button" class="ahelp-hear" data-say="${text}" aria-label="${I.S(`Hear: ${text}`, `Escuchar: ${text}`)}"><span aria-hidden="true">🔊</span></button>`;

const wordHTML = (I, word, tier) =>
  html`<li>
    <button type="button" class="ahelp-word" data-lh-insert="${word.en}">
      ${tier === 3 && word.pic ? html`<span aria-hidden="true">${word.pic}</span> ` : ""}<span lang="en">${word.en}</span>${tier === 3 && word.es ? html` <small lang="es">${word.es}</small>` : ""}
    </button>${tier === 3 ? hear(I, word.en) : ""}
  </li>`;

export function levelRowHTML(I, tier) {
  return html`<fieldset class="ahelp-levels">
    <legend>${I.T("My level", "Mi nivel")}</legend>
    <div class="ahelp-level-row">
      ${LEVELS.map(
        (l) => html`<label class="ahelp-level${l.tier === tier ? " is-on" : ""}"><input type="radio" name="ahelp-tier" value="${l.tier}" data-am-tier ${l.tier === tier ? raw("checked") : ""} /><span><strong>${I.T(l.en, l.es)}</strong> <small>${I.T(l.whatEn, l.whatEs)}</small></span></label>`,
      )}
    </div>
  </fieldset>`;
}

/** The whole panel. `kit` is a key of KITS; `opts` may carry the artwork's own words or example. */
export function languageHelpHTML(I, band, tier, kit, opts) {
  const help = languageHelp(kit, band, tier, opts);
  const key = `${kit}:${tier}`;
  const open = opened.get(key) ?? help.open;
  return html`<section class="ahelp no-print" data-lh="${kit}" data-lh-tier="${tier}" aria-label="${I.S("Language help", "Ayuda con el lenguaje")}">
    ${levelRowHTML(I, tier)}
    <details class="ahelp-more" data-am-help data-lh-key="${key}" ${open ? raw("open") : ""}>
      <summary>${tier === 1 ? I.T("Show words I can use", "Mostrar palabras que puedo usar") : I.T("Words and sentences to help me", "Palabras y oraciones para ayudarme")}</summary>
      ${
        help.frames.length
          ? html`<div class="ahelp-group"><h3>${I.T("Start a sentence", "Empieza una oración")}</h3>
              <ul class="ahelp-frames">${help.frames.map(
                (f) => html`<li><button type="button" class="ahelp-frame" data-lh-insert="${f.en}"><span lang="en">${f.en}</span>${tier === 3 ? html` <small lang="es">${f.es}</small>` : ""}</button>${tier === 3 ? hear(I, f.en.replaceAll("___", "blank")) : ""}</li>`,
              )}</ul></div>`
          : ""
      }
      ${help.groups.map((g) => html`<div class="ahelp-group"><h3>${I.T(g.title.en, g.title.es)}</h3><ul class="ahelp-words">${g.words.map((x) => wordHTML(I, x, tier))}</ul></div>`)}
      ${
        help.example
          ? html`<div class="ahelp-group ahelp-example"><h3>${I.T("An example about different art", "Un ejemplo sobre otra obra")}</h3>
              <p><span lang="en">${help.example.en}</span> ${hear(I, help.example.en)}<br /><small lang="es">${help.example.es}</small></p></div>`
          : ""
      }
    </details>
  </section>`;
}

/** The first blank becomes `word`. A word that brings its own article replaces the one in the frame ("I see a the moon"). */
export function fillBlank(sentence, word) {
  const gap = sentence.indexOf("___");
  if (gap < 0) return sentence;
  const before = sentence.slice(0, gap);
  const own = /^(a|an|the) /i.test(word);
  return (own ? before.replace(/\b(a|an|the) $/i, "") : before) + word + sentence.slice(gap + 3);
}

/** Put `text` in the answer box. A word fills the first blank (___); a frame goes after what is written. */
function insert(box, text) {
  const isFrame = text.includes("___");
  const gap = isFrame ? -1 : box.value.indexOf("___");
  if (gap >= 0) box.value = fillBlank(box.value, text);
  else box.value = `${box.value.trimEnd()}${box.value.trim() ? " " : ""}${text}`;
  if (box.maxLength > 0) box.value = box.value.slice(0, box.maxLength);
  box.dispatchEvent(new Event("input", { bubbles: true }));
  box.focus();
  const next = box.value.indexOf("___");
  if (next >= 0) box.setSelectionRange(next, next + 3);
  else box.setSelectionRange(box.value.length, box.value.length);
}

/** Wire the panel once per page. `speak(text)` reads a word when there is nowhere to write it. */
export function mountLanguageHelp(host, speak) {
  host.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-lh-insert]");
    if (!btn) return;
    const box = [...host.querySelectorAll("textarea, input.mta-input")].find((b) => b.offsetParent && !b.disabled && !b.readOnly);
    if (box) insert(box, btn.dataset.lhInsert);
    else speak(btn.dataset.lhInsert.replaceAll("___", "blank"));
  });
  host.addEventListener(
    "toggle",
    (event) => {
      const key = event.target.dataset?.lhKey;
      if (key) opened.set(key, event.target.open);
    },
    true,
  );
}
