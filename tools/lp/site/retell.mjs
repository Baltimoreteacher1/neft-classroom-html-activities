// Tell it back: one short retell step after the questions of every reading and listening set.
// It is generated from the set itself, so nothing is separately authored and nothing can disagree with the set:
//   - the prompts follow the set's Key Language Use (Narrate, Inform, Explain, Argue),
//   - the word chips are the set's own glossary words, with their pictures,
//   - the sentence frames are interface strings (English and Spanish), never answers.
// It shows no score and quotes no passage or script line, so it cannot hand over an answer. The written retell stays
// on the device. Pure here; the games run in lp/assets/retell.js.
import { termSlug } from "../../../bcpss-teachers/bcpss-term-match.js";
import { icon } from "./icons.mjs";
import { hashFile, html, raw } from "./util.mjs";
import { setGlossary } from "./words.mjs";

export const retellCss = () =>
  `/lp/assets/retell.css?v=${hashFile(new URL("../../../lp/assets/retell.css", import.meta.url))}`;

/** At most 8 chips: enough to choose from, few enough to read at a glance. */
const MAX_WORDS = 8;
const KLU = { Narrate: "narrate", Inform: "inform", Explain: "explain", Argue: "argue" };
const DETAIL = {
  narrate: ["retell.p2.narrate", "What happened first, and what happened next?"],
  inform: ["retell.p2.inform", "What is one important detail?"],
  explain: ["retell.p2.explain", "Why did it happen?"],
  argue: ["retell.p2.argue", "What is the idea, and what supports it?"],
};
const DETAIL_FRAME = {
  narrate: ["retell.frame.narrate", "First, ___. Then, ___."],
  inform: ["retell.frame.inform", "One important detail is ___."],
  explain: ["retell.frame.explain", "This happens because ___."],
  argue: ["retell.frame.argue", "The best proof is ___."],
};
const lu = (klu) => KLU[klu] || "inform";

/** The set's own words with a picture, in glossary order, each once. A word with no picture is left out (the
 *  build fails on one in Word Lab; here the chip is optional, so it is skipped rather than breaking the page). */
export function retellWords(set, pictures) {
  const seen = new Set();
  const out = [];
  for (const g of setGlossary(set)) {
    const key = String(g.term || "").toLowerCase();
    if (!key || seen.has(key)) continue;
    const pic = pictures[termSlug(g.term)];
    if (!pic?.emoji) continue;
    seen.add(key);
    out.push({ term: g.term, emoji: pic.emoji });
    if (out.length === MAX_WORDS) break;
  }
  return out;
}

/** What lp/assets/retell.js needs: the set id and its own terms (for the "words used" count). */
export function retellData(set, pictures) {
  return { id: set.id, words: retellWords(set, pictures).map((w) => w.term) };
}

const frame = (key, i18nKey, text) =>
  html`<p class="retell-frame" data-frame="${key}" data-i18n="${i18nKey}">${text}</p>`;

/** The on-screen step. Complete without JavaScript: prompts, frames, words and a labelled text area all read and
 *  print; the script only adds chips, the timer, read-back, fading frames and the local save. */
export function retellPanel(set, data) {
  const words = retellWords(set, data.pictures);
  const kl = lu(set.klu);
  const id = `retell-${set.id}`;
  return html`<section class="at-section retell no-print" id="tell-it-back" data-retell="${set.id}" aria-labelledby="${id}-h">
<div class="retell-head">
  <p class="atlas-eyebrow" data-i18n="retell.eyebrow">After the questions</p>
  <h2 class="atlas-display-md" id="${id}-h" data-i18n="retell.title">Tell it back</h2>
  <p class="at-lede" data-i18n="retell.lede">Say the big idea in your own words. Use words from this set. There is no score, and nothing you write leaves this device.</p>
</div>
<div class="retell-card">
  <div class="retell-support" data-support-box hidden>
    <p class="label" id="${id}-support" data-i18n="retell.support">Sentence frames</p>
    <div class="seg retell-seg" role="group" aria-labelledby="${id}-support">
      <button type="button" data-support="full" aria-pressed="true" data-i18n="retell.supportFull">Full frames</button>
      <button type="button" data-support="light" aria-pressed="false" data-i18n="retell.supportLight">Light frames</button>
      <button type="button" data-support="none" aria-pressed="false" data-i18n="retell.supportNone">On my own</button>
    </div>
  </div>
  <ol class="retell-prompts">
    <li><span class="retell-n" aria-hidden="true">1</span><div><h3 data-i18n="retell.p1">What is it mostly about?</h3>${frame("topic", "retell.frame.topic", "This is about ___.")}</div></li>
    <li><span class="retell-n" aria-hidden="true">2</span><div><h3 data-i18n="${DETAIL[kl][0]}">${DETAIL[kl][1]}</h3>${frame("detail", DETAIL_FRAME[kl][0], DETAIL_FRAME[kl][1])}</div></li>
    <li><span class="retell-n" aria-hidden="true">3</span><div><h3 data-i18n="retell.p3">Which word from this set will you use?</h3><p class="muted" data-i18n="retell.p3text">Tap a word to hear it. Then use it in your retell.</p>${frame("word", "retell.frame.word", "I used the word ___.")}</div></li>
  </ol>
${
  words.length
    ? html`<div class="retell-words" hidden>
  <p class="label" id="${id}-words" data-i18n="retell.words">Words from this set</p>
  <ul class="retell-chips" aria-labelledby="${id}-words">${words.map(
    (w) =>
      html`<li><button type="button" class="retell-chip" data-word="${w.term}" lang="en"><span class="retell-emoji" aria-hidden="true">${w.emoji}</span><span>${w.term}</span>${raw(icon("speaker", { cls: "retell-speaker" }))}<span class="visually-hidden" data-i18n="speak.hearIt"> (hear it)</span></button></li>`,
  )}</ul>
</div>`
    : ""
}
  <div class="field">
    <label for="${id}-text" data-i18n="retell.write">My retell</label>
    <textarea id="${id}-text" data-retell-text rows="6" spellcheck="true" placeholder="Start with one sentence. You can add more." data-i18n-placeholder="retell.placeholder"></textarea>
    <p class="retell-count" data-count aria-live="off"></p>
  </div>
  <div class="btn-row retell-actions">
    <button type="button" class="btn secondary" data-talk hidden><span data-talk-label data-i18n="retell.talk">Say it out loud: 30 seconds</span><span class="retell-left" data-talk-left aria-hidden="true"></span></button>
    <button type="button" class="btn ghost" data-hear hidden disabled>${raw(icon("speaker"))}<span data-i18n="retell.hear">Hear my retell</span></button>
  </div>
  <fieldset class="retell-checks"><legend data-i18n="retell.check">Check yourself</legend>
    <label class="check"><input type="checkbox" data-rc="0"><span data-i18n="retell.check1">I said what it is about.</span></label>
    <label class="check"><input type="checkbox" data-rc="1"><span data-i18n="retell.check2">I gave one detail from the text.</span></label>
    <label class="check"><input type="checkbox" data-rc="2"><span data-i18n="retell.check3">I used a word from this set.</span></label>
  </fieldset>
  <div class="btn-row"><button type="button" class="btn" data-finish data-i18n="retell.finish" hidden>I told it back</button></div>
  <noscript><p class="retell-noscript">The word buttons and the save need JavaScript. ${words.length ? html`The words are: <strong>${words.map((w) => w.term).join(", ")}</strong>. ` : ""}Print this page for the paper version.</p></noscript>
  <p class="retell-status" data-status role="status" aria-live="polite"></p>
  <p class="retell-privacy muted" data-i18n="retell.privacy">Nothing you write here leaves this device.</p>
  <p class="retell-teacher teacher-only" data-i18n="retell.teacher">For teachers: a retell is open-ended. Listen for the topic, one detail, and one word from the set. There is no answer key. Print this page for the paper version.</p>
</div>
</section>`;
}

/** The same step on paper: prompts, the word box, and ruled lines. No script needed. */
export function retellSheet(set, data) {
  const words = retellWords(set, data.pictures);
  const kl = lu(set.klu);
  return html`<section class="print-only retell-print" aria-label="Tell it back">
<h2>Tell it back</h2>
<p>Say the big idea in your own words. Use at least one word from the word box.</p>
<ol>
<li>What is it mostly about?</li>
<li>${DETAIL[kl][1]}</li>
<li>Which word from this set will you use?</li>
</ol>
${words.length ? html`<p class="retell-print-bank"><strong>Word box:</strong> ${words.map((w) => w.term).join(" · ")}</p>` : ""}
<p class="write-lines"></p>
<p class="write-lines"></p>
<p class="write-lines"></p>
<p class="write-lines"></p>
<p class="write-lines"></p>
</section>`;
}
