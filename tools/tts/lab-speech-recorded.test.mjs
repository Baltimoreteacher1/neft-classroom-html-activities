// The ACCESS lab's speak() and speakDialogue() with Recorded voice chosen: the clip plays when it exists
// (with word boundaries from its speech marks), and a segment with no clip is read by the device voice.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildBits, INDEX_URL } from "../../assets/tts/clip-index.js";
import { dialogueKey, ttsKey } from "../../assets/tts/tts-key.js";

class FakeAudio {
  constructor() {
    this.listeners = {};
    this.paused = true;
    this.currentTime = 0;
  }
  addEventListener(t, f) {
    (this.listeners[t] ??= []).push(f);
  }
  removeEventListener(t, f) {
    this.listeners[t] = (this.listeners[t] || []).filter((x) => x !== f);
  }
  emit(t) {
    for (const f of [...(this.listeners[t] || [])]) f();
  }
  play() {
    this.paused = false;
    queueMicrotask(() => {
      if (this.src.includes("/audio/") && !this.src.startsWith("blob:")) {
        const key = this.src.replace("/audio/", "").replace(".mp3", "");
        if (CLIPS.has(key)) {
          this.emit("playing");
          setTimeout(() => this.emit("ended"), 5);
        } else this.emit("error");
      }
    });
    return Promise.resolve();
  }
  pause() {
    this.paused = true;
  }
}
const CLIPS = new Set();
const spoken = [];
const maps = {};
globalThis.window = globalThis;
globalThis.Audio = FakeAudio;
globalThis.URL.createObjectURL = () => "blob:silent";
Object.defineProperty(globalThis, "navigator", { value: { onLine: true }, configurable: true });
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.speechSynthesis = {
  getVoices: () => [],
  addEventListener() {},
  cancel() {},
  resume() {},
  speak: (u) => (spoken.push(u.text), u.onend?.()),
};
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) {
    this.text = text;
  }
};
// The clips that exist, as the player's index would list them (the text with "none" in it has no clip).
const KNOWN = [
  ttsKey("First has a clip.", "en-US"),
  ttsKey("Hello there.", "en-US", "Joanna"),
  ttsKey("Hi, Sofia.", "en-US", "Matthew"),
  dialogueKey(["Sofia: Hello there.", "Ravi: Hi, Sofia."], "en-US"),
];
{
  const { bits, count, bytes } = buildBits(KNOWN);
  maps[INDEX_URL] = { v: 1, k: 8, bits, count, b64: Buffer.from(bytes).toString("base64") };
}
globalThis.fetch = async (url) => {
  const hit = maps[url];
  return hit ? { ok: true, json: async () => hit } : { ok: false, json: async () => null };
};
// The saved choice is the site-wide access profile (lp/assets/a11y-profile.js); speech.js reads it on every call.
let saved = { voice: "", voiceEs: "", rate: 0.9 };
globalThis.lpA11y = { get: () => saved };
const speech = await import("../../access-practice-lab/src/speech.js");

test("Recorded voice: a clip plays; a segment without one is read by the device voice; order is kept", async () => {
  saved = { voice: "recorded", voiceEs: "", rate: 0.9 };
  CLIPS.add(ttsKey("First has a clip.", "en-US"));
  const segments = [];
  const done = await speech.speak(["First has a clip.", "Second has none."], {
    onSegment: (i) => segments.push(i),
  });
  assert.equal(done, true);
  assert.deepEqual(segments, [0, 1]);
  assert.deepEqual(
    spoken,
    ["Second has none."],
    "only the clip-less segment used the device voice",
  );
});

test("without the choice, no clip is ever requested", async () => {
  spoken.length = 0;
  saved = { voice: "", voiceEs: "", rate: 0.9 };
  CLIPS.add(ttsKey("Has a clip but not chosen.", "en-US"));
  await speech.speak("Has a clip but not chosen.");
  assert.deepEqual(spoken, ["Has a clip but not chosen."]);
});

test("a dialogue plays from its timing map, one voice per speaker; with no map the device voices read it", async () => {
  spoken.length = 0;
  saved = { voice: "recorded", voiceEs: "", rate: 0.9 };
  const lines = ["Sofia: Hello there.", "Ravi: Hi, Sofia."];
  const turns = [
    { speaker: "Sofia", voice: "Joanna", key: ttsKey("Hello there.", "en-US", "Joanna"), ms: 900 },
    { speaker: "Ravi", voice: "Matthew", key: ttsKey("Hi, Sofia.", "en-US", "Matthew"), ms: 800 },
  ];
  for (const t of turns) CLIPS.add(t.key);
  maps[`/audio/${dialogueKey(lines, "en-US")}.dialogue.json`] = { v: 1, lang: "en-US", turns };
  const lit = [];
  const ok = await speech.speakDialogue(lines, {
    onLineChange: (i, e) => lit.push(`${i}:${e.speaker}`),
  });
  assert.equal(ok, true);
  assert.deepEqual(lit, ["0:Sofia", "1:Ravi"]);
  assert.deepEqual(spoken, [], "no device speech when the map plays");

  const unmapped = await speech.speakDialogue(["A: One.", "B: Two."], {});
  assert.equal(unmapped, true);
  assert.deepEqual(spoken, ["One.", "Two."], "no map: device voices read every turn");
});
