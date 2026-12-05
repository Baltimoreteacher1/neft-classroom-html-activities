// "Copy student link" and "Assign to class" for Find Resources results and Teacher Hub cards. Pure logic, no DOM, so
// the lab and the Hub share one rule and node:test can drive it with bad input.
//
// studentLink(href, origin)   the absolute, same-site link a student can open, or null when the input is not one
//                             (another site, a script URL, a teacher-only or API path, empty or oversized text)
// assignableId(doc)           the lab activity id a finder document stands for, or null (only real lab activities)
// readQueue / queueAssignment the teacher's queue of activity ids, on this device, read by the Hub assignment builder
//                             (access-teacher/acc-assign-panel.js, key accessTeacher:v1:pendingAssign)
// Nothing here sends anything: the link goes to the clipboard and the ids stay in this browser's storage.
import { ID_OK } from "./assign.js";

export const PENDING_ASSIGN_KEY = "accessTeacher:v1:pendingAssign";
export const QUEUE_MAX = 30;
const HREF_MAX = 2000;
// Surfaces a student must never be handed: the Teacher Hub, the API, teacher-only lab views and answer keys.
const TEACHER_ONLY =
  /^\/(?:access-teacher|bcpss-teachers|api|teacher-login|functions)(?:\/|$)|^\/access-practice-lab\/(?:teacher|teacher-experience|class\/teacher|answer-key|keys?)(?:\/|$)/i;

/** The absolute same-site student link for `href`, or null. `origin` is the page's origin (location.origin). */
export function studentLink(href, origin) {
  if (typeof href !== "string" || typeof origin !== "string") return null;
  const text = href.trim();
  if (!text || text.length > HREF_MAX || /[\u0000-\u001f\u007f]/.test(text)) return null;
  let url;
  try {
    url = new URL(text, origin);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.origin !== new URL(origin).origin || url.username || url.password) return null;
  if (TEACHER_ONLY.test(url.pathname)) return null;
  return url.href;
}

/** "act:6-8:find-the-seed" -> "find-the-seed". Only finder documents that are lab activities, never worksheets. */
export function assignableId(doc) {
  const m = /^act:[^:]+:(.+)$/.exec(String(doc?.id || ""));
  if (!m || !ID_OK.test(m[1]) || doc?.meta?.type === "worksheet") return null;
  return m[1];
}

const parse = (raw) => {
  try {
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

/** The queued activity ids on this device: valid, unique, in order. Anything else in storage is dropped. */
export function readQueue(storage) {
  const seen = new Set();
  for (const id of parse(storage?.get?.(PENDING_ASSIGN_KEY)))
    if (typeof id === "string" && ID_OK.test(id)) seen.add(id);
  return [...seen].slice(0, QUEUE_MAX);
}

/** Add one activity id to the queue. Returns { ok, reason?, ids, added }. A bad id or a full queue changes nothing. */
export function queueAssignment(id, storage) {
  const ids = readQueue(storage);
  if (typeof id !== "string" || !ID_OK.test(id))
    return { ok: false, reason: "bad-id", ids, added: false };
  if (ids.includes(id)) return { ok: true, ids, added: false };
  if (ids.length >= QUEUE_MAX) return { ok: false, reason: "full", ids, added: false };
  const next = [...ids, id];
  try {
    storage.set(PENDING_ASSIGN_KEY, JSON.stringify(next));
  } catch {
    return { ok: false, reason: "storage", ids, added: false };
  }
  return { ok: true, ids: next, added: true };
}

/** The Hub assignment builder, opened with the queue. */
export const assignHubUrl = (ids) =>
  `/access-teacher/?assignIds=${encodeURIComponent(ids.join(","))}#accAssign`;

const TEXT = {
  copyStudent: ["Copy student link", "Copiar enlace para estudiantes"],
  copied: ["Student link copied.", "Enlace para estudiantes copiado."],
  copyFailed: ["Copy this link: ", "Copia este enlace: "],
  noLink: [
    "This resource has no link a student can open.",
    "Este recurso no tiene un enlace que un estudiante pueda abrir.",
  ],
  assign: ["Assign to class", "Asignar a la clase"],
  queued: [
    "Added to the class assignment. Open the Assignment builder to copy the link.",
    "Agregada a la tarea de clase. Abre el creador de tareas para copiar el enlace.",
  ],
  already: ["Already in the class assignment.", "Ya está en la tarea de clase."],
  full: [
    "The class assignment is full (30 activities). Open the builder to share it first.",
    "La tarea de clase está llena (30 actividades). Abre el creador para compartirla primero.",
  ],
  failed: ["Could not add this activity.", "No se pudo agregar esta actividad."],
};
/** Interface strings in English or Spanish (Spanish is a draft pending native review). `lang` is "es" or anything else. */
export const shareText = (key, lang) => (TEXT[key] || TEXT.failed)[lang === "es" ? 1 : 0];

/** The sentence announced after an assign attempt. */
export const assignMessage = (result, lang) =>
  shareText(
    result.ok
      ? result.added
        ? "queued"
        : "already"
      : result.reason === "full"
        ? "full"
        : "failed",
    lang,
  );
