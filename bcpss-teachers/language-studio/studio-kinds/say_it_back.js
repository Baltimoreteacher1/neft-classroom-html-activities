// Say It Back — gate for info_gap and other partner-talk kinds: record the spoken ask/tell exchange
// locally, play it back beside the target frame, then self-check a three-line rubric before the
// answer field unlocks. The recording never leaves the device (same contract as speak_and_record.js):
// it lives in memory as a blob URL for this page only and is dropped on re-record or page close. With
// no microphone, no MediaRecorder, or a denied permission, the rubric alone (no recording) unlocks
// the field — recording is never required to answer.
import registry from "../../../shared/flags/registry.js";
import { canRecord, slBtn } from "./_audio.js";
import { h } from "./_kit.js";

export const RUBRIC = Object.freeze([
  "I asked my partner using the frame.",
  "I used the frame.",
  "I used the math word.",
]);

export const SAY_IT_BACK_FLAG_KEY = "say_it_back";
const LOCAL_OVERRIDE_KEY = "bcpss:flag:say_it_back";

/** The teacher's own on/off choice for this device (set from the Teacher Studio toggle), or
 * `null` when the teacher has not chosen — in which case the registry default applies. */
export function readLocalOverride() {
  try {
    const raw = localStorage.getItem(LOCAL_OVERRIDE_KEY);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    /* storage blocked: behave as if no override was set */
  }
  return null;
}

export function setLocalOverride(value) {
  try {
    if (value == null) localStorage.removeItem(LOCAL_OVERRIDE_KEY);
    else localStorage.setItem(LOCAL_OVERRIDE_KEY, String(Boolean(value)));
  } catch {
    /* storage blocked: the toggle has no effect, same as leaving it unset */
  }
}

/**
 * Whether Say It Back should gate Box Detectives right now. Order: an explicit `overrides` value
 * (tests), then the teacher's local device toggle, then the committed registry default — same
 * override pattern as shared/bcpss/teacher-draft-assistant.js's isTeacherAssistantFlagEnabled.
 */
export function isSayItBackEnabled(overrides = {}) {
  if (typeof overrides?.[SAY_IT_BACK_FLAG_KEY] === "boolean")
    return overrides[SAY_IT_BACK_FLAG_KEY];
  const local = readLocalOverride();
  if (typeof local === "boolean") return local;
  const entry = registry.flags.find((f) => f.key === SAY_IT_BACK_FLAG_KEY);
  return Boolean(entry?.default);
}

/** Pure gate: open only once every rubric line is checked AND recording has reached a resting
 * state (ready to answer, mic denied, or unsupported) — recording-in-progress never unlocks it. */
export function isGateOpen(checkedIndexes, recordingState) {
  const resting =
    recordingState === "ready" ||
    recordingState === "denied" ||
    recordingState === "unsupported" ||
    recordingState === "spoken"; // the student chose to say it without recording
  return resting && RUBRIC.every((_, i) => checkedIndexes.has(i));
}

export function initialRecordingState() {
  return canRecord() ? "idle" : "unsupported";
}

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/**
 * Self-contained printable HTML for a paper version of the same protocol — for devices with no
 * microphone, or a teacher who wants a non-digital fallback. Deliberately has no external
 * request: a `data:` URL document has no real base to resolve an absolute stylesheet path
 * against, so instead of linking studio.css this mirrors its exact title/ink/accent tokens and
 * font stacks inline (noted below) — same brand, no network dependency, still pure/testable.
 */
export function printableCardHtml(frame) {
  const items = RUBRIC.map(
    (line) => `<li><span class="box" aria-hidden="true"></span>${escapeHtml(line)}</li>`,
  ).join("");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Say It Back — paper version</title>
<style>
  :root {
    /* Mirrors --st-ink / --st-muted / --st-accent / --st-line-strong / --st-display / --st-font
       in bcpss-teachers/language-studio/studio.css — same brand, no stylesheet fetch needed. */
    --ink: #182230;
    --muted: #475467;
    --accent: #1e3a5f;
    --line: #cbd5e1;
  }
  * { box-sizing: border-box; }
  body {
    margin: 2.2em auto;
    max-width: 34em;
    padding: 0 1.4em;
    font: 16px/1.5 "Inter", system-ui, sans-serif;
    color: var(--ink);
  }
  h1 {
    margin: 0 0 1.1em;
    padding-bottom: 0.5em;
    border-bottom: 3px solid var(--accent);
    font: 700 22px/1.25 "Plus Jakarta Sans", "Inter", system-ui, sans-serif;
  }
  .who { display: flex; gap: 1.6em; margin: 0 0 1.4em; font-size: 1rem; color: var(--muted); }
  .who span { display: block; min-width: 10em; border-bottom: 1px solid var(--line); padding-bottom: 2px; }
  .frame-box {
    margin: 0 0 1.1em;
    padding: 0.8em 1em;
    border: 2px dashed var(--line);
    border-radius: 8px;
    font-size: 1.05em;
  }
  .frame-box b { display: block; margin-bottom: 0.3em; color: var(--muted); font-weight: 700; font-size: 0.78em; letter-spacing: 0.04em; text-transform: uppercase; }
  ol { margin: 0; padding: 0; list-style: none; }
  li { display: flex; align-items: flex-start; gap: 0.7em; margin: 0 0 0.7em; }
  .box { flex: none; width: 1.1em; height: 1.1em; margin-top: 0.15em; border: 2px solid var(--muted); border-radius: 3px; }
  footer { margin-top: 1.6em; color: var(--muted); font-style: italic; font-size: 0.95em; }
</style>
</head><body>
<h1>Say It Back — paper version</h1>
<p class="who"><span>Name</span><span>Date</span></p>
<p class="frame-box"><b>Say it using</b>${escapeHtml(frame)}</p>
<p>Ask your partner out loud. Listen to the answer. Then check yourself:</p>
<ol>${items}</ol>
<footer>When all three are true, write your answer.</footer>
</body></html>`;
}

/**
 * Mount the gate panel into `container`. Calls `onUnlock()` once, the first time the gate opens.
 * o: { frame (string, the target ask frame), onUnlock() }
 * Returns { destroy() } for cleanup (stops any live mic track).
 */
export function mountSayItBack(container, o) {
  let state = initialRecordingState();
  let recorder = null;
  let stream = null;
  let url = null;
  let parts = [];
  const checked = new Set();
  let unlocked = false;
  let closed = false;

  const stopTracks = () => {
    for (const t of stream?.getTracks?.() || []) t.stop();
    stream = null;
  };
  const dropRecording = () => {
    if (url) URL.revokeObjectURL?.(url);
    url = null;
    parts = [];
  };

  // Reuses speak_and_record.js's own classes (sl-recorder/sl-recording/sl-note/sl-checklist/
  // sl-check) so this gate looks like it belongs to the same player, not a bolted-on utility
  // panel — see studio-lesson-kinds.css. Only the dots row (existing sg-dots/sg-dot component,
  // studio-games.css) and the .ig-say-it-back wrapper (studio-open.css) are new combinations.
  const note = h("p", { class: "sl-note", role: "status" });
  const panel = h("div", { class: "sl-recorder" });
  const dots = h("div", { class: "sg-dots", role: "img", "aria-label": "0 of 3 checked" });
  const dotEls = RUBRIC.map(() => {
    const d = h("span", { class: "sg-dot" });
    dots.append(d);
    return d;
  });
  const list = h(
    "fieldset",
    { class: "sl-checklist" },
    h("legend", { text: "Check yourself" }),
    ...RUBRIC.map((line, i) => {
      const box = h("input", { type: "checkbox", id: `sib-${i}` });
      box.addEventListener("change", () => {
        if (box.checked) checked.add(i);
        else checked.delete(i);
        dotEls[i].className = `sg-dot${box.checked ? " is-ok" : ""}`;
        dots.setAttribute("aria-label", `${checked.size} of ${RUBRIC.length} checked`);
        maybeUnlock();
      });
      return h("label", { class: "sl-check", for: box.id }, box, h("span", { text: line }));
    }),
  );

  function maybeUnlock() {
    if (unlocked || !isGateOpen(checked, state)) return;
    unlocked = true;
    note.className = "sl-note sl-note--ok";
    note.textContent = "Checked. You can answer now.";
    container.classList.add("is-unlocked");
    o.onUnlock();
  }

  function render() {
    const nodes = [];
    if (state === "idle") {
      nodes.push(slBtn("Record", { primary: true, key: "record", onclick: start }),
        slBtn("Say it without recording", {
          ghost: true,
          key: "spoken",
          onclick: () => {
            state = "spoken";
            render();
          },
        }),
        h("p", {
          class: "sl-note",
          text: "The sound stays on this device and is gone when you leave. You can also just say it to your partner.",
        }),
      );
    } else if (state === "recording") {
      nodes.push(
        h("p", { class: "sl-recording", text: "Recording. Press Stop when you are finished." }),
        slBtn("Stop", { primary: true, key: "stop", onclick: () => recorder.stop() }),
      );
    } else if (state === "ready") {
      const audio = h("audio", { src: url, preload: "auto", "aria-label": "Your recording" });
      nodes.push(
        audio,
        slBtn("Play back", { primary: true, key: "play", onclick: () => audio.play?.() }),
        slBtn("Record again", { ghost: true, key: "again", onclick: again }),
      );
    } else {
      nodes.push(
        h("p", {
          class: "sl-note sl-note--warn",
          role: "note",
          text:
            state === "denied"
              ? "The microphone is off or blocked. Say your answer out loud to a partner, then check yourself below."
              : state === "spoken"
                ? "Say it out loud to your partner, then check yourself below."
                : "This device cannot record. Say your answer out loud to a partner, then check yourself below.",
        }),
      );
    }
    panel.replaceChildren(...nodes);
    maybeUnlock();
  }

  async function start() {
    dropRecording();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (closed || state === "spoken") return stopTracks();
      recorder = new MediaRecorder(stream);
    } catch {
      stopTracks();
      state = "denied";
      return render();
    }
    recorder.ondataavailable = (e) => e.data?.size && parts.push(e.data);
    recorder.onstop = () => {
      stopTracks();
      if (closed) return;
      url = URL.createObjectURL(new Blob(parts, { type: recorder.mimeType || "audio/webm" }));
      state = "ready";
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

  const printBtn = h("a", {
    class: "st-btn st-btn--ghost sl-btn",
    href: `data:text/html;charset=utf-8,${encodeURIComponent(printableCardHtml(o.frame))}`,
    target: "_blank",
    rel: "noopener",
    text: "Print a paper version instead",
  });

  container.classList.add("ig-say-it-back");
  container.append(
    h(
      "p",
      { class: "sl-frame" },
      h("span", { class: "sl-frame__label" }, "Say it using: "),
      o.frame,
    ),
    panel,
    list,
    dots,
    note,
    printBtn,
  );
  render();

  return {
    destroy() {
      closed = true;
      try {
        if (recorder?.state === "recording") recorder.stop();
      } catch {}
      stopTracks();
      dropRecording();
    },
  };
}
