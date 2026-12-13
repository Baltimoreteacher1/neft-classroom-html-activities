// Multilingual Family Corner & 2-Minute Talk Table — merged into the existing Families view.
// Data from the AI Studio export (lang/language-studio-data.js). Five languages, automatic RTL for
// Arabic, a spoken-countdown timer, and a home-language story builder. Saves on this device only.
import {
  FAMILY_LANGUAGES,
  FAMILY_MINI_ROUTINES,
  FAMILY_UI,
  TALK_PROMPTS,
  TALK_SETTINGS,
} from "../lang/language-studio-data.js";
import { BASE, announce, html, icon, storage } from "../util.js";

const KEY = "accessPracticeLab:v1:language-studio:family";
const TIMER_SECONDS = 120;
let S = { lang: "en", setting: "dinner", card: 0, story: {} };
let shown = false;
let remaining = TIMER_SECONDS;
let running = false;
let tick = null;

function load() {
  try {
    const saved = JSON.parse(storage.get(KEY) || "null");
    if (saved && typeof saved === "object") S = { ...S, ...saved, story: saved.story || {} };
  } catch { /* defaults */ }
}
function save() { try { storage.set(KEY, JSON.stringify(S)); } catch { /* volatile */ } }

const ui = () => FAMILY_UI[S.lang] || FAMILY_UI.en;
const dir = () => FAMILY_LANGUAGES.find((l) => l.code === S.lang)?.dir || "ltr";
const settingLabel = (s) => TALK_SETTINGS.find((x) => x.id === s)?.labels?.[S.lang] || s;
const cardsFor = (s) => TALK_PROMPTS.filter((c) => c.setting === s);
const card = () => {
  const list = cardsFor(S.setting);
  return list.length ? list[S.card % list.length] : TALK_PROMPTS[0];
};
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function stopTimer() {
  if (tick) { clearInterval(tick); tick = null; }
  running = false;
}
function startTimer() {
  stopTimer();
  running = true;
  tick = setInterval(() => {
    remaining = Math.max(0, remaining - 1);
    paintTimer();
    if (remaining === 0) {
      stopTimer();
      announce(ui().timerDone || "Time.");
      const btn = document.querySelector("[data-lsxf-timer-start]");
      if (btn) btn.textContent = ui().startTimer || "Start";
    }
  }, 1000);
  paintTimer();
}
function paintTimer() {
  const el = document.querySelector("[data-lsxf-timer]");
  if (el) el.textContent = mmss(remaining);
}

export function familyCornerHTML() {
  if (!shown) { load(); shown = true; }
  const T = ui();
  const c = card();
  const st = S.story || {};
  return html`
    <section class="lsx-family" id="family-corner" dir="${dir()}" lang="${S.lang}">
      <header class="lsx-family-head">
        <p class="lsx-eyebrow">${icon("families")} Family Corner</p>
        <h2>${T.headline}</h2>
        <p class="lsx-lead">${T.subhead}</p>
        <div class="lsx-langs no-print" role="group" aria-label="Language">
          ${FAMILY_LANGUAGES.map((l) => html`<button type="button" class="lsx-chip${S.lang === l.code ? " is-on" : ""}" data-lsxf-lang="${l.code}" lang="${l.code}" aria-pressed="${S.lang === l.code ? "true" : "false"}">${l.nativeName}</button>`)}
        </div>
      </header>

      <div class="lsx-promise"><h3>${T.assetPromiseTitle}</h3><p>${T.assetPromiseBody}</p></div>
      <img class="lsx-family-art" src="${BASE}/pictures/language-studio/family_talk_table_1797162207058.jpg" width="1200" height="896" loading="lazy" alt="" />

      <article class="lsx-talk">
        <header class="lsx-talk-head">
          <div><h3>${T.talkTableTitle}</h3><p>${T.talkTableSubtitle}</p></div>
          <div class="lsx-timer no-print" role="timer" aria-live="off">
            <span class="lsx-timer-val" data-lsxf-timer>${mmss(remaining)}</span>
            <div class="lsx-timer-btns">
              <button type="button" class="btn small" data-lsxf-timer-start>${running ? T.pauseTimer : T.startTimer}</button>
              <button type="button" class="btn small" data-lsxf-timer-reset>${T.resetTimer}</button>
            </div>
          </div>
        </header>
        <div class="lsx-setting no-print" role="group" aria-label="${T.settingLabel}">
          ${TALK_SETTINGS.map((s) => html`<button type="button" class="lsx-chip${S.setting === s.id ? " is-on" : ""}" data-lsxf-setting="${s.id}" aria-pressed="${S.setting === s.id ? "true" : "false"}">${s.labels?.[S.lang] || s.labels?.en}</button>`)}
        </div>
        <div class="lsx-card">
          <p class="lsx-card-setting">${icon("conversation")} ${settingLabel(S.setting)}</p>
          <p class="lsx-card-prompt">${c.prompt?.[S.lang] || c.prompt?.en}</p>
          <p class="lsx-frame-label">${T.followUpLabel}</p>
          <ul class="lsx-follow">${(c.followUps?.[S.lang] || c.followUps?.en || []).map((f) => html`<li>${f}</li>`)}</ul>
          <p class="lsx-tip">${icon("bulb")} <strong>${T.homeTipLabel}:</strong> ${c.tip?.[S.lang] || c.tip?.en}</p>
          <div class="row-actions no-print"><button type="button" class="btn btn-primary" data-lsxf-spin>${icon("sparkle")} ${T.spinButton}</button></div>
        </div>
      </article>

      ${S.story.saved ? html`<p class="lsx-fb is-right">${icon("check")} ${T.copiedMsg}</p>` : ""}

      <article class="lsx-story">
        <h3>${T.storyTitle}</h3>
        <p>${T.storySubtitle}</p>
        <div class="lsx-story-grid">
          <label class="lsx-field">${T.childNameLabel}<input type="text" data-lsxf-story="childName" value="${st.childName || ""}" autocomplete="off" /></label>
          <label class="lsx-field">${T.homeLangLabel}<input type="text" data-lsxf-story="homeLang" value="${st.homeLang || ""}" autocomplete="off" /></label>
          <label class="lsx-field">${T.settingLabel}<input type="text" data-lsxf-story="setting" value="${st.setting || ""}" autocomplete="off" /></label>
          <label class="lsx-field lsx-span">${T.newWordsLabel}<input type="text" data-lsxf-story="newWords" value="${st.newWords || ""}" autocomplete="off" /></label>
          <label class="lsx-field lsx-span">${T.storyNoteLabel}<textarea rows="3" data-lsxf-story="note">${st.note || ""}</textarea></label>
        </div>
        <div class="row-actions no-print">
          <button type="button" class="btn btn-primary" data-lsxf-story-save>${icon("save")} ${T.saveStoryBtn}</button>
          <button type="button" class="btn" data-lsxf-story-copy>${icon("copy")} ${T.copyStoryBtn}</button>
          <button type="button" class="btn" data-print>${icon("print")} Print</button>
        </div>
      </article>

      <section class="lsx-routines">
        <h3>${T.routinesHeading}</h3>
        <ul class="lsx-routine-list">${FAMILY_MINI_ROUTINES.map((r) => html`<li><span class="lsx-routine-time">${icon("clock")} ${r.duration}</span><strong>${r.title}</strong><p>${r.description}</p></li>`)}</ul>
      </section>
    </section>`;
}

function readStory() {
  const out = {};
  for (const el of document.querySelectorAll("[data-lsxf-story]"))
    out[el.dataset.lsxfStory] = el.value;
  return out;
}
function storyText() {
  const s = S.story || {};
  const T = ui();
  return [
    T.storyTitle,
    `${T.childNameLabel}: ${s.childName || ""}`,
    `${T.homeLangLabel}: ${s.homeLang || ""}`,
    `${T.settingLabel}: ${s.setting || ""}`,
    `${T.newWordsLabel}: ${s.newWords || ""}`,
    `${T.storyNoteLabel}: ${s.note || ""}`,
  ].join("\n");
}

export function familyCornerClick(e, ctx) {
  const t = e.target;
  const lang = t.closest("[data-lsxf-lang]");
  if (lang) { S.lang = lang.dataset.lsxfLang; save(); ctx.rerender(); return true; }
  const setting = t.closest("[data-lsxf-setting]");
  if (setting) { S.setting = setting.dataset.lsxfSetting; S.card = 0; save(); ctx.rerender(); return true; }
  if (t.closest("[data-lsxf-spin]")) {
    S.card += 1; save();
    announce(`New conversation card: ${settingLabel(S.setting)}.`);
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-lsxf-timer-start]")) {
    if (running) { stopTimer(); t.closest("button").textContent = FAMILY_UI[S.lang]?.startTimer || "Start"; }
    else { startTimer(); t.closest("button").textContent = FAMILY_UI[S.lang]?.pauseTimer || "Pause"; }
    return true;
  }
  if (t.closest("[data-lsxf-timer-reset]")) {
    stopTimer(); remaining = TIMER_SECONDS; paintTimer();
    const b = document.querySelector("[data-lsxf-timer-start]");
    if (b) b.textContent = FAMILY_UI[S.lang]?.startTimer || "Start";
    announce("Timer reset.");
    return true;
  }
  if (t.closest("[data-lsxf-story-save]")) {
    S.story = { ...readStory(), saved: true };
    save();
    announce("Family story saved on this device.");
    ctx.rerender();
    return true;
  }
  if (t.closest("[data-lsxf-story-copy]")) {
    S.story = { ...readStory(), saved: S.story.saved };
    save();
    const text = storyText();
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => announce("Story copied.")).catch(() => announce("Copy is not available. Select the text to copy it."));
    else announce("Copy is not available. Select the text to copy it.");
    return true;
  }
  return false;
}
export function familyCornerInput() {
  /* keep typed values without a re-render */
}
export function familyCornerMount() { paintTimer(); }
export function familyCornerUnmount() { stopTimer(); }
