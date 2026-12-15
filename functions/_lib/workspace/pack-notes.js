// Teacher notes for one instructional pack: sample responses, answer key, facilitation and evidence guidance.
// The notes live only here on the server, so no page, search entry or browser bundle can carry an answer. This is
// separation, not a lock: the free beta has no accounts, and the teacher page says so beside the button.
// The dispatcher (functions/api/workspace/[[path]].js) owns the method, same-origin and body-size checks and the
// private, no-store headers. `notes` is injectable for tests and for the local preview build's draft packs.
import { PACK_NOTES } from "./pack-notes.generated.js";

const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** {status, body}. Only an id that has published notes answers; everything else is the same plain 404. */
export async function handlePackNotes({ body, notes = PACK_NOTES } = {}) {
  const id = body?.id;
  if (typeof id !== "string" || id.length > 60 || !ID_RE.test(id))
    return { status: 400, body: { ok: false, error: "bad-id" } };
  if (!Object.hasOwn(notes, id)) return { status: 404, body: { ok: false, error: "not-found" } };
  return { status: 200, body: { ok: true, id, notes: notes[id] } };
}
