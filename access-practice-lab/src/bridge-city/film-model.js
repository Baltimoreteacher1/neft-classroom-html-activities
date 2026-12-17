// Class film (moment 6): the pure rules. No DOM, no canvas, no storage, so the unit tests run the code the page runs.
// A film is a timeline of scenes. Each scene has art steps and caption cues; the canvas renderer in film.js and the slideshow
// fallback both read the same timeline, so the two never differ. Everything on screen comes from the season's own episodes
// and the sentences the teacher chose to show; nothing is invented.
export const FILM_MS = 90000;
export const FADE_MS = 600;
export const MAX_LINES = 4;
const DOMAINS = ["Listening", "Reading", "Speaking", "Writing"];
const TITLE_MS = 6000;
const CLOSE_MS = 8000;
const BRIDGE_STEP_MS = 7000;
const DISTRICT_MIN_MS = 9000;
const LINE_MAX_MS = 9500;
const MIN_CUE_MS = 1800;

/** Splits text into sentences, keeping the closing mark. "A. B?" gives ["A.", "B?"]. */
export const sentences = (text) =>
  String(text)
    .trim()
    .match(/[^.!?¡¿]+[.!?]*/g)
    ?.map((s) => s.trim())
    .filter(Boolean) || [];

/**
 * Cues for one scene: `pairs` is [{ en, es }] in the order they are read. Each pair is shown for a share of the scene
 * that follows its length, but never under MIN_CUE_MS (unless the scene itself is shorter). Cues tile [start, end) exactly.
 */
export function cuesFor(pairs, start, end) {
  const list = pairs.filter((p) => p && (p.en || p.es));
  if (!list.length) return [];
  const span = end - start;
  const weight = list.map((p) => Math.max(12, (p.en || "").length + (p.es || "").length * 0.5));
  const floor = Math.min(MIN_CUE_MS, span / list.length);
  const free = span - floor * list.length;
  const total = weight.reduce((a, b) => a + b, 0);
  let at = start;
  return list.map((p, i) => {
    const to = i === list.length - 1 ? end : Math.round(at + floor + (free * weight[i]) / total);
    const cue = { start: at, end: to, en: p.en || "", es: p.es || "" };
    at = to;
    return cue;
  });
}

const pair = (p) => ({ en: p[0], es: p[1] });
/** Spread `ms` over `n` parts, whole milliseconds, remainder to the last. */
const share = (ms, n) =>
  Array.from({ length: n }, (_, i) =>
    i === n - 1 ? ms - Math.floor(ms / n) * (n - 1) : Math.floor(ms / n),
  );

/**
 * Builds the 90-second timeline.
 * @param {object} c
 * @param {string} c.band        path band, for the art
 * @param {number} c.season      1..3
 * @param {string[]} c.seasonName  [English, Español]
 * @param {string[]} c.stageName   [English, Español] the bridge at the end of the season
 * @param {{domain:string, name:string[], title:string[], sum:string[], panel:object}[]} c.districts  one per domain, any order
 * @param {{text:string}[]} c.lines  the sentences to show (at most MAX_LINES are used)
 * @param {boolean} c.example     true when the sentences are the episodes' own samples, not a class's
 * @param {number} c.stones       stones the class counted (0 when none)
 * @param {object} c.copy         pairs: { title, bridge:[start, stones, end], lineLead, exampleLead, close, closeStones }
 */
export function buildTimeline(c) {
  const lines = (c.lines || []).slice(0, MAX_LINES);
  const districts = DOMAINS.map((d) => c.districts.find((x) => x.domain === d)).filter(Boolean);
  const bridgeMs = BRIDGE_STEP_MS * 3;
  const lineMs = lines.length
    ? Math.min(
        LINE_MAX_MS,
        Math.floor(
          (FILM_MS - TITLE_MS - CLOSE_MS - bridgeMs - districts.length * DISTRICT_MIN_MS) /
            lines.length,
        ),
      )
    : 0;
  const districtTotal = FILM_MS - TITLE_MS - CLOSE_MS - bridgeMs - lineMs * lines.length;
  const districtMs = share(districtTotal, districts.length || 1);
  const s0 = c.season - 1;
  const specs = [];
  const add = (kind, ms, art, pairs, extra = {}) => specs.push({ kind, ms, art, pairs, ...extra });

  add(
    "title",
    TITLE_MS,
    [{ place: "bridge", time: "morning", stage: s0, extra: 0 }],
    [pair(c.copy.title), pair(c.seasonName)],
  );
  add(
    "bridge",
    BRIDGE_STEP_MS,
    [{ place: "bridge", time: "morning", stage: s0, extra: 0 }],
    [pair(c.copy.bridge[0])],
  );
  add(
    "bridge",
    BRIDGE_STEP_MS,
    [0, 2, 4, 6, 8, 10].map((extra) => ({ place: "bridge", time: "day", stage: s0, extra })),
    [pair(c.copy.bridge[1])],
  );
  add(
    "bridge",
    BRIDGE_STEP_MS,
    [{ place: "bridge", time: "evening", stage: c.season, extra: 0 }],
    [{ en: c.stageName[0], es: c.stageName[1] }],
  );
  districts.forEach((d, i) =>
    add(
      "district",
      districtMs[i],
      [{ panel: d.panel, band: c.band, stage: s0 }],
      [
        { en: `${d.name[0]}: ${d.title[0]}`, es: `${d.name[1]}: ${d.title[1]}` },
        { en: d.sum[0], es: d.sum[1] },
      ],
      { domain: d.domain },
    ),
  );
  lines.forEach((l, i) => {
    const lead = i === 0 ? (c.example ? c.copy.exampleLead : c.copy.lineLead) : null;
    add(
      "line",
      lineMs,
      [
        {
          place: "bridge",
          time: "day",
          stage: Math.min(3, s0 + 1),
          extra: Math.min(12, (i + 1) * 3),
        },
      ],
      [...(lead ? [pair(lead)] : []), { en: l.text, es: (c.example ? c.copy.exampleTag : c.copy.lineTag)[1], quote: true }],
    );
  });
  add(
    "close",
    CLOSE_MS,
    [{ place: "bridge", time: "evening", stage: c.season, extra: 0 }],
    [
      c.stones > 0
        ? {
            en: c.copy.closeStones[0].replace("{n}", c.stones),
            es: c.copy.closeStones[1].replace("{n}", c.stones),
          }
        : pair(c.copy.close),
    ],
  );

  let at = 0;
  const scenes = specs.map((s, index) => {
    const start = at;
    at += s.ms;
    return {
      index,
      kind: s.kind,
      domain: s.domain,
      start,
      end: at,
      art: s.art,
      cues: cuesFor(s.pairs, start, at).map((q, i) => ({
        ...q,
        quote: Boolean(s.pairs[i]?.quote),
      })),
    };
  });
  return { total: at, scenes };
}

/** What to draw at `t` ms: the scene, which art step, how far through it, and the fade-in alpha of the scene's first moments. */
export function frameAt(tl, t) {
  const time = Math.max(0, Math.min(tl.total - 1, t));
  const scene = tl.scenes.find((s) => time >= s.start && time < s.end) || tl.scenes.at(-1);
  const progress = (time - scene.start) / (scene.end - scene.start);
  const step = Math.min(scene.art.length - 1, Math.floor(progress * scene.art.length));
  const cue = scene.cues.find((q) => time >= q.start && time < q.end) || null;
  const into = time - scene.start;
  const prev = scene.index > 0 ? tl.scenes[scene.index - 1] : null;
  return { scene, step, progress, cue, fade: prev && into < FADE_MS ? into / FADE_MS : 1, prev };
}

/** The sentences a film may show, from what is known. `shown` are lines the teacher chose to show; `examples` are the episodes' own samples. */
export function chooseLines({ shown = [], examples = [], picked = null }) {
  const real = shown.filter((l) => l && String(l).trim());
  const pool = real.length ? real : examples;
  const list = picked ? pool.filter((_, i) => picked.includes(i)) : pool;
  return {
    example: !real.length,
    lines: list.slice(0, MAX_LINES).map((text) => ({ text: String(text).trim() })),
  };
}

/** Wraps `text` to lines no wider than `max` using `measure(str)`. Words longer than `max` stay whole on their own line. */
export function wrapText(text, max, measure) {
  const out = [];
  let cur = "";
  for (const w of String(text).split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && measure(next) > max) {
      out.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) out.push(cur);
  return out;
}
