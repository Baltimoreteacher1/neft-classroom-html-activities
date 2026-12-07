// Student-link codec for the Visual Model Builder (models/lib/codec.js). Pure functions, no DOM, no network.
// A model is a small versioned JSON object packed into the URL (?m=...), so a link carries everything the student
// page needs: no server, no account, no student data. Every decode re-validates, so a hand-edited link can never
// draw something the builder would have refused.
import { equation, side } from "../../algebra-balance-scale/balance-model.js";
import * as R from "../../algebra-balance-scale/rational.js";
import { checkEquation } from "./equation-check.js";
import { validateRatio } from "./ratio-model.js";

export const VERSION = 1;
export const KINDS = ["eq", "ratio", "vocab"];
export const LANGS = ["en", "es", "both"];
const MAX_LEN = 600;

const b64url = {
  enc(text) {
    const bytes = new TextEncoder().encode(text);
    let bin = "";
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  },
  dec(code) {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
  },
};

/** "3", "-3/2" -> Balance Builder rational, or null. */
function readRat(text) {
  const m = /^(-?)(\d{1,4})(?:\/(\d{1,2}))?$/.exec(String(text));
  if (!m) return null;
  const d = m[3] ? Number(m[3]) : 1;
  if (d === 0) return null;
  const r = R.rat(Number(m[2]) * (m[1] ? -1 : 1), d);
  return R.withinLimit(r) ? r : null;
}
const ratText = (r) => (r.d === 1 ? String(r.n) : `${r.n}/${r.d}`);

/** Clean, validated model -> the compact object stored in a link. */
function pack(model) {
  const base = { v: VERSION, k: model.kind, lang: model.lang };
  if (model.kind === "eq") {
    const { eq, v } = model;
    return { ...base, x: v, s: [eq.l.a, eq.l.b, eq.r.a, eq.r.b].map(ratText) };
  }
  if (model.kind === "ratio") {
    const c = model.ratio;
    return { ...base, a: c.a, au: c.au, b: c.b, bu: c.bu, view: c.view, q: c.k };
  }
  return { ...base, id: model.id };
}

/** Stored object -> { ok, model } after full validation. */
export function unpack(o) {
  if (!o || typeof o !== "object" || o.v !== VERSION) return { ok: false, reason: "version" };
  if (!KINDS.includes(o.k)) return { ok: false, reason: "kind" };
  const lang = LANGS.includes(o.lang) ? o.lang : "en";
  if (o.k === "eq") {
    if (!/^[a-z]$/.test(o.x) || !Array.isArray(o.s) || o.s.length !== 4)
      return { ok: false, reason: "eq" };
    const r = o.s.map(readRat);
    if (r.some((x) => x === null)) return { ok: false, reason: "eq" };
    const checked = checkEquation(equation(side(r[0], r[1]), side(r[2], r[3]), "="), o.x);
    if (!checked.ok) return { ok: false, reason: "eq" };
    return { ok: true, model: { kind: "eq", lang, eq: checked.eq, v: o.x } };
  }
  if (o.k === "ratio") {
    const res = validateRatio({ a: o.a, au: o.au, b: o.b, bu: o.bu, view: o.view, k: o.q });
    return res.ok
      ? { ok: true, model: { kind: "ratio", lang, ratio: res.config } }
      : { ok: false, reason: "ratio" };
  }
  if (typeof o.id !== "string" || !/^[a-z0-9-]{1,60}$/.test(o.id))
    return { ok: false, reason: "vocab" };
  return { ok: true, model: { kind: "vocab", lang, id: o.id } };
}

/** Model -> URL-safe code. Throws if the model does not validate (the builder only encodes valid models). */
export function encodeModel(model) {
  const packed = pack(model);
  if (!unpack(packed).ok) throw new RangeError("model is not valid");
  return b64url.enc(JSON.stringify(packed));
}

/** URL code -> { ok: true, model } or { ok: false, reason }. Never throws. */
export function decodeModel(code) {
  if (typeof code !== "string" || !code || code.length > MAX_LEN || !/^[A-Za-z0-9_-]+$/.test(code))
    return { ok: false, reason: "format" };
  try {
    return unpack(JSON.parse(b64url.dec(code)));
  } catch {
    return { ok: false, reason: "format" };
  }
}

/** Student link for a model, on the student page (not a teacher path). */
export const studentPath = (model) => `/models/?m=${encodeModel(model)}`;
