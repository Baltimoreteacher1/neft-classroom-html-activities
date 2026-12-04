// The builder's saved state. localStorage "neft.unitPlanBuilder.v1" holds { setup, lessons } as the first version
// saved it; this version adds optional fields (lesson ids and extra assignments, calendar, step, savedAt), so a
// unit saved before still opens and a unit saved now still opens in the old page.

export const STORE_KEY = "neft.unitPlanBuilder.v1";
export const DEFAULT_SETUP = {
  course_url: "",
  module_name: "",
  module_unlock: "",
  default_release_time: "7:00 AM",
  default_due_time: "11:59 PM",
  publish: "Yes",
  notify: "No",
};

let seq = 0;
export const newId = () => `l${Date.now().toString(36)}${(seq++).toString(36)}`;

const str = (v, n = 8000) => String(v ?? "").slice(0, n);

export function newLesson(o = {}) {
  return {
    id: o.id || newId(),
    date: str(o.date, 10),
    title: str(o.title, 300),
    body: str(o.body),
    links: str(o.links, 1000),
    points: str(o.points, 12),
    announce: str(o.announce),
    extras: (Array.isArray(o.extras) ? o.extras : []).map((x) => ({
      title: str(x?.title, 300),
      points: str(x?.points, 12),
      body: str(x?.body),
    })),
  };
}

export function emptyState() {
  return {
    setup: { ...DEFAULT_SETUP },
    lessons: [newLesson()],
    calendar: { weekdays: [1, 2, 3, 4, 5], skip: "" },
    step: 0,
    savedAt: "",
  };
}

/** Accepts anything that was ever saved, and returns a complete state. */
export function normalizeState(raw) {
  const base = emptyState();
  if (!raw || typeof raw !== "object") return base;
  const setup = { ...DEFAULT_SETUP };
  for (const k of Object.keys(DEFAULT_SETUP))
    if (raw.setup && raw.setup[k] != null) setup[k] = str(raw.setup[k], 400);
  setup.notify = "No";
  const lessons = (Array.isArray(raw.lessons) ? raw.lessons : [])
    .filter((l) => l && typeof l === "object")
    .map(newLesson);
  const weekdays = Array.isArray(raw.calendar?.weekdays)
    ? raw.calendar.weekdays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)
    : base.calendar.weekdays;
  return {
    setup,
    lessons: lessons.length ? lessons : base.lessons,
    calendar: { weekdays, skip: str(raw.calendar?.skip, 4000) },
    step: [0, 1, 2].includes(raw.step) ? raw.step : 0,
    savedAt: str(raw.savedAt, 40),
  };
}

/** True when there is nothing worth keeping: no unit name, address, or lesson text. */
export const isBlank = (s) =>
  !s.setup.module_name &&
  !s.setup.course_url &&
  s.lessons.every((l) => !l.title && !l.date && !l.body && !l.announce && !l.extras.length);

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

/** Returns true when saved, false when the browser blocks storage. */
export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORE_KEY, JSON.stringify({ ...state, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

export function clearState(storage = globalThis.localStorage) {
  try {
    storage.removeItem(STORE_KEY);
  } catch {
    /* blocked storage: nothing to clear */
  }
}
