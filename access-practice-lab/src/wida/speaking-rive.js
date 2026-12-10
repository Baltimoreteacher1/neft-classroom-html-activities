// Speaking visual state mapper + lightweight Rive host for WIDA Practice Tests (speaking.js).
// Reuses the site's existing /assets/rive/voice-mic.riv and /assets/rive/talk-turns.riv via
// /assets/rive/rive-stage.js, with an HTML/SVG fallback whenever Rive is unavailable or
// prefers-reduced-motion: reduce is active. Zero grading logic in Rive; never blocks recording.
import { ICONS, clamp, html } from "../util.js";

let stagePromise = null;
const loadStage = () =>
  (stagePromise ||= import("/assets/rive/rive-stage.js").catch(() => null));

const tStr = (I, en, es) => (I?.S ? I.S(en, es) : en);

const reducedMotion = () =>
  Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

/**
 * Pure state mapper from Speaking UI state to Rive ViewModel values for `voice-mic` and `talk-turns`.
 * Phases: "idle" | "guideSpeaking" | "modelSpeaking" | "recording" | "done".
 */
export function speakingVisualState({
  phase = "idle",
  recording = false,
  audioPlaying = undefined,
  level = 0,
} = {}) {
  const isRecording = Boolean(recording) || phase === "recording";
  const rawLevel = Number.isFinite(Number(level)) ? Number(level) : 0;
  const safeLevel = isRecording ? clamp(rawLevel, 0, 1) : 0;

  let modelPlaying = false;
  if (!isRecording && phase !== "done") {
    if (audioPlaying !== undefined) {
      modelPlaying = Boolean(audioPlaying);
    } else {
      modelPlaying = phase === "guideSpeaking" || phase === "modelSpeaking";
    }
  }

  let turnPhase = "reply";
  if (isRecording) {
    turnPhase = "speak";
  } else if (phase === "done") {
    turnPhase = "done";
  } else if (phase === "guideSpeaking" || phase === "modelSpeaking") {
    turnPhase = "meaning";
  } else {
    turnPhase = "reply";
  }

  return {
    mic: {
      recording: isRecording,
      modelPlaying,
      level: safeLevel,
    },
    turn: {
      phase: turnPhase,
      learnerSpeaking: isRecording,
    },
  };
}

/**
 * Compact Speaking microphone + live level bar host.
 * Always renders a clean HTML/SVG version first; mountSpeakingRive() upgrades it when allowed.
 */
export function speakingMicHostHTML(I = null) {
  return html`<div class="wt-mic-stage" data-wt-mic-stage data-phase="idle" data-recording="false">
    <div class="wt-rive-mic" data-wt-rive-mic aria-hidden="true">
      <span class="wt-rive-mic-fallback">
        <svg class="ico wt-mic-ico" aria-hidden="true" focusable="false">
          <use href="${ICONS}#speaking"></use>
        </svg>
      </span>
    </div>
    <div
      class="wt-level-track"
      role="meter"
      aria-label="${tStr(I, "Microphone level", "Nivel del micrófono")}"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="0"
    >
      <span class="wt-level-bar" data-wt-level-bar style="width:0%"></span>
    </div>
    <div class="wt-rive-turn" data-wt-rive-turn aria-hidden="true">
      <span class="wt-rive-turn-fallback"></span>
    </div>
  </div>`;
}

/**
 * Mounts optional `voice-mic` and `talk-turns` Rive controllers inside `root`.
 * Never throws if Rive runtime or DOM is absent; returns `{ update(state), dispose() }`.
 */
export function mountSpeakingRive(root) {
  let disposed = false;
  let micCtl = null;
  let turnCtl = null;
  let lastPhase = "idle";
  let lastState = speakingVisualState({ phase: "idle" });

  const stageEl = root?.querySelector?.("[data-wt-mic-stage]") || root || null;
  const micHost = root?.querySelector?.("[data-wt-rive-mic]") || null;
  const turnHost = root?.querySelector?.("[data-wt-rive-turn]") || null;
  const levelBar = root?.querySelector?.("[data-wt-level-bar]") || null;
  const meterTrack = levelBar?.parentElement || null;

  const applyDom = (state, rawPhase) => {
    const pct = Math.round(state.mic.level * 100);
    if (levelBar?.style) levelBar.style.width = `${pct}%`;
    if (meterTrack?.setAttribute) meterTrack.setAttribute("aria-valuenow", String(pct));
    if (stageEl?.dataset) {
      stageEl.dataset.phase = rawPhase || state.turn.phase;
      stageEl.dataset.recording = String(state.mic.recording);
      stageEl.dataset.modelPlaying = String(state.mic.modelPlaying);
    }
  };

  const pushToRive = (state, fireDone) => {
    if (micCtl) {
      micCtl.set("recording", state.mic.recording);
      micCtl.set("modelPlaying", state.mic.modelPlaying);
      micCtl.set("level", state.mic.level);
      if (fireDone) micCtl.fire?.("done");
    }
    if (turnCtl) {
      turnCtl.set("phase", state.turn.phase);
      turnCtl.set("learnerSpeaking", state.turn.learnerSpeaking);
    }
  };

  if (typeof document !== "undefined" && !reducedMotion() && (micHost || turnHost)) {
    loadStage()
      .then((m) => {
        if (!m || disposed) return;
        if (micHost && micHost.isConnected !== false) {
          try {
            micCtl = m.mountRiveAsset(micHost, "voice-mic", {
              fallback: micHost.querySelector(".wt-rive-mic-fallback"),
              values: {
                level: lastState.mic.level,
                recording: lastState.mic.recording,
                modelPlaying: lastState.mic.modelPlaying,
                playing: false,
              },
            });
          } catch {}
        }
        if (turnHost && turnHost.isConnected !== false) {
          try {
            turnCtl = m.mountRiveAsset(turnHost, "talk-turns", {
              fallback: turnHost.querySelector(".wt-rive-turn-fallback"),
              values: {
                phase: lastState.turn.phase,
                learnerSpeaking: lastState.turn.learnerSpeaking,
              },
            });
          } catch {}
        }
      })
      .catch(() => {});
  }

  return {
    update(input = {}) {
      if (disposed) return lastState;
      const next = speakingVisualState(input);
      const nextPhase = input?.phase || (next.mic.recording ? "recording" : "idle");
      const fireDone = nextPhase === "done" && lastPhase !== "done";
      lastPhase = nextPhase;
      lastState = next;
      try {
        applyDom(next, nextPhase);
        pushToRive(next, fireDone);
      } catch {}
      return next;
    },
    dispose() {
      disposed = true;
      try {
        micCtl?.dispose();
      } catch {}
      try {
        turnCtl?.dispose();
      } catch {}
      micCtl = null;
      turnCtl = null;
    },
  };
}
