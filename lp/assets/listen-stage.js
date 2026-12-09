// The Listening Stage on a listening set page (tools/lp/site/practice.mjs listeningSet).
// One conversation, three ways to hear it:
//   This device  every speaker gets their own device voice and pitch (adults lower, students higher)
//   Studio       pre-rendered voices, one per speaker (assets/tts/clip-player.js, rendered by tools/tts)
//   Class voices real people from the class record each line on this device (class-voices.js)
// Plus: the cast lights up as each person talks, any one line can be replayed, the speed is three buttons, and a
// question or its proof can be played back. Nothing is uploaded.
import { $, $$, store, tr } from "./lib.js";

const synth = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;
const FEMALE =
  /female|samantha|karen|victoria|zira|aria|jenny|susan|allison|\bava\b|serena|moira|tessa|fiona|kate|libby|sonia|emma|michelle|salli|joanna|kendra|kimberly|\bivy\b|catherine|hazel|google us english/i;
const MALE =
  /\bmale\b|daniel|david|\bmark\b|\balex\b|fred|\bguy\b|ryan|george|\btom\b|aaron|arthur|oliver|matthew|justin|joey|christopher|eric|james|rishi|google uk english male/i;
const genderOf = (v) => (FEMALE.test(v.name) && !/\bmale\b/i.test(v.name) ? "f" : MALE.test(v.name) ? "m" : "x");

/** Device voice + pitch for each cast member: distinct voices first, then pitch keeps two speakers apart. */
function castVoices(cast) {
  const all = synth ? synth.getVoices().filter((v) => /^en([-_]|$)/i.test(v.lang)) : [];
  const local = all.filter((v) => v.localService !== false);
  const pool = local.length >= 2 ? local : all;
  const uses = new Map(); // voice -> how many speakers already have it
  return cast.map((c, i) => {
    const want = c.voice;
    const free = (v) => !uses.has(v);
    const pick =
      pool.find((v) => free(v) && want !== "x" && genderOf(v) === want) ||
      pool.find(free) ||
      pool.find((v) => want !== "x" && genderOf(v) === want) ||
      pool[i % Math.max(1, pool.length)] ||
      null;
    const before = uses.get(pick) || 0;
    if (pick) uses.set(pick, before + 1);
    const base = c.role === "adult" ? (want === "m" ? 0.9 : 1) : want === "m" ? 1.2 : 1.3;
    // A voice another speaker already has: move the pitch so the two still sound like two people.
    return { voice: pick, pitch: Math.min(1.7, Math.max(0.6, base + (before % 2 ? -0.2 : 0.2) * before)) };
  });
}

export function mountStage(app, data, hooks = {}) {
  const stage = $("[data-stage]", app);
  if (!stage || !Array.isArray(data.script)) return null;
  const lines = data.script;
  const cast = data.cast || [];
  const castIndex = (name) => Math.max(0, cast.findIndex((c) => c.name === name));
  const playBtn = $("[data-play]", stage);
  const replayBtn = $("[data-replay-line]", stage);
  const now = $("[data-now]", stage);
  const note = $("[data-voice-note]", stage);
  const transcript = $("[data-transcript]", stage);
  const tLines = $$(".t-line", stage);
  const dots = $$(".line-dot", stage);
  const cards = $$(".cast-card", stage);
  const stats = { plays: 0, replays: 0 };
  let rate = Number(store.get("listenRate", 0.9)) || 0.9;
  let source = store.get("listenVoices", "device");
  let token = 0;
  let current = -1;
  let playing = false;
  let voices = null;
  let clips = null;
  let classVoices = null;

  // ---- speed: three buttons, remembered on this device
  for (const b of $$("[data-speed]", stage)) {
    b.setAttribute("aria-pressed", String(Number(b.dataset.speed) === rate));
    b.addEventListener("click", () => {
      rate = Number(b.dataset.speed);
      store.set("listenRate", rate);
      for (const x of $$("[data-speed]", stage)) x.setAttribute("aria-pressed", String(x === b));
    });
  }

  // ---- voice source
  const voiceRow = $("[data-voices]", stage);
  voiceRow.hidden = false;
  const setSource = (s, quiet) => {
    source = s;
    store.set("listenVoices", s);
    for (const x of $$("[data-voice-src]", stage)) x.setAttribute("aria-pressed", String(x.dataset.voiceSrc === s));
    const cv = $("[data-class-voices]", stage);
    cv.hidden = s !== "class";
    if (s === "class") {
      ensureClass().then((m) => {
        if (!m) return;
        const n = m.count();
        if (!quiet)
          note.textContent = n
            ? `${tr("stage.classReady", "Class voices recorded")}: ${n} / ${lines.length}`
            : tr("stage.classEmpty", "No class voices yet. Open “Class voices” below to record each line.");
        if (!quiet && !n) cv.open = true;
      });
    } else if (s === "studio") {
      note.textContent = quiet ? "" : tr("stage.studioNote", "Studio voices play when this story has been recorded. If not, the device voices read it.");
    } else note.textContent = "";
  };
  for (const b of $$("[data-voice-src]", stage)) b.addEventListener("click", () => setSource(b.dataset.voiceSrc));
  // Someone who chose "Recorded voice" in their access profile starts on Studio.
  if (!store.get("listenVoices") && /"voice":"recorded"/.test(localStorage.getItem("lp-a11y") || "")) source = "studio";
  setSource(source, true);
  if (!synth) {
    $("[data-no-speech]", app).hidden = false;
    if (transcript) transcript.open = true;
  }

  function ensureClass() {
    classVoices =
      classVoices ||
      import("./class-voices.js")
        .then((m) => m.mountClassVoices($("[data-class-body]", stage), data, { play: (i) => playOnly([i]) }))
        .catch(() => null);
    return classVoices;
  }
  function ensureClips() {
    clips =
      clips ||
      Promise.all([import("/assets/tts/clip-player.js"), import("/assets/tts/tts-key.js")])
        .then(([player, key]) => ({ player, turns: key.dialogueTurns(spoken(), "en-US") }))
        .catch(() => null);
    return clips;
  }
  const spoken = () => lines.map((l) => `${l.speaker}: ${l.text}`);

  // ---- highlight who is talking
  function mark(i) {
    current = i;
    for (const [j, el] of tLines.entries()) el.classList.toggle("speaking-now", j === i);
    for (const [j, el] of dots.entries()) {
      el.classList.toggle("is-current", j === i);
      if (j === i) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    }
    const who = i >= 0 ? castIndex(lines[i].speaker) : -1;
    for (const [j, el] of cards.entries()) el.classList.toggle("is-talking", j === who);
    if (i >= 0) {
      now.textContent = `${tr("stage.line", "Line")} ${i + 1} / ${lines.length} · ${lines[i].speaker}`;
      replayBtn.disabled = false;
    }
    hooks.onLine?.(i);
  }

  // ---- one line, by source; resolves when it ends
  async function deviceLine(i, t) {
    if (!synth) return;
    voices = voices || castVoices(cast);
    const v = voices[castIndex(lines[i].speaker)] || {};
    synth.cancel();
    await new Promise((resolve) => {
      if (t !== token) return resolve();
      const u = new SpeechSynthesisUtterance(lines[i].text);
      if (v.voice) u.voice = v.voice;
      u.lang = v.voice ? v.voice.lang : "en-US";
      u.rate = rate;
      u.pitch = v.pitch || 1;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, ((lines[i].text.split(/\s+/).length / 2.3) * 1000) / rate + 3000);
      u.onend = u.onerror = done;
      synth.speak(u);
    });
  }
  async function studioLine(i, t) {
    const c = await ensureClips();
    if (!c || t !== token) return "missing";
    return c.player.playClipAsync(c.turns[i]?.text || lines[i].text, {
      lang: "en-US",
      voice: c.turns[i]?.voice,
      rate,
      recorded: true,
    });
  }
  async function classLine(i, t) {
    const m = await ensureClass();
    if (!m || t !== token) return "missing";
    return m.playLine(i, rate);
  }
  async function line(i, t) {
    mark(i);
    if (source === "studio" && (await studioLine(i, t)) !== "missing") return;
    if (source === "class" && (await classLine(i, t)) !== "missing") return;
    if (t !== token) return;
    await deviceLine(i, t);
  }

  function stop() {
    token++;
    playing = false;
    synth?.cancel();
    clips?.then((c) => c?.player.stopRecorded());
    classVoices?.then((m) => m?.stop());
    hooks.onStop?.();
    setPlayLabel(stats.plays ? "practice.replay" : "practice.play");
    for (const el of tLines) el.classList.remove("speaking-now");
    for (const el of cards) el.classList.remove("is-talking");
  }
  function setPlayLabel(key) {
    const label = playBtn.querySelector("[data-i18n]");
    label.dataset.i18n = key;
    label.textContent = tr(key, { "practice.play": "Play", "practice.stop": "Stop", "practice.replay": "Play again" }[key]);
  }

  /** Play some lines in order (the whole conversation, one line, or a proof). */
  async function playOnly(indices, opts = {}) {
    stop();
    const t = ++token;
    playing = true;
    setPlayLabel("practice.stop");
    hooks.onStart?.();
    // Whole conversation on Studio: one timing map, gaps and voices exactly as rendered.
    if (opts.whole && source === "studio") {
      const c = await ensureClips();
      if (c && t === token) {
        const outcome = await c.player.playDialogueAsync(spoken(), {
          rate,
          recorded: true,
          onTurn: (i) => mark(i),
        });
        if (outcome !== "missing") return t === token && finish();
        note.textContent = tr("stage.studioMissing", "Studio voices are not recorded for this story yet, so this device is reading it.");
      }
    }
    for (const i of indices) {
      if (t !== token) return;
      await line(i, t);
      if (t !== token) return;
      await new Promise((r) => setTimeout(r, 260 / rate));
    }
    if (t === token) finish();
  }
  function finish() {
    playing = false;
    stats.plays++;
    hooks.onStop?.();
    setPlayLabel("practice.replay");
    for (const el of tLines) el.classList.remove("speaking-now");
    for (const el of cards) el.classList.remove("is-talking");
    // After the first full listen, the plan moves to "listen for details".
    const pass = Math.min(2, stats.plays + 1);
    for (const li of $$("[data-pass]", stage)) li.classList.toggle("is-now", Number(li.dataset.pass) === pass);
  }

  playBtn.addEventListener("click", () => {
    if (playing) return stop();
    playOnly(
      lines.map((_, i) => i),
      { whole: true },
    );
  });
  replayBtn.addEventListener("click", () => {
    if (current < 0) return;
    stats.replays++;
    playOnly([current]);
  });
  for (const d of dots)
    d.addEventListener("click", () => {
      stats.replays++;
      playOnly([Number(d.dataset.line)]);
    });
  transcript?.addEventListener("toggle", () => {
    $("summary [data-i18n]", transcript).textContent = transcript.open
      ? tr("practice.hideTranscript", "Hide the words")
      : tr("practice.transcript", "Show the words");
  });
  $$("[data-pass]", stage)[0]?.classList.add("is-now");

  // ---- notes stay on this device
  const notes = $("[data-notes]", stage);
  if (notes) {
    notes.value = store.get(`notes:${data.id}`, "") || "";
    notes.addEventListener("input", () => store.set(`notes:${data.id}`, notes.value));
  }
  // Voices load late on some devices; reassign when they arrive.
  synth?.addEventListener?.("voiceschanged", () => {
    voices = null;
  });
  addEventListener("pagehide", stop);

  return {
    stats,
    stop,
    playLines: (idx) => playOnly(idx),
    /** Speak plain text (a question) with the narrator voice. */
    async say(text) {
      stop();
      const t = ++token;
      if (!synth) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "en-US";
      u.rate = rate;
      await new Promise((r) => {
        u.onend = u.onerror = r;
        setTimeout(r, (text.split(/\s+/).length / 2.3) * 1000 / rate + 3000);
        if (t === token) synth.speak(u);
      });
    },
    /** Light up lines as the proof for an answer, and open the words. */
    showProof(indices) {
      for (const [j, el] of tLines.entries()) el.classList.toggle("is-proof", indices.includes(j));
      for (const [j, el] of dots.entries()) el.classList.toggle("is-proof", indices.includes(j));
    },
    openTranscript() {
      if (transcript) transcript.open = true;
    },
  };
}
