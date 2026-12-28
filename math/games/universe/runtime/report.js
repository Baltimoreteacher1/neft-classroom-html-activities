// Curriculum launch adapters: hand a finished level to the site's existing
// reporting systems. Nothing new is invented here and nothing is required to be
// present: each bridge is used only if its script is on the page.
//
//   EduPulse (assets/edupulse-bridge.js) -> /api/scores -> the teacher's Live
//     Pulse, mastery roll-up and misconception digest. Misconception tags are
//     the site taxonomy's own (engine/core/misconceptions.js).
//   NeftCanvasBridge (assets/canvas-bridge.js) -> Canvas / SCORM completion
//     and score, when the game was launched from an LMS package.
//   GameStudio (assets/game-studio.js) -> the shared game:complete DOM event.
//
// What is sent is mathematical accuracy and completion. No duration is sent:
// the runtime does not record how fast anyone was (see evidence.js).

/**
 * What counts toward Canvas: the levels of the original game. A level marked
 * `extra: true` is more to play, never more to owe, so a student who had finished
 * stays finished when extras are added.
 * @param {{ id: string, extra?: boolean }[]} levels @param {string[]} completed
 */
export function completion(levels, completed) {
  const core = levels.filter((l) => !l.extra);
  return { done: core.filter((l) => completed.includes(l.id)).length, total: core.length };
}

/**
 * True only when every level, extras too, has been finished. Opening the last level from a
 * lesson link and finishing it is not finishing the game.
 * @param {{ id: string }[]} levels @param {string[]} completed
 */
export const finishedAll = (levels, completed) => levels.every((l) => completed.includes(l.id));

/**
 * The lesson a finished level is filed under: the one the student launched from when the level practises it.
 * Only the "finished" record moves. The score still reads the level's own lesson, because answers are tagged
 * by the skill each desk practises, and a lesson can be a tag for misses only (Data Chase, 2-3).
 * @param {{ lesson: string, lessons?: string[] }} level @param {string} launched
 */
export const finishedLesson = (level, launched) =>
  level.lessons?.includes(launched) ? launched : level.lesson;

/** How long the ending has the screen to itself. Pressing any button on it brings the code at once. */
const ENDING_MS = 7000;
/** The card on its way, if any. @type {{ delay: number } | null} */
let waiting = null;

/** The student is moving on: a code card still waiting opens now, not in the middle of the next level. */
export function showCodeNow() {
  if (waiting) waiting.delay = 0; // the card's script may still be loading
  waiting = null;
  window.dispatchEvent(new Event("nt-code-now"));
}

const codeOpen = () =>
  !!(
    document.getElementById("nt-canvas-code") || document.getElementById("nt-canvas-bridge-code")
  );
let leaving = false;
/**
 * Leave the ending: a code card still waiting opens first, and `next` runs once it is closed,
 * so the card never lies over the start of a level. With no card on its way, `next` runs at once.
 * @param {() => void} next
 */
export function afterCode(next) {
  if (leaving) return; // a second press while the card is up
  if (!waiting) return next();
  showCodeNow();
  leaving = true;
  let quiet = 0;
  const look = () => {
    if (codeOpen()) quiet = 2;
    else if (++quiet > 2) {
      leaving = false;
      return next();
    }
    setTimeout(look, 60);
  };
  look();
}

/** @param {import("./shell.js").UniverseGame} game */
export function report(game) {
  const s = game.evidence.summary();
  const level = game.level;
  // A review level is no single lesson: its answers are filed under the lessons they practise,
  // so it reports the game's totals.
  const lesson = /^\d+-\d+$/.test(level.lesson || "")
    ? s.byLesson[level.lesson] || { decisions: 0, accepted: 0 }
    : s;
  const { done, total } = completion(game.def.levels, game.save.completed);
  // How a completion-code card appears: in the game's language, once the ending has been seen.
  const card = { lang: game.lang, delay: ENDING_MS, askName: true };
  waiting = card;
  const payload = {
    activityId: `universe-${game.def.id}`,
    score: lesson.accepted,
    maxScore: Math.max(1, lesson.decisions),
    problemsCorrect: lesson.accepted,
    problemsAttempted: lesson.decisions,
    level: game.levelIndex + 1,
    standard: level.standard || "",
    misconceptions: Object.keys(s.misconceptions),
    timestamp: Date.now(),
    card,
  };
  const w = /** @type {any} */ (window);
  try {
    w.EduPulse?.record?.(payload);
  } catch {
    /* reporting never blocks play */
  }
  try {
    w.GameStudio?.emit?.("complete", {
      gameId: game.def.id,
      level: level.id,
      lesson: level.lesson,
      evidence: {
        decisions: s.decisions,
        accepted: s.accepted,
        revised: s.revised,
        predictions: s.predictions,
        independent: s.independent,
        transferPassed: s.transferPassed,
        supports: s.supports,
      },
    });
  } catch {
    /* optional */
  }
  try {
    const bridge = w.NeftCanvasBridge;
    // Only extras finished so far: nothing to report, and never a zero for playing them.
    if (bridge && done > 0) {
      const percent = Math.round((done / total) * 100);
      if (done >= total) bridge.complete?.(100, { card });
      else bridge.reportScore?.(percent);
    }
  } catch {
    /* optional */
  }
  return payload;
}
