// karaoke-listen: the words of a recording, closed until the learner asks for them, lighting up as they are heard.
//
// Where the timing comes from, best first:
//   1. a timing entry for a real recording: `timings` in content/interactions.json holds, by activity id,
//      { "audio": "audio/x.mp3", "words": [[0, "Every"], [0.31, "ecosystem"]] } (second the word starts, word);
//   2. the speaking voice, which reports each word as it starts;
//   3. sentence by sentence, when the device voice reports no words.
import { html, icon, raw } from "../../util.js";

const SENTENCE = /[^.!?]+(?:[.!?]+["”’)]*|$)\s*/g;

/** [{ text, at }]: the sentences of a script and where each starts in the whole text. */
export function sentencesOf(text) {
  return [...String(text || "").matchAll(SENTENCE)].map((m) => ({ text: m[0].trim(), at: m.index + (m[0].length - m[0].trimStart().length) })).filter((s) => s.text);
}

/** [{ word, at, sentence }] for every word, by character position in the whole text. */
export function wordsOf(text) {
  const sentences = sentencesOf(text);
  return [...String(text || "").matchAll(/\S+/g)].map((m) => ({ word: m[0], at: m.index, sentence: Math.max(0, sentences.findLastIndex((s) => s.at <= m.index)) }));
}

/** The index of the word being said at character `char`, or at `seconds` of a timing file. */
export const wordAtChar = (words, char) => words.findLastIndex((w) => w.at <= char);
export const wordAtTime = (timing, seconds) => (timing?.words || []).findLastIndex(([start]) => start <= seconds);

const textOf = (script) => (Array.isArray(script) ? script.map((s) => s?.text || s).join(" ") : String(script || ""));

/** Closed by default. Opening it is a support: the page's own toggle handler records that. */
export function karaokeHTML(I, a, { open = false } = {}) {
  const words = wordsOf(textOf(a.script));
  let sentence = -1;
  const parts = [];
  words.forEach((w, i) => {
    if (w.sentence !== sentence) {
      if (sentence >= 0) parts.push(raw("</span> "));
      parts.push(raw(`<span class="eg-k-s" data-eg-ks="${w.sentence}">`));
      sentence = w.sentence;
    } else parts.push(" ");
    parts.push(html`<span data-eg-kw="${i}">${w.word}</span>`);
  });
  return html`<details class="transcript eg-karaoke" data-eg-karaoke ${open ? raw("open") : ""}>
    <summary>${icon("list")} ${I.T("Show the words while I listen", "Mostrar las palabras mientras escucho")}</summary>
    <p class="transcript-body" lang="en">${parts}${sentence >= 0 ? raw("</span>") : ""}</p></details>`;
}

/**
 * What the page's player should speak and report. With a recorded voice the whole script stays one clip; a device
 * voice reads sentence by sentence, so the sentence is right even when the voice reports no words.
 */
export function karaokeHooks(root, script, { recorded = false, timing = null } = {}) {
  const text = textOf(script);
  const words = wordsOf(text);
  const pieces = recorded ? [{ text, at: 0 }] : sentencesOf(text);
  const show = (index, sentence) => {
    for (const el of root.querySelectorAll("[data-eg-karaoke] .is-now")) el.classList.remove("is-now");
    root.querySelector(`[data-eg-ks="${sentence}"]`)?.classList.add("is-now");
    if (index >= 0) root.querySelector(`[data-eg-kw="${index}"]`)?.classList.add("is-now");
  };
  const word = (i) => i >= 0 && words[i] && show(i, words[i].sentence);
  return {
    segments: pieces.map((p) => p.text),
    onSegment: (i) => !recorded && show(-1, i),
    onBoundary: ({ index, charIndex, name }) => (!name || name === "word") && word(wordAtChar(words, pieces[index].at + charIndex)),
    onTime: (seconds) => word(wordAtTime(timing, seconds)),
    onEnd: () => show(-1, -1),
  };
}
