const endpoint = "/api/connect/voice";
const PREFERENCE = "tlp.instructional-narrator";
const COPY = {
  en: {
    voice: "Directions voice", teacher: "Teacher voice", standard: "Standard voice", off: "Off",
    play: "Play directions", stop: "Stop directions", speed: "Playback speed",
    loading: "Loading directions…", synthetic: "AI-generated teacher voice",
    fallback: "Teacher voice is unavailable. Playing the standard voice.",
    text: "Read the written directions above.",
    ready: "Use the audio player to listen.",
  },
  es: {
    voice: "Voz para las instrucciones", teacher: "Voz del maestro", standard: "Voz estándar", off: "Sin audio",
    play: "Escuchar las instrucciones", stop: "Detener el audio", speed: "Velocidad de reproducción",
    loading: "Cargando las instrucciones…", synthetic: "Voz del maestro generada por IA",
    fallback: "La voz del maestro no está disponible. Se reproducirá la voz estándar.",
    text: "Lee las instrucciones que aparecen arriba.",
    ready: "Usa el reproductor para escuchar las instrucciones.",
  },
};

export async function voiceRequest(path, body, signal) {
  return fetch(`${endpoint}/${path}`, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal,
  });
}

export function installVoiceStyles() {
  const path = "/lp/assets/connect-voice.css";
  if (document.querySelector(`link[href="${path}"]`)) return;
  const stylesheet = document.createElement("link");
  stylesheet.rel = "stylesheet";
  stylesheet.href = path;
  document.head.append(stylesheet);
}

function select(label, options) {
  const wrapper = document.createElement("label");
  const menu = document.createElement("select");
  wrapper.append(document.createTextNode(label + " "), menu);
  for (const [value, text] of options) menu.add(new Option(text, value));
  return { wrapper, menu };
}

function preference(defaultValue) {
  try {
    const stored = localStorage.getItem(PREFERENCE);
    return ["standard", "teacher", "off"].includes(stored) ? stored : defaultValue;
  } catch {
    return defaultValue;
  }
}

export function mountInstructionalAudio(container, { classroomId, learnerId, locale, transcript, activityId, segmentId, contentVersion, teacherVoiceAvailable = false }) {
  installVoiceStyles();
  container.classList.add("connect-voice-controls");
  const language = String(locale).split("-")[0] === "es" ? "es" : "en";
  const copy = COPY[language];
  const audio = new Audio();
  audio.preload = "none";
  audio.controls = true;
  audio.hidden = true;
  audio.setAttribute("aria-label", copy.synthetic);
  audio.preservesPitch = true;
  const canRequestTeacher = Boolean(teacherVoiceAvailable && classroomId && learnerId);
  const voices = canRequestTeacher ? [["teacher", copy.teacher]] : [];
  const voice = select(copy.voice, [...voices, ["standard", copy.standard], ["off", copy.off]]);
  const wanted = preference(canRequestTeacher ? "teacher" : "standard");
  voice.menu.value = !canRequestTeacher && wanted === "teacher" ? "standard" : wanted;
  const speed = select(copy.speed, [["0.75", "0.75×"], ["1", "1×"], ["1.25", "1.25×"]]);
  speed.menu.value = "1";
  const play = document.createElement("button");
  play.type = "button";
  play.textContent = copy.play;
  play.disabled = voice.menu.value === "off";
  const status = document.createElement("span");
  status.setAttribute("role", "status");
  container.append(voice.wrapper, speed.wrapper, play, audio, status);
  let pending;
  let objectUrl;
  let speaking;
  let observing = false;

  const observer = new MutationObserver(() => {
    if (!container.isConnected) stop();
  });

  const hide = () => stop();

  function stop(message = "") {
    window.removeEventListener("pagehide", hide);
    if (observing) {
      observer.disconnect();
      observing = false;
    }
    pending?.abort();
    pending = undefined;
    audio.pause();
    audio.hidden = true;
    audio.removeAttribute("src");
    if (objectUrl) {
      audio.load();
      URL.revokeObjectURL(objectUrl);
    }
    objectUrl = undefined;
    if (speaking) {
      speaking.onend = null;
      speaking.onerror = null;
      speechSynthesis.cancel();
      speaking = undefined;
    }
    play.textContent = copy.play;
    status.textContent = message;
  }

  function speak() {
    const voice = globalThis.speechSynthesis?.getVoices().find((item) =>
      item.localService && item.lang.toLowerCase().startsWith(language));
    if (!voice || !transcript) return stop(copy.text);
    speaking = new SpeechSynthesisUtterance(transcript);
    speaking.lang = voice.lang;
    speaking.voice = voice;
    speaking.rate = Number(speed.menu.value);
    speaking.onend = () => stop();
    speaking.onerror = () => stop(copy.text);
    speechSynthesis.speak(speaking);
  }

  voice.menu.addEventListener("change", () => {
    stop();
    play.disabled = voice.menu.value === "off";
    try { localStorage.setItem(PREFERENCE, voice.menu.value); } catch {}
  });
  speed.menu.addEventListener("change", () => {
    audio.playbackRate = Number(speed.menu.value);
    if (speaking) stop();
  });
  audio.addEventListener("ended", () => stop());
  play.addEventListener("click", async () => {
    if (pending || objectUrl || speaking) return stop();
    if (voice.menu.value === "off") return;
    observer.observe(document.body, { childList: true, subtree: true });
    observing = true;
    window.addEventListener("pagehide", hide, { once: true });
    play.textContent = copy.stop;
    if (voice.menu.value === "standard") return speak();
    const request = new AbortController();
    pending = request;
    status.textContent = copy.loading;
    try {
      const response = await voiceRequest("play", { activityId, segmentId, contentVersion, locale: language, classroomId, learnerId }, request.signal);
      if (!response.ok || response.headers.get("X-Instructional-Narrator") !== "synthetic-teacher") throw Error();
      const blob = await response.blob();
      if (pending !== request || !container.isConnected) return;
      objectUrl = URL.createObjectURL(blob);
      audio.src = objectUrl;
      audio.playbackRate = Number(speed.menu.value);
      status.textContent = copy.synthetic;
      try {
        await audio.play();
      } catch (failure) {
        if (failure?.name !== "NotAllowedError") throw failure;
        if (pending !== request) return;
        audio.hidden = false;
        status.textContent = `${copy.synthetic}. ${copy.ready}`;
      }
      if (pending === request) pending = undefined;
    } catch {
      if (pending !== request) return;
      pending = undefined;
      if (objectUrl) {
        audio.removeAttribute("src");
        audio.load();
        URL.revokeObjectURL(objectUrl);
        objectUrl = undefined;
      }
      status.textContent = copy.fallback;
      speak();
    }
  });
  return () => stop();
}
