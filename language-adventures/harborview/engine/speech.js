// Speech in and out, entirely in the browser. No audio leaves the device.

let preferred = null;

function pickVoice() {
  if (preferred) return preferred;
  const voices = window.speechSynthesis?.getVoices?.() || [];
  if (!voices.length) return null;
  const english = voices.filter((v) => /^en(-|_|$)/i.test(v.lang));
  preferred =
    english.find((v) => /samantha|aria|jenny|google us english|natural/i.test(v.name)) ||
    english.find((v) => /female/i.test(v.name)) ||
    english[0] ||
    voices[0];
  return preferred;
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text, { rate = 0.95, onEnd } = {}) {
  if (!canSpeak() || !text) {
    onEnd?.();
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = pickVoice();
      if (voice) utterance.voice = voice;
      utterance.lang = voice?.lang || "en-US";
      utterance.rate = rate;
      utterance.pitch = 1;
      utterance.onend = () => {
        onEnd?.();
        resolve();
      };
      utterance.onerror = () => {
        onEnd?.();
        resolve();
      };
      window.speechSynthesis.speak(utterance);
    } catch {
      onEnd?.();
      resolve();
    }
  });
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}

export function canListen() {
  return typeof window !== "undefined" && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/**
 * One short recognition pass. Resolves with {text, confidence} or {error}.
 * A failed or empty pass is missing evidence, never a wrong answer.
 */
export function listenOnce({ timeout = 9000 } = {}) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return Promise.resolve({ error: "unsupported" });
  return new Promise((resolve) => {
    let settled = false;
    let recognition;
    const done = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        recognition?.stop();
      } catch {
        /* already stopped */
      }
      resolve(value);
    };
    const timer = setTimeout(() => done({ error: "timeout" }), timeout);
    try {
      recognition = new Recognition();
      recognition.lang = "en-US";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        const result = event.results?.[0]?.[0];
        if (!result) return done({ error: "empty" });
        done({ text: result.transcript || "", confidence: result.confidence ?? 0 });
      };
      recognition.onerror = (event) => done({ error: event.error || "error" });
      recognition.onend = () => {
        if (!settled) done({ error: "empty" });
      };
      recognition.start();
    } catch {
      done({ error: "error" });
    }
  });
}

if (typeof window !== "undefined" && canSpeak()) {
  window.speechSynthesis.onvoiceschanged = () => {
    preferred = null;
    pickVoice();
  };
}
