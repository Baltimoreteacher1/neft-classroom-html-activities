// Scaffold fade signal: after a student finishes several activities in one skill room without opening any help, the
// "next best step" card offers the next activity with help closed. It only ever OFFERS: the student picks, the help
// is one switch away on every activity page ("Learn with help"), and nothing here labels the student or stores
// anything. The signal is derived on the fly from results the room already keeps on this device (record.results),
// so there is no new storage and nothing to sync or send.
//
// Counted as "without help": a recorded result that is correct, was right on the first try, opened no help and was
// recorded as independent evidence. Any other result (a miss, a retry, opened help, a draft) ends the streak, so the
// offer never follows a hard day. Results are read newest first by their own date; an entry with no usable date is
// ignored rather than guessed at.

/** How many of the most recent activities in the room must be help-free before the offer appears. */
export const FADE_STREAK = 3;

const stamp = (r) => Date.parse(r?.date || "");

/** True for a result that shows a correct first-try answer with no help opened. */
export function helpFree(r) {
  return Boolean(
    r &&
      typeof r === "object" &&
      r.ok === true &&
      r.evidence === "independent" &&
      r.supportUsed !== true &&
      r.meaningful !== false &&
      (r.tries === undefined || r.tries === 1),
  );
}

/**
 * The offer for a room's record ({ results: { [activityId]: result } }): `fade` is true when the newest FADE_STREAK
 * dated results are all help-free; `streak` is how many newest results in a row are. Never throws on odd input.
 */
export function fadeSignal(record) {
  const results = record && typeof record === "object" ? record.results : null;
  if (!results || typeof results !== "object") return { fade: false, streak: 0 };
  const dated = Object.values(results)
    .filter((r) => r && typeof r === "object" && Number.isFinite(stamp(r)))
    .sort((a, b) => stamp(b) - stamp(a));
  let streak = 0;
  for (const r of dated) {
    if (!helpFree(r)) break;
    streak++;
  }
  return { fade: streak >= FADE_STREAK, streak };
}

// The offer is behind the `scaffold_fade_signal` flag (shared/flags/registry.js), read once per page load. Until the
// answer arrives, or if it never does (offline), the committed registry default applies (on): the offer is read-only
// and sends nothing, so a slow flag never blocks an activity.
let enabled = true;
let asked = false;

/** Ask the flag service once; safe to call on every render. */
export function warmFadeFlag() {
  if (asked) return;
  asked = true;
  import("../../shared/flags/page-flag.js")
    .then(({ pageFlag }) => pageFlag("scaffold_fade_signal"))
    .then((on) => {
      enabled = on !== false;
    })
    .catch(() => {});
}

/** True when the next-best-step card should offer the next activity with help closed. */
export const fadeOffer = (record) => {
  warmFadeFlag();
  return enabled && fadeSignal(record).fade;
};
