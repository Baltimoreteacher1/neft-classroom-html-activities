// The Live item: the one shape a live room asks about (docs/language-page/live-class.md). Pure: no DOM, no storage, so
// the pages, the Quick Builder, the room Worker (workers/live-room/room.js) and Node tests all import this file.
//
//   { id, kind, prompt, passage?, picture?, script?, options?, sentences?, answer?, why?, notes?, domain, level, band, skill, href }
//
//   kind      "choice"    options [{id, text, visual?}], answer "b"
//             "multi"     options,                       answer ["b", "d"]
//             "evidence"  sentences [{id, text}],        answer ["s3"] (any one key is right unless `pickAll`)
//             "text"      a short written answer, never judged
//             "speak"     a spoken answer of up to 20 seconds, never judged
//   passage   paragraphs the students may read while they answer
//   picture   { src: "pictures/<name>.svg", alt }, one of the lab's own pictures
//   script    read aloud from the teacher's screen. Students see it only after the reveal
//   why       one or two sentences shown after the reveal
//   notes     { optionId: text } what to look at again for one wrong choice, shown only to a student who chose it
//   frames    sentence starters for text and speak items
//   href      the practice page for the same skill, used in "What your class can learn next"
//
// `answer`, `why`, `notes` and `script` never reach a student before the reveal: workers/live-room/room.js strips them.

export const LIVE_KINDS = Object.freeze(["choice", "multi", "evidence", "text", "speak"]);
export const JUDGED = Object.freeze(["choice", "multi", "evidence"]);
export const LIVE_LIMITS = Object.freeze({ items: 20, options: 8, sentences: 24, paragraphs: 30, text: 600, script: 4000, answerText: 280 });

const isText = (v) => typeof v === "string" && v.trim().length > 0;
const clip = (v, max = LIVE_LIMITS.text) => {
  let out = "";
  for (const ch of String(v ?? "")) out += ch < " " || ch === "\u007f" ? " " : ch;
  return out.replace(/\s+/g, " ").trim().slice(0, max);
};
const ID = /^[\w.:-]{1,80}$/;
const choices = (list, max) =>
  (Array.isArray(list) ? list : [])
    .slice(0, max)
    .filter((o) => o && ID.test(String(o.id)) && isText(o.text))
    .map((o) => ({ id: String(o.id), text: clip(o.text), ...(isText(o.visual) ? { visual: clip(o.visual, 16) } : {}) }));

/** A safe copy of one Live item with only the known fields, or null when it cannot be asked. */
export function cleanLiveItem(raw) {
  if (!raw || typeof raw !== "object" || !LIVE_KINDS.includes(raw.kind) || !ID.test(String(raw.id)) || !isText(raw.prompt)) return null;
  const item = { id: String(raw.id), kind: raw.kind, prompt: clip(raw.prompt) };
  const passage = (Array.isArray(raw.passage) ? raw.passage : isText(raw.passage) ? [raw.passage] : []).slice(0, LIVE_LIMITS.paragraphs).map((p) => clip(p, 1200)).filter(Boolean);
  if (passage.length) item.passage = passage;
  if (/^pictures\/[\w/-]+\.svg$/.test(String(raw.picture?.src)) && isText(raw.picture.alt)) item.picture = { src: raw.picture.src, alt: clip(raw.picture.alt) };
  if (isText(raw.script)) item.script = clip(raw.script, LIVE_LIMITS.script);
  if (raw.kind === "choice" || raw.kind === "multi") {
    item.options = choices(raw.options, LIVE_LIMITS.options);
    if (item.options.length < 2) return null;
  }
  if (raw.kind === "evidence") {
    item.sentences = choices(raw.sentences, LIVE_LIMITS.sentences).map(({ id, text }) => ({ id, text }));
    if (item.sentences.length < 2) return null;
  }
  const ids = new Set((item.options || item.sentences || []).map((o) => o.id));
  if (item.options || item.sentences) {
    if (ids.size !== (item.options || item.sentences).length) return null;
    const key = [...new Set([].concat(raw.answer ?? []).map(String))];
    if (!key.length || !key.every((id) => ids.has(id)) || (raw.kind === "choice" && key.length !== 1)) return null;
    item.answer = raw.kind === "choice" ? key[0] : key;
    if (raw.kind === "evidence" && raw.pickAll && key.length > 1) item.pickAll = true;
    const notes = Object.fromEntries(Object.entries(raw.notes || {}).filter(([id, text]) => ids.has(id) && isText(text)).map(([id, text]) => [id, clip(text)]));
    if (Object.keys(notes).length) item.notes = notes;
  }
  if (isText(raw.why)) item.why = clip(raw.why);
  const frames = (Array.isArray(raw.frames) ? raw.frames : []).filter(isText).slice(0, 3).map((f) => clip(f, 160));
  if (frames.length) item.frames = frames;
  for (const key of ["domain", "level", "band", "skill"]) item[key] = clip(raw[key], 160);
  // Same-site practice pages only: this link is printed on the teacher's summary.
  item.href = /^\/access-practice-lab\/[\w./?=&%,+-]*$/.test(String(raw.href || "")) ? String(raw.href) : "";
  return item;
}

export const cleanLiveItems = (list) => (Array.isArray(list) ? list : []).slice(0, LIVE_LIMITS.items).map(cleanLiveItem).filter(Boolean);

/** How many choices a student makes: 1, or the number the item asks for. */
export const pickCount = (item) => (item.kind === "multi" || item.pickAll ? item.answer.length : 1);

/**
 * One lab activity (content/<band>/<Domain>.json) as a Live item, or null for a type the room cannot ask (sort, order,
 * cloze, worksheet) and for an item that needs a drawn scene, a chart or a table: a room shows words and one picture.
 * `meta` is { domain, level, band }.
 */
export function itemFromActivity(activity, meta = {}) {
  const a = activity || {};
  if (NEEDS_MORE.some((key) => a[key])) return null;
  const base = {
    id: a.id,
    prompt: a.prompt || a.directions,
    passage: a.passage,
    picture: a.picture,
    script: a.script,
    why: a.correct,
    notes: a.distractorFeedback,
    frames: a.frames,
    ...meta,
    skill: a.skill,
    href: meta.href ?? (meta.domain && meta.level ? `/access-practice-lab/${meta.domain}/${meta.level}/${a.id}` : ""),
  };
  if (a.type === "multipleChoice") return cleanLiveItem({ ...base, kind: "choice", options: a.options, answer: a.answer });
  if (a.type === "multiSelect") return cleanLiveItem({ ...base, kind: "multi", options: a.options, answer: a.answers });
  if (a.type === "hotText") return cleanLiveItem({ ...base, kind: "evidence", sentences: a.sentences, answer: a.answers, pickAll: true });
  if (a.type === "constructed") return cleanLiveItem({ ...base, notes: undefined, kind: meta.domain === "Speaking" ? "speak" : "text", why: "" });
  return null;
}

const NEEDS_MORE = ["scene", "chart", "table", "tracker", "image"];
const en = (v) => (v && typeof v === "object" ? v.en : v) || "";

/** The studio games whose content fits a live room. Each entry turns one grade band of a game's JSON into Live items. */
export const LIVE_GAMES = Object.freeze({
  "evidence-hunt": {
    title: ["Evidence Hunt", "Caza de evidencia"],
    items: (data, band) =>
      (data?.bands?.[band]?.passages || []).map((p) =>
        cleanLiveItem({
          id: `evidence-hunt.${p.id}`,
          kind: "evidence",
          prompt: `Find the sentence that best proves this claim: ${en(p.claim)}`,
          sentences: p.sentences.map((s, i) => ({ id: `s${i + 1}`, text: en(s) })),
          answer: p.sentences.flatMap((s, i) => (s.kind === "proof" ? [`s${i + 1}`] : [])),
          why: en(p.explain),
          notes: Object.fromEntries(p.sentences.map((s, i) => [`s${i + 1}`, en(s.why)])),
          domain: "Reading",
          level: "",
          band,
          skill: "Finding text evidence for a claim",
          href: `/access-practice-lab/games/evidence-hunt?grades=${band}`,
        }),
      ),
  },
  "connector-climb": {
    title: ["Connector Climb", "Escalada de conectores"],
    items: (data, band) =>
      (data?.bands?.[band]?.rounds || [])
        .filter((r) => r.pos === "mid")
        .map((r) =>
          cleanLiveItem({
            id: `connector-climb.${r.id}`,
            kind: "choice",
            prompt: `Which word joins the two ideas? ${r.a} ___ ${r.b}.`,
            options: r.options.map((o, i) => ({ id: `o${i + 1}`, text: typeof o === "string" ? o : o.text || o.id || o.conn })),
            answer: `o${r.options.findIndex((o) => (typeof o === "string" ? o : o.id || o.conn || o.text) === r.conn) + 1}`,
            domain: "Writing",
            level: "",
            band,
            skill: "Joining ideas with connectors",
            href: `/access-practice-lab/games/connector-climb?grades=${band}`,
          }),
        ),
  },
});
