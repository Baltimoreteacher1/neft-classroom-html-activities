// The Artwork You Can't See: what the curator challenge saves, rebuilt from storage. It lives inside the tour's own
// per-band key as `lab.curator` (an added field, so older saved work reads unchanged) and never leaves the device.
// Kept free of artwork content: the lobby and the journal read it without loading the challenge. Slot values are
// checked against the real artwork by cleanSlots() in curator-model.js when they are used.
export const STEPS = Object.freeze(["look", "describe", "revise", "curate"]);
export const SLOTS = Object.freeze(["a", "rel", "b", "size", "vs", "at", "look", "because"]);
export const LABEL_FIELDS = Object.freeze(["both", "link", "same", "different", "observe", "interpret", "audience"]);
export const MAX_CURATOR_TEXT = 600;
const MAX_CARD = 2400;

const ID = /^[a-z0-9-]{1,32}$/;
const idOr = (v) => (typeof v === "string" && ID.test(v) ? v : "");
const textOr = (v) => (typeof v === "string" ? v.slice(0, MAX_CURATOR_TEXT) : "");
const slots = (v) => Object.fromEntries(SLOTS.map((k) => [k, idOr(v?.[k])]));

/** One artwork's record. `first` is the first description drawn; `now` the one being worked on. */
export const emptyWork = () => ({
  step: "look",
  seen: [],
  now: slots(null),
  words: "",
  first: null,
  drawn: null,
  revised: false,
  helped: false,
  label: { pair: "", done: false, card: "", ...Object.fromEntries(LABEL_FIELDS.map((k) => [k, ""])) },
});

export function cleanWork(raw) {
  const e = raw && typeof raw === "object" ? raw : {};
  const l = e.label && typeof e.label === "object" ? e.label : {};
  return {
    step: STEPS.includes(e.step) ? e.step : "look",
    seen: [...new Set((Array.isArray(e.seen) ? e.seen : []).map(idOr).filter(Boolean))].slice(0, 12),
    now: slots(e.now),
    words: textOr(e.words),
    first: e.first && typeof e.first === "object" ? slots(e.first) : null,
    drawn: e.drawn && typeof e.drawn === "object" ? slots(e.drawn) : null,
    revised: e.revised === true,
    helped: e.helped === true,
    label: {
      pair: idOr(l.pair),
      done: l.done === true,
      // The finished label as plain text with its credits, so the journal can print it without loading the challenge.
      card: typeof l.card === "string" ? l.card.slice(0, MAX_CARD) : "",
      ...Object.fromEntries(LABEL_FIELDS.map((k) => [k, k === "both" || k === "audience" ? idOr(l[k]) : textOr(l[k])])),
    },
  };
}

export function cleanCurator(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  const works = {};
  for (const [id, e] of Object.entries(src.works && typeof src.works === "object" ? src.works : {}).slice(0, 24))
    if (ID.test(id) && e && typeof e === "object") works[id] = cleanWork(e);
  const home = src.home && typeof src.home === "object" ? src.home : {};
  return {
    last: works[idOr(src.last)] ? src.last : "",
    works,
    home: { text: textOr(home.text), changed: textOr(home.changed) },
  };
}

export const curatorWork = (progress, id) => progress.lab.curator?.works[id] || emptyWork();

/** A new progress object with `patch` merged into one artwork's record, remembered as the last one opened. */
export function withCurator(progress, id, patch) {
  const cur = progress.lab.curator || cleanCurator(null);
  const next = { ...curatorWork(progress, id), ...patch };
  return { ...progress, lab: { ...progress.lab, curator: { ...cur, last: id, works: { ...cur.works, [id]: next } } } };
}

/** Has the learner started this artwork? Opening the page is not starting. */
export const isStarted = (e) => Boolean(e && (e.seen.length || e.drawn || e.words || e.label.pair));
export const labelsDone = (progress) =>
  Object.values(progress.lab.curator?.works || {}).filter((e) => e.label.done).length;
