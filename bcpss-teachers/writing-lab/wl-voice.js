// BCPSS Writing Lab — microphone controls for "Say It, Then Write It" and "Draw and Tell".
// The engines are the Language Page's own (no second copy): access-practice-lab/src/stt.js (speech to text, on-device
// when the browser can) and access-practice-lab/src/recorder.js (record and play back; takes live in this tab as
// object URLs, never uploaded or stored). Typing always works: recognized words land in an editable box.
import { DICTATION_NOTE, canDictate, startDictation } from "../../access-practice-lab/src/stt.js";
import * as recorder from "../../access-practice-lab/src/recorder.js";
import { ORAL_NO_MIC, ORAL_PRIVACY } from "../../shared/bcpss/writing-talk.js";
import { announce, h } from "./wl-core.js";

let dictation = null; // { mode, stop() }

/** Stops any listening or recording (called when the page changes step). */
export function stopVoice() {
  const d = dictation;
  dictation = null;
  d?.stop();
  recorder.stop();
}

const DENIED = "The microphone is off for this page. Tell your partner, then type what you said.";
const STOPPED = "Listening stopped. You can type or fix the words yourself.";

/**
 * Mic row for one box. key: a stable id for the recordings. box: the textarea recognized words go into.
 * onText(text) fires as words arrive (the box is updated first; the student can edit it at any time).
 */
export function voiceControls({ key, box, onText }) {
  const status = h("p", {
    class: "wl-field__hint wl-voice__status",
    role: "status",
    "aria-live": "polite",
  });
  const say = (msg) => {
    status.textContent = msg;
  };
  const row = h("div", { class: "wl-voice", role: "group", "aria-label": "Microphone (optional)" });
  const dictate = canDictate();
  const record = recorder.canRecord();
  if (!dictate && !record) {
    row.append(
      h(
        "p",
        { class: "wl-field__hint wl-voice__none" },
        `No microphone tools in this browser. ${ORAL_NO_MIC}`,
      ),
    );
    return row;
  }
  let base = "";
  const setBox = (text) => {
    box.value = [base, text].filter(Boolean).join(" ");
    box.dispatchEvent(new Event("input", { bubbles: true }));
    onText?.(box.value);
  };

  if (dictate) {
    const btn = h(
      "button",
      { type: "button", class: "st-btn st-btn--sm wl-voice__dictate", "aria-pressed": "false" },
      "Say it: the words appear in the box",
    );
    const off = () => {
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Say it: the words appear in the box";
    };
    btn.addEventListener("click", async () => {
      if (dictation) {
        const d = dictation;
        dictation = null;
        await d.stop();
        off();
        say("Stopped. Read the words and fix anything it heard wrong.");
        return;
      }
      recorder.stop();
      base = box.value.trim();
      const s = await startDictation({
        onText: (r) => setBox(r.text),
        onError: (err) => {
          dictation = null;
          off();
          const msg = err === "not-allowed" || err === "service-not-allowed" ? DENIED : STOPPED;
          say(msg);
          announce(msg);
        },
      });
      if (!s) {
        say(DICTATION_NOTE.none[0]);
        return;
      }
      dictation = s;
      btn.setAttribute("aria-pressed", "true");
      btn.textContent = "Stop listening";
      say(`Listening. ${(DICTATION_NOTE[s.mode] || DICTATION_NOTE.standard)[0]}`);
      announce("Listening. Speak now.");
    });
    row.append(btn);
  }

  if (record) {
    const takes = h("div", { class: "wl-voice__takes" });
    const showTakes = (list) =>
      takes.replaceChildren(
        ...list.map((t, i) =>
          h(
            "div",
            { class: "wl-voice__take" },
            h("span", null, `Take ${i + 1} · ${t.seconds} s`),
            h("audio", {
              controls: true,
              src: t.url,
              preload: "metadata",
              "aria-label": `My recording, take ${i + 1}`,
            }),
          ),
        ),
      );
    const btn = h(
      "button",
      {
        type: "button",
        class: "st-btn st-btn--ghost st-btn--sm wl-voice__rec",
        "aria-pressed": "false",
      },
      "Record myself",
    );
    const idle = () => {
      btn.setAttribute("aria-pressed", "false");
      btn.textContent = "Record myself";
    };
    btn.addEventListener("click", async () => {
      if (recorder.isRecording(key)) {
        await recorder.stop();
        idle();
        return;
      }
      if (dictation) {
        const d = dictation;
        dictation = null;
        await d.stop();
      }
      try {
        const st = await recorder.start(key, {
          maxSeconds: 60,
          onStop: (list) => {
            idle();
            showTakes(list);
            say("Recorded. Play it back, then write what you said.");
          },
        });
        if (!st) return;
        btn.setAttribute("aria-pressed", "true");
        btn.textContent = "Stop recording";
        say("Recording. Say your sentence, then press Stop recording.");
      } catch {
        idle();
        say(DENIED);
        announce(DENIED);
      }
    });
    showTakes(recorder.takesFor(key));
    row.append(btn, takes);
  }
  row.append(status, h("p", { class: "wl-field__hint wl-voice__privacy" }, ORAL_PRIVACY));
  return row;
}
