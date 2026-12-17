// Bridge City: the pure rules of the Path. No DOM, no storage, no network, so the gate and the tests run the same code
// the page runs. Content contract: CITY-CONTENT.md. Text that has two languages is a pair: ["English", "Español"].

export const PATH_BANDS = Object.freeze(["k-1", "2-3", "4-5", "6-8"]);
export const SEASONS = 3;
export const PER_SEASON = 20;
export const PER_WEEK = 5;
export const EPISODES = SEASONS * PER_SEASON;

/** Path band → the content bands its activities, progress and grade picker use (src/bands.js). */
export const BAND_MAP = Object.freeze({
  "k-1": { content: ["K", "1"], label: ["Grades K–1", "Grados K–1"], flag: "season_path_k1" },
  "2-3": { content: ["2-3"], label: ["Grades 2–3", "Grados 2–3"], flag: "season_path_g23" },
  "4-5": { content: ["3-5"], label: ["Grades 4–5", "Grados 4–5"], flag: "season_path_g45" },
  "6-8": { content: ["6-8"], label: ["Grades 6–8", "Grados 6–8"], flag: "season_path_g68" },
});
export const pathBandOf = (contentBand) => PATH_BANDS.find((b) => BAND_MAP[b].content.includes(contentBand)) || "6-8";

export const DISTRICTS = Object.freeze({
  Listening: { id: "signal", name: ["Signal Station", "Estación de Señales"], world: "signal-station", cls: "d-listening", icon: "listening" },
  Reading: { id: "evidence", name: ["Evidence City", "Ciudad Evidencia"], world: "evidence-city", cls: "d-reading", icon: "reading" },
  Speaking: { id: "conversation", name: ["Conversation Quest", "Misión Conversación"], world: "conversation-quest", cls: "d-speaking", icon: "speaking" },
  Writing: { id: "storyworks", name: ["StoryWorks", "Taller de Historias"], world: "storyworks", cls: "d-writing", icon: "writing" },
});
export const KLUS = Object.freeze(["narrate", "inform", "explain", "argue"]);
export const TASK_TYPES = Object.freeze(["choose", "order", "sort", "evidence", "fix"]);
export const LINE_MODES = Object.freeze(["write", "speak", "choose", "build"]);

// ── episode ids ──────────────────────────────────────────────────────────────
/** 1–60 → "s1-01" … "s3-20". */
export const epId = (n) => `s${Math.ceil(n / PER_SEASON)}-${String(((n - 1) % PER_SEASON) + 1).padStart(2, "0")}`;
/** "s2-07" → 27, or 0 when it is not an episode id. */
export function epNumber(id) {
  const m = /^s([1-3])-(\d\d)$/.exec(String(id || ""));
  const nn = m ? Number(m[2]) : 0;
  return m && nn >= 1 && nn <= PER_SEASON ? (Number(m[1]) - 1) * PER_SEASON + nn : 0;
}
export const seasonOf = (n) => Math.ceil(n / PER_SEASON);
export const weekOf = (n) => Math.ceil(n / PER_WEEK);

// ── the school-day calendar ──────────────────────────────────────────────────
const dayMs = 864e5;
const parseDay = (iso) => Date.parse(`${iso}T12:00:00Z`);
export const isSchoolDay = (iso, off = []) => {
  const d = new Date(parseDay(iso)).getUTCDay();
  return d !== 0 && d !== 6 && !off.some(([from, to]) => iso >= from && iso <= (to || from));
};
/** School days from `start` to `today`, both counted. */
export function schoolDays(start, today, off = []) {
  let n = 0;
  const last = parseDay(today);
  for (let t = parseDay(start); t <= last; t += dayMs) if (isSchoolDay(new Date(t).toISOString().slice(0, 10), off)) n++;
  return n;
}
/**
 * How many episodes are open. One opens each school day from the learner's own first day; a missed one waits, so an
 * absence leaves two open and never closes anything. Episode 1 is open on any first day, weekends included.
 */
export const openCount = (start, today, off = []) => (start ? Math.min(EPISODES, Math.max(1, schoolDays(start, today, off))) : 1);

/** Where the learner stands: { done, next, open, state: "ready" | "tomorrow" | "complete" }. */
export function standing(progress, today, off = []) {
  const done = Object.keys(progress?.done || {}).map(epNumber).filter(Boolean);
  const set = new Set(done);
  let next = 1;
  while (set.has(next)) next++;
  const open = openCount(progress?.start, today, off);
  return { done: set.size, next, open, waiting: Math.max(0, open - next + 1), state: next > EPISODES ? "complete" : next <= open ? "ready" : "tomorrow" };
}

// ── judging ──────────────────────────────────────────────────────────────────
export const plain = (s) =>
  String(s ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const words = (s) => plain(s).split(" ").filter(Boolean);

/** Does `text` hold `want`? Whole words; a trailing * matches any ending ("carr*" finds carry and carried). */
export function holds(text, want) {
  const star = String(want).endsWith("*");
  const w = plain(star ? String(want).slice(0, -1) : want);
  if (!w) return false;
  return ` ${plain(text)}${star ? "" : " "}`.includes(star ? ` ${w}` : ` ${w} `);
}

/** One closed task. Returns { ok, hint } with the hint written for the choice that was made. */
export function judgeTask(task, answer) {
  const miss = (hint) => ({ ok: false, hint: hint || task.hint });
  switch (task?.type) {
    case "choose": {
      const picked = task.options.find((o) => o.id === answer);
      return picked?.ok ? { ok: true } : miss(picked?.hint);
    }
    case "order":
      return Array.isArray(answer) && answer.length === task.items.length && answer.every((id, i) => id === task.items[i].id) ? { ok: true } : miss();
    case "sort":
      return answer && task.items.every((it) => answer[it.id] === it.bin) ? { ok: true } : miss();
    case "evidence":
      return Number.isInteger(answer) && task.ok.includes(answer) ? { ok: true } : miss();
    case "fix":
      return answer?.at === task.at && answer?.to === task.to ? { ok: true } : miss();
    default:
      return miss();
  }
}

/**
 * The learner's own line decides which way the story goes.
 * Returns { path: "strong" | "weak" | "hint", met: [need ids], missing: [need ids] }. "hint" never moves the story.
 */
export function judgeLine(line, answer) {
  if (line.mode === "choose") {
    const o = line.options.find((x) => x.id === answer);
    return { path: o?.q === "strong" ? "strong" : o?.q === "weak" ? "weak" : "hint", met: [], missing: [], hint: o?.hint || line.hint };
  }
  if (line.mode === "build") {
    const said = plain(Array.isArray(answer) ? answer.join(" ") : answer);
    const hit = (list) => (list || []).some((s) => plain(s) === said);
    return { path: hit(line.strong) ? "strong" : hit(line.weak) ? "weak" : "hint", met: [], missing: [], hint: line.hint };
  }
  if (line.mode === "speak") {
    // No speech recognition: the learner's own check of what they said is the evidence, and it is stored as that.
    const met = line.need.filter((n) => answer?.checks?.includes(n.id)).map((n) => n.id);
    const missing = line.need.filter((n) => !met.includes(n.id)).map((n) => n.id);
    return { path: !answer?.said ? "hint" : missing.length ? (met.length ? "weak" : "hint") : "strong", met, missing, hint: line.hint };
  }
  const text = String(answer ?? "");
  const met = line.need.filter((n) => n.any.some((w) => holds(text, w))).map((n) => n.id);
  const missing = line.need.filter((n) => !met.includes(n.id)).map((n) => n.id);
  const count = words(text).length;
  const path = count >= line.min && !missing.length ? "strong" : count >= Math.min(3, line.min) && met.length ? "weak" : "hint";
  return { path, met, missing, short: count < line.min, hint: line.hint };
}

/** Two answers a class can vote on: what a strong and a weak line sound like. */
export function voteOptions(ep) {
  const l = ep.line;
  const pick = (q) =>
    l.mode === "choose" ? l.options.find((o) => o.q === q)?.t[0] : l.mode === "build" ? l[q][0] : l.samples[q];
  const pair = [{ q: "strong", text: pick("strong") }, { q: "weak", text: pick("weak") }];
  return epNumber(ep.id) % 2 ? pair.reverse() : pair; // the stronger one is not always in the same place
}

/** A fixed, repeatable shuffle (same page, same order) that never returns the original order. */
export function mix(list, seed) {
  const out = [...list];
  let h = [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  for (let i = out.length - 1; i > 0; i--) {
    h = (h * 1103515245 + 12345) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.length > 1 && out.every((x, i) => x === list[i]) ? [...out.slice(1), out[0]] : out;
}

/** Every panel of an episode in story order, tagged with the part it belongs to. */
export const allPanels = (ep) => [
  ...ep.open.map((p) => ({ part: "open", ...p })),
  ...ep.strong.map((p) => ({ part: "strong", ...p })),
  ...ep.weak.map((p) => ({ part: "weak", ...p })),
  ...ep.end.map((p) => ({ part: "end", ...p })),
];

/** Everything that is spoken, in a fixed order: [{ key, who, text: [en, es], only? }]. `only: "en"` is not read in Spanish. The audio files follow this order. */
export function spoken(ep) {
  const out = [];
  for (const part of ["open", "strong", "weak", "end"])
    ep[part].forEach((p, i) => {
      out.push({ key: `${part}${i}`, who: "", text: p.t });
      if (p.say) out.push({ key: `${part}${i}s`, who: p.say[0], text: [p.say[1], p.say[2]] });
    });
  if (ep.task.clip) out.push({ key: "clip", who: ep.task.clip[0], text: [ep.task.clip[1], ep.task.clip[2]] });
  out.push({ key: "task", who: "", text: ep.task.ask });
  out.push({ key: "line", who: "", text: ep.line.ask });
  const young = ep.band === "k-1" || ep.band === "2-3";
  if (young) {
    for (const o of [...(ep.task.options || []), ...(ep.task.items || [])]) if (o.t) out.push({ key: `t-${o.id}`, who: "", text: o.t });
    for (const o of ep.line.options || []) out.push({ key: `l-${o.id}`, who: "", text: o.t });
    for (const b of ep.task.bins || []) out.push({ key: `b-${b.id}`, who: "", text: b.t });
    // A child who does not read yet hears every hint, and every word tile (tiles are English only).
    out.push({ key: "h-task", who: "tilo", text: ep.task.hint }, { key: "h-line", who: "tilo", text: ep.line.hint });
    for (const o of ep.task.options || []) if (o.hint) out.push({ key: `h-t-${o.id}`, who: "tilo", text: o.hint });
    for (const o of ep.line.options || []) if (o.hint) out.push({ key: `h-l-${o.id}`, who: "tilo", text: o.hint });
    (ep.line.tiles || []).forEach((w, i) => out.push({ key: `w-${i}`, who: "", text: [w, w], only: "en" }));
  }
  return out;
}
