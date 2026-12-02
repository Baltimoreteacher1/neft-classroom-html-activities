// Request validation for POST /api/signals/event. Pure: no I/O, no clock.
// A request is accepted whole or refused whole. It must be exactly { events: [[id, event, step], ...] } with at
// most MAX_EVENTS_PER_REQUEST entries, every id on the generated allow-list, every event in the fixed
// vocabulary and every step a whole number from 0 to 9. start is only ever step 0 and complete only ever step 9,
// so a forged request cannot spread counts across buckets that real traffic never uses.
import {
  EVENTS,
  MAX_EVENTS_PER_REQUEST,
  STEP_MAX,
  STEP_MIN,
} from "../../../shared/signals/vocab.js";
import { ACTIVITY_IDS } from "./allowlist.generated.js";

const EVENT_SET = new Set(EVENTS);

export class SignalError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Returns [{ activityId, event, step, n }] with identical events merged, or throws SignalError. */
export function validateEvents(body, ids = ACTIVITY_IDS) {
  if (!body || typeof body !== "object" || Array.isArray(body))
    throw new SignalError("body-not-object");
  const keys = Object.keys(body);
  if (keys.length !== 1 || keys[0] !== "events") throw new SignalError("unexpected-field");
  const list = body.events;
  if (!Array.isArray(list) || list.length === 0) throw new SignalError("events-missing");
  if (list.length > MAX_EVENTS_PER_REQUEST) throw new SignalError("too-many-events");
  const merged = new Map();
  for (const item of list) {
    if (!Array.isArray(item) || item.length !== 3) throw new SignalError("event-shape");
    const [activityId, event, step] = item;
    if (typeof activityId !== "string" || !ids.has(activityId))
      throw new SignalError("unknown-activity");
    if (typeof event !== "string" || !EVENT_SET.has(event)) throw new SignalError("unknown-event");
    if (!Number.isInteger(step) || step < STEP_MIN || step > STEP_MAX)
      throw new SignalError("bad-step");
    if (event === "start" && step !== STEP_MIN) throw new SignalError("bad-step");
    if (event === "complete" && step !== STEP_MAX) throw new SignalError("bad-step");
    if (event === "step" && (step === STEP_MIN || step === STEP_MAX))
      throw new SignalError("bad-step");
    const key = `${activityId}\u0000${event}\u0000${step}`;
    const hit = merged.get(key);
    if (hit) hit.n += 1;
    else merged.set(key, { activityId, event, step, n: 1 });
  }
  return [...merged.values()];
}
