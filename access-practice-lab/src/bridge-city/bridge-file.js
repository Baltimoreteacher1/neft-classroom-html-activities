// The .bridge file: one student-made Bridge City episode, saved as plain text on the student's device and opened on the teacher's.
// Pure rules, no DOM, no storage, no network, so the page and tools/validate-bridge-files.mjs run the same code.
//
// A file holds TEXT AND NAMES ONLY. Every place, time, character, pose and prop is a name from names.js; every other value is a short
// string with no markup, no link and no address. Import copies only the keys below, so nothing else in a file can ever reach the page.
import { analyzeResponse } from "../lang/analyze.js";
import { PATH_BANDS, holds, plain } from "./model.js";
import { CAST, PLACES, POSES, PROPS, TIMES } from "./names.js";
import { TILO_POSES, altOf } from "./maker-labels.js";

export const FILE_VERSION = 1;
export const FILE_EXT = ".bridge";
export const MAX_BYTES = 64 * 1024;
/** The Maker types text, so the band that does not type (k-1: CITY-CONTENT.md, "no typing, ever") does not get it. */
export const MAKER_BANDS = Object.freeze(PATH_BANDS.filter((b) => b !== "k-1"));
export const LIMITS = Object.freeze({ title: 60, by: 20, t: 220, say: 120, ask: 160, sample: 160, need: 24, needs: 3, open: [2, 6], branch: [1, 2], total: [4, 8], cast: 3, props: 3 });
export const KLUS = Object.freeze(["narrate", "inform", "explain", "argue"]);
const TOP = ["bridge", "kind", "band", "title", "by", "klu", "made", "open", "ask", "need", "strong", "weak"];
const BRANCH = ["sample", "panels"];
const PANEL = ["at", "time", "cast", "props", "t", "say"];

// ── text: letters, numbers and ordinary punctuation. Nothing a browser could treat as markup, a link or an address. ──
const UNSAFE = [
  /[<>&`{}\\@|]/u, // markup, entities, templates, escapes, e-mail addresses
  /\/\//u, // "//" in a link
  /\bwww\./iu,
  /\b(?:data|javascript|vbscript|blob|file|mailto|tel|ftp|http|https):/iu, // schemes, with or without slashes
  /\b[a-z0-9-]+\.(?:com|org|net|edu|gov|io|co|us|ly|me|app|dev|xyz|info|biz|ru|cn|tk|gl|be|tv)\b/iu, // bare web addresses
  /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}]/u, // control, zero-width, bidi and private-use characters
];
/** Whitespace folded to single spaces. The one cleaning step; everything else is judged, never silently rewritten. */
export const tidy = (s) => (typeof s === "string" ? s.normalize("NFC").replace(/\s+/gu, " ").trim() : "");
export const safeText = (s) => typeof s === "string" && !UNSAFE.some((r) => r.test(s));

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
const within = (n, [lo, hi]) => n >= lo && n <= hi;
const inList = (list, v) => typeof v === "string" && list.includes(v);

/** What a person is told for each kind of problem: [English, Español]. The code is the stable part; the words are for the screen. */
export const PROBLEM_TEXT = Object.freeze({
  json: ["This file is not a Bridge City episode.", "Este archivo no es un episodio de Ciudad Puente."],
  size: ["This file is too big to be an episode.", "Este archivo es demasiado grande para ser un episodio."],
  version: ["This file was made by a different version of the Maker.", "Este archivo lo hizo otra versión del Taller."],
  shape: ["Something in the file is not where an episode keeps it.", "Algo del archivo no está donde lo guarda un episodio."],
  band: ["The grade band is not one the Maker uses.", "El nivel no es uno que use el Taller."],
  name: ["A picture choice is not one of the city's pictures.", "Una elección de dibujo no es de la ciudad."],
  count: ["The number of panels or choices is outside what an episode holds.", "La cantidad de viñetas o elecciones no cabe en un episodio."],
  empty: ["A part that needs words is empty.", "Una parte que necesita palabras está vacía."],
  long: ["A line of text is longer than an episode allows.", "Una línea de texto es más larga de lo permitido."],
  unsafe: ["The text has a link, an address, a code or a symbol that an episode cannot hold. Use plain words.", "El texto tiene un enlace, una dirección, un código o un símbolo que un episodio no puede tener. Usa palabras sencillas."],
  speaker: ["Someone speaks who is not in that picture.", "Alguien habla sin estar en ese dibujo."],
  pose: ["Tilo can stand, cheer, think or point.", "Tilo puede estar de pie, celebrar, pensar o señalar."],
});

/** Every problem in a draft or a parsed file: [{ code, at }]. Empty means the episode is whole and safe. */
export function problems(ep) {
  const out = [];
  const add = (code, at) => out.push({ code, at });
  if (!isObj(ep)) return [{ code: "shape", at: "file" }];
  for (const k of Object.keys(ep)) if (!TOP.includes(k)) add("shape", `key ${k}`);
  if (ep.bridge !== FILE_VERSION) add("version", "bridge");
  if (ep.kind !== "episode") add("shape", "kind");
  if (!inList(MAKER_BANDS, ep.band)) add("band", "band");
  if (!inList(KLUS, ep.klu)) add("name", "klu");
  if (ep.made !== "alone" && ep.made !== "help") add("name", "made");
  const text = (v, max, at, { required = true } = {}) => {
    if (typeof v !== "string") return add("shape", at);
    if (!safeText(v)) return add("unsafe", at);
    if (v !== tidy(v)) return add("shape", at);
    if (!v) return required ? add("empty", at) : undefined;
    if (!/\p{L}/u.test(v)) add("empty", at);
    if ([...v].length > max) add("long", at);
  };
  text(ep.title, LIMITS.title, "title");
  text(ep.by, LIMITS.by, "by", { required: false });
  text(ep.ask, LIMITS.ask, "ask");
  if (!Array.isArray(ep.need) || !within(ep.need.length, [1, LIMITS.needs])) add("count", "need");
  else
    ep.need.forEach((w, i) => {
      text(w, LIMITS.need, `need ${i}`);
      if (typeof w === "string" && !/^[\p{L}\p{N}' /*-]+$/u.test(w)) add("unsafe", `need ${i}`);
    });
  const panel = (p, at) => {
    if (!isObj(p)) return add("shape", at);
    for (const k of Object.keys(p)) if (!PANEL.includes(k)) add("shape", `${at} key ${k}`);
    if (!inList(PLACES, p.at)) add("name", `${at} at`);
    if (!inList(TIMES, p.time)) add("name", `${at} time`);
    if (!Array.isArray(p.cast) || !within(p.cast.length, [1, LIMITS.cast])) add("count", `${at} cast`);
    else {
      const who = new Set();
      p.cast.forEach((c, i) => {
        if (!Array.isArray(c) || c.length !== 2 || !inList(CAST, c[0]) || !inList(POSES, c[1])) return add("name", `${at} cast ${i}`);
        if (who.has(c[0])) add("count", `${at} cast ${i}`);
        who.add(c[0]);
        if (c[0] === "tilo" && !TILO_POSES.includes(c[1])) add("pose", `${at} cast ${i}`);
      });
    }
    if (!Array.isArray(p.props) || p.props.length > LIMITS.props || new Set(p.props).size !== p.props.length) add("count", `${at} props`);
    else if (!p.props.every((x) => inList(PROPS, x))) add("name", `${at} props`);
    text(p.t, LIMITS.t, `${at} t`);
    if (p.say !== undefined) {
      if (!Array.isArray(p.say) || p.say.length !== 2) return add("shape", `${at} say`);
      if (!Array.isArray(p.cast) || !p.cast.some((c) => Array.isArray(c) && c[0] === p.say[0])) add("speaker", `${at} say`);
      text(p.say[1], LIMITS.say, `${at} say`);
    }
  };
  const lists = { open: ep.open };
  if (!Array.isArray(ep.open) || !within(ep.open.length, LIMITS.open)) add("count", "open");
  else ep.open.forEach((p, i) => panel(p, `open ${i}`));
  for (const k of ["strong", "weak"]) {
    const b = ep[k];
    if (!isObj(b)) {
      add("shape", k);
      continue;
    }
    for (const key of Object.keys(b)) if (!BRANCH.includes(key)) add("shape", `${k} key ${key}`);
    text(b.sample, LIMITS.sample, `${k} sample`);
    if (!Array.isArray(b.panels) || !within(b.panels.length, LIMITS.branch)) add("count", `${k} panels`);
    else b.panels.forEach((p, i) => panel(p, `${k} ${i}`));
    lists[k] = b.panels;
  }
  const total = ["open", "strong", "weak"].reduce((n, k) => n + (Array.isArray(lists[k]) ? lists[k].length : 0), 0);
  if (!within(total, LIMITS.total)) add("count", "panels");
  return out;
}

// ── making, copying and saving ───────────────────────────────────────────────
export const blankPanel = (at = "plaza") => ({ at, time: "day", cast: [["amara", "stand"]], props: [], t: "" });
export const blankEpisode = (band = "4-5") => ({
  bridge: FILE_VERSION, kind: "episode", band, title: "", by: "", klu: "narrate", made: "help",
  open: [blankPanel(), blankPanel()], ask: "", need: [""],
  strong: { sample: "", panels: [blankPanel()] }, weak: { sample: "", panels: [blankPanel()] },
});
const copyPanel = (p) => ({
  at: p.at, time: p.time, cast: p.cast.map(([w, s]) => [w, s]), props: [...p.props], t: p.t,
  ...(p.say ? { say: [p.say[0], p.say[1]] } : {}),
});
/** A fresh copy that holds only the known keys, in a fixed order. Call it on something `problems` accepted. */
export const copyOf = (ep) => ({
  bridge: FILE_VERSION, kind: "episode", band: ep.band, title: ep.title, by: ep.by, klu: ep.klu, made: ep.made,
  open: ep.open.map(copyPanel), ask: ep.ask, need: [...ep.need],
  strong: { sample: ep.strong.sample, panels: ep.strong.panels.map(copyPanel) },
  weak: { sample: ep.weak.sample, panels: ep.weak.panels.map(copyPanel) },
});
const cap = (v, max) => [...tidy(v)].slice(0, max).join("");
const pick = (list, v, d) => (list.includes(v) ? v : d);
function fixPanel(p, d) {
  const o = isObj(p) ? p : {};
  const cast = (Array.isArray(o.cast) ? o.cast : []).filter((c) => Array.isArray(c) && CAST.includes(c[0]) && POSES.includes(c[1]) && !(c[0] === "tilo" && !TILO_POSES.includes(c[1]))).map((c) => [c[0], c[1]]);
  const who = [...new Set(cast.map((c) => c[0]))];
  const uniq = who.map((w) => cast.find((c) => c[0] === w)).slice(0, LIMITS.cast);
  const say = Array.isArray(o.say) && uniq.some((c) => c[0] === o.say[0]) ? [o.say[0], cap(o.say[1], LIMITS.say)] : null;
  return {
    at: pick(PLACES, o.at, d.at), time: pick(TIMES, o.time, "day"), cast: uniq.length ? uniq : d.cast,
    props: [...new Set(Array.isArray(o.props) ? o.props.filter((x) => PROPS.includes(x)) : [])].slice(0, LIMITS.props),
    t: cap(o.t, LIMITS.t), ...(say ? { say } : {}),
  };
}
/** Whatever is in storage, made safe to edit: unknown names fall back to defaults, text is cut to length. It may still be unfinished (see `problems`). */
export function fixDraft(raw) {
  const o = isObj(raw) ? raw : {};
  const d = blankEpisode(pick(MAKER_BANDS, o.band, "4-5"));
  const list = (v, [lo, hi], blank) => {
    const a = (Array.isArray(v) ? v : []).slice(0, hi).map((p) => fixPanel(p, blank));
    while (a.length < lo) a.push(structuredClone(blank));
    return a;
  };
  const branch = (b, blank) => ({ sample: cap(b?.sample, LIMITS.sample), panels: list(b?.panels, LIMITS.branch, blank) });
  const need = (Array.isArray(o.need) ? o.need : []).slice(0, LIMITS.needs).map((w) => cap(w, LIMITS.need));
  return {
    ...d, title: cap(o.title, LIMITS.title), by: cap(o.by, LIMITS.by), klu: pick(KLUS, o.klu, "narrate"), made: o.made === "alone" ? "alone" : "help",
    open: list(o.open, LIMITS.open, blankPanel()), ask: cap(o.ask, LIMITS.ask), need: need.length ? need : [""],
    strong: branch(o.strong, blankPanel()), weak: branch(o.weak, blankPanel()),
  };
}
/** Every string folded to single spaces, so a draft can be checked against the same rules as a file. */
export const tidied = (ep) => {
  const o = fixDraft(ep);
  o.need = o.need.filter(Boolean);
  return o;
};
/** Text for a file or a download. Only whole episodes can be saved. */
export const toFileText = (ep) => `${JSON.stringify(copyOf(ep), null, 2)}\n`;
export const fileNameOf = (ep) => `${(tidy(ep.title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "episode").slice(0, 40)}${FILE_EXT}`;

/** Opens the text of a .bridge file: { ok: true, episode } or { ok: false, code, at }. Checks the size before it reads anything. */
export function parseFile(text) {
  if (typeof text !== "string") return { ok: false, code: "json", at: "file" };
  if (new TextEncoder().encode(text).length > MAX_BYTES) return { ok: false, code: "size", at: "file" };
  let raw;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, code: "json", at: "file" };
  }
  const bad = problems(raw);
  return bad.length ? { ok: false, ...bad[0], all: bad } : { ok: true, episode: copyOf(raw) };
}
export const sizeOf = (ep) => new TextEncoder().encode(toFileText(ep)).length;
/** The drafts and shelves on this device go through the same door as a file from outside. */
export const reopen = (raw) => (isObj(raw) && problems(raw).length === 0 ? copyOf(raw) : null);

// ── the story as the page plays it ───────────────────────────────────────────
/** The pair a panel needs: the student's one language written twice, never translated. Spanish readers see the writing as written. */
const dual = (s) => [s, s];
export const asPanel = (p) => ({
  at: p.at, time: p.time, cast: p.cast, props: p.props, alt: [altOf(p, 0), altOf(p, 1)], t: dual(p.t),
  ...(p.say ? { say: [p.say[0], p.say[1], p.say[1]] } : {}),
});
/** The ideas the author asked for, as the rules of model.js read them: "a/b" means either word, a trailing * any ending. */
export const needsOf = (ep) => ep.need.map((w) => w.split("/").map((x) => x.trim()).filter(Boolean));
export const ANSWER_MIN = 3;
/**
 * Which way the story goes for an answer the audience wrote: "hint" (too short: the story waits), "strong" (every idea is
 * there) or "weak" (a real sentence that leaves one out, so the listener half understands). Nobody is graded and nothing is kept.
 */
export function answerPath(ep, text) {
  if (plain(text).split(" ").filter(Boolean).length < ANSWER_MIN) return "hint";
  return needsOf(ep).every((any) => any.some((w) => holds(text, w))) ? "strong" : "weak";
}
export const panelsOf = (ep) => ({ open: ep.open.map(asPanel), strong: ep.strong.panels.map(asPanel), weak: ep.weak.panels.map(asPanel) });

// ── what the analysis engine says about the writing (local rules, nothing leaves the page) ──
const KEY = { narrate: "Narrate", inform: "Inform", explain: "Explain", argue: "Argue" };
/** All the words the author wrote for the story, in reading order. */
export const storyText = (ep) =>
  [...ep.open, ...ep.strong.panels, ...ep.weak.panels].flatMap((p) => [p.t, p.say?.[1]]).filter(Boolean).join(" ");
/**
 * Feedback on the author's own words. "On my own" is the independent version: it gets questions only, with no sentence frames
 * (analyze.js does that by stage). No score and no level: what is there, and what to try next.
 */
export function feedbackOf(ep, text = storyText(ep)) {
  const stage = ep.made === "alone" ? "independent" : "supported";
  const a = analyzeResponse(text, { keyUse: KEY[ep.klu], stage });
  return {
    stage,
    words: a.words,
    strengths: a.strengths.slice(0, 3).map((s) => s.text),
    moves: a.nextMoves.slice(0, 2).map((m) => ({ title: m.title, ask: m.ask, frame: m.frame || "" })),
    fixes: a.errors.filter((e) => e.confidence === "high").slice(0, 3).map((e) => ({ name: e.name, text: e.text })),
    ledger: a.ledger,
  };
}
