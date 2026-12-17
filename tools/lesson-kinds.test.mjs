// Digital players for the eight lesson-companion kinds, mounted in jsdom with payloads from a REAL generated lesson
// (g6-math-u2). Each kind must render, be operable with the keyboard (native buttons, Enter/Space), label every
// control, show no timer or countdown, finish through ctx.done, and keep student data on the device.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { loadLessons } from "../functions/_lib/bcpss/lessons.js";

const dom = new JSDOM('<!doctype html><html lang="en"><body></body></html>', {
  url: "https://example.test/",
  pretendToBeVisual: true,
});
const { window } = dom;
for (const k of ["window", "document", "Node", "HTMLElement", "Event", "KeyboardEvent"]) {
  Object.defineProperty(globalThis, k, {
    value: k === "window" ? window : window[k],
    configurable: true,
    writable: true,
  });
}
Object.defineProperty(globalThis, "navigator", { value: window.navigator, configurable: true });
globalThis.CSS = { escape: (s) => String(s).replace(/[^\w-]/g, (c) => `\\${c}`) };
window.matchMedia = () => ({ matches: true }); // reduced motion: no animation timers
window.HTMLMediaElement.prototype.play = () => Promise.resolve();
window.HTMLElement.prototype.scrollIntoView = () => {};

const { shuffle, rng } = await import("../bcpss-teachers/language-studio/studio-core.js");

const NEW_KINDS = [
  "flash_retrieval",
  "listen_and_show",
  "sentence_xray",
  "speak_and_record",
  "exit_check",
  "point_and_say",
  "tpr_cards",
  "home_language_bridge",
  "cognate_detective",
  "morph_lab",
  "paragraph_builder",
  "mission_escape",
  "secret_word",
  "talk_dice",
  "sentence_bridge",
  "picture_reveal",
];
const set = await loadLessons("g6-math-u2");
const draftSet = await loadLessons("g6-math-u1");
const wordPartSet = await loadLessons("g6-sci-u4"); // its words split into real parts, so it carries morph_lab
assert.ok(set?.lessons?.length && draftSet?.lessons?.length, "lessons load");
const real = Object.fromEntries(NEW_KINDS.map((k) => [k, []]));
for (const lesson of [...set.lessons, ...draftSet.lessons, ...wordPartSet.lessons]) {
  const acts = [
    ...lesson.arc.map((s) => s.activity),
    ...(lesson.newcomer_path || []),
    lesson.extension,
    lesson.exit_check,
  ].filter(Boolean);
  for (const a of acts) if (real[a.kind]) real[a.kind].push({ lessonId: lesson.id, activity: a });
}

// ---------- environment helpers ----------
let intervals = 0;
window.setInterval = () => {
  intervals++;
  return 0;
};
let network = 0;
window.fetch = () => {
  network++;
  return Promise.reject(new Error("no network in lesson kinds"));
};

function installSpeech() {
  const spoken = [];
  window.speechSynthesis = {
    speak(u) {
      spoken.push(u);
      queueMicrotask(() => {
        u.onboundary?.({ name: "word", charIndex: 0 });
        u.onend?.();
      });
    },
    cancel() {},
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  return spoken;
}
function removeSpeech() {
  delete window.speechSynthesis;
  delete globalThis.SpeechSynthesisUtterance;
}

const done = [];
let cleanup = null;
let root = null;
function ctxFor(entry, extra = {}) {
  return {
    payload: entry.activity.payload,
    activity: entry.activity,
    lessonId: entry.lessonId,
    level: "l3_4",
    studio: { vocab: [] },
    shuffle,
    rng,
    tts: async () => false,
    announce() {},
    vocabIcon: () => "",
    done: (r) => done.push(r),
    ...extra,
  };
}
async function mountKind(kind, entry, extra) {
  document.body.replaceChildren();
  root = document.createElement("div");
  document.body.append(root);
  done.length = 0;
  const mod = await import(`../bcpss-teachers/language-studio/studio-kinds/${kind}.js`);
  cleanup = mod.default(root, ctxFor(entry, extra));
  return root;
}
const $ = (s) => root.querySelector(s);
const $$ = (s) => [...root.querySelectorAll(s)];
const key = (k) => $(`[data-key="${k}"]`);
/** Enter or Space on a focused native button: the browser fires `click` as the default action. */
function press(el, k = "Enter") {
  assert.ok(el, "control exists");
  assert.equal(el.tagName, "BUTTON", "keyboard controls are native buttons");
  el.focus();
  const down = new window.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true });
  if (el.dispatchEvent(down) && !(el.disabled === true)) el.click();
}
const settle = () => new Promise((r) => setTimeout(r, 0));

const nameOf = (el) =>
  (el.getAttribute("aria-label") || el.labels?.[0]?.textContent || el.textContent || "").trim();
function assertAccessible(label) {
  const bad = $$("button, input, select, textarea").filter((el) => !nameOf(el));
  assert.equal(bad.length, 0, `${label}: every control has a name`);
  for (const el of $$('[role="group"], [role="img"], audio'))
    assert.ok(
      el.getAttribute("aria-label") || el.getAttribute("aria-labelledby"),
      `${label}: ${el.tagName} is labelled`,
    );
  for (const el of $$("[aria-labelledby]"))
    assert.ok(
      document.getElementById(el.getAttribute("aria-labelledby")),
      `${label}: labelledby target exists`,
    );
  assert.equal(
    $$('[role="button"], [tabindex]:not([tabindex="-1"])').length,
    0,
    `${label}: only native controls take focus`,
  );
  assert.equal($$('[aria-live="assertive"]').length, 0, `${label}: nothing assertive`);
  const ids = $$("[id]").map((n) => n.id);
  assert.equal(new Set(ids).size, ids.length, `${label}: unique ids`);
  assert.equal(
    $$('[role="timer"], progress, [class*="timer"], [class*="countdown"]').length,
    0,
    `${label}: no timer element`,
  );
  assert.doesNotMatch(
    root.textContent,
    /countdown|timer\b|time left|seconds left|hurry|\b\d+:\d{2}\b/i,
    `${label}: no timer words`,
  );
}
test.afterEach(() => {
  cleanup?.();
  cleanup = null;
  removeSpeech();
});

// ---------- every real payload renders ----------
for (const kind of NEW_KINDS) {
  test(`${kind}: real Grade 6 payloads render with labelled, timer-free controls`, async () => {
    assert.ok(real[kind].length > 0, `the unit generates at least one ${kind}`);
    for (const entry of real[kind]) {
      installSpeech();
      await mountKind(kind, entry);
      assert.ok(root.textContent.trim().length > 20, `${kind} (${entry.lessonId}) renders`);
      assert.ok(root.classList.contains("sl"), "lesson-kind root class");
      assertAccessible(`${kind} ${entry.lessonId}`);
      cleanup?.();
      removeSpeech();
    }
    assert.equal(intervals, 0, "no setInterval anywhere");
  });
  test(`${kind}: projector mode adds sl-projector`, async () => {
    await mountKind(kind, real[kind][0], { projector: true });
    assert.ok(root.classList.contains("sl-projector"));
  });
}

// ---------- play-throughs ----------
test("flash_retrieval: every word is in one vertical list; a tap opens the popup with the meaning; Done finishes", async () => {
  const entry = real.flash_retrieval[0];
  const { cards } = entry.activity.payload;
  await mountKind("flash_retrieval", entry);
  const rows = $$(".sl-wordlist li > button");
  assert.equal(rows.length, cards.length, "one row per card, all visible at once");
  assert.equal($$(".sl-wordlist li").length, cards.length, "one word per row");
  assert.equal($("#slAnswer"), null, "the quiz is not showing");
  assertAccessible("word list");
  const first = rows[0];
  const { wordOf } = await import(
    "../bcpss-teachers/language-studio/studio-kinds/flash_retrieval.js"
  );
  const word = wordOf(cards[0]);
  assert.equal(
    first.querySelector(".sl-wordrow__icon")
      ? first.textContent.replace(first.querySelector(".sl-wordrow__icon").textContent, "")
      : first.textContent,
    word.term,
    "the row shows the word",
  );
  press(first);
  const dialog = document.querySelector('[role="dialog"]');
  assert.ok(dialog, "popup opens");
  assert.equal(dialog.querySelector(".wp-term").textContent, word.term);
  assert.ok(dialog.querySelector(".wp-def").textContent.length > 5, "simple definition shown");
  assert.ok(dialog.querySelector('[role="img"]'), "picture shown");
  press(dialog.querySelector(".wp-close"));
  assert.equal(document.querySelector('[role="dialog"]'), null, "closed");
  assert.equal(document.activeElement, first, "focus returns to the word");
  press(key("done"));
  assert.equal(done.length, 1);
});

test("flash_retrieval: old prompt/answer cards are read back as word + meaning", async () => {
  const { wordOf } = await import(
    "../bcpss-teachers/language-studio/studio-kinds/flash_retrieval.js"
  );
  assert.deepEqual(
    wordOf({ prompt: "Which word means: a push or a pull?", answer: "force", icon: "x" }),
    { term: "force", def: "a push or a pull", example: "", icon: "" },
  );
  assert.deepEqual(
    wordOf({ prompt: "What is a habitat?", answer: "The place where it lives.", icon: "🏠" }),
    { term: "habitat", def: "The place where it lives.", example: "", icon: "🏠" },
  );
  assert.equal(
    wordOf({ prompt: "Which word?", answer: "ratio", def: "A comparison.", example: "3 to 5." })
      .example,
    "3 to 5.",
  );
  assert.equal(
    wordOf({ prompt: "What does it mean to compare two amounts?", answer: "Look at both." }).term,
    "to compare two amounts",
  );
  assert.equal(
    wordOf({ prompt: "How do animals stay safe?", answer: "They hide." }).term,
    "How do animals stay safe?",
  );
});

test("flash_retrieval: Quiz me keeps the answer hidden until Show answer; Not yet returns the card once; finishes", async () => {
  const entry = real.flash_retrieval[0];
  const n = entry.activity.payload.cards.length;
  await mountKind("flash_retrieval", entry);
  press(key("quiz"));
  assert.equal($("#slAnswer").hidden, true, "answer hidden before the attempt");
  assert.equal(
    $("[data-key=got]").closest("[hidden]") !== null,
    true,
    "rating hidden before reveal",
  );
  let seen = 0;
  while (!key("finish")) {
    assert.ok(seen < n + 2, "terminates");
    press(key("reveal"), "Space");
    assert.equal($("#slAnswer").hidden, false);
    press(seen === 0 ? key("not") : key("got"));
    seen++;
  }
  assert.equal(seen, n + 1, "the not-yet card came back exactly once");
  press(key("finish"));
  assert.equal(done.length, 1);
  assert.ok(done[0].stars >= 1);
});

test("listen_and_show: audio first, caption after the first listen, hint, kind feedback, why after the right pick", async () => {
  const entry = real.listen_and_show[0];
  const { items } = entry.activity.payload;
  const spoken = installSpeech();
  await mountKind("listen_and_show", entry);
  assert.equal(spoken.length, 0, "does not autoplay");
  assert.equal($("#slCaption").hidden, true, "no text before the first listen");
  press(key("o0"));
  assert.match($(".sg-feedback").textContent, /Listen first/i, "gentle nudge, nothing chosen");
  press($(".sl-listen__go"));
  await settle();
  assert.equal(spoken.length, 1);
  assert.equal(spoken[0].rate, 0.95);
  assert.equal($("#slCaption").hidden, false, "caption after listening");
  press($(".sl-listen__slow"));
  assert.equal(spoken[1].rate, 0.7);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const wrongK = it.options.findIndex((_, k) => k !== it.answer);
    if (i === 0) {
      press(key("hint"));
      assert.equal($$(".sl-opt.is-out").length, 1, "hint removes one choice");
    }
    press(key(`o${wrongK === 0 && i === 0 ? 1 : wrongK}`));
    assert.doesNotMatch(
      $(".sg-feedback").textContent,
      new RegExp(it.options[it.answer].label ?? "zzz", "i"),
      "a wrong pick never reveals the answer",
    );
    assert.equal($(".sl-why"), null, "no explanation before the right pick");
    press(key(`o${it.answer}`));
    assert.match($(".sl-why").textContent, /Why:/);
    if (i + 1 < items.length) {
      press(key("next"));
      press($(".sl-listen__go"));
    }
  }
  press(key("next"));
  assert.equal(done.length, 1, "finished via ctx.done");
});

test("listen_and_show: with no speech the text is shown at once and says so", async () => {
  removeSpeech();
  await mountKind("listen_and_show", real.listen_and_show[0]);
  assert.equal($("#slCaption").hidden, false);
  assert.match(root.textContent, /Audio is not available/);
  press(key(`o${real.listen_and_show[0].activity.payload.items[0].answer}`));
  assert.ok($(".sl-why"));
});

test("sentence_xray: chunks join to text, tone has a label and a glyph, tap to hear, rebuild by keyboard, arrow keys move", async () => {
  const entry = real.sentence_xray[0];
  const { text, chunks } = entry.activity.payload;
  assert.equal(chunks.map((c) => c.text).join(" "), text, "chunks join to text exactly");
  const spoken = installSpeech();
  await mountKind("sentence_xray", entry);
  for (const c of $$(".sl-xray .sl-chunk"))
    assert.ok(
      c.querySelector(".sl-chunk__tag").textContent.trim().length > 3,
      "non-colour cue on every chunk",
    );
  press($(".sl-xray .sl-chunk"));
  await settle();
  assert.equal(spoken[0].text, chunks[0].text);
  assert.match($(".sl-xpanel").textContent, new RegExp(chunks[0].role));
  press(key("m-build"));
  // wrong order first (reverse): no completion, specific kind feedback
  const n = chunks.length;
  for (let i = 0; i < n; i++) {
    press(key(`c${i}`));
    press(key(`slot${n - 1 - i}`));
  }
  press(key("check"));
  assert.equal(done.length, 0);
  assert.match($(".sg-feedback").textContent, /Not yet/);
  // arrow keys move a placed chunk, then rebuild in the right order
  const slot0 = key("slot0");
  slot0.focus();
  slot0.dispatchEvent(
    new window.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
  );
  assert.ok(key("slot1").classList.contains("sl-chunk"), "still filled after a move");
  for (let pos = 0; pos < n; pos++) press(key(`slot${pos}`)); // pick every chunk back up
  press(key(`slot${n - 1}`)); // drop the active-slot mark so chunks go where they are told
  for (let i = 0; i < n; i++) {
    press(key(`c${i}`));
    press(key(`slot${i}`));
  }
  press(key("check"));
  assert.match($(".sg-feedback").textContent, /rebuilt it/i);
  press(key("finish"), "Space");
  assert.equal(done.length, 1);
});

test("speak_and_record: text-only self-check when MediaRecorder is missing; stays on device", async () => {
  delete window.MediaRecorder;
  delete globalThis.MediaRecorder;
  const entry = real.speak_and_record[0];
  await mountKind("speak_and_record", entry);
  assert.match($(".sl-note--warn").textContent, /cannot record/);
  assert.equal($$("input[type=checkbox]").length, 3, "3-item checklist");
  assert.equal(key("finish").disabled, false);
  $$("input[type=checkbox]")[0].click();
  press(key("finish"));
  assert.equal(done.length, 1);
  assert.match(done[0].detail, /1 of 3/);
  assert.equal(network, 0);
});

test("speak_and_record: record, stop, play back, record again; denied permission degrades kindly", async () => {
  const revoked = [];
  let denied = false;
  const track = { stop() {} };
  Object.defineProperty(window.navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: async () =>
        denied ? Promise.reject(new Error("denied")) : { getTracks: () => [track] },
    },
  });
  class FakeRecorder {
    start() {
      this.state = "recording";
    }
    stop() {
      this.state = "inactive";
      this.ondataavailable?.({ data: { size: 4 } });
      this.onstop?.();
    }
  }
  window.MediaRecorder = globalThis.MediaRecorder = FakeRecorder;
  const make = URL.createObjectURL;
  const revoke = URL.revokeObjectURL;
  URL.createObjectURL = () => "blob:fake";
  URL.revokeObjectURL = (u) => revoked.push(u);
  try {
    await mountKind("speak_and_record", real.speak_and_record[0]);
    assert.equal(key("finish").disabled, true, "finish waits for a recording");
    press(key("record"));
    await settle();
    assert.ok(key("stop"), "recording shows Stop");
    assert.doesNotMatch(root.textContent, /\b\d+:\d{2}\b|seconds/, "no elapsed-time display");
    press(key("stop"));
    assert.ok(key("play") && key("again"));
    assert.equal(key("finish").disabled, false);
    press(key("play"));
    press(key("again"));
    assert.deepEqual(revoked, ["blob:fake"], "re-record drops the old recording");
    denied = true;
    press(key("record"));
    await settle();
    assert.match($(".sl-note--warn").textContent, /microphone is off or blocked/);
    assert.equal(key("finish").disabled, false, "text-only self-check can finish");
    assertAccessible("speak_and_record denied");
  } finally {
    URL.createObjectURL = make;
    URL.revokeObjectURL = revoke;
    delete window.navigator.mediaDevices;
    delete window.MediaRecorder;
    delete globalThis.MediaRecorder;
  }
});

test("exit_check: items then a can-do rating, stored on this device only", async () => {
  const entry = real.exit_check[0];
  const { items, can_do: canDo } = entry.activity.payload;
  await mountKind("exit_check", entry);
  for (const it of items) {
    const wrongK = it.options.findIndex((_, k) => k !== it.answer);
    press(key(`o${wrongK}`));
    assert.equal($(".sl-why"), null);
    press(key(`o${it.answer}`));
    press(key("next"));
  }
  assert.equal($(".sl-prompt").textContent, canDo);
  assert.deepEqual(
    $$(".sl-rating").map((b) => b.textContent.trim()),
    ["With help", "By myself", "And I can teach it"],
  );
  assert.equal(key("finish").disabled, true, "choose a rating first");
  press(key("by_myself"));
  const saved = JSON.parse(
    window.localStorage.getItem(`bcpss-lesson:2026-12:${entry.lessonId}:rating`),
  );
  assert.equal(saved.rating, "by_myself");
  assert.equal(key("by_myself").getAttribute("aria-pressed"), "true");
  assertAccessible("exit_check rating");
  press(key("finish"));
  assert.equal(done.length, 1);
  assert.equal(network, 0, "nothing sent to a server");
});

test("exit_check: falls back to a fixed key when the shell gives no lesson id", async () => {
  const entry = { ...real.exit_check[0], lessonId: undefined };
  await mountKind("exit_check", entry);
  for (const it of entry.activity.payload.items) {
    press(key(`o${it.answer}`));
    press(key("next"));
  }
  press(key("can_teach"));
  assert.equal(
    JSON.parse(window.localStorage.getItem("bcpss-lesson:2026-12:lesson:rating")).rating,
    "can_teach",
  );
});

for (const [kind, confirm] of [
  ["point_and_say", "I said it"],
  ["tpr_cards", "I did it"],
  ["home_language_bridge", "I said it both ways"],
]) {
  test(`${kind}: audio, a big confirmation button, no reading needed to finish`, async () => {
    const entry = real[kind][0];
    const n = entry.activity.payload.items.length;
    const spoken = installSpeech();
    await mountKind(kind, entry);
    assert.equal(spoken.length, 0, "no autoplay");
    assert.equal(key("confirm").textContent.trim(), confirm);
    for (let i = 0; i < n; i++) {
      press(key("confirm"));
      assert.ok($(".sg-feedback.st-feedback--ok"), "kind confirmation");
      press(key("next"), "Space");
    }
    assert.equal(done.length, 1, "finished via ctx.done");
    assert.ok(done[0].stars >= 1);
  });
}

test("point_and_say: the word button and listen buttons speak at normal and slow speed", async () => {
  const spoken = installSpeech();
  await mountKind("point_and_say", real.point_and_say[0]);
  press($(".sl-word-btn"));
  press($(".sl-listen__slow"));
  assert.equal(spoken[1].rate, 0.7);
  assert.ok($(".sl-picture").getAttribute("aria-label"), "picture has a text alternative");
});

test("home_language_bridge: Spanish side is marked lang=es and spoken with a Spanish voice", async () => {
  const spoken = installSpeech();
  await mountKind("home_language_bridge", real.home_language_bridge[0]);
  assert.ok($('[lang="es"]'));
  press(key("es"));
  assert.equal(spoken[0].lang, "es-US");
});

test("cognate_detective: sorts English/Spanish pairs, plays both voices, shows why after right pick, finishes", async () => {
  const entry = real.cognate_detective[0];
  const { items } = entry.activity.payload;
  const spoken = installSpeech();
  await mountKind("cognate_detective", entry);
  assert.ok($('[lang="es"]'), "Spanish word carries lang=es");
  press(key("en"));
  press(key("es"));
  assert.equal(spoken[0].lang, "en-US");
  assert.equal(spoken[1].lang, "es-US");
  const idxOf = (status) => ["true", "false_friend", "none"].indexOf(status);
  for (let i = 0; i < items.length; i++) {
    const right = idxOf(items[i].status);
    const wrong = (right + 1) % 3;
    press(key(`o${wrong}`));
    assert.equal($(".sl-why"), null, "wrong pick does not reveal why");
    press(key(`o${right}`));
    assert.match($(".sl-why").textContent, /Why:/);
    press(key("next"));
  }
  assert.equal(done.length, 1);
});

test("morph_lab: builds words from parts by keyboard, rejects wrong order, finishes", async () => {
  const entry = real.morph_lab[0];
  const { items } = entry.activity.payload;
  installSpeech();
  await mountKind("morph_lab", entry);
  for (let w = 0; w < items.length; w++) {
    const { parts } = items[w];
    const n = parts.length;
    if (w === 0) {
      // Place in reverse order first
      for (let i = 0; i < n; i++) {
        press(key(`p${i}`));
        press(key(`slot${n - 1 - i}`));
      }
      press(key("check"));
      assert.match($(".sg-feedback").textContent, /Not yet/);
      for (let pos = 0; pos < n; pos++) press(key(`slot${pos}`));
      press(key(`slot${n - 1}`));
    }
    for (let i = 0; i < n; i++) {
      press(key(`p${i}`));
      press(key(`slot${i}`));
    }
    press(key("check"));
    assert.match($(".sg-feedback").textContent, /You built/);
    press(key("next"));
  }
  assert.equal(done.length, 1);
});

test("paragraph_builder: inserts connectors and frame starters, joins slots, toggles model, finishes", async () => {
  const entry = real.paragraph_builder[0];
  const { slots, connectors } = entry.activity.payload;
  installSpeech();
  await mountKind("paragraph_builder", entry);
  assert.equal(key("finish").disabled, true, "finish waits for at least one slot");
  for (let i = 0; i < slots.length; i++) {
    const useBtn = key(`use${i}`);
    if (useBtn) press(useBtn);
    const area = key(`slot${i}`);
    area.focus();
    area.value += ` idea ${i + 1}`;
    area.dispatchEvent(new window.Event("input", { bubbles: true }));
  }
  press(key("conn0"));
  assert.ok(
    $("#slParaPreview").textContent.includes(connectors[0]),
    "connector inserted into active slot",
  );
  press(key("model"));
  assert.equal($("#slParaModel").closest("[hidden]"), null, "model shown");
  $$("input[type=checkbox]")[0].click();
  assert.equal(key("finish").disabled, false);
  press(key("finish"));
  assert.equal(done.length, 1);
  assert.equal(network, 0);
});

test("mission_escape: solves 5-7 unit locks, unlocks printable certificate, keeps student name on device, finishes", async () => {
  const entry = real.mission_escape[0];
  const { locks, certificate } = entry.activity.payload;
  assert.ok(locks.length >= 5 && locks.length <= 7, "5-7 locks");
  installSpeech();
  let printed = 0;
  window.print = () => {
    printed++;
    window.dispatchEvent(new window.Event("afterprint"));
  };
  await mountKind("mission_escape", entry);
  for (let i = 0; i < locks.length; i++) {
    const lk = locks[i];
    const wrong = (lk.answer + 1) % 3;
    press(key(`o${wrong}`));
    assert.equal($(".sl-why"), null);
    press(key(`o${lk.answer}`));
    assert.match($(".sl-why").textContent, /Code unlocked:/);
    press(key("next"));
  }
  assert.match(root.textContent, new RegExp(certificate.title));
  const input = key("cert-name");
  input.value = "Maya";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.equal($("#slCertStudent").textContent, "Maya");
  press(key("print"));
  assert.equal(printed, 1, "printable certificate opens print dialog");
  press(key("finish"));
  assert.equal(done.length, 1);
  assert.equal(network, 0);
});

// ---------- lesson games ----------
test("secret_word: two partners play by keyboard; a wrong word stays out; the meaning never shows on the board; finishes", async () => {
  const entry = real.secret_word[0];
  await mountKind("secret_word", entry);
  const { words } = entry.activity.payload;
  const total = Math.min(4, words.length);
  for (let i = 0; i < total; i++) {
    press(key("open"));
    const term = $(".lg-secretcard__term").textContent;
    const word = words.find((w) => w.term === term);
    assert.ok(
      $(".lg-secretcard").textContent.includes(word.def),
      "the clue-giver sees the meaning",
    );
    press(key("hide"), " ");
    assert.equal($(".lg-secretcard"), null, "the secret card is gone before the partner looks");
    assert.ok(!root.textContent.includes(word.def), "the board does not give the meaning away");
    if (i === 0) {
      const wrong = key(`w-${words.find((w) => w.term !== term).term}`);
      press(wrong);
      assert.equal(wrong.getAttribute("aria-disabled"), "true");
      assert.match(root.textContent, /one more clue/);
    }
    press(key(`w-${term}`));
    assert.match(root.textContent, /Found it/);
    press(key("next"));
  }
  assert.equal(done.length, 1);
  assert.match(done[0].detail, new RegExp(`${total} secret words in ${total + 1} guesses`));
});

test("secret_word: playing alone reads the meaning instead of asking a partner", async () => {
  const entry = real.secret_word[0];
  await mountKind("secret_word", entry);
  press(key("solo"));
  const def = $(".sl-caption").textContent;
  assert.ok(entry.activity.payload.words.some((w) => w.def === def));
  assert.doesNotMatch(root.textContent, /partner/i);
});

test("talk_dice: a kept cube stays, no pair repeats, three sentences open the lesson question, the model waits; finishes", async () => {
  const entry = real.talk_dice[0];
  await mountKind("talk_dice", entry);
  const names = () => $$(".lg-cube__name").map((n) => n.textContent);
  const seen = new Set();
  const see = () => {
    const pair = names().join("|");
    assert.ok(!seen.has(pair), `${pair} came up twice`);
    seen.add(pair);
  };
  press(key("roll"));
  see();
  const [word] = names();
  press(key("keep-word"));
  assert.equal(names()[0], word, "the kept word stays");
  see();
  const [, job] = names();
  press(key("keep-job"));
  assert.equal(names()[1], job, "the kept job stays");
  see();
  press(key("said"));
  for (let i = 0; i < 2; i++) {
    press(key("roll"), " ");
    see();
    press(key("said"));
  }
  const { question, model } = entry.activity.payload;
  assert.ok(root.textContent.includes(question), "the lesson's own question closes the game");
  const answer = $$("p").find((p) => p.textContent === model);
  assert.equal(answer.hidden, true, "the model answer waits");
  press(key("model"));
  assert.equal(answer.hidden, false);
  press(key("finish"));
  assert.equal(done.length, 1);
});

test("sentence_bridge: the walker stops at the first wrong plank, crosses on the sentence, then on the student's own; finishes", async () => {
  const entry = real.sentence_bridge.find((e) => e.activity.payload.chunks.length > 2);
  await mountKind("sentence_bridge", entry);
  const { chunks, text } = entry.activity.payload;
  assert.ok(key("walk").disabled, "no walk on an unfinished bridge");
  const order = [...chunks.keys()];
  for (const i of [order[0], ...order.slice(1).reverse()]) press(key(`p${i}`));
  press(key("walk"));
  assert.match(root.textContent, /walker stopped at plank 2/);
  assert.ok(!root.textContent.includes(text), "a stop does not give the sentence away");
  for (const i of order.slice(1)) press(key(`s${i}`));
  for (const i of order.slice(1)) press(key(`p${i}`), " ");
  press(key("walk"));
  assert.match(root.textContent, /You are across/);
  press(key("own-walk"));
  assert.equal(done.length, 0, "an empty change does not finish");
  press(key("c0"));
  const input = $("#lgOwn");
  input.value = "My own words";
  input.dispatchEvent(new window.Event("input", { bubbles: true }));
  assert.match(root.textContent, /My own words/);
  press(key("own-walk"));
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(done.length, 1);
  assert.match(done[0].detail, /after 1 stop/);
});

test("picture_reveal: no guess before the first listen, clues never say the word, a miss opens the next clue; finishes", async () => {
  const entry = real.picture_reveal[0];
  const { rounds } = entry.activity.payload;
  for (const { lessonId, activity } of real.picture_reveal)
    for (const r of activity.payload.rounds)
      for (const c of r.clues)
        assert.ok(
          !new RegExp(`\\b${r.term}\\b`, "i").test(c),
          `${lessonId}: a clue for "${r.term}" says the word`,
        );
  installSpeech();
  await mountKind("picture_reveal", entry);
  press(key(`t-${rounds[0].term}`));
  assert.match(root.textContent, /Press Listen first/);
  for (const [i, r] of rounds.entries()) {
    press($(".lg-clue button"));
    await settle();
    await settle();
    assert.ok($$(".lg-tile.is-open").length > 0, "a clue opens tiles");
    assert.ok($$(".lg-tile.is-open").length < 9, "a clue never opens the whole picture");
    if (i === 0) {
      press(key(`t-${rounds[1].term}`));
      assert.equal($$(".lg-clue").length, 2, "a miss opens the next clue");
    }
    press(key(`t-${r.term}`));
    assert.equal($$(".lg-tile.is-open").length, 9);
    press(key("next"));
  }
  assert.equal(done.length, 1);
});

test("word collection: a lesson's words are added once, and every card has a meaning", async () => {
  const { cardsOf, collectLesson, readPacks } = await import(
    "../bcpss-teachers/language-studio/studio-word-collection.js"
  );
  const { loadStudio } = await import("../functions/_lib/bcpss/studio.js");
  const studio = await loadStudio("g6-math-u2");
  for (const lesson of set.lessons) {
    const cards = cardsOf(lesson, studio);
    assert.ok(cards.length > 0, `${lesson.id} adds words`);
    assert.ok(cards.every((c) => c.term && c.def && c.example));
  }
  const [first, second] = set.lessons;
  const unit = "test-collection";
  assert.ok(collectLesson(unit, first, studio).length > 0);
  assert.deepEqual(collectLesson(unit, first, studio), [], "finishing again adds nothing twice");
  collectLesson(unit, second, studio);
  assert.deepEqual(
    readPacks(unit).map((p) => p.lesson),
    [first.id, second.id],
  );
});

test("big question: the first idea is kept on this device and comes back after the lesson", async () => {
  const { bigQuestion } = await import(
    "../bcpss-teachers/language-studio/studio-word-collection.js"
  );
  const lesson = draftSet.lessons.find((l) => l.big_question);
  const before = network;
  const q = bigQuestion(lesson, { student: true });
  document.body.replaceChildren(q.el);
  const box = q.el.querySelector("#lgFirst");
  box.value = "I think it is five.";
  box.dispatchEvent(new window.Event("input", { bubbles: true }));
  q.finish();
  assert.match(q.el.textContent, /Your first idea: I think it is five\./);
  assert.ok(q.el.textContent.includes(lesson.big_question.frame));
  assert.equal(network, before, "nothing is sent");
  assert.equal(bigQuestion(lesson, { student: false }).el.querySelector("textarea"), null);
});

test("talk_dice: the kept cube always matches the task, even after every pair has come up", async () => {
  await mountKind("talk_dice", real.talk_dice[0]);
  press(key("roll"));
  for (const keep of ["keep-word", "keep-job"])
    for (let i = 0; i < 20; i++) {
      press(key(keep));
      const [word, job] = $$(".lg-cube__name").map((n) => n.textContent);
      assert.equal($(".lg-challenge__task").textContent, `${job}: “${word}.”`);
      assert.ok(root.contains(document.activeElement), "focus stays in the game after a roll");
    }
});

test("saved work: lessons renumbered in December 2026 never show work saved under an old number", async () => {
  const { readRecord, writeRecord } = await import(
    "../bcpss-teachers/language-studio/studio-lesson-data.js"
  );
  const old = JSON.stringify({ last: "3", done: { arc1: { stars: 3 } } });
  window.localStorage.setItem("bcpss-lesson:g6-math-u2-l04", old);
  assert.deepEqual(readRecord("g6-math-u2-l04").done, {});
  writeRecord("g6-math-u2-l04", { last: "2" });
  assert.equal(window.localStorage.getItem("bcpss-lesson:g6-math-u2-l04"), old, "old work is kept");
});

test("saved work: with storage blocked, progress still counts until the page closes", async () => {
  const { readRecord, writeRecord } = await import(
    "../bcpss-teachers/language-studio/studio-lesson-data.js"
  );
  const { setItem } = window.Storage.prototype;
  window.Storage.prototype.setItem = () => {
    throw new Error("blocked");
  };
  try {
    writeRecord("blocked-l01", { done: { arc1: { stars: 2 } } });
    assert.equal(readRecord("blocked-l01").done.arc1.stars, 2);
  } finally {
    window.Storage.prototype.setItem = setItem;
  }
});
