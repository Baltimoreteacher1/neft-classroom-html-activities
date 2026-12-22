// Sound for the Math Universe, checked without ears: every theme parses, stays in key,
// has no accidental semitone rubs and joins its own start; every effect a game asks for
// exists; voices are capped; and no failure of the audio device reaches the game.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  AMBIENT,
  AudioBus,
  CAPS,
  EFFECTS,
  VoicePool,
} from "../../math/games/universe/runtime/audio.js";
import { DUCKS, LEVEL, RECIPES, SURFACES } from "../../math/games/universe/runtime/audio-fx.js";
import { hz, SR, VOICES } from "../../math/games/universe/runtime/audio-voices.js";
import {
  AHEAD,
  Conductor,
  mix,
  samplesFor,
} from "../../math/games/universe/runtime/music-player.js";
import {
  barNotes,
  compile,
  LAYERS,
  nearest,
  parseChord,
} from "../../math/games/universe/runtime/music-score.js";
import { ALIASES, THEMES, themeKey } from "../../math/games/universe/runtime/music-themes.js";

const UNI = join(dirname(fileURLToPath(import.meta.url)), "../../math/games/universe");
const near = (a, b, e, why) => assert.ok(Math.abs(a - b) <= e, `${why}: ${a} vs ${b}`);

// ---------- themes ----------
assert.equal(Object.keys(THEMES).length, 17);
const looks = new Set();
for (const key of Object.keys(THEMES)) {
  const c = compile(key);
  const t = c.theme;
  looks.add(t.tonic % 12);
  const scale = new Set(t.scale.map((s) => (s + t.tonic) % 12));
  for (const s of Object.values(c.sections)) {
    assert.equal(s.melody.length, s.chords.length, `${key}/${s.id}: one melody bar per chord`);
    assert.equal(s.bass.length, c.unitsPerBar, `${key}/${s.id}: bass fills the bar`);
    s.melody.forEach((b, i) =>
      assert.equal(
        b.reduce((n, x) => n + x.len, 0),
        c.unitsPerBar,
        `${key}/${s.id} bar ${i + 1}: full length`,
      ),
    );
    for (const l of [s.arp, s.drums]) assert.ok(l.length >= 4 && l.length <= 16);
  }
  assert.ok(c.seconds > 100 && c.seconds < 180, `${key}: a pass lasts ${c.seconds.toFixed(0)} s`);
  near(c.seconds, c.order.length * c.barSeconds, 1e-9, `${key}: loop length is whole bars`);
  // Every section closes on a chord that is allowed to lead back to the top.
  const passes = [];
  for (let pass = 0; pass < 6; pass++) {
    const heard = [];
    c.order.forEach((_, index) => {
      const { chord, notes } = barNotes(c, { pass, index });
      assert.deepEqual(barNotes(c, { pass, index }).notes, notes, `${key}: a bar is repeatable`);
      const pitched = notes.filter((n) => n.layer !== "drums");
      for (const n of notes) {
        assert.ok(LAYERS.includes(n.layer) && VOICES[n.inst], `${key}: ${n.inst} exists`);
        assert.ok(n.t >= 0 && n.t < c.unitsPerBar && n.d > 0 && n.v > 0 && n.v < 1.2);
        assert.ok(n.midi >= 28 && n.midi <= 96, `${key}: ${n.midi} is in a hearable range`);
      }
      for (const n of pitched)
        assert.ok(
          scale.has(n.midi % 12) || chord.pcs.includes(n.midi % 12),
          `${key} bar ${index + 1}: ${n.layer} ${n.midi} is outside the key and ${chord.name}`,
        );
      pitched.forEach((a, i) => {
        for (const b of pitched.slice(i + 1)) {
          const gap = Math.abs(a.midi - b.midi);
          const both = Math.min(a.t + a.d, b.t + b.d) - Math.max(a.t, b.t);
          assert.ok(
            !((gap === 1 || gap === 13) && both >= 1.2),
            `${key} bar ${index + 1}: ${a.layer} ${a.midi} rubs ${b.layer} ${b.midi}`,
          );
        }
      });
      heard.push(notes.map((n) => `${n.inst}${n.midi}@${n.t}`).join());
    });
    passes.push(heard.join("|"));
  }
  assert.equal(new Set(passes).size, 6, `${key}: six passes in a row all differ`);
  for (const kind of ["home", "open"]) {
    const b = barNotes(c, { kind });
    assert.ok(b.notes.length > 1);
    if (kind === "open")
      assert.ok(
        b.notes.every((n) => n.layer === "pad"),
        "a miss leaves only the held chord",
      );
  }
  // The Final Reality is in a minor key and comes home to its relative major: the light at the end.
  const homeRoot = (t.tonic + (key === "final" ? 3 : 0)) % 12;
  assert.equal(c.home.chord.root, homeRoot, `${key}: a success lands on the home chord`);
  assert.ok(
    !c.open.chord.pcs.includes((c.open.chord.root + 4) % 12),
    `${key}: the open chord has no third to settle it`,
  );
  assert.ok(samplesFor(key).length < 60, `${key}: few enough samples to prepare`);
}
assert.ok(looks.size >= 11, "no more than a few share a key");
assert.equal(
  new Set(Object.values(THEMES).map((t) => `${t.lead}/${t.arp}/${t.bass}/${t.beats}/${t.bpm}`))
    .size,
  17,
);
assert.deepEqual(parseChord("F^7").pcs, [5, 9, 0, 4]);
assert.equal(parseChord("G/B").bass, 11);
assert.equal(nearest([0, 4, 7], 61), 60);
assert.throws(() => parseChord("H7"));

// ---------- layers ----------
let before = 0;
for (let l = 0; l <= 4; l++) {
  const on = Object.values(mix(l, false)).filter(Boolean).length;
  assert.ok(on >= before, "a repaired world never loses a layer");
  before = on;
}
assert.equal(before, LAYERS.length);
assert.deepEqual(
  Object.entries(mix(4, true))
    .filter(([, v]) => v)
    .map(([k]) => k),
  ["pad", "arp"],
);

// ---------- the conductor ----------
{
  const got = [];
  const c = new Conductor((n, at) => got.push({ ...n, at }));
  c.level = 4;
  c.start("rail", 0);
  const bar = compile("rail").barSeconds;
  for (let now = 0; now < bar * 60; now += 0.12) {
    const from = got.length;
    c.pump(now);
    for (const n of got.slice(from))
      assert.ok(n.at >= now && n.at < now + AHEAD + 1e-9, "scheduled ahead, not late");
    assert.ok(c.queue.length < 120 && c.past.length <= 6, "nothing accumulates");
  }
  assert.equal(c.pass, 1, "the form came round");
  const starts = [...new Set(got.filter((n) => n.layer === "bass" && n.t === 0).map((n) => n.at))];
  for (let i = 1; i < starts.length; i++)
    near(starts[i] - starts[i - 1], bar, 1e-6, "bars join with no gap, loop included");
}
{
  const c = new Conductor(() => {});
  c.start("giant", 0);
  c.pump(0);
  c.pump(3);
  const at = c.cut(3, "home");
  assert.ok(at > 3 && at < 3.5, "a success lands within half a second");
  c.pump(3);
  assert.equal(c.barAt(at).kind, "home");
  assert.equal(c.cut(3.6, "home"), null, "a second success does not restart the cadence");
  const miss = c.cut(4, "open");
  c.pump(4);
  assert.equal(c.barAt(miss).kind, "open");
  const h = c.harmony(miss);
  assert.ok(
    compile("giant").open.chord.pcs.includes(h.near(60) % 12),
    "effects follow the hanging chord",
  );
  // The page slept for a minute: carry on from now, with no burst.
  c.pump(64);
  assert.ok(c.nextBar > 64 && c.nextBar < 64 + 2 * c.c.barSeconds);
}

// ---------- instruments ----------
for (const [name, v] of Object.entries(VOICES)) {
  const { data, rate = SR, loopStart, loopEnd } = v.bake(hz(60));
  let sum = 0;
  let step = 0;
  for (const d of data)
    for (let i = 0; i < d.length; i++) {
      assert.ok(Math.abs(d[i]) <= 1.5, `${name}: finite and bounded`);
      sum += d[i];
    }
  near(sum / data[0].length, 0, 0.01, `${name}: no DC offset`);
  if (loopEnd) {
    const a = Math.round(loopStart * rate);
    const b = Math.round(loopEnd * rate);
    assert.ok(b <= data[0].length, `${name}: loops inside its sample`);
    for (let i = a + 1; i < a + 4000; i++)
      step = Math.max(step, Math.abs(data[0][i] - data[0][i - 1]));
    assert.ok(
      Math.abs(data[0][b - 1] - data[0][a]) <= step * 1.5 + 0.01,
      `${name}: the loop joins`,
    );
  } else near(data[0].at(-1), 0, 1e-3, `${name}: ends in silence`);
}

// ---------- effects ----------
const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir, { withFileTypes: true })) {
    if (f.isDirectory()) walk(join(dir, f.name));
    else if (f.name.endsWith(".js") && !/^(audio|music)/.test(f.name))
      files.push(join(dir, f.name));
  }
})(UNI);
let calls = 0;
for (const f of files) {
  const src = readFileSync(f, "utf8");
  const at = f.slice(UNI.length);
  for (const m of src.matchAll(/audio\??\.sfx(?:\?\.)?\(/g)) {
    // The first argument, up to its own comma or closing bracket.
    let depth = 0;
    let i = m.index + m[0].length;
    const from = i;
    for (; i < src.length; i++) {
      if ("([{".includes(src[i])) depth++;
      else if (")]}".includes(src[i]) && depth-- === 0) break;
      else if (src[i] === "," && depth === 0) break;
    }
    const names = src
      .slice(from, i)
      .replace(/[!=]==?\s*(["'])[^"']*\1/g, "")
      .matchAll(/["']([^"']+)["']/g);
    for (const n of names) {
      assert.ok(EFFECTS.includes(n[1]), `${at}: effect "${n[1]}" does not exist`);
      calls++;
    }
  }
  for (const m of src.matchAll(/audio\??\.step(?:\?\.)?\(\s*["']([a-z]+)["']/g))
    assert.ok(SURFACES[m[1]], `${at}: surface "${m[1]}" does not exist`);
  for (const m of src.matchAll(/^\s*(?:static )?floor:\s*["']([a-z]+)["']/gm))
    assert.ok(SURFACES[m[1]], `${at}: floor "${m[1]}" does not exist`);
  for (const m of src.matchAll(/^\s*bed:\s*["']([\w-]+)["']/gm))
    assert.ok(THEMES[m[1]] || ALIASES[m[1]], `${at}: theme "${m[1]}" does not exist`);
}
assert.ok(calls > 50, `found the games' effect calls (${calls})`);
for (const n of [
  "jump",
  "land",
  "dash",
  "step",
  "tick",
  "open",
  "power",
  "lock",
  "strain",
  "success",
  "discover",
  "shift",
  "rewind",
  "checkpoint",
  "talk",
  "whistle",
  "brake",
  "pickup",
  "heavy",
  "pour",
  "glass",
  "wood",
  "paper",
  "whoosh",
  "machine-start",
  "machine-run",
  "machine-stop",
])
  assert.ok(EFFECTS.includes(n), `${n} exists`);
const x = {
  amount: 0.7,
  near: (m) => m,
  home: (m) => m,
  open: (m) => m,
  r: () => 0.4,
  land: 0.2,
  opt: {},
};
const kinds = [
  ...Object.entries(RECIPES),
  ...Object.entries(SURFACES).map(([k, f]) => [`step-${k}`, f]),
];
for (const [name, make] of kinds) {
  const layers = make(x);
  assert.ok(layers.length <= 9, `${name}: few enough voices`);
  for (const l of layers) {
    assert.ok(VOICES[l.v], `${name}: ${l.v} exists`);
    assert.ok(
      l.t >= 0 && l.d > 0 && l.g > 0 && l.t + l.d + (l.r || 0) < 3.5,
      `${name}: sane times`,
    );
    assert.ok(VOICES[l.v].one || l.m > 20, `${name}: ${l.v} has a pitch`);
    for (const v of [...(l.rate || []), ...(l.f || []).slice(1)])
      assert.ok(v > 0, `${name}: positive ramps`);
  }
}
for (const n of Object.keys(DUCKS)) assert.ok(RECIPES[n]);
for (const [n] of kinds) if (n !== "step") assert.ok(LEVEL[n] > 0, `${n}: has a measured level`);

// ---------- voices are capped ----------
{
  const stopped = [];
  const p = new VoicePool(4);
  for (let i = 0; i < 9; i++) p.add({ start: 0, end: 10 - i, stop: () => stopped.push(10 - i) });
  assert.equal(p.live.length, 4);
  assert.deepEqual(stopped, [7, 6, 5, 4, 3], "the voice nearest its end gives way");
  p.add({ start: 50, end: 51, stop() {} });
  assert.equal(p.live.length, 1, "finished voices are forgotten");
}

// ---------- the bus, on a stand-in device ----------
const param = (v = 0) => ({
  value: v,
  setValueAtTime() {},
  linearRampToValueAtTime() {},
  setTargetAtTime() {},
  exponentialRampToValueAtTime(to) {
    assert.ok(to > 0);
  },
  cancelScheduledValues() {},
});
const node = () => ({
  connect() {},
  disconnect() {},
  start() {},
  stop() {},
  gain: param(1),
  pan: param(),
  frequency: param(),
  Q: param(),
  playbackRate: param(1),
  threshold: param(),
  knee: param(),
  ratio: param(),
  attack: param(),
  release: param(),
});
class FakeContext {
  constructor() {
    this.state = "running";
    this.currentTime = 0;
    this.sampleRate = 8000;
    this.destination = node();
    for (const n of [
      "Gain",
      "BufferSource",
      "BiquadFilter",
      "DynamicsCompressor",
      "WaveShaper",
      "Convolver",
      "StereoPanner",
      "Oscillator",
    ])
      this[`create${n}`] = node;
  }
  createBuffer(_ch, length, sampleRate) {
    return {
      length,
      sampleRate,
      numberOfChannels: 1,
      duration: length / sampleRate,
      copyToChannel() {},
    };
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  suspend() {
    this.state = "suspended";
    return Promise.resolve();
  }
}
{
  // Before a gesture nothing exists and nothing throws.
  const bus = new AudioBus({ sfx: 0.8, music: 0.45, voice: 0 });
  bus.sfx("jump");
  bus.startMusic("plant");
  bus.setVolume("music", 0.3);
  bus.layers(2);
  bus.think(true);
  bus.machine("lift", true);
  bus.stopMusic();
  bus.setMuted(true);
  bus.setMuted(false);
  assert.equal(bus.ready(), false);
  assert.equal(bus.ctx, null);

  bus.startMusic("rail");
  const ctx = new FakeContext();
  bus.attach(ctx, true);
  assert.equal(bus.conductor.key, "rail", "music asked for before the gesture starts after it");
  bus.layers(5, 5);
  bus.think(false);
  for (let i = 0; i < 400; i++) {
    ctx.currentTime += 0.1;
    bus.tick();
    for (const e of EFFECTS) bus.sfx(e, 1, { x: (i % 10) / 10 });
    bus.step("metal", 0.3);
    for (let k = 0; k < 5; k++) bus.machine(`m${k}`, i % 3 > 0, { x: 0.5 });
    assert.ok(
      bus.pools.music.live.length <= CAPS.music && bus.pools.sfx.live.length <= CAPS.sfx,
      "voice cap holds",
    );
    assert.ok(bus.machines.size <= CAPS.machine);
  }
  bus.sfx("no-such-sound");
  const playing = bus.conductor.origin;
  bus.startMusic("rail");
  assert.equal(bus.conductor.origin, playing, "the next level keeps the same music running");
  // A device that breaks mid-game costs the sound and nothing else.
  ctx.createBufferSource = () => {
    throw new Error("device lost");
  };
  ctx.currentTime += 5;
  bus.sfx("success");
  bus.step();
  bus.tick();
  bus.machine("x", true);
}
{
  // Successes build the music when the game never says how far along it is.
  const bus = new AudioBus({});
  bus.attach(new FakeContext(), true);
  bus.startMusic("giant");
  const heard = [];
  for (let i = 0; i < 8; i++) {
    bus.ctx.currentTime += 5;
    bus.tick();
    bus.sfx("success");
    heard.push(bus.conductor.level);
  }
  assert.deepEqual(heard, [1, 2, 2, 3, 3, 4, 4, 4]);
}

// ---------- the simulation's randomness is untouched ----------
for (const f of readdirSync(join(UNI, "runtime")).filter((f) => /^(audio|music)/.test(f)))
  assert.ok(
    !/Math\.random\(|from "\.\/sim\.js"|Date\.now/.test(
      readFileSync(join(UNI, "runtime", f), "utf8"),
    ),
    `${f}: own randomness only`,
  );
assert.equal(Object.keys(AMBIENT).length, Object.keys(THEMES).length);
assert.equal(themeKey("small-as-a-giant"), "giant");
assert.equal(themeKey("unknown"), "plant");

console.log(
  `PASS universe audio: 17 themes in key, ${EFFECTS.length} effects, ${Object.keys(SURFACES).length} surfaces, ${calls} calls checked`,
);
