// Language Studio coach: the Rive `lp-coach` (SVG fallback underneath, via lp/assets/coach-stage.js) beside every
// activity. It never judges an answer itself: it mirrors the state the activity already showed.
//   - a feedback line turning .st-feedback--ok, or a choice turning .is-ok / .is-right  -> "right"
//   - a feedback line turning .st-feedback--no, or a choice turning .is-no               -> "retry" (a nudge, not a verdict)
//   - a hint button press (.sg-hints__btn)                                              -> "hint"
//   - a meter (.sg-meter aria-valuenow / aria-valuemax)                                 -> progress ring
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

/** Coach mood after a class change on one element, or null when the change carries no answer state. */
export function moodFromClasses(el) {
  const c = el?.classList;
  if (!c) return null;
  if (
    c.contains("st-feedback--ok") ||
    c.contains("is-right") ||
    (c.contains("is-ok") && !c.contains("sg-dot"))
  )
    return "right";
  if (c.contains("st-feedback--no") || (c.contains("is-no") && !c.contains("sg-dot")))
    return "retry";
  return null;
}

/** 0..100 from an ARIA progress meter, or null. */
export function meterPercent(el) {
  const now = Number(el?.getAttribute?.("aria-valuenow"));
  const max = Number(el?.getAttribute?.("aria-valuemax"));
  if (!Number.isFinite(now) || !Number.isFinite(max) || max <= 0) return null;
  return Math.round((Math.max(0, Math.min(now, max)) / max) * 100);
}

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

  let observer = null;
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

  const onClick = (e) => {
    if (e.target.closest?.(".sg-hints__btn")) say("hint");
  };

  return {
    watch(stage) {
      observer?.disconnect();
      stage.addEventListener("click", onClick);
      observer = new MutationObserver((records) => {
        let mood = null;
        for (const r of records) {
          if (r.type !== "attributes") continue;
          if (r.attributeName === "aria-valuenow" && r.target.classList?.contains("sg-meter")) {
            const p = meterPercent(r.target);
            if (p != null) coach.setProgress(Math.max(6, p));
            continue;
          }
          if (r.attributeName !== "class") continue;
          const was = r.oldValue || "";
          const next = moodFromClasses(r.target);
          // Only a NEW answer state counts: re-renders that keep the same class are not events.
          if (next === "right" && !/(st-feedback--ok|is-ok|is-right)/.test(was)) mood = "right";
          else if (next === "retry" && !/(st-feedback--no|is-no)/.test(was) && mood !== "right")
            mood = "retry";
        }
        if (mood) say(mood);
      });
      observer.observe(stage, {
        subtree: true,
        attributes: true,
        attributeOldValue: true,
        attributeFilter: ["class", "aria-valuenow"],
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
      observer?.disconnect();
      coach.dispose();
    },
  };
}
