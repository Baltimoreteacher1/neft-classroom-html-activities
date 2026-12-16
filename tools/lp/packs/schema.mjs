// The rules for an instructional pack (tools/lp/data/packs/<id>.json). Pure: data in, messages out.
// docs/language-page/teacher-workspace/pack-authoring.md explains every field to a teacher-editor.
import crypto from "node:crypto";
import { MODEL_NAME_RE } from "../../../shared/content-schema/review-rules.js";
import { canonicalJson } from "../../../shared/content-schema/v2.mjs";
import { evaluate } from "../gates/static.mjs";
import { ALL_ICONS } from "../site/icons.mjs";

export const REVIEW_DIMENSIONS = [
  "language",
  "spanish",
  "subject",
  "accessibility",
  "alignment",
  "rights",
];
export const SUBJECTS = ["ela", "math", "science", "social-studies"];
export const DOMAINS = ["Listening", "Speaking", "Reading", "Writing"];
export const KLUS = ["Narrate", "Inform", "Explain", "Argue"];
export const SUPPORT_IDS = ["pictures", "frames", "independent"];
export const SESSION_KINDS = ["start", "talk", "read", "write", "transfer", "check"];
export const BLOCK_KINDS = [
  "passage",
  "table",
  "listen",
  "questions",
  "frames",
  "organizer",
  "checklist",
  "lines",
  "diagram",
];
export const DIAGRAM_TYPES = ["bars", "loop", "map"];
const CLUSTERS = { "grades-4-5": [4, 5], "grades-6-8": [6, 8] };
const LEVELS = ["Levels 1–2", "Level 3", "Levels 4+"];
export const ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isText = (v) => typeof v === "string" && v.trim().length > 0;
const isTexts = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(isText);

/**
 * The hash a review belongs to: everything in the file except the review and release records, the status they lead to, and the two
 * fields the loader adds. Any other edit changes it, so an approval never carries over to text nobody reviewed.
 */
export function packHash(pack) {
  const { status: _s, reviews: _r, release: _o, hash: _h, links: _l, ...content } = pack;
  return crypto.createHash("sha256").update(canonicalJson(content)).digest("hex");
}

const realDate = (s) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return false;
  const d = new Date(`${s}T12:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

/** One row per required review: {dimension, state: "reviewed" | "changed" | "invalid" | "pending", role, date, why}. */
export function reviewRows(pack) {
  const hash = packHash(pack);
  return REVIEW_DIMENSIONS.map((dimension) => {
    const r = pack.reviews?.[dimension];
    if (!r) return { dimension, state: "pending" };
    const bad = !isObj(r)
      ? "is not a record"
      : !isText(r.reviewer)
        ? "has no reviewer"
        : MODEL_NAME_RE.test(r.reviewer) || MODEL_NAME_RE.test(r.role || "")
          ? "names a model or tool; only a person can review"
          : !isText(r.role)
            ? "has no role"
            : !realDate(r.date)
              ? "needs a real date, YYYY-MM-DD"
              : !/^[0-9a-f]{64}$/.test(r.hash || "")
                ? "needs the pack hash it was made on"
                : "";
    if (bad) return { dimension, state: "invalid", why: bad };
    const state = r.hash === hash ? "reviewed" : "changed";
    return { dimension, state, role: r.role, date: r.date };
  });
}

/** True only when the file says approved AND every required review is a person's, made on exactly this text. */
export const isApproved = (pack) =>
  pack.status === "approved" && reviewRows(pack).every((r) => r.state === "reviewed");

/**
 * The site owner's decision to publish exactly this text before all six reviews are done. It is not a review and never
 * counts as one: the teacher page says which checks are still open. Any edit to the text ends it.
 */
export const isReleased = (pack) =>
  pack.status === "released" &&
  pack.release?.by === "site-owner" &&
  realDate(pack.release.date) &&
  pack.release.hash === packHash(pack);

/** What production may show. */
export const isPublished = (pack) => isApproved(pack) || isReleased(pack);

/** Every {en, es} pair has both languages in the same shape: two texts, or two lists of the same length. */
function parity(node, at, add) {
  if (Array.isArray(node)) return node.forEach((v, i) => parity(v, `${at}[${i}]`, add));
  if (!isObj(node)) return;
  if ("en" in node && (isText(node.en) || Array.isArray(node.en))) {
    const list = Array.isArray(node.en);
    if (list ? !isTexts(node.en) : !isText(node.en)) add(`${at}.en: empty text`);
    if (list ? !isTexts(node.es) : !isText(node.es)) add(`${at}.es: Spanish is missing`);
    else if (list && node.en.length !== node.es.length)
      add(`${at}: ${node.en.length} English items and ${node.es.length} Spanish items`);
  }
  for (const [k, v] of Object.entries(node))
    if (k !== "en" && k !== "es") parity(v, at ? `${at}.${k}` : k, add);
}

/** An exact arithmetic statement such as "3/4 = 9/12" or "1/4 > 1/6". Throws when it cannot be read. */
export function checkHolds(text) {
  const m = /^([^=<>]+)(=|<|>)([^=<>]+)$/.exec(text);
  if (!m) throw new Error("write one =, < or > between two expressions");
  const a = evaluate(m[1].trim());
  const b = evaluate(m[3].trim());
  // Both denominators are positive after reduction, so cross-multiplying keeps the order.
  const [l, r] = [a.n * b.d, b.n * a.d];
  return m[2] === "=" ? l === r : m[2] === "<" ? l < r : l > r;
}

function validateDiagram(b, at, add) {
  if (!DIAGRAM_TYPES.includes(b.type)) return add(`${at}: unknown diagram type "${b.type}"`);
  if (!isText(b.title?.en) || !isText(b.alt?.en)) add(`${at}: a diagram needs title and alt`);
  const d = b.data || {};
  if (b.type === "bars") {
    if (!d.bars?.length) add(`${at}: no bars`);
    for (const x of d.bars || [])
      if (!(x.parts >= 1 && x.parts <= 20 && x.filled >= 0 && x.filled <= x.parts))
        add(`${at}: bar "${x.label}" has impossible parts`);
  }
  if (b.type === "loop") {
    const ids = new Set((d.nodes || []).map((n) => n.id));
    if (ids.size < 2 || !d.arrows?.length) add(`${at}: needs nodes and arrows`);
    for (const a of d.arrows || [])
      if (!ids.has(a.from) || !ids.has(a.to)) add(`${at}: arrow ${a.from} to ${a.to} has no box`);
  }
  if (b.type === "map") {
    const inside = (sq) => {
      const m = /^([A-Z])([1-9])$/.exec(sq || "");
      return m && m[1].charCodeAt(0) - 64 <= d.cols && Number(m[2]) <= d.rows;
    };
    for (const p of d.places || [])
      if (!inside(p.at)) add(`${at}: place "${p.mark}" is not on the map (${p.at})`);
    for (const z of d.zones || [])
      if (!inside(z.from) || !inside(z.to)) add(`${at}: zone "${z.label}" is not on the map`);
    if (!isText(d.scale?.en)) add(`${at}: a map needs a scale`);
  }
}

function validateBlock(b, at, add) {
  if (!BLOCK_KINDS.includes(b?.kind)) return add(`${at}: unknown block kind "${b?.kind}"`);
  const need = (ok, what) => ok || add(`${at} (${b.kind}): ${what}`);
  if (b.kind === "passage") need(isText(b.title) && isTexts(b.paras), "needs title and paras");
  if (b.kind === "table") {
    need(isText(b.caption?.en) && isTexts(b.columns, 2), "needs a caption and columns");
    need(
      b.rows?.length && b.rows.every((r) => isTexts(r) && r.length === b.columns?.length),
      "every row needs one cell for each column",
    );
  }
  if (b.kind === "listen")
    need(
      isText(b.title) &&
        b.lines?.length &&
        b.lines.every((l) => isText(l.speaker) && isText(l.text)),
      "needs a title and lines with speaker and text",
    );
  if (b.kind === "questions")
    need(b.items?.length && b.items.every((q) => isText(q.en)), "needs items in both languages");
  if (b.kind === "frames")
    need(isTexts(b.items) && b.items.every((x) => x.includes("___")), "every frame needs a blank");
  if (b.kind === "organizer")
    need(
      isText(b.title?.en) && isTexts(b.columns?.en, 2) && isTexts(b.labels),
      "needs a title, columns and labels",
    );
  if (b.kind === "checklist") need(isTexts(b.items?.en), "needs items in both languages");
  if (b.kind === "lines")
    need(isText(b.prompt?.en) && b.lines >= 1 && b.lines <= 20, "needs a prompt and 1 to 20 lines");
  if (b.kind === "diagram") validateDiagram(b, at, add);
}

function validateTeacher(p, sessionIds, add) {
  const x = p.teacher;
  if (!isObj(x)) return add("teacher: missing");
  for (const id of sessionIds)
    if (!isTexts(x.facilitation?.[id])) add(`teacher.facilitation.${id}: missing`);
  for (const id of Object.keys(x.facilitation || {}))
    if (!sessionIds.has(id)) add(`teacher.facilitation.${id}: there is no such session`);
  const levels = (x.sampleResponses || []).map((r) => r.level);
  if (LEVELS.join() !== levels.join())
    add(`teacher.sampleResponses: needs ${LEVELS.join(", ")}, in that order`);
  if (!x.answerKey?.length) add("teacher.answerKey: missing");
  for (const a of x.answerKey || [])
    if (!sessionIds.has(a.session) || !isText(a.q) || !isText(a.a))
      add("teacher.answerKey: each row needs a real session, q and a");
  if (
    !x.misconceptions?.length ||
    !x.misconceptions.every((m) => isText(m.see) && isText(m.tryThis))
  )
    add("teacher.misconceptions: each row needs see and tryThis");
  if (
    !x.evidenceGuide?.length ||
    !x.evidenceGuide.every((e) => isText(e.cue) && isText(e.mayShow) && isText(e.next))
  )
    add("teacher.evidenceGuide: each row needs cue, mayShow and next");
  if (!isText(x.tellAgain?.en)) add("teacher.tellAgain: missing");
  if (!Array.isArray(x.checks)) add("teacher.checks: must be a list, empty when there is no math");
  if (p.subject === "math" && !x.checks?.length) add("teacher.checks: a math pack needs checks");
  for (const c of x.checks || []) {
    try {
      if (!checkHolds(c)) add(`teacher.checks: "${c}" is false`);
    } catch (e) {
      add(`teacher.checks: "${c}" cannot be read (${e.message})`);
    }
  }
}

/** Wording the site never publishes, in any field. */
const BANNED = [
  [/eduwonderlab/i, "names another site"],
  [/\bWIDA\b/, "mentions WIDA; use plain words for levels"],
  [/—/, "uses an em dash"],
  [/<\/?[a-z][^>]*>/i, "contains HTML"],
];

/** Every problem in one pack. `refs`: Map of existing activity ids; `progressions`: the list from _progressions.json. */
export function validatePack(p, { refs, progressions = [], file = "" } = {}) {
  const errs = [];
  const add = (m) => errs.push(`${p?.id || file}: ${m}`);
  if (!isObj(p)) return [`${file}: not an object`];
  if (!ID_RE.test(p.id || "") || p.id.length > 60) add("id: lowercase words joined by hyphens");
  if (file && file !== `${p.id}.json`) add(`the file name must be ${p.id}.json`);
  if (!Number.isInteger(p.revision) || p.revision < 1) add("revision: a whole number from 1");
  if (!["candidate", "released", "approved"].includes(p.status))
    add("status: candidate, released or approved");
  if (p.status === "released" && !isReleased(p))
    add("release: needs by, date and the hash of exactly this text");
  const prog = progressions.find((x) => x.id === p.progression?.id);
  if (!prog) add(`progression: "${p.progression?.id}" is not in _progressions.json`);
  if (![1, 2, 3, 4].includes(p.progression?.week)) add("progression.week: 1 to 4");
  const band = CLUSTERS[p.cluster];
  if (!band) add(`cluster: ${Object.keys(CLUSTERS).join(" or ")}`);
  else if (!(p.grades?.min >= band[0] && p.grades.max <= band[1] && p.grades.min <= p.grades.max))
    add("grades: must sit inside the cluster");
  if (!SUBJECTS.includes(p.subject)) add(`subject: ${SUBJECTS.join(", ")}`);
  if (!KLUS.includes(p.klu)) add(`klu: ${KLUS.join(", ")}`);
  if (!p.domains?.length || !p.domains.every((d) => DOMAINS.includes(d)))
    add(`domains: ${DOMAINS.join(", ")}`);
  for (const k of ["title", "topic", "contentObjective", "languageObjective"])
    if (!isText(p[k]?.en)) add(`${k}: missing`);
  for (const k of ["prerequisites", "materials"]) if (!isTexts(p[k]?.en)) add(`${k}: missing`);
  for (const a of p.alignment || []) {
    if (![a.framework, a.code, a.claim].every(isText)) add("alignment: framework, code and claim");
    if (!["unverified", "verified"].includes(a.status)) add("alignment: unverified or verified");
    if (!/^https:\/\//.test(a.source || ""))
      add(`alignment ${a.code}: source must be an https link`);
    if (
      a.status === "verified" &&
      reviewRows(p).find((r) => r.dimension === "alignment").state !== "reviewed"
    )
      add(`alignment ${a.code}: "verified" needs a person's alignment review of this text`);
  }
  if (!Array.isArray(p.alignment)) add("alignment: must be a list, empty when you are not certain");

  const sessions = p.sessions || [];
  const ids = new Set(sessions.map((s) => s.id));
  if (sessions.length < 3 || sessions.length > 4 || ids.size !== sessions.length)
    add("sessions: 3 or 4, each with its own id");
  const kinds = sessions.map((s) => s.kind);
  if (kinds[0] !== "start" || sessions[0].minutes < 10 || sessions[0].minutes > 15)
    add("sessions: the first is a start of 10 to 15 minutes");
  if (!kinds.includes("talk")) add("sessions: one must be talk");
  if (!kinds.includes("write") && !kinds.includes("transfer"))
    add("sessions: one write or transfer");
  if (!kinds.includes("check")) add("sessions: one quick check");
  if (p.minutes !== sessions.reduce((n, s) => n + s.minutes, 0))
    add("minutes: must equal the sum of the session minutes");
  for (const s of sessions) {
    const at = `sessions.${s.id}`;
    if (!ID_RE.test(s.id || "")) add(`${at}: bad id`);
    if (!SESSION_KINDS.includes(s.kind)) add(`${at}: kind ${SESSION_KINDS.join(", ")}`);
    if (!Number.isInteger(s.day) || s.day < 1 || s.day > 5) add(`${at}: day 1 to 5`);
    if (!isText(s.title?.en) || !isText(s.purpose?.en)) add(`${at}: title and purpose`);
    if (!isTexts(s.student?.directions?.en)) add(`${at}: student directions`);
    if (!s.student?.blocks?.length) add(`${at}: at least one student block`);
    (s.student?.blocks || []).forEach((b, i) => validateBlock(b, `${at}.blocks[${i}]`, add));
    if (!Array.isArray(s.refs)) add(`${at}: refs must be a list`);
    for (const r of s.refs || [])
      if (refs && !refs.has(r)) add(`${at}: no activity has the id "${r}"`);
  }
  if (!isText(p.supports?.demand?.en)) add("supports.demand: say once what every student does");
  for (const k of SUPPORT_IDS) if (!isTexts(p.supports?.[k]?.en)) add(`supports.${k}: missing`);
  if (!(p.vocabulary?.length >= 3)) add("vocabulary: at least 3 words");
  for (const v of p.vocabulary || []) {
    if (![v.term, v.definition, v.es, v.definitionEs].every(isText))
      add(`vocabulary "${v.term}": needs definition, es and definitionEs`);
    if (v.icon && !ALL_ICONS[v.icon]) add(`vocabulary "${v.term}": no picture named "${v.icon}"`);
  }
  if (!isText(p.family?.directions?.en) || !isTexts(p.family?.steps?.en)) add("family: missing");
  if (!isText(p.preview?.sample?.en) || !isText(p.preview?.evidence?.en)) add("preview: missing");
  if (!isText(p.rights?.statement) || !Array.isArray(p.rights?.assets)) add("rights: missing");
  validateTeacher(p, ids, add);
  parity({ ...p, reviews: undefined, release: undefined }, "", add);
  const text = JSON.stringify({
    ...p,
    reviews: undefined,
    release: undefined,
    alignment: undefined,
  });
  for (const [re, why] of BANNED) if (re.test(text)) add(`text ${why}`);
  for (const k of Object.keys(p.reviews || {}))
    if (!REVIEW_DIMENSIONS.includes(k)) add(`reviews.${k}: not a review this site asks for`);
  for (const r of reviewRows(p)) if (r.state === "invalid") add(`reviews.${r.dimension} ${r.why}`);
  return errs;
}

/** Problems across the whole set: repeated ids, and four-week plans that do not cover what they promise. */
export function validatePackSet(packs, progressions) {
  const errs = [];
  const seen = new Set();
  for (const p of packs) {
    if (seen.has(p.id)) errs.push(`${p.id}: two packs use this id`);
    seen.add(p.id);
  }
  for (const g of progressions) {
    const own = packs.filter((p) => p.progression?.id === g.id);
    const same = (a, b) => [...a].sort().join() === [...b].sort().join();
    if (
      !same(
        own.map((p) => p.progression.week),
        [1, 2, 3, 4],
      )
    )
      errs.push(`progression ${g.id}: needs one pack for each of weeks 1 to 4`);
    if (
      !same(
        own.map((p) => p.subject),
        SUBJECTS,
      )
    )
      errs.push(`progression ${g.id}: needs each subject once`);
    if (!DOMAINS.every((d) => own.some((p) => p.domains.includes(d))))
      errs.push(`progression ${g.id}: must include listening, speaking, reading and writing`);
  }
  return errs;
}
