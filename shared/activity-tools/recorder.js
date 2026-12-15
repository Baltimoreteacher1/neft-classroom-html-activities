// "Say it": record yourself, listen back, try again. The sound stays in this page's memory and is never sent or saved.
import { el } from "./dom.js";

export const canRecord = () =>
  typeof MediaRecorder !== "undefined" && Boolean(globalThis.navigator?.mediaDevices?.getUserMedia);

/** { el, dispose() }. frame: a sentence starter to say. audioBusy(): the activity is still playing sound. */
export function createRecorder({ frames, tx, announce, audioBusy }) {
  let rec = null;
  let stream = null;
  let url = "";
  let gone = false;
  const status = el("p", { class: "at-note", role: "status" });
  const player = el("audio", {
    controls: true,
    "aria-label": tx("My recording", "Mi grabación"),
    hidden: true,
  });
  const btn = el(
    "button",
    { type: "button", class: "at-btn at-btn--main" },
    tx("Record", "Grabar"),
  );
  const free = () => {
    for (const t of stream?.getTracks() || []) t.stop();
    stream = null;
  };
  const say = (text) => {
    status.textContent = text;
    announce(text);
  };
  const noMic = () =>
    say(
      tx(
        "The microphone is not available. Say it out loud to a partner instead.",
        "El micrófono no está disponible. Dilo en voz alta a otra persona.",
      ),
    );
  async function start() {
    if (audioBusy())
      return say(
        tx(
          "The audio is still playing. Record when it stops.",
          "El audio sigue sonando. Graba cuando termine.",
        ),
      );
    btn.disabled = true;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      btn.disabled = false;
      return noMic();
    }
    btn.disabled = false;
    if (gone) return free();
    const parts = [];
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      free();
      const type = rec?.mimeType || "audio/webm";
      rec = null;
      if (gone) return;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(new Blob(parts, { type }));
      player.src = url;
      player.hidden = false;
      btn.textContent = tx("Record again", "Grabar otra vez");
      say(
        tx("Recorded. Listen back. What would you change?", "Grabado. Escúchate. ¿Qué cambiarías?"),
      );
    };
    rec.start();
    btn.textContent = tx("Stop", "Parar");
    say(
      tx(
        "Recording. Say your sentence, then press Stop.",
        "Grabando. Di tu oración y presiona Parar.",
      ),
    );
  }
  btn.addEventListener("click", () => (rec ? rec.stop() : start()));
  if (!canRecord()) {
    btn.hidden = true;
    noMic();
  }
  return {
    el: el(
      "div",
      { class: "at-say" },
      el(
        "p",
        null,
        tx(
          "Say one thing you heard, read or learned.",
          "Di algo que escuchaste, leíste o aprendiste.",
        ),
      ),
      frames.length ? el("p", { class: "at-frame", lang: "en" }, frames[0]) : null,
      btn,
      player,
      status,
      el(
        "p",
        { class: "at-note" },
        tx(
          "Only you can hear it. It is gone when you leave.",
          "Solo tú puedes escucharlo. Se borra al salir.",
        ),
      ),
    ),
    dispose() {
      gone = true;
      if (rec?.state === "recording") rec.stop();
      free();
      if (url) URL.revokeObjectURL(url);
      url = "";
    },
  };
}
