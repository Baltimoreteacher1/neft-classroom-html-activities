// Language Studio coach: the Rive `lp-coach` (SVG fallback underneath, via lp/assets/coach-stage.js) beside every
// activity. It never judges an answer itself: it mirrors the answer signals (studio-signals.js) the activity
// already showed: right, retry (a nudge, not a verdict), hint, and the progress ring.
//   - read-aloud playing (ctx.tts)                                                      -> talking
//   - the activity's own done()                                                         -> "celebrate"
// The coach line is visual only (aria-hidden): the activity already announces its feedback to screen readers.
import { mountCoach } from "/lp/assets/coach-stage.js";

const DOMAIN_OF = {
  Listening: "listening",
  Speaking: "speaking",
  Reading: "reading",
  Writing: "writing",
};

const READY = {
  listening: "Ready? Listen first, then try.",
  speaking: "Ready? Say it out loud.",
  reading: "Ready? Read it, then try.",
  writing: "Ready? Plan it, then write.",
};

const LINES = {
  right: ["Yes! That fits.", "You got it.", "Nice thinking.", "That's right. Keep going."],
  retry: [
    "Not yet. Look again.",
    "Close. Try another one.",
    "Check the words again.",
    "Try it a new way.",
  ],
  hint: ["Here's a clue. Read it, then try."],
  celebrate: ["You finished! Look at your stars."],
};

/**
 * Mount the coach into `host` for one activity (domain = the activity domain label).
 * Returns { watch(stage), tts(fn) -> wrapped tts, done(), dispose() }.
 */
export function mountStudioCoach(host, { domain }) {
  const key = DOMAIN_OF[domain] || "reading";
  const coach = mountCoach(host, {
    domain: key,
    progress: 6,
    mood: "ready",
    title: "Language coach",
  });
  const msg = host.querySelector(".lp-coach-msg");
  msg?.setAttribute("aria-hidden", "true");
  msg?.removeAttribute("aria-live");
  coach.setMessage(READY[key] || READY.reading);

  let off = null;
  let settle = 0;
  let lastMood = "ready";
  const count = { right: 0, retry: 0, hint: 0 };
  let finished = false;

  const say = (mood) => {
    if (finished && mood !== "celebrate") return;
    lastMood = mood;
    coach.setMood(mood);
    const pool = LINES[mood] || [];
    if (pool.length) coach.setMessage(pool[(count[mood] || 0) % pool.length]);
    count[mood] = (count[mood] || 0) + 1;
    window.clearTimeout(settle);
    if (mood === "right" || mood === "retry" || mood === "hint") {
      settle = window.setTimeout(() => {
        if (!finished && lastMood === mood) coach.setMood("thinking");
      }, 2600);
    }
  };

  return {
    /** Follow the stage's shared answer signals (studio-signals.js watchAnswers). */
    watch(signals) {
      off?.();
      off = signals.on((e) => {
        if (e.type === "progress") coach.setProgress(Math.max(6, e.percent));
        else say(e.type);
      });
    },
    /** Wrap the activity's read-aloud so the coach shows it is speaking. */
    tts(fn) {
      return (...args) => {
        coach.setTalking(true);
        return Promise.resolve(fn(...args)).finally(() => coach.setTalking(false));
      };
    },
    done() {
      finished = false;
      coach.setProgress(100);
      say("celebrate");
      finished = true;
    },
    dispose() {
      window.clearTimeout(settle);
      off?.();
      coach.dispose();
    },
  };
}
