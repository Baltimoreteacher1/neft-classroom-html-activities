// The Book Maker's voice tools (used by src/book/maker.js):
//   - read aloud (the browser voice, or the student's own recording when the page has one), lighting each word on the
//     stage as it is spoken
//   - Record my voice: the page's narration, with the Rive microphone (voice-mic) following the student's loudness
//   - Say it: speech to text into any box (src/stt.js); the words stay editable
// Recordings stay on this device (db.js media), exactly like narration recorded in the full editor.
import { announce } from "../util.js";
import * as db from "./db.js";
import { bkIcon } from "./icons.js";
import { wordCount } from "./maker-layout.js";
import { micHostHTML, mountMic } from "./maker-stage.js";
import { esc } from "./render.js";

/**
 * env: { box, I, lang, coach() (the lp-coach controller or null), cheer(mood, msg), page(i), bookId(), saveNow(),
 * onVoiceSaved(i), current() (index of the page on screen), alive() }.
 */
export function createVoice(env) {
  const { box, I, lang } = env;
  let audio = null;
  let mic = null;
  let dictation = null;
  let recording = false;
  const voiceLang = lang === "es" ? "es-US" : "en-US";

  async function sayAloud(text, { onBoundary } = {}) {
    const t = String(text || "").trim();
    if (!t) return;
    try {
      const { speak, canSpeak } = await import("../speech.js");
      if (!canSpeak())
        return announce(
          I.S("This browser cannot read aloud.", "Este navegador no puede leer en voz alta."),
        );
      env.coach()?.setTalking(true);
      await speak(t, { lang: voiceLang, onBoundary });
    } catch {}
    env.coach()?.setTalking(false);
  }

  async function stopSound() {
    try {
      (await import("../speech.js")).stop();
    } catch {}
    audio?.pause();
    audio = null;
    box.querySelector(".mk-stage")?.classList.remove("is-reading");
  }

  async function playMedia(id) {
    const url = id ? await db.mediaUrl(id) : "";
    await stopSound();
    if (!url) return false;
    audio = new Audio(url);
    audio.play().catch(() => {});
    return true;
  }

  function wrapWords(node) {
    if (!node) return [];
    const out = [];
    const walk = (n) => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType !== 3) {
          walk(c);
          continue;
        }
        const frag = document.createDocumentFragment();
        for (const part of c.textContent.split(/(\s+)/)) {
          if (!part) continue;
          if (!/[\p{L}\p{N}]/u.test(part)) frag.append(part);
          else {
            const s = document.createElement("span");
            s.className = "mk-word";
            s.textContent = part;
            out.push(s);
            frag.append(s);
          }
        }
        c.replaceWith(frag);
      }
    };
    walk(node);
    return out;
  }

  /** Reads the page aloud and lights each word on the stage as it is spoken. */
  async function listenToPage(i) {
    const p = env.page(i);
    if (p.narration && (await playMedia(p.narration))) return;
    await stopSound();
    const text = String(p.text || "").trim();
    if (!text)
      return sayAloud(
        I.S(
          "This page has no words yet. What will you write?",
          "Esta página todavía no tiene palabras. ¿Qué vas a escribir?",
        ),
      );
    const stage = box.querySelector(".mk-stage");
    const words = wrapWords(box.querySelector("[data-mk-preview] .bk-t-text .bk-txt"));
    stage?.classList.add("is-reading");
    await sayAloud(text, {
      onBoundary: ({ charIndex }) => {
        const k = wordCount(text.slice(0, charIndex));
        words.forEach((w, j) => w.classList.toggle("is-on", j === k));
      },
    });
    for (const w of words) w.classList.remove("is-on");
    stage?.classList.remove("is-reading");
  }

  function voiceControls(i) {
    const host = box.querySelector("[data-mk-voice]");
    if (!host) return;
    const p = env.page(i);
    const canRec = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
    mic?.dispose();
    mic = null;
    if (!canRec) {
      host.innerHTML = "";
      return;
    }
    host.innerHTML = recording
      ? `<span class="mk-rec-live">${micHostHTML()}<button type="button" class="btn small is-rec" data-mk-rec="stop">${bkIcon("stop")} ${esc(I.S("Stop recording", "Detener grabación"))}</button></span>`
      : `<button type="button" class="btn small" data-mk-rec="start">${bkIcon("mic")} ${esc(p.narration ? I.S("Record again", "Grabar otra vez") : I.S("Record my voice", "Grabar mi voz"))}</button>${p.narration ? `<button type="button" class="btn small" data-mk-rec="play">${bkIcon("play")} ${esc(I.S("Play my voice", "Escuchar mi voz"))}</button>` : ""}`;
    if (recording) mic = mountMic(host.querySelector("[data-mk-mic]"));
  }

  async function startRecording(i) {
    const rec = await import("../recorder.js");
    let level = 0;
    try {
      recording = true;
      voiceControls(i);
      env.cheer(
        "listening",
        I.S(
          "I'm listening. Read your page in your best storyteller voice!",
          "Te escucho. ¡Lee tu página con tu mejor voz de narrador!",
        ),
      );
      await rec.start(`maker-${env.bookId()}-${i}`, {
        maxSeconds: 120,
        onLevel: (v) => {
          level = level * 0.6 + Number(v || 0) * 0.4;
          mic?.set("level", Math.min(1, level));
        },
        onStop: async (list) => {
          recording = false;
          mic?.set("recording", false);
          mic?.fire("done");
          env.cheer(
            "right",
            I.S("Your voice is in your book now!", "¡Tu voz ya está en tu libro!"),
          );
          const take = list[list.length - 1];
          if (take?.blob?.size && env.bookId()) {
            env.page(i).narration = await db.putMedia(env.bookId(), take.blob, { kind: "audio" });
            await env.saveNow();
            env.onVoiceSaved(i);
            announce(
              I.S("Your voice is saved on this page.", "Tu voz quedó guardada en esta página."),
            );
          }
          if (env.alive() && env.current() === i) {
            voiceControls(i);
            box.querySelector('[data-mk-rec="play"]')?.focus();
          }
        },
      });
      box.querySelector('[data-mk-rec="stop"]')?.focus();
    } catch {
      recording = false;
      voiceControls(i);
      announce(
        I.S(
          "The microphone is blocked. Ask your teacher to allow it.",
          "El micrófono está bloqueado. Pide a tu docente que lo permita.",
        ),
        { tone: "error" },
      );
    }
  }

  /** Recorder buttons on the stage: start, stop, play. */
  async function onRecButton(act, i) {
    if (act === "start") return startRecording(i);
    if (act === "stop") return (await import("../recorder.js")).stop();
    if (act === "play") return playMedia(env.page(i).narration);
  }

  const dictationSupported = () =>
    !!(globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition);

  function stopDictation() {
    dictation?.stop();
    dictation = null;
  }

  async function toggleDictation(btn, target) {
    const label = btn.querySelector("span");
    const idle = () => {
      btn.classList.remove("is-rec");
      label.textContent = I.S("Say it", "Dilo");
    };
    if (dictation) {
      stopDictation();
      idle();
      env.coach()?.setMood("ready");
      return;
    }
    const before = target.value && !/\s$/.test(target.value) ? `${target.value} ` : target.value;
    const { startDictation } = await import("../stt.js");
    dictation = await startDictation({
      lang: voiceLang,
      onText: (r) => {
        target.value = (before + (r.text || "")).slice(0, 1200);
        target.dispatchEvent(new Event("input", { bubbles: true }));
      },
      onError: () => {
        dictation = null;
        idle();
        announce(
          I.S(
            "Speech to text did not start. You can type instead.",
            "No se pudo usar la voz. Puedes escribir.",
          ),
        );
      },
    });
    if (dictation) {
      btn.classList.add("is-rec");
      label.textContent = I.S("Stop", "Parar");
      env.cheer(
        "listening",
        I.S("I'm listening. Say your sentence.", "Te escucho. Di tu oración."),
      );
    }
  }

  /** Everything off: speech, playback, dictation and an open microphone. */
  async function stopAll() {
    stopDictation();
    if (recording) (await import("../recorder.js")).stop();
    await stopSound();
  }

  return {
    sayAloud,
    stopSound,
    listenToPage,
    voiceControls,
    onRecButton,
    dictationSupported,
    stopDictation,
    toggleDictation,
    stopAll,
    dispose() {
      mic?.dispose();
    },
  };
}

/** Puts a word (at the cursor) or a sentence starter (as a new sentence at the end) into a text box. */
export function insertInto(ta, snippet, isStarter) {
  if (!ta) return;
  const v = ta.value;
  const at = ta.selectionStart ?? v.length;
  if (isStarter) {
    // A starter begins a new sentence: put it after the text, on its own.
    const pre = v.trimEnd();
    ta.value =
      pre + `${pre && !/[.!?…"”]$/.test(pre) ? ". " : pre ? " " : ""}${snippet.trimStart()}`;
    ta.setSelectionRange(ta.value.length, ta.value.length);
  } else {
    const before = v.slice(0, at);
    const after = v.slice(at);
    const lead = before && !/\s$/.test(before) ? " " : "";
    const trail = /^\s/.test(after) ? "" : " ";
    ta.value = before + lead + snippet + trail + after;
    const pos = (before + lead + snippet + trail).length;
    ta.setSelectionRange(pos, pos);
  }
  ta.focus();
  ta.dispatchEvent(new Event("input", { bubbles: true }));
}
