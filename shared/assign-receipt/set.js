// A shareable activity set for the no-login assignment loop. A set is an ordered list of real Practice Lab activity ids
// plus an optional short label. The link carries the ids themselves, so nothing is stored anywhere and a link made today
// opens the same activities tomorrow. Ids are checked against the lab's activity registry (content/index.json) on both
// sides: the teacher cannot build a link to an activity that does not exist and a student never opens a broken one.
//
// Link format, version 1:   <origin>/access-practice-lab/set?v=1&ids=<id>,<id>,...&l=<label>
// The set id inside a completion code is a 25-bit hash of the ordered ids (setIdOf), so the same ids in the same order
// are the same set whatever the label says.

import { ALPHABET, MAX_ACTIVITIES } from "./code.js";

export const SET_VERSION = 1;
export const MAX_LABEL = 40;
export const MAX_LINK_LENGTH = 900;
const ID_SHAPE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/;

/** Bands whose activities run in the standard player (/play). K, 1 and 2-3 use the audio-first early player and are not offered yet. */
export const SET_BANDS = Object.freeze(["3-5", "6-8"]);

/**
 * activity id -> { id, band, domain, level, title, skill } from the lab's content/index.json, for the activities a set may
 * hold: grades 3-8, not the Model-Test simulations.
 * @param {{ bands: Record<string, { domains: Record<string, { levels: Record<string, { activities: any[][] }> }> }> }} index
 */
export function registryFromIndex(index) {
  const map = new Map();
  for (const band of SET_BANDS)
    for (const [domain, d] of Object.entries(index?.bands?.[band]?.domains || {}))
      if (domain !== "Model-Test")
        for (const [level, L] of Object.entries(d.levels || {}))
          for (const [id, title, , skill] of L.activities || [])
            map.set(id, { id, band, domain, level, title, skill: skill || "" });
  return map;
}

/** 25-bit FNV-1a hash of the ordered ids. */
export function setIdOf(ids) {
  let h = 0x811c9dc5;
  for (const ch of `1|${ids.join(",")}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 7;
}

/** The set id as five Crockford characters, for a name when the importer does not know the set. */
export const setCodeOf = (setId) =>
  Array.from({ length: 5 }, (_, i) => ALPHABET[(setId >> (20 - i * 5)) & 31]).join("");

/** A label is teacher text shown to students. Keep it short and refuse what looks like a name tag, email or phone. */
export function cleanLabel(text) {
  const label = String(text ?? "")
    .replace(/[\u0000-\u001f\u007f<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (label.length > MAX_LABEL)
    return { ok: false, label, message: `Keep the label to ${MAX_LABEL} characters.` };
  if (/@|https?:|www\./i.test(label) || /\d{7,}/.test(label.replace(/[\s-]/g, "")))
    return {
      ok: false,
      label,
      message:
        "A label should not contain an email address, link or phone number. Do not put student names in it.",
    };
  return { ok: true, label };
}

/**
 * Validate a set. Returns { ok: true, ids, label, setId } or { ok: false, message }.
 * `registry` is a Map from registryFromIndex; pass null to skip the registry check (tests of the format only).
 */
export function validateSet({ ids, label = "" }, registry) {
  if (!Array.isArray(ids) || !ids.length)
    return { ok: false, message: "A set needs at least one activity." };
  if (ids.length > MAX_ACTIVITIES)
    return { ok: false, message: `A set can hold up to ${MAX_ACTIVITIES} activities.` };
  if (new Set(ids).size !== ids.length)
    return { ok: false, message: "An activity appears twice in this set." };
  for (const id of ids) {
    if (!ID_SHAPE.test(id))
      return { ok: false, message: "This link has an activity id that does not look right." };
    if (registry && !registry.has(id))
      return {
        ok: false,
        message: "This link names an activity that is not in the lab. Ask for a new link.",
      };
  }
  const lab = cleanLabel(label);
  if (!lab.ok) return { ok: false, message: lab.message };
  return { ok: true, ids: [...ids], label: lab.label, setId: setIdOf(ids) };
}

const paramsOf = (input) => {
  const text = String(input ?? "").trim();
  const q = text.includes("?")
    ? text.slice(text.indexOf("?") + 1).split("#")[0]
    : text.replace(/^[#?]/, "");
  return new URLSearchParams(q);
};

/** Read a set from a link, a query string or URLSearchParams. Never throws. */
export function parseSetLink(input, registry) {
  const p = input instanceof URLSearchParams ? input : paramsOf(input);
  const v = p.get("v");
  if (v !== String(SET_VERSION))
    return {
      ok: false,
      message: v
        ? `This link is version ${v}. This page reads version ${SET_VERSION} links only.`
        : "This link is missing its version. Ask for a new link.",
    };
  const ids = (p.get("ids") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return validateSet({ ids, label: p.get("l") || "" }, registry);
}

/** The query string (no leading "?"). The label is left out when empty. */
export function setQuery({ ids, label = "" }) {
  const p = new URLSearchParams({ v: String(SET_VERSION), ids: ids.join(",") });
  if (label) p.set("l", label);
  return p.toString();
}

/** The full student link, or { ok:false } when the set is invalid or the link would be too long to share. */
export function buildSetLink(origin, base, set, registry) {
  const v = validateSet(set, registry);
  if (!v.ok) return v;
  const link = `${origin}${base}/set?${setQuery(v)}`;
  if (link.length > MAX_LINK_LENGTH)
    return {
      ok: false,
      message: "This link is too long to share. Choose fewer activities or a shorter label.",
    };
  return { ...v, link };
}

/** Does this pasted line look like a set link (so the importer can learn the set's activities from it)? */
export const looksLikeSetLink = (line) => /\/set\?/.test(line) && /[?&]ids=/.test(line);
