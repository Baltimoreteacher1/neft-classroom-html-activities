// WIDA Practice in Every Class — shared helpers: DOM builder, icons, storage, speech, recorder.
// Nothing here leaves the device: progress is localStorage, recordings are in-memory blobs, speech is the browser's own.

export const LEVELS = [
  { id: "1_2", label: "Levels 1–2", short: "1–2", note: "Entering" },
  { id: "3_4", label: "Levels 3–4", short: "3–4", note: "Developing" },
  { id: "5_6", label: "Levels 5–6", short: "5–6", note: "Bridging" },
];
export const LEVEL_KEY = { "1_2": "l1_2", "3_4": "l3_4", "5_6": "l5_6" };

export const DOMAINS = [
  { id: "listening", name: "Listening", blurb: "Hear it, catch it, retell it" },
  { id: "speaking", name: "Speaking", blurb: "Say it with a partner" },
  { id: "reading", name: "Reading", blurb: "Read it and prove it" },
  { id: "writing", name: "Writing", blurb: "Build it and write it" },
];

/** Tiny hyperscript: h("button", { class: "x", onclick }, "Label", child). Strings are text, never HTML. */
export function h(tag, attrs, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "html") el.innerHTML = v;
    else if (v === true) el.setAttribute(k, "");
    else el.setAttribute(k, String(v));
  }
  append(el, children);
  return el;
}
function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

const PATHS = {
  listening:
    '<path d="M6 8.5a6 6 0 1 1 12 0c0 2.6-1.5 3.7-2.6 4.6-1 .8-1.4 1.5-1.4 2.9a3 3 0 0 1-5.6 1.5"/><path d="M9.5 8.5a2.5 2.5 0 0 1 5 0"/>',
  speaking:
    '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/>',
  reading:
    '<path d="M2 5.5C4.5 4 8 4 12 6c4-2 7.5-2 10-.5V19c-2.5-1.5-6-1.5-10 .5-4-2-7.5-2-10-.5z"/><path d="M12 6v13.5"/>',
  writing: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
  speaker:
    '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrowR: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  arrowL: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  redo: '<path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5"/><path d="M4 4v4.5h4.5"/>',
  print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  turtle:
    '<path d="M4 15c0-4 3.6-7 8-7s8 3 8 7z"/><path d="M20 13h1.5a1.5 1.5 0 0 0 0-3H20M6 15v2M18 15v2M3 15h18"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
};
export function icon(name, cls) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24");
  s.setAttribute("fill", "none");
  s.setAttribute("stroke", "currentColor");
  s.setAttribute("stroke-width", "2");
  s.setAttribute("stroke-linecap", "round");
  s.setAttribute("stroke-linejoin", "round");
  s.setAttribute("aria-hidden", "true");
  s.setAttribute("focusable", "false");
  if (cls) s.setAttribute("class", cls);
  s.innerHTML = PATHS[name] || "";
  return s;
}
export const domainIcon = (id) => h("span", { class: `wd-ico wd-ico--${id}` }, icon(id));

// ------------------------------------------------------------------------------------------------ storage

const PREFIX = "bcwida:v1:";
const memory = new Map();
export const store = {
  get(key, fallback = null) {
    try {
      const v = localStorage.getItem(PREFIX + key);
      return v == null ? fallback : JSON.parse(v);
    } catch {
      return memory.has(key) ? memory.get(key) : fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      memory.set(key, value);
    }
  },
};
export const doneKey = (unitId, domain, i) => `done:${unitId}:${domain}:${i}`;
export const isDone = (unitId, domain, i) => Boolean(store.get(doneKey(unitId, domain, i)));
export const markDone = (unitId, domain, i) => store.set(doneKey(unitId, domain, i), Date.now());
export function unitProgress(unit) {
  let done = 0;
  let total = 0;
  const domains = {};
  for (const d of DOMAINS) {
    const acts = unit.domains?.[d.id] || [];
    let n = 0;
    acts.forEach((_, i) => {
      if (isDone(unit.id, d.id, i)) n++;
    });
    domains[d.id] = { done: n, total: acts.length };
    done += n;
    total += acts.length;
  }
  return { done, total, domains };
}

// ------------------------------------------------------------------------------------------------ announce

export function announce(text) {
  const el = document.getElementById("wdAnnounce");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => {
    el.textContent = text;
  }, 30);
}

// ------------------------------------------------------------------------------------------------ speech

const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
let voice = null;
function pickVoice() {
  if (!synth) return null;
  const voices = synth.getVoices();
  return (
    voices.find((v) => /en-US/i.test(v.lang) && /natural|samantha|google|aria|jenny/i.test(v.name)) ||
    voices.find((v) => /en-US/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang)) ||
    null
  );
}
if (synth) {
  voice = pickVoice();
  synth.addEventListener?.("voiceschanged", () => {
    voice = pickVoice();
  });
}
export const canSpeak = () => Boolean(synth && typeof window.SpeechSynthesisUtterance === "function");
let speakToken = 0;
/** Speak text; resolves when it ends (or at once when speech is not available). */
export function speak(text, { rate = 0.95 } = {}) {
  stopSpeaking();
  if (!canSpeak() || !text) return Promise.resolve(false);
  const token = ++speakToken;
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(String(text));
    u.lang = "en-US";
    if (voice) u.voice = voice;
    u.rate = rate;
    // Some browsers (and voiceless devices) never fire onend; never leave a learner stuck on a "playing" button.
    let settled = false;
    const done = (ok) => {
      if (settled) return;
      settled = true;
      clearTimeout(guard);
      resolve(ok);
    };
    const guard = setTimeout(() => done(token === speakToken), 2500 + (String(text).length * 95) / rate);
    u.onend = () => done(token === speakToken);
    u.onerror = () => done(false);
    synth.speak(u);
  });
}
export function stopSpeaking() {
  speakToken++;
  try {
    synth?.cancel();
  } catch {}
}
export const rateFor = (level, slow) => (slow ? 0.72 : level === "1_2" ? 0.85 : level === "3_4" ? 0.95 : 1.02);

/** A "listen" button that toggles play/stop for one text. */
export function listenButton(
  getText,
  { label = "Listen", ariaLabel = null, level = "3_4", getSlow = () => false, onPlayed, cls = "wd-btn wd-btn--ghost" } = {},
) {
  const btn = h(
    "button",
    { type: "button", class: cls, "aria-pressed": "false", "aria-label": ariaLabel || null },
    icon("speaker"),
    label ? h("span", {}, label) : null,
  );
  const setText = (t) => {
    if (label) btn.lastChild.textContent = t;
  };
  let playing = false;
  btn.addEventListener("click", async () => {
    if (playing) {
      stopSpeaking();
      return;
    }
    playing = true;
    btn.setAttribute("aria-pressed", "true");
    setText("Stop");
    const ok = await speak(getText(), { rate: rateFor(level, getSlow()) });
    playing = false;
    btn.setAttribute("aria-pressed", "false");
    setText(label);
    if (ok !== false || !canSpeak()) onPlayed?.();
  });
  if (!canSpeak()) btn.title = "Read-aloud is not available in this browser";
  return btn;
}

// ------------------------------------------------------------------------------------------------ recorder

/** Record-yourself panel. Audio stays in memory on this device; nothing is uploaded or saved. */
export function recorder({ prompt = "Record yourself, then listen back." } = {}) {
  const wrap = h("div", { class: "wd-recorder" });
  const status = h("span", { class: "wd-recorder__status", role: "status" }, prompt);
  const recBtn = h("button", { type: "button", class: "wd-btn wd-btn--rec", "aria-pressed": "false" }, icon("mic"), h("span", {}, "Record"));
  const audioHost = h("div");
  wrap.append(
    h("div", { class: "wd-row" }, recBtn, status),
    audioHost,
    h("p", { class: "wd-recorder__note" }, "Your recording stays on this device. It is never uploaded or saved."),
  );
  const supported = typeof window.MediaRecorder === "function" && navigator.mediaDevices?.getUserMedia;
  if (!supported) {
    recBtn.disabled = true;
    status.textContent = "Recording is not available here. Say it out loud to your partner instead.";
    return { el: wrap, stop() {} };
  }
  let rec = null;
  let stream = null;
  let url = null;
  const release = () => {
    for (const t of stream?.getTracks?.() || []) t.stop();
    stream = null;
  };
  recBtn.addEventListener("click", async () => {
    if (rec && rec.state === "recording") {
      rec.stop();
      return;
    }
    stopSpeaking();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      status.textContent = "The microphone is blocked. Say it out loud to your partner instead.";
      return;
    }
    const chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      release();
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || "audio/webm" }));
      audioHost.replaceChildren(h("audio", { controls: true, src: url, "aria-label": "Your recording" }));
      recBtn.setAttribute("aria-pressed", "false");
      recBtn.lastChild.textContent = "Record again";
      status.textContent = "Listen back. Did you say everything you wanted to?";
      announce("Recording stopped. Press play to listen.");
    };
    rec.start();
    recBtn.setAttribute("aria-pressed", "true");
    recBtn.lastChild.textContent = "Stop recording";
    status.textContent = "Recording… press Stop when you finish.";
  });
  return {
    el: wrap,
    stop() {
      if (rec && rec.state === "recording") rec.stop();
      release();
    },
  };
}

// ------------------------------------------------------------------------------------------------ small widgets

export function feedback() {
  const el = h("div", { class: "wd-feedback", role: "status", "aria-live": "polite" });
  el.set = (kind, ...content) => {
    el.className = `wd-feedback${kind ? ` is-${kind}` : ""}`;
    el.replaceChildren(...content.filter(Boolean).map((c) => (c instanceof Node ? c : document.createTextNode(String(c)))));
  };
  el.clear = () => el.set(null);
  return el;
}

export function progressBar(label) {
  const fill = h("i", { style: "width:0%" });
  const text = h("span", {}, "");
  const el = h("div", { class: "wd-progress" }, text, h("div", { class: "wd-progress__bar", "aria-hidden": "true" }, fill));
  el.update = (n, total, word = label) => {
    fill.style.width = `${Math.round((n / Math.max(total, 1)) * 100)}%`;
    text.textContent = `${word} ${Math.min(n + 1, total)} of ${total}`;
  };
  el.setText = (t, pct) => {
    text.textContent = t;
    fill.style.width = `${pct}%`;
  };
  return el;
}

export function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const STOP = new Set(
  "the a an and or but of to in on at for with is are was were be it its this that these those as by from his her their our your my i you he she we they has have had do does did not no so than then also can will".split(
    " ",
  ),
);
export const contentWords = (s) =>
  String(s)
    .toLowerCase()
    .replace(/[^a-z0-9\s'-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
/** Share of the target's content words that appear in the answer (word stems compared on their first 5 letters). */
export function overlap(answer, target) {
  const want = [...new Set(contentWords(target))];
  if (!want.length) return 1;
  const have = new Set(contentWords(answer).map((w) => w.slice(0, 5)));
  return want.filter((w) => have.has(w.slice(0, 5))).length / want.length;
}
export const containsWord = (text, word) => {
  const parts = String(word)
    .toLowerCase()
    .split(/\s*…\s*|\s*\.\.\.\s*/)
    .filter(Boolean);
  const t = ` ${String(text).toLowerCase().replace(/[^a-z0-9\s'-]/g, " ")} `;
  return parts.every((p) => t.includes(` ${p.replace(/[^a-z0-9\s'-]/g, " ").trim()} `) || t.includes(` ${p.trim()}`));
};

/** Frames use [slot] or ___ for blanks; show them as a visible line. */
export const prettyFrame = (f) => String(f).replace(/\[[^\]]+\]/g, "____").replace(/_{3,}/g, "____");
