// assets/tts/clip-player.js: Recorded voice is a choice, and a missing or failing clip must leave today's
// behavior unchanged (the caller's own device-voice call). Driven with a fake Audio element; no network,
// no browser. The browser run is tools/tts/verify-recorded-voice-browser.mjs.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { buildBits, INDEX_URL, resetIndex } from "../../assets/tts/clip-index.js";
import {
  dialogueKey,
  originalIndexer,
  RECORDED_VOICE,
  sha256Hex,
  ttsKey,
} from "../../assets/tts/tts-key.js";

class FakeAudio {
  static last = null;
  static all = [];
  constructor(src) {
    this.src = src;
    this.paused = true;
    this.listeners = {};
    this.currentTime = 0;
    FakeAudio.last = this;
    FakeAudio.all.push(this);
  }
  addEventListener(type, fn) {
    (this.listeners[type] ??= []).push(fn);
  }
  removeEventListener(type, fn) {
    this.listeners[type] = (this.listeners[type] || []).filter((f) => f !== fn);
  }
  emit(type) {
    for (const fn of [...(this.listeners[type] || [])]) fn();
  }
  play() {
    this.paused = false;
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
    this.emit("pause");
  }
  removeAttribute() {}
  load() {}
}

globalThis.window = globalThis;
globalThis.Audio = FakeAudio;
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
globalThis.localStorage = {
  store: {},
  getItem(k) {
    return this.store[k] ?? null;
  },
  setItem(k, v) {
    this.store[k] = String(v);
  },
  removeItem(k) {
    delete this.store[k];
  },
};
const fetched = [];
let responses = {};
globalThis.fetch = async (url) => {
  fetched.push(url);
  const body = responses[url];
  return body === undefined
    ? { ok: false, json: async () => null }
    : { ok: true, json: async () => body };
};
/** A published index document for these keys. */
const indexDoc = (keys) => {
  const { bits, count, bytes } = buildBits(keys);
  return { v: 1, k: 8, bits, count, b64: Buffer.from(bytes).toString("base64") };
};
/** An index that says yes to every key (the tests below that are not about the index itself). */
const everything = () => ({
  v: 1,
  k: 8,
  bits: 64,
  count: 0,
  b64: Buffer.alloc(8, 255).toString("base64"),
});
const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const choose = () =>
  localStorage.setItem("lp:a11y", JSON.stringify({ v: 1, voice: RECORDED_VOICE }));
const reset = () => {
  localStorage.store = {};
  fetched.length = 0;
  responses = { [INDEX_URL]: everything() };
  resetIndex();
  navigator.onLine = true;
};
const {
  playClip,
  playClipAsync,
  playDialogueAsync,
  stopClip,
  clipUrl,
  markAt,
  recordedVoiceChosen,
} = await import("../../assets/tts/clip-player.js");

test("sync sha256 equals node:crypto (the key the renderer and the player share)", () => {
  for (const s of ["", "abc", "x".repeat(55), "x".repeat(64), "é漢字🎯 ".repeat(30)])
    assert.equal(sha256Hex(s), createHash("sha256").update(s).digest("hex"));
});

test("Recorded voice is opt-in: nothing plays a clip until it is chosen", async () => {
  reset();
  const before = FakeAudio.all.length;
  let fell = 0;
  assert.equal(playClip("Read this.", { fallback: () => fell++ }), false);
  assert.equal(await playClipAsync("Read this."), "missing");
  assert.equal(fell, 1);
  assert.equal(FakeAudio.all.length, before, "no Audio element for an unchosen voice");
});

test("the choice is read from each surface's own voice setting, per language", () => {
  reset();
  assert.equal(recordedVoiceChosen("en-US"), false);
  localStorage.setItem(
    "lp:a11y",
    JSON.stringify({ v: 1, voice: "Samantha", voiceEs: RECORDED_VOICE }),
  );
  assert.equal(recordedVoiceChosen("en-US"), false, "a device voice name is not Recorded voice");
  assert.equal(recordedVoiceChosen("es-MX"), true, "Spanish has its own setting");
  reset();
  localStorage.setItem("lp:voice", JSON.stringify(RECORDED_VOICE));
  assert.equal(recordedVoiceChosen("en"), true, "legacy Language Page key");
  reset();
  localStorage.setItem("nt-read-aloud-voice", RECORDED_VOICE);
  assert.equal(recordedVoiceChosen("en"), true, "lesson read-aloud key");
  assert.equal(recordedVoiceChosen("es"), false);
  reset();
  localStorage.setItem("lp:a11y", "{not json");
  assert.equal(recordedVoiceChosen("en"), false, "a corrupt setting never throws");
});

test("a clip plays from /audio/<key>.mp3 at the caller's rate; onEnd fires when it ends", async () => {
  reset();
  choose();
  let fell = 0;
  let ended = 0;
  assert.equal(
    playClip("Read this.", { rate: 0.85, fallback: () => fell++, onEnd: () => ended++ }),
    true,
  );
  await tick();
  const a = FakeAudio.last;
  assert.equal(a.src, `/audio/${ttsKey("Read this.", "en-US")}.mp3`);
  assert.equal(a.playbackRate, 0.85);
  a.emit("playing");
  a.emit("ended");
  await tick();
  assert.equal(ended, 1);
  assert.equal(fell, 0);
});

test("the caller's own setting (the ACCESS lab) overrides the shared keys both ways", async () => {
  reset();
  assert.notEqual(
    await Promise.race([
      playClipAsync("Lab word.", { recorded: true }),
      tick(5).then(() => "pending"),
    ]),
    "missing",
  );
  stopClip();
  choose();
  assert.equal(await playClipAsync("Lab word two.", { recorded: false }), "missing");
});

test("a missing clip runs the fallback, and the next request for it skips the network", async () => {
  reset();
  choose();
  let fell = 0;
  playClip("No clip for this one.", { fallback: () => fell++ });
  await tick();
  const first = FakeAudio.last;
  first.emit("error");
  await tick();
  assert.equal(fell, 1);
  const count = FakeAudio.all.length;
  playClip("No clip for this one.", { fallback: () => fell++ });
  assert.equal(fell, 2, "known-missing clip falls back at once");
  assert.equal(FakeAudio.all.length, count, "and creates no new request");
});

test("opt-out, offline and empty text use the device voice at once", () => {
  reset();
  choose();
  let fell = 0;
  localStorage.setItem("nt-tts-clips", "off");
  assert.equal(playClip("Hello.", { fallback: () => fell++ }), false);
  localStorage.setItem("nt-tts-clips", "on");
  navigator.onLine = false;
  assert.equal(playClip("Hello.", { fallback: () => fell++ }), false);
  navigator.onLine = true;
  assert.equal(playClip("   ", { fallback: () => fell++ }), false);
  assert.equal(fell, 3);
});

test("starting a clip stops the one playing without speaking its fallback; a fallback is required", async () => {
  reset();
  choose();
  let fell = 0;
  playClip("First one.", { fallback: () => fell++ });
  await tick();
  FakeAudio.last.emit("playing");
  playClip("Second one.", { fallback: () => fell++ });
  await tick();
  assert.equal(fell, 0, "a clip pushed aside is not a failure");
  stopClip();
  assert.throws(() => playClip("x", {}), TypeError);
  assert.match(clipUrl("Hola", "es"), /^\/audio\/[0-9a-f]{32}\.mp3$/);
});

test("word highlighting: the mark in force at a time, and marks mapped back to the caller's text", () => {
  const marks = [
    { time: 6, start: 0, end: 5 },
    { time: 400, start: 6, end: 9 },
    { time: 900, start: 10, end: 15 },
  ];
  assert.equal(markAt(marks, 0), -1);
  assert.equal(markAt(marks, 6), 0);
  assert.equal(markAt(marks, 399), 0);
  assert.equal(markAt(marks, 400), 1);
  assert.equal(markAt(marks, 5000), 2);
  assert.equal(markAt([], 100), -1);
  const original = "  Hello   big\nworld. ";
  const at = originalIndexer(original);
  assert.deepEqual(at(10, 15), [14, 19]);
  assert.equal(original.slice(...at(10, 15)), "world");
  assert.equal(
    originalIndexer("é"),
    null,
    "non-NFC text is not highlighted, never mis-highlighted",
  );
});

test("onWord reports each word as its mark time passes", async () => {
  reset();
  choose();
  // Passages carry marks (150+ characters, 20+ words); the first three words are what the marks below cover.
  const text = `Hello big world today. ${"More words follow in this longer passage. ".repeat(6)}`;
  const key = ttsKey(text, "en-US");
  responses[`/audio/${key}.marks.json`] = [
    { time: 0, type: "word", start: 0, end: 5 },
    { time: 300, type: "word", start: 6, end: 9 },
    { time: 700, type: "word", start: 10, end: 15 },
  ];
  const seen = [];
  const done = playClipAsync(text, { onWord: (s, e) => seen.push(text.slice(s, e)) });
  await tick();
  const a = FakeAudio.last;
  a.emit("playing");
  await tick(80);
  assert.deepEqual(seen, ["Hello"]);
  a.currentTime = 0.35;
  await tick(120);
  assert.deepEqual(seen, ["Hello", "big"]);
  a.currentTime = 1;
  await tick(120);
  assert.deepEqual(seen, ["Hello", "big", "world"]);
  a.emit("ended");
  assert.equal(await done, "ended");
});

test("a dialogue plays each speaker's clip in order from its timing map, lighting each line", async () => {
  reset();
  choose();
  const lines = ["Sofia: Hello there.", "Ravi: Hi, Sofia.", "Sofia: How are you?"];
  const map = {
    v: 1,
    lang: "en-US",
    turns: [
      {
        speaker: "Sofia",
        voice: "Joanna",
        key: ttsKey("Hello there.", "en-US", "Joanna"),
        ms: 900,
      },
      { speaker: "Ravi", voice: "Matthew", key: ttsKey("Hi, Sofia.", "en-US", "Matthew"), ms: 800 },
      {
        speaker: "Sofia",
        voice: "Joanna",
        key: ttsKey("How are you?", "en-US", "Joanna"),
        ms: 900,
      },
    ],
  };
  responses[`/audio/${dialogueKey(lines, "en-US")}.dialogue.json`] = map;
  const lit = [];
  const done = playDialogueAsync(lines, {
    gapMs: 0,
    onTurn: (i, t) => lit.push(`${i}:${t.voice}`),
  });
  for (let i = 0; i < 3; i++) {
    await tick(10);
    const a = FakeAudio.last;
    assert.equal(a.src, `/audio/${map.turns[i].key}.mp3`);
    a.emit("playing");
    a.emit("ended");
  }
  assert.equal(await done, "ended");
  assert.deepEqual(lit, ["0:Joanna", "1:Matthew", "2:Joanna"]);
});

test("a dialogue with no timing map falls back to device voices", async () => {
  reset();
  choose();
  assert.equal(await playDialogueAsync(["A: One.", "B: Two."], { gapMs: 0 }), "missing");
});

test("the index decides: a text with no clip never reaches the network (no audio request, no 404)", async () => {
  reset();
  choose();
  const has = "Has a clip.";
  responses[INDEX_URL] = indexDoc([ttsKey(has, "en-US")]);
  const audioBefore = FakeAudio.all.length;
  let fell = 0;
  assert.equal(playClip("Has no clip at all.", { fallback: () => fell++ }), true);
  assert.equal(await playClipAsync("Has no clip at all."), "missing");
  await tick();
  assert.equal(fell, 1, "the caller's device voice runs");
  assert.equal(FakeAudio.all.length, audioBefore, "no Audio element, so no /audio/ request");
  assert.deepEqual(
    fetched.filter((u) => u.startsWith("/audio/")),
    [],
    "no probe",
  );
  assert.notEqual(
    await Promise.race([playClipAsync(has), tick(5).then(() => "pending")]),
    "missing",
    "a text in the index plays",
  );
  stopClip();
});

test("an unreadable index means the device voice, and is retried on the next request", async () => {
  reset();
  choose();
  delete responses[INDEX_URL];
  const audioBefore = FakeAudio.all.length;
  assert.equal(await playClipAsync("Index is down."), "missing");
  assert.equal(FakeAudio.all.length, audioBefore);
  responses[INDEX_URL] = everything();
  assert.notEqual(
    await Promise.race([playClipAsync("Index is back."), tick(5).then(() => "pending")]),
    "missing",
  );
  stopClip();
});

test("short text asks for no marks file (only passages have one)", async () => {
  reset();
  choose();
  const done = playClipAsync("A short sentence.", { onWord: () => {} });
  await tick();
  FakeAudio.last.emit("playing");
  await tick(20);
  FakeAudio.last.emit("ended");
  await done;
  assert.deepEqual(
    fetched.filter((u) => u.endsWith(".marks.json")),
    [],
  );
});
