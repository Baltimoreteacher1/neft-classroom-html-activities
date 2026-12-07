// Luma's voice: one provider interface over what the device offers. Today the only provider is the browser's own
// Web Speech (speechSynthesis to speak, SpeechRecognition to listen). A live speech-to-speech provider would plug in
// behind the same interface; none is enabled (it needs a paid realtime service that has not been approved).
//
// Privacy: nothing is recorded or stored. The microphone runs only between a press of "Talk" and the end of that
// one utterance (push-to-talk), and stop() / close always end it. Where the browser can recognize speech on the
// device (processLocally), Luma asks for that; otherwise some browsers send the audio to their maker's speech
// service, and the panel says so before the first use.

const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
const synth = globalThis.speechSynthesis;
const BCP47 = { en: "en-US", es: "es-US" };

export const capabilities = () => ({
  speak: Boolean(synth && globalThis.SpeechSynthesisUtterance),
  listen: Boolean(SR),
  live: false,
});

function voiceFor(lang) {
  const all = synth?.getVoices?.() || [];
  const want = BCP47[lang] || lang;
  return (
    all.find((v) => v.lang === want && v.localService) ||
    all.find((v) => v.lang === want) ||
    all.find((v) => v.lang?.startsWith(lang)) ||
    null
  );
}

/** True when this device has a voice for the language (so Luma never reads Spanish in an English voice). */
export const canSpeak = (lang) => Boolean(synth) && (lang === "en" || Boolean(voiceFor(lang)));

let current = null;

/**
 * Speak text. onWord fires on each word boundary (or on an even estimate when the voice gives no boundaries);
 * resolves when finished or cancelled. Returns false at once when speech is unavailable.
 */
export function speak(text, { lang = "en", rate = 0.9, onWord, onStart } = {}) {
  stopSpeaking();
  if (!capabilities().speak || !text) return Promise.resolve(false);
  return new Promise((resolve) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = BCP47[lang] || lang;
    const v = voiceFor(lang);
    if (v) u.voice = v;
    u.rate = rate;
    let gotBoundary = false;
    let est = 0;
    const words = text.split(/\s+/).length;
    u.onstart = () => {
      onStart?.();
      // Voices that never fire boundary events still get mouth movement, evenly paced from the speaking rate.
      const ms = Math.max(160, 360 / rate);
      let n = 0;
      est = setInterval(() => {
        if (gotBoundary || ++n > words) return clearInterval(est);
        onWord?.();
      }, ms);
    };
    u.onboundary = (e) => {
      if (e.name && e.name !== "word") return;
      gotBoundary = true;
      onWord?.();
    };
    const done = (ok) => () => {
      clearInterval(est);
      if (current === u) current = null;
      resolve(ok);
    };
    u.onend = done(true);
    u.onerror = done(false);
    current = u;
    synth.speak(u);
  });
}

export function stopSpeaking() {
  current = null;
  try {
    synth?.cancel();
  } catch {}
}

/**
 * Listen for one utterance (push-to-talk). Calls onText(interim, final) as words arrive. Resolves with the final
 * text, or rejects with an Error whose `code` is "denied" | "no-speech" | "network" | "unsupported" | "aborted".
 * The returned promise has .stop() to end listening at once.
 */
export function listen({ lang = "en", onText } = {}) {
  if (!SR) {
    const p = Promise.reject(Object.assign(new Error("unsupported"), { code: "unsupported" }));
    p.stop = () => {};
    return p;
  }
  stopSpeaking();
  const rec = new SR();
  rec.lang = BCP47[lang] || lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;
  if ("processLocally" in rec) rec.processLocally = true;
  let finalText = "";
  let rejectListening;
  const p = new Promise((resolve, reject) => {
    rejectListening = reject;
    rec.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interim += r[0].transcript;
      }
      onText?.(interim, finalText);
    };
    rec.onerror = (e) => {
      const map = {
        "not-allowed": "denied",
        "service-not-allowed": "denied",
        "no-speech": "no-speech",
        network: "network",
        aborted: "aborted",
      };
      reject(Object.assign(new Error(e.error), { code: map[e.error] || "network" }));
    };
    rec.onend = () => resolve(finalText.trim());
  });
  try {
    rec.start();
  } catch (error) {
    rejectListening(Object.assign(new Error(error?.message || "Speech recognition could not start"), { code: "network" }));
  }
  p.stop = () => {
    try {
      rec.abort();
    } catch {}
    rejectListening(Object.assign(new Error("aborted"), { code: "aborted" }));
  };
  return p;
}
