// The single source of truth for activity signals: the fixed vocabulary the client may send, the limits the
// endpoint enforces, and the privacy thresholds the dashboard applies. Imported by the browser module
// (shared/signals/client.js), the Pages Function (functions/_lib/signals/) and the tests.
// Policy and the reasons for each number: docs/language-page/privacy.md, "Activity counts".

/** What the client may report. Nothing else is accepted. */
export const EVENTS = Object.freeze(["start", "step", "hint", "complete", "quit"]);

/** Progress is reported as a tenth of the way through, 0..9, never an item number or a time. */
export const STEP_MIN = 0;
export const STEP_MAX = 9;

export const ENDPOINT = "/api/signals/event";

/** Request limits: at most this many events and this many bytes per request. */
export const MAX_EVENTS_PER_REQUEST = 20;
export const MAX_BODY_BYTES = 2048;
export const MAX_ID_LENGTH = 80;
export const ACTIVITY_ID_RE = /^(?:lp|lab|cycle):[A-Za-z0-9][A-Za-z0-9_.-]{0,72}$/;

/**
 * k-threshold. A day with fewer than this many events for an activity is never shown in the dashboard or the
 * export, because in a small class a handful of events can be traced to the few people who were there.
 */
export const K_THRESHOLD = 10;

/** Day rows older than this are rolled up into weekly rows and deleted. */
export const DAY_RETENTION_DAYS = 90;

/** The one device setting: "1" means this browser has opted out of activity counts. */
export const OPT_OUT_KEY = "ewl.signals.off";

/**
 * Pages that never send signals: teacher, class and family surfaces, and the writing studios whose content is
 * what a learner typed. Matched against location.pathname by the client.
 */
export const PRIVATE_PATH_RE =
  /^\/(?:access-teacher|bcpss-teachers|teacher|family|class|my-class|tour|studios|learning-studios|tools\/activity-signals)(?:\/|$)|^\/access-practice-lab\/(?:teacher|family|class|my-class|write|writing|book-studio|portfolio|passport|tests)(?:\/|-|$)|writing-lab|write-studio/i;

/**
 * The only activity ids a private page may report, and the page each one belongs to. They are sent only by
 * `reportOptIn()` in the client, only after a person presses a clearly labeled button on that page, and carry no
 * content: the Home Echo panel adds one `complete` per newly counted Echo, never a code or an Echo field.
 */
export const OPT_IN_IDS = Object.freeze({ "lp:home-echo": "/bcpss-teachers/home-echo/" });

/** Counting is part of thelanguagepage.com only (and local previews). eduwonderlab.com never sends. */
export const SIGNAL_HOST_RE = /^(?:www\.)?thelanguagepage\.com$|^localhost$|^127\.0\.0\.1$/;
