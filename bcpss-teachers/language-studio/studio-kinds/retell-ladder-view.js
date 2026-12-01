// Retell Ladder UI: after a listening item, retell with picture cues, then add a detail, then
// add a reason. Each rung records locally (same privacy contract as speak_and_record.js - a blob
// URL held in memory for this page only, dropped on re-record or page close, never uploaded) and
// advancing a rung is optional, student-paced. Devices with no microphone get a text-only
// self-check instead of a dead record button.
import { h } from "./_kit.js";
import { recordRung, RUNGS } from "../../../shared/bcpss/retell-ladder.mjs";

const canRecord = () =>
  Boolean(navigator.mediaDevices?.getUserMedia) && typeof window.MediaRecorder === "function";

const RUNG_PROMPT = {
  retell: "Retell what you heard, in your own words.",
  add_detail: "Now add one more detail you remember.",
  add_reason: "Now add one reason, using a word like because or so.",
};

/** Mount the ladder for one listening item. unitId/itemId key the stored rung (see
 * shared/bcpss/retell-ladder.mjs). pictureCues is an array of {src, alt} - rendered as-is, never
 * invented here. Returns { destroy() }. */
export function mountRetellLadder(container, { unitId, itemId, pictureCues = [] }) {
  let rungIndex = 0;
  let state = canRecord() ? "idle" : "unsupported";
  let recorder = null;
  let stream = null;
  let url = null;
  let parts = [];

  const stopTracks = () => {
    for (const t of stream?.getTracks?.() || []) t.stop();
    stream = null;
  };
  const dropRecording = () => {
    if (url) URL.revokeObjectURL?.(url);
    url = null;
    parts = [];
  };

  const cuesNode = h(
    "div",
    { class: "sl-stage retell-ladder__cues" },
    ...pictureCues.map((cue) => h("img", { src: cue.src, alt: cue.alt || "", loading: "lazy" })),
  );
  const promptNode = h("p", { class: "sl-prompt", role: "status" });
  const panel = h("div", { class: "sl-recorder" });
  const nextBtn = h("button", { type: "button", class: "sl-btn", text: "Add the next part" });

  function render() {
    promptNode.textContent = RUNG_PROMPT[RUNGS[rungIndex]];
    const nodes = [];
    if (state === "idle") {
      nodes.push(h("button", { type: "button", class: "sl-btn", text: "Record", onclick: start }));
    } else if (state === "recording") {
      nodes.push(
        h("p", { class: "sl-recording", text: "Recording. Press Stop when you are finished." }),
        h("button", {
          type: "button",
          class: "sl-btn",
          text: "Stop",
          onclick: () => recorder.stop(),
        }),
      );
    } else if (state === "ready") {
      const audio = h("audio", { src: url, preload: "auto", "aria-label": "Your retell" });
      nodes.push(
        audio,
        h("button", {
          type: "button",
          class: "sl-btn",
          text: "Play back",
          onclick: () => audio.play?.(),
        }),
        h("button", { type: "button", class: "sl-btn", text: "Record again", onclick: again }),
      );
    } else {
      nodes.push(
        h("p", {
          class: "sl-note sl-note--warn",
          role: "note",
          text:
            state === "denied"
              ? "The microphone is off or blocked. Say your retell out loud to a partner, then tap below when you're ready."
              : "This device cannot record. Say your retell out loud to a partner, then tap below when you're ready.",
        }),
      );
    }
    panel.replaceChildren(...nodes);
    const atLastRung = rungIndex === RUNGS.length - 1;
    nextBtn.hidden = atLastRung;
    nextBtn.disabled = state === "idle" && canRecord();
  }

  async function start() {
    dropRecording();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recorder = new MediaRecorder(stream);
    } catch {
      stopTracks();
      state = "denied";
      return render();
    }
    recorder.ondataavailable = (e) => e.data?.size && parts.push(e.data);
    recorder.onstop = () => {
      stopTracks();
      url = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType || "audio/webm" }));
      state = "ready";
      recordRung(unitId, itemId, rungIndex);
      render();
    };
    recorder.start();
    state = "recording";
    render();
  }

  function again() {
    dropRecording();
    state = "idle";
    render();
  }

  nextBtn.addEventListener("click", () => {
    if (!canRecord()) recordRung(unitId, itemId, rungIndex);
    rungIndex = Math.min(rungIndex + 1, RUNGS.length - 1);
    state = canRecord() ? "idle" : "unsupported";
    dropRecording();
    render();
  });

  container.append(
    h(
      "div",
      { class: "retell-ladder" },
      pictureCues.length ? cuesNode : null,
      promptNode,
      panel,
      nextBtn,
    ),
  );
  render();

  return {
    destroy() {
      try {
        if (recorder?.state === "recording") recorder.stop();
      } catch {}
      stopTracks();
      dropRecording();
    },
  };
}
