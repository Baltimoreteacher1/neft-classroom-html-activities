// Class voices: real people from the class record each line of a listening script, on this device.
// Clips live in this browser's IndexedDB only. A teacher can save them as a voice-pack file and open that file on
// another device (a classroom Chromebook, the projector). Nothing is uploaded to the site, ever.
import { $, $$, download, escapeHtml, toast, tr } from "./lib.js";

const DB = "lp-class-voices";
const STORE = "clips";
const PACK_KIND = "lp-class-voice-pack";

function db() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  });
}
const getClip = (key) => tx("readonly", (s) => s.get(key));
const putClip = (key, value) => tx("readwrite", (s) => s.put(value, key));
const delClip = (key) => tx("readwrite", (s) => s.delete(key));

const toB64 = (blob) =>
  new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(",")[1] || "");
    r.readAsDataURL(blob);
  });
const fromB64 = (b64, type) => {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
};

export async function mountClassVoices(body, data, hooks = {}) {
  const lines = data.script;
  const key = (i) => `${data.id}:${i}`;
  const have = new Map(); // line -> { blob, type, by }
  try {
    for (const [i] of lines.entries()) {
      const c = await getClip(key(i));
      if (c?.blob) have.set(i, c);
    }
  } catch {
    body.innerHTML = `<p class="note">${escapeHtml(tr("stage.classNoStore", "This browser cannot save class voices. Private mode may be on, or storage may be off."))}</p>`;
    return null;
  }
  const canRecord = typeof MediaRecorder === "function" && navigator.mediaDevices?.getUserMedia;
  let audio = null;
  let rec = null;

  body.innerHTML = `<p>${escapeHtml(tr("stage.classIntro", "Choose a reader for each part. Then record each line. Classmates, a teacher or family members can read. To hear the whole story, choose “Class voices” at the top and press Play."))}</p>
<p class="muted">${escapeHtml(tr("stage.classPrivacy", "Recordings stay in this browser. They are never uploaded. Ask before you share anyone's voice."))}</p>
<ol class="cv-list">${lines
    .map(
      (l, i) => `<li class="cv-row" data-cv="${i}"><p class="cv-line"><strong>${escapeHtml(l.speaker)}:</strong> ${escapeHtml(l.text)}</p>
<div class="btn-row cv-actions"><button type="button" class="btn small" data-cv-rec>${escapeHtml(tr("stage.record", "Record"))}</button><button type="button" class="btn small secondary" data-cv-play hidden>${escapeHtml(tr("practice.play", "Play"))}</button><button type="button" class="btn small ghost" data-cv-del hidden>${escapeHtml(tr("stage.redo", "Delete"))}</button><span class="cv-state muted" aria-live="polite"></span></div></li>`,
    )
    .join("")}</ol>
<p class="cv-progress" data-cv-progress aria-live="polite"></p>
<div class="btn-row"><button type="button" class="btn small secondary" data-cv-export>${escapeHtml(tr("stage.export", "Save voice pack"))}</button><label class="btn small ghost cv-import"><input type="file" accept=".json,application/json" data-cv-import class="visually-hidden"><span>${escapeHtml(tr("stage.import", "Open a voice pack"))}</span></label></div>
${canRecord ? "" : `<p class="note">${escapeHtml(tr("stage.noMic", "Recording is not available in this browser. You can still open a voice pack made on another device."))}</p>`}`;

  const progress = $("[data-cv-progress]", body);
  function draw() {
    for (const row of $$(".cv-row", body)) {
      const i = Number(row.dataset.cv);
      const on = have.has(i);
      row.classList.toggle("is-done", on);
      $("[data-cv-play]", row).hidden = !on;
      $("[data-cv-del]", row).hidden = !on;
      $("[data-cv-rec]", row).textContent = on ? tr("stage.reRecord", "Record again") : tr("stage.record", "Record");
      $("[data-cv-rec]", row).disabled = !canRecord;
    }
    progress.textContent = `${tr("stage.classReady", "Class voices recorded")}: ${have.size} / ${lines.length}`;
  }

  function play(i, rate = 1) {
    stop();
    const c = have.get(i);
    if (!c) return Promise.resolve("missing");
    return new Promise((resolve) => {
      audio = new Audio(URL.createObjectURL(c.blob));
      audio.playbackRate = rate / 0.9; // 0.9 is "Normal" on the stage
      const end = (outcome) => {
        if (audio) URL.revokeObjectURL(audio.src);
        resolve(outcome);
      };
      audio.onended = () => end("ended");
      audio.onerror = () => end("missing");
      audio.onpause = () => audio && !audio.ended && end("stopped");
      audio.play().catch(() => end("missing"));
    });
  }
  function stop() {
    if (audio) {
      const a = audio;
      audio = null;
      a.pause();
    }
  }

  async function record(row, i) {
    const state = $(".cv-state", row);
    const btn = $("[data-cv-rec]", row);
    if (rec && rec.state === "recording") {
      rec.stop();
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      state.textContent = tr("stage.micOff", "The microphone is off for this site.");
      return;
    }
    const chunks = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      for (const t of stream.getTracks()) t.stop();
      const type = rec.mimeType || "audio/webm";
      const clip = { blob: new Blob(chunks, { type }), type, at: Date.now() };
      rec = null;
      btn.classList.remove("is-recording");
      try {
        await putClip(key(i), clip);
        have.set(i, clip);
        state.textContent = tr("stage.saved", "Saved");
      } catch {
        state.textContent = tr("stage.classNoStore", "This browser cannot save class voices. Private mode may be on, or storage may be off.");
      }
      draw();
      $("[data-cv-play]", row).focus();
    };
    rec.start();
    btn.classList.add("is-recording");
    btn.textContent = tr("practice.stop", "Stop");
    state.textContent = tr("stage.recording", "Recording… read the line, then press Stop.");
    // Safety stop: one line never needs a minute.
    setTimeout(() => rec?.state === "recording" && rec.stop(), 60000);
  }

  body.addEventListener("click", async (e) => {
    const row = e.target.closest(".cv-row");
    if (!row) return;
    const i = Number(row.dataset.cv);
    if (e.target.closest("[data-cv-rec]")) record(row, i);
    else if (e.target.closest("[data-cv-play]")) hooks.play ? hooks.play(i) : play(i);
    else if (e.target.closest("[data-cv-del]")) {
      await delClip(key(i)).catch(() => {});
      have.delete(i);
      $(".cv-state", row).textContent = "";
      draw();
      $("[data-cv-rec]", row).focus();
    }
  });

  $("[data-cv-export]", body).addEventListener("click", async () => {
    if (!have.size) return toast(tr("stage.nothingToSave", "Record at least one line first."));
    const pack = {
      kind: PACK_KIND,
      v: 1,
      set: data.id,
      title: data.title,
      lines: [],
    };
    for (const [i, c] of [...have.entries()].sort((a, b) => a[0] - b[0]))
      pack.lines.push({ i, speaker: lines[i].speaker, text: lines[i].text, type: c.type, audio: await toB64(c.blob) });
    download(`class-voices-${data.id}.json`, JSON.stringify(pack), "application/json");
  });

  $("[data-cv-import]", body).addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const pack = JSON.parse(await file.text());
      if (pack?.kind !== PACK_KIND || pack.set !== data.id || !Array.isArray(pack.lines)) throw new Error("other set");
      let n = 0;
      for (const l of pack.lines) {
        // Only a clip whose words still match this line: a pack from an older script is not mixed in.
        if (!Number.isInteger(l.i) || !lines[l.i] || lines[l.i].text !== l.text || typeof l.audio !== "string") continue;
        if (!/^audio\//.test(l.type || "")) continue;
        const clip = { blob: fromB64(l.audio, l.type), type: l.type, at: Date.now() };
        await putClip(key(l.i), clip);
        have.set(l.i, clip);
        n++;
      }
      draw();
      toast(`${tr("stage.imported", "Voice pack opened")}: ${n} / ${lines.length}`);
    } catch {
      toast(tr("stage.importBad", "That file is not a voice pack for this story."));
    }
  });

  draw();
  return {
    count: () => have.size,
    playLine: (i, rate) => play(i, rate),
    stop,
  };
}
