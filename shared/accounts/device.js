// What this browser remembers about a signed-in account, and how it forgets. No name, no PIN, no session token: the
// session lives in a cookie no script can read. Everything else here is the student's own saved work.
import { isWorkKey } from "./work-keys.js";

const MARK = "tlp-account";
const GUEST = "tlp-guest-work";
const CHANNEL = "tlp-account";
/** A classroom computer left alone this long is signed out. Also in lp/assets/prefs.js, which runs before the page shows. */
export const IDLE_MS = 30 * 60 * 1000;
// Recordings and drafts the activities keep outside localStorage.
const DATABASES = [
  "ACCESS_Lab_DB",
  "ewl-speaking-studio-v1",
  "lp_speaking_tasks",
  "neft-thinking-trails",
  "tlp-connect-work",
  "FluencyRunsDB",
];
// Set aside with guest work, and cleared at sign-out, but never sent to an account: other sign-ins and the typed name.
const PRIVATE =
  /^(?:accessPracticeLab|lp:(?:done|pos|hl|wl|said|writing|retell|mission|notes|playlist)\b|ewl-fluency-|tlp-passport|tlp-studios|mystery-files|signal-quest|ewl-reality-lab|nt-student)/;
const isPrivate = (key) =>
  isWorkKey(key) ||
  (PRIVATE.test(key) && !/^accessPracticeLabClass:v1:(?:teacher|site-key)/.test(key));

const keys = () => {
  try {
    return Object.keys(localStorage);
  } catch {
    return [];
  }
};
export function readMark() {
  try {
    const mark = JSON.parse(localStorage.getItem(MARK));
    return mark && typeof mark === "object" && ["student", "family", "teacher"].includes(mark.role)
      ? mark
      : null;
  } catch {
    return null;
  }
}
/** False when the browser will not keep anything (storage blocked or full). */
export function writeMark(mark) {
  try {
    localStorage.setItem(MARK, JSON.stringify(mark));
    return true;
  } catch {
    return false;
  }
}
export const patchMark = (patch) => {
  const mark = readMark();
  if (mark) writeMark({ ...mark, ...patch });
};
export const workItems = () =>
  keys()
    .filter(isWorkKey)
    .map((key) => [key, localStorage.getItem(key)]);
export const isIdle = (mark, now = Date.now()) =>
  Boolean(mark?.shared && mark.role === "student" && now - (mark.at || 0) > IDLE_MS);

/** Remove everything a student leaves behind. Resolves when the recordings are gone too. */
export async function clearStudentWork() {
  for (const key of keys()) if (isPrivate(key)) localStorage.removeItem(key);
  try {
    sessionStorage.clear();
  } catch {}
  await clearRecordings();
}
/** Recordings have no owner's name on them, so they never pass from one person to the next on a shared computer. */
export async function clearRecordings() {
  await Promise.all(
    DATABASES.map(
      (name) =>
        new Promise((resolve) => {
          try {
            const request = indexedDB.deleteDatabase(name);
            request.onsuccess = request.onerror = request.onblocked = () => resolve();
          } catch {
            resolve();
          }
        }),
    ),
  );
}

/** Practice saved here before anyone signed in. It may belong to someone else, so the student is asked. */
export const guestItems = () =>
  workItems().filter(([key]) => !/:(?:prefs|intro)$|settings|lang|sound/.test(key));
export function setGuestAside() {
  const found = Object.fromEntries(
    keys()
      .filter(isPrivate)
      .map((key) => [key, localStorage.getItem(key)]),
  );
  if (!Object.keys(found).length) return true;
  for (const key of Object.keys(found)) localStorage.removeItem(key);
  try {
    localStorage.setItem(GUEST, JSON.stringify(found));
    return true;
  } catch {
    // Could not keep it: put it back rather than lose somebody's work.
    for (const [key, value] of Object.entries(found)) localStorage.setItem(key, value);
    return false;
  }
}
export function bringGuestBack() {
  try {
    const found = JSON.parse(localStorage.getItem(GUEST));
    localStorage.removeItem(GUEST);
    for (const [key, value] of Object.entries(found ?? {}))
      if (isPrivate(key)) localStorage.setItem(key, value);
  } catch {}
}

/** Forget the account on this browser and tell every other tab, which may still show the student's work. */
export async function forgetAccount() {
  const mark = readMark();
  try {
    localStorage.removeItem(MARK);
  } catch {}
  announce("signed-out");
  if (mark?.role !== "teacher") {
    await clearStudentWork();
    bringGuestBack();
  }
}
const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel(CHANNEL) : null;
export const announce = (type) => channel?.postMessage(type);
export function onAnnounce(run) {
  channel?.addEventListener("message", (event) => run(event.data));
  // Browsers without BroadcastChannel still report the removed mark.
  addEventListener("storage", (event) => {
    if (event.key === MARK && !event.newValue) run("signed-out");
  });
}

/** Every request has a time limit: an answer that never comes counts as no connection, and the caller may try again. */
export async function api(path, body, options = {}) {
  let response;
  try {
    response = await fetch(`/api/connect/${path}`, {
      credentials: "same-origin",
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
      ...options,
      ...(body === undefined
        ? {}
        : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    return { ok: false, error: "offline", status: 0 };
  }
  const data = await response.json().catch(() => ({}));
  return response.ok
    ? { ...data, ok: true, status: response.status }
    : { error: "unavailable", ...data, ok: false, status: response.status };
}
