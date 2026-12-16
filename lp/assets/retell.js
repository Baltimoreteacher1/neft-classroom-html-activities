// Tell it back: the retell step under a reading or listening set (tools/lp/site/retell.mjs).
// One calm loop: say it out loud for 30 seconds, write it, hear it back, check it, save it on this device.
// There is no score, no timer to beat and no upload. The frames fade only after a completed retell, and the student
// can always choose more or less help. Every control is a native button or input.
import { $, $$, readJson, speech, store, toast, tr } from "./lib.js";
import { cleanRecord, supportFor, usedTerms, wordCount } from "./retell-model.js";

const mount = $("[data-retell]");
const data = readJson("retell-data");
if (mount && data?.id) init();

function init() {
  const key = `retell:${data.id}`;
  const text = $("[data-retell-text]", mount);
  const countEl = $("[data-count]", mount);
  const status = $("[data-status]", mount);
  const finish = $("[data-finish]", mount);
  const hear = $("[data-hear]", mount);
  const talk = $("[data-talk]", mount);
  const talkLabel = $("[data-talk-label]", mount);
  const talkLeft = $("[data-talk-left]", mount);
  const frames = $$("[data-frame]", mount);
  const checks = $$("[data-rc]", mount);
  const supportBox = $("[data-support-box]", mount);
  const supportBtns = $$("[data-support]", mount);
  const wordsBox = $(".retell-words", mount);
  let record = cleanRecord(store.get(key), data.words);
  // A level the student chose is kept. Otherwise the step opens with the level their last retell earned.
  let chosen = Boolean(record?.supportChosen);
  let support = chosen ? record.support : supportFor(record);
  let saveTimer = null;
  let timer = null;

  if (record?.draft) text.value = record.draft;
  for (const cb of checks) cb.checked = Boolean(record?.checklist?.[Number(cb.dataset.rc)]);
  if (record?.doneAt) {
    status.textContent = tr("retell.saved", "Saved on this device.");
    finish.textContent = tr("retell.save", "Save changes");
  }

  /* ---------- supports: full, light, or on my own; remembered and always reversible ---------- */
  supportBox.hidden = false;
  if (speech.supported) hear.hidden = false;
  talk.hidden = false;
  if (wordsBox) wordsBox.hidden = false;
  finish.hidden = false;
  applySupport(support, false, false);

  function applySupport(mode, announce = true, byStudent = true) {
    support = mode;
    if (byStudent) chosen = true;
    for (const b of supportBtns) b.setAttribute("aria-pressed", String(b.dataset.support === mode));
    for (const f of frames) {
      const k = f.dataset.frame;
      f.hidden = mode === "none" || (mode === "light" && k === "word");
    }
    if (announce) {
      status.textContent =
        mode === "none"
          ? tr("retell.lessHelp", "The sentence starters are closed. Try it on your own.")
          : tr("retell.helpOn", "The sentence starters are open.");
      saveSoon();
    }
  }
  for (const b of supportBtns)
    b.addEventListener("click", () => applySupport(b.dataset.support, true, true));

  /* ---------- the set's words: hear one, put it in the retell ---------- */
  for (const chip of $$("[data-word]", mount)) {
    chip.addEventListener("click", () => {
      const term = chip.dataset.word;
      insert(term);
      speech.speak(term).catch?.(() => {});
    });
  }
  function insert(term) {
    const start = text.selectionStart ?? text.value.length;
    const end = text.selectionEnd ?? start;
    const before = text.value.slice(0, start);
    const after = text.value.slice(end);
    const pad = before && !/\s$/.test(before) ? " " : "";
    text.value = `${before}${pad}${term}${/^\s|^[.,!?]/.test(after) ? "" : " "}${after}`;
    const at = before.length + pad.length + term.length + 1;
    text.focus();
    text.setSelectionRange(at, at);
    update();
  }

  /* ---------- count: words, and how many of the set's words were used ---------- */
  function drawn() {
    return {
      v: 1,
      draft: text.value.slice(0, 4000),
      words: wordCount(text.value),
      used: usedTerms(text.value, data.words),
      checklist: checks.map((c) => c.checked),
      support,
      supportChosen: chosen,
      doneAt: record?.doneAt || null,
    };
  }
  function update() {
    const words = wordCount(text.value);
    const used = usedTerms(text.value, data.words);
    const total = data.words.length;
    countEl.textContent = tr(
      "retell.count",
      "{words} words · {used} of {total} words from this set",
    )
      .replace("{words}", String(words))
      .replace("{used}", String(used.length))
      .replace("{total}", String(total));
    hear.disabled = words < 3;
    saveSoon();
  }
  function saveSoon() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 400);
  }
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    record = drawn();
    store.set(key, record);
  }
  addEventListener("pagehide", () => {
    if (saveTimer) saveNow();
  });

  text.addEventListener("input", update);
  for (const cb of checks) cb.addEventListener("change", () => saveSoon());

  /* ---------- hear it back ---------- */
  hear.addEventListener("click", () => {
    if (wordCount(text.value) < 3) return;
    speech.speak(text.value, { rate: 0.95 }).catch?.(() => {});
  });

  /* ---------- say it out loud first: 30 private seconds, no recording ---------- */
  talk.addEventListener("click", () => (timer ? stopTalk(false) : startTalk()));
  function startTalk() {
    let left = 30;
    talk.setAttribute("aria-pressed", "true");
    talkLeft.textContent = "0:30";
    status.textContent = tr("retell.talkStart", "You have 30 seconds. Say your answer out loud.");
    timer = setInterval(() => {
      left -= 1;
      const m = Math.floor(Math.max(0, left) / 60);
      const s = String(Math.max(0, left) % 60).padStart(2, "0");
      talkLeft.textContent = `${m}:${s}`;
      if (left <= 0) stopTalk(true);
    }, 1000);
  }
  function stopTalk(ended) {
    clearInterval(timer);
    timer = null;
    talk.setAttribute("aria-pressed", "false");
    talkLeft.textContent = "";
    if (ended) {
      talkLabel.textContent = tr("retell.talkAgain", "Say it out loud again");
      status.textContent = tr("retell.talkEnd", "Time. Now write what you said.");
    }
  }

  /* ---------- finish: a local save, never a score ---------- */
  finish.addEventListener("click", () => {
    if (timer) stopTalk(false);
    if (wordCount(text.value) < 5) {
      status.textContent = tr("retell.need", "Write a few words first.");
      text.focus();
      return;
    }
    saveNow();
    record = { ...drawn(), doneAt: record?.doneAt || Date.now() };
    store.set(key, record);
    finish.textContent = tr("retell.save", "Save changes");
    status.textContent = tr(
      "retell.done",
      "Saved on this device. Your teacher can read it here, or print this page.",
    );
    toast(tr("retell.toast", "Your answer is saved on this device."));
    window.dispatchEvent(new CustomEvent("lp:retell-done", { detail: { id: data.id } }));
  });

  update();
}
