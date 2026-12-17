// Intonation Mirror (access-practice-lab/src/intonation/): on-device pitch tracking, contour shapes, authored content,
// and the honesty rule (no score, percent or accuracy in anything the learner is told).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  classifyContour,
  describeShape,
  guideContour,
  isReliable,
  learnerContour,
  observe,
  PATTERN_SHAPE,
  PATTERNS,
  sentenceProblems,
  stressDots,
} from "../access-practice-lab/src/intonation/contour.js";
import {
  analyzePitch,
  cleanTrack,
  median,
  toSemitones,
  trackPitch,
} from "../access-practice-lab/src/intonation/pitch.js";

const ROOT = new URL("../access-practice-lab/", import.meta.url);
const SETS = JSON.parse(readFileSync(new URL("content/intonation/sets.json", ROOT), "utf8"));
const SENTENCES = SETS.sets.flatMap((s) => s.sentences);

/** Synthesize a signal whose frequency follows freqAt(t) (phase-continuous), optional harmonics. */
function synth(seconds, sampleRate, freqAt, { harmonics = [1], amp = 0.4 } = {}) {
  const n = Math.round(seconds * sampleRate);
  const out = new Float32Array(n);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    phase += (2 * Math.PI * freqAt(t)) / sampleRate;
    let v = 0;
    harmonics.forEach((a, h) => {
      v += a * Math.sin((h + 1) * phase);
    });
    out[i] = (amp * v) / harmonics.reduce((s, a) => s + Math.abs(a), 0);
  }
  return out;
}

const voicedF0 = (frames) => frames.filter((f) => f.f0 > 0).map((f) => f.f0);

for (const sr of [16000, 44100, 48000])
  for (const hz of [110, 220, 300])
    test(`pure sine ${hz} Hz at ${sr} Hz is tracked within 2%`, () => {
      const frames = trackPitch(
        synth(0.6, sr, () => hz),
        sr,
      );
      const f0 = voicedF0(frames);
      assert.ok(f0.length > frames.length * 0.9, `voiced ${f0.length}/${frames.length}`);
      for (const f of f0) assert.ok(Math.abs(f - hz) / hz < 0.02, `${f.toFixed(1)} vs ${hz}`);
    });

test("frames are ~10 ms apart", () => {
  const frames = trackPitch(
    synth(0.5, 16000, () => 200),
    16000,
  );
  const gaps = frames.slice(1).map((f, i) => f.t - frames[i].t);
  for (const g of gaps) assert.ok(Math.abs(g - 0.01) < 0.0011, String(g));
});

test("a rising glide is detected as rising", () => {
  const sr = 16000;
  const a = analyzePitch(
    synth(1.2, sr, (t) => 150 + 100 * (t / 1.2)),
    sr,
  );
  const pts = learnerContour(a.frames);
  assert.ok(pts.at(-1) - pts[0] > 5, `${pts[0]} → ${pts.at(-1)}`);
  assert.equal(classifyContour(pts), "rise");
});

test("a falling glide is detected as falling", () => {
  const sr = 22050;
  const a = analyzePitch(
    synth(1.2, sr, (t) => 260 - 120 * (t / 1.2)),
    sr,
  );
  const pts = learnerContour(a.frames);
  assert.ok(pts[0] - pts.at(-1) > 5);
  assert.equal(classifyContour(pts), "fall");
});

test("silence and quiet noise are unvoiced", () => {
  const sr = 16000;
  assert.equal(voicedF0(trackPitch(new Float32Array(sr), sr)).length, 0);
  let seed = 7;
  const noise = Float32Array.from({ length: sr }, () => {
    seed = (seed * 16807) % 2147483647;
    return ((seed / 2147483647) * 2 - 1) * 0.003;
  });
  assert.equal(voicedF0(trackPitch(noise, sr)).length, 0);
  const a = analyzePitch(new Float32Array(sr), sr);
  assert.equal(a.voicedCount, 0);
  assert.equal(isReliable(a), false);
  assert.equal(learnerContour(a.frames), null);
});

test("white noise at speaking level is mostly unvoiced", () => {
  let seed = 3;
  const sr = 16000;
  const noise = Float32Array.from({ length: sr }, () => {
    seed = (seed * 16807) % 2147483647;
    return ((seed / 2147483647) * 2 - 1) * 0.3;
  });
  const frames = trackPitch(noise, sr);
  assert.ok(voicedF0(frames).length < frames.length * 0.1);
});

for (const hz of [110, 180, 240])
  test(`harmonic-rich ${hz} Hz (weak fundamental) has no octave errors`, () => {
    const sr = 44100;
    // Fundamental weaker than its 2nd and 3rd harmonics, as in many voices.
    const frames = trackPitch(
      synth(0.6, sr, () => hz, { harmonics: [0.35, 1, 0.8, 0.5, 0.3, 0.2] }),
      sr,
    );
    const f0 = voicedF0(frames);
    assert.ok(f0.length > frames.length * 0.9);
    for (const f of f0) assert.ok(Math.abs(f - hz) / hz < 0.03, `${f.toFixed(1)} vs ${hz}`);
  });

test("median normalisation: semitones are relative to the speaker's own median", () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
  assert.ok(Math.abs(toSemitones(440, 220) - 12) < 1e-9);
  const sr = 16000;
  // The same melody in a low and a high voice gives the same semitone contour.
  const melody = (base) => (t) => base * 2 ** ((4 * Math.sin(Math.PI * (t / 1.0))) / 12);
  const low = learnerContour(analyzePitch(synth(1, sr, melody(110)), sr).frames);
  const high = learnerContour(analyzePitch(synth(1, sr, melody(240)), sr).frames);
  for (let i = 0; i < low.length; i++)
    assert.ok(Math.abs(low[i] - high[i]) < 0.6, `${i}: ${low[i]} vs ${high[i]}`);
  const st = cleanTrack(
    [100, 100, 200, 200, 200].map((f, i) => ({ t: i / 100, f0: f, rms: 0.1 })),
    { minRun: 1, smooth: 1 },
  );
  // 100 Hz is folded up an octave against the 200 Hz median: every frame lands on 0 semitones.
  for (const f of st.frames) assert.ok(Math.abs(f.st) < 1e-9);
});

test("short voiced blips are dropped", () => {
  const frames = [0, 0, 200, 0, 0, 200, 210, 205, 0].map((f0, i) => ({ t: i / 100, f0, rms: 0.1 }));
  const { frames: out } = cleanTrack(frames, { minRun: 3, smooth: 1 });
  assert.equal(out[2].st, null);
  assert.ok(out[6].st !== null);
});

test("contour classifier: rise, fall, rise-fall and level", () => {
  const n = 48;
  const at = (fn) => Array.from({ length: n }, (_, i) => fn(i / (n - 1)));
  assert.equal(classifyContour(at((x) => (x < 0.7 ? 0 : (x - 0.7) * 20))), "rise");
  assert.equal(classifyContour(at((x) => 3 - 7 * x)), "fall");
  assert.equal(classifyContour(at((x) => (x < 0.7 ? 1 : 1 - (x - 0.7) * 18))), "fall");
  assert.equal(classifyContour(at((x) => 5 * Math.sin(Math.PI * x) - 1 - 3 * x)), "rise-fall");
  assert.equal(classifyContour(at(() => 0.2)), "level");
  assert.equal(classifyContour(at((x) => 0.5 * Math.sin(8 * x))), "level");
});

test("every authored guide has the shape of its pattern", () => {
  for (const s of SENTENCES)
    assert.equal(classifyContour(guideContour(s)), PATTERN_SHAPE[s.pattern], s.id);
});

test("content: six sets of 8-12 sentences, each with EN/ES and a valid pattern", () => {
  const ids = [
    "questions-up",
    "questions-down",
    "lists",
    "strong-statements",
    "feelings",
    "academic",
  ];
  assert.deepEqual(
    SETS.sets.map((s) => s.id),
    ids,
  );
  const seen = new Set();
  for (const set of SETS.sets) {
    assert.ok(set.title?.en && set.title?.es && set.intro?.en && set.intro?.es, set.id);
    assert.ok(
      set.sentences.length >= 8 && set.sentences.length <= 12,
      `${set.id}: ${set.sentences.length}`,
    );
    for (const s of set.sentences) {
      assert.deepEqual(sentenceProblems(s), [], s.id);
      assert.ok(PATTERNS.includes(s.pattern));
      assert.ok(!seen.has(s.id), `duplicate ${s.id}`);
      seen.add(s.id);
      assert.ok(s.tip.en.split(/\s+/).length <= 16, `${s.id}: tip is one short line`);
    }
  }
  const academic = SETS.sets
    .find((s) => s.id === "academic")
    .sentences.map((s) => s.text)
    .join(" ");
  assert.match(academic, /The main reason is/);
  assert.match(academic, /In conclusion/);
});

test("observation: shape-based, withheld when the signal is unreliable", () => {
  const up = SENTENCES.find((s) => s.pattern === "yn-rise");
  const down = SENTENCES.find((s) => s.pattern === "fall");
  const rf = SENTENCES.find((s) => s.pattern === "rise-fall");
  const rising = guideContour(up);
  const falling = guideContour(down);
  assert.equal(observe(up, rising, false), null);
  assert.equal(observe(up, null, true), null);
  assert.match(observe(up, rising, true).en, /went up at the end, like the guide/);
  assert.match(observe(up, falling, true).en, /^Try letting your voice go up on "pizza"/);
  assert.match(observe(down, falling, true).en, /went down at the end/);
  assert.match(observe(down, rising, true).en, /^Try letting your voice go down on "today"/);
  assert.match(observe(rf, guideContour(rf), true).en, /up and then down/);
  for (const o of [observe(up, rising, true), observe(down, rising, true)])
    assert.ok(o.es && o.es !== o.en);
});

test("reliability needs enough voiced pitch", () => {
  const sr = 16000;
  assert.equal(
    isReliable(
      analyzePitch(
        synth(1, sr, () => 200),
        sr,
      ),
    ),
    true,
  );
  assert.equal(
    isReliable(
      analyzePitch(
        synth(0.2, sr, () => 200),
        sr,
      ),
    ),
    false,
  );
});

test("stress dots come from loudness peaks and are sized by loudness", () => {
  const sr = 16000;
  const sig = synth(1.2, sr, () => 180, { amp: 1 });
  for (let i = 0; i < sig.length; i++) {
    const t = i / sr;
    const env =
      0.15 +
      0.85 * Math.exp(-(((t - 0.3) / 0.06) ** 2)) +
      0.5 * Math.exp(-(((t - 0.9) / 0.06) ** 2));
    sig[i] *= env * 0.4;
  }
  const dots = stressDots(analyzePitch(sig, sr), 2);
  assert.equal(dots.length, 2);
  assert.ok(dots[0].x < dots[1].x);
  assert.ok(dots[0].size > dots[1].size, "the louder syllable gets the bigger dot");
});

test("no score, percent or accuracy in feedback copy", () => {
  const files = [
    "src/intonation/contour.js",
    "src/intonation/mirror.js",
    "src/intonation/view.js",
    "src/lang/prosody-mirror.js",
  ];
  // Every quoted string in the learner-facing modules (comments are stripped first).
  const banned =
    /\bscor(e|es|ing)\b|%|\baccura(te|cy)\b|\bpuntuaci[oó]n\b|\bprecisi[oó]n\b|\bporcentaje\b|\bpronunciation (score|rating)\b/i;
  for (const f of files) {
    const src = readFileSync(new URL(f, ROOT), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "");
    const strings = src.match(/"(?:[^"\\\n]|\\.)*"|`(?:[^`\\]|\\.)*`/g) || [];
    for (const s of strings) {
      if (/^`?\s*<svg|stroke-dasharray|style="opacity|class="|^"[a-z-]+"$/.test(s)) continue;
      assert.doesNotMatch(s.replace(/\$\{[^}]*\}/g, ""), banned, `${f}: ${s.slice(0, 80)}`);
    }
  }
  const outputs = [];
  for (const s of SENTENCES)
    for (const shape of ["rise", "fall", "rise-fall", "level"]) {
      const pts = guideContour({
        ...s,
        pattern: { rise: "rise", fall: "fall", "rise-fall": "rise-fall", level: "fall" }[shape],
      });
      outputs.push(observe(s, pts, true), describeShape(shape, "x"));
    }
  for (const s of SENTENCES) outputs.push(s.tip);
  for (const o of outputs.filter(Boolean)) {
    assert.doesNotMatch(o.en, banned);
    assert.doesNotMatch(o.es, banned);
  }
});
