// Turns a lesson's own config.json items (and its data/practice-studio file) into studio sections.
// Every question, answer, hint and Spanish line comes from the lesson or from its authored studio file —
// nothing is composed here, so a studio can never teach different mathematics than its lesson.
import { createHash } from "node:crypto";
import { resolveAuthoredTag } from "@eduwonderlab/engine/core/misconceptions.js";
import { benchItems } from "./practice-studio-bench.mjs";

const text = (/** @type {any} */ s) => (typeof s === "string" && s.trim() ? s.trim() : undefined);
const esArray = (/** @type {any} */ a, /** @type {number} */ n) =>
  Array.isArray(a) && a.length === n && a.every((x) => typeof x === "string") ? a : undefined;
/** Spanish for the generic item titles a lesson config leaves untranslated (its own titleEs/labelEs always wins). */
const GENERIC_TITLE_ES = /** @type {Record<string, string>} */ ({
  "Find the error": "Encuentra el error",
  "Find the mistake": "Encuentra el error",
  "Fill in the table": "Completa la tabla",
});
const WORDS_OF_PICTURE =
  /\b(the (picture|diagram|graph|figure|image)|shown (above|below)|see (above|below)|in the (picture|diagram))\b/i;

/* ---- one authored config item -> a studio item, or [null, reason] ---------------------------- */
function mc(/** @type {any} */ q) {
  const a = q.correctIndex ?? q.answer;
  if (!text(q.stem) || !Array.isArray(q.choices) || q.choices.length < 2)
    return [null, "malformed"];
  if (!Number.isInteger(a) || a < 0 || a >= q.choices.length)
    return [null, "answer index out of range"];
  if (
    new Set(q.choices.map((/** @type {any} */ c) => String(c).trim().toLowerCase())).size !==
    q.choices.length
  )
    return [null, "duplicate choices"];
  if (q.diagram || WORDS_OF_PICTURE.test(q.stem)) return [null, "needs a figure"];
  const n = q.choices.length;
  // The lesson's own misconception tags (engine taxonomy ids or their short aliases) name its distractors in the studio too.
  const tags =
    Array.isArray(q.misconceptionTags) && q.misconceptionTags.length === n
      ? q.misconceptionTags.map((/** @type {any} */ t) => resolveAuthoredTag(t))
      : [];
  return [
    {
      k: "mc",
      q: q.stem,
      qEs: text(q.stemEs),
      c: q.choices.map(String),
      cEs: esArray(q.choicesEs, n),
      a,
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      f:
        Array.isArray(q.choiceFeedback) && q.choiceFeedback.length === n
          ? q.choiceFeedback
          : undefined,
      fEs: esArray(q.choiceFeedbackEs, n),
      tag: tags.some(Boolean) ? tags : undefined,
      h: Array.isArray(q.hints) && q.hints.length ? q.hints : text(q.hint) ? [q.hint] : undefined,
      hEs: Array.isArray(q.hintsEs) ? q.hintsEs : undefined,
    },
    null,
  ];
}

function err(/** @type {any} */ q) {
  const w = q.workedExample;
  if (
    !Array.isArray(w) ||
    w.length < 2 ||
    !Number.isInteger(q.errorStep) ||
    q.errorStep < 0 ||
    q.errorStep >= w.length
  )
    return [null, "errorStep out of range"];
  if (!text(q.correctWork)) return [null, "no correction"];
  return [
    {
      k: "err",
      t: q.title || "Find the mistake",
      tEs: text(q.titleEs) || GENERIC_TITLE_ES[q.title || "Find the mistake"],
      s: w.map((/** @type {any} */ s) => ({
        l: String(s.label ?? ""),
        w: String(s.work ?? ""),
        lEs: text(s.labelEs),
        wEs: text(s.workEs),
      })),
      e: q.errorStep,
      fix: q.correctWork,
      fixEs: text(q.correctWorkEs),
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) ? q.hints : undefined,
    },
    null,
  ];
}

function tbl(/** @type {any} */ q) {
  if (
    !Array.isArray(q.headers) ||
    !Array.isArray(q.rows) ||
    !Array.isArray(q.editableCells) ||
    !q.editableCells.length
  )
    return fillColumns(q);
  const cells = [];
  for (const c of q.editableCells) {
    const row = q.rows[c.row];
    if (
      !row ||
      c.col < 0 ||
      c.col >= q.headers.length ||
      text(String(c.answer ?? "")) === undefined
    )
      return [null, "cell out of range"];
    if (String(row[c.col] ?? "").trim() !== "") return [null, "cell already filled"];
    cells.push({ r: c.row, c: c.col, a: String(c.answer) });
  }
  return [
    {
      k: "tbl",
      t: text(q.stem) || text(q.label) || "Fill in the table",
      tEs:
        text(q.stemEs) ||
        text(q.labelEs) ||
        (text(q.stem) || text(q.label) ? undefined : GENERIC_TITLE_ES["Fill in the table"]),
      hd: q.headers.map(String),
      rows: q.rows.map((/** @type {any[]} */ r) => r.map(String)),
      cells,
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) ? q.hints : text(q.hint) ? [q.hint] : undefined,
    },
    null,
  ];
}

/** `columns` + `editableColumns` tables whose editable answers are short words ("Yes", "No", "12"). */
function fillColumns(/** @type {any} */ q) {
  if (
    !Array.isArray(q.columns) ||
    !Array.isArray(q.rows) ||
    !Array.isArray(q.editableColumns) ||
    !q.rows.length
  )
    return [null, "free-text table"];
  const keysOf = (/** @type {any} */ row) =>
    Object.keys(row).filter((k) => !(k.endsWith("Es") && k.slice(0, -2) in row));
  const keys = keysOf(q.rows[0]);
  if (keys.length !== q.columns.length) return [null, "free-text table"];
  const edit = q.editableColumns.map((/** @type {string} */ k) => keys.indexOf(k));
  if (edit.some((/** @type {number} */ i) => i < 0)) return [null, "free-text table"];
  const cells = [];
  for (let r = 0; r < q.rows.length; r++)
    for (const c of edit) {
      const a = String(q.rows[r][keys[c]] ?? "").trim();
      if (!a || a.length > 14) return [null, "free-text table"];
      cells.push({ r, c, a });
    }
  return [
    {
      k: "tbl",
      t: text(q.stem) || text(q.label) || "Fill in the table",
      tEs:
        text(q.stemEs) ||
        text(q.labelEs) ||
        (text(q.stem) || text(q.label) ? undefined : GENERIC_TITLE_ES["Fill in the table"]),
      hd: q.columns.map(String),
      rows: q.rows.map((/** @type {any} */ row) =>
        keys.map((k, c) => (edit.includes(c) ? "" : String(row[k] ?? ""))),
      ),
      cells,
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) ? q.hints : text(q.hint) ? [q.hint] : undefined,
    },
    null,
  ];
}

function wr(/** @type {any} */ q) {
  const prompt = text(q.prompt) || text(q.stem);
  const model = text(q.explanation) || text(q.modelAnswer) || text(q.sampleAnswer);
  if (!prompt || !model) return [null, "no prompt or model answer"];
  return [
    {
      k: "wr",
      p: prompt,
      pEs: text(q.promptEs) || text(q.stemEs),
      fr: text(q.sentenceFrame),
      min: Number.isInteger(q.minLength) && q.minLength > 0 ? q.minLength : 40,
      kw: Array.isArray(q.keywords) ? q.keywords.map(String) : [],
      rubric: [
        "I answered the whole question.",
        "I used numbers or words from the problem.",
        "I explained why, not just what.",
      ],
      x: model,
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) ? q.hints : text(q.hint) ? [q.hint] : undefined,
    },
    null,
  ];
}

/** drag-sort -> sort; a `matching` whose right-hand sides repeat is a sort in disguise. */
function sortFrom(/** @type {any} */ q) {
  if (!Array.isArray(q.categories) || q.categories.length < 2) return [null, "malformed"];
  const bins = q.categories.map((/** @type {any} */ c) => ({
    l: String(c.label),
    lEs: text(c.labelEs) || String(c.label),
  }));
  const cards = [];
  q.categories.forEach((/** @type {any} */ c, /** @type {number} */ b) =>
    (c.items || []).forEach((/** @type {string} */ t, /** @type {number} */ i) =>
      cards.push({ t: String(t), tEs: text((c.itemsEs || [])[i]), b }),
    ),
  );
  if (cards.length < 4 || cards.length > 8 || bins.some((_b, i) => !cards.some((c) => c.b === i)))
    return [null, "unsortable"];
  return [
    {
      k: "sort",
      q: text(q.instructions) || text(q.label) || "Sort each card.",
      qEs: text(q.instructionsEs) || text(q.labelEs) || "Ordena cada tarjeta.",
      bins,
      cards,
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) ? q.hints : text(q.hint) ? [q.hint] : undefined,
      hEs: Array.isArray(q.hintsEs) ? q.hintsEs : undefined,
    },
    null,
  ];
}

function matching(/** @type {any} */ q) {
  const pairs = (q.pairs || []).map((/** @type {any} */ p) => ({
    l: String(p.left ?? p.term ?? ""),
    r: String(p.right ?? p.match ?? ""),
    lEs: text(p.leftEs ?? p.termEs),
    rEs: text(p.rightEs ?? p.matchEs),
  }));
  if (pairs.length < 3 || pairs.some((/** @type {any} */ p) => !p.l || !p.r))
    return [null, "malformed"];
  const rights = new Set(pairs.map((/** @type {any} */ p) => p.r.toLowerCase()));
  if (rights.size !== pairs.length) {
    // right-hand sides repeat: the real task is sorting the left items into those groups
    const binNames = [...new Set(pairs.map((/** @type {any} */ p) => p.r))];
    if (binNames.length < 2 || pairs.length > 8) return [null, "unsortable"];
    const bins = binNames.map((n) => ({
      l: n,
      lEs: text(pairs.find((/** @type {any} */ p) => p.r === n).rEs) || n,
    }));
    return [
      {
        k: "sort",
        q: text(q.stem) || text(q.label) || "Sort each item into its group.",
        qEs: text(q.stemEs) || text(q.labelEs) || "Ordena cada elemento en su grupo.",
        bins,
        cards: pairs.map((/** @type {any} */ p) => ({
          t: p.l,
          tEs: p.lEs,
          b: binNames.indexOf(p.r),
        })),
        x: text(q.explanation) || "",
        xEs: text(q.explanationEs),
        h: Array.isArray(q.hints) ? q.hints : text(q.hint) ? [q.hint] : undefined,
        hEs: Array.isArray(q.hintsEs) ? q.hintsEs : undefined,
      },
      null,
    ];
  }
  if (pairs.length > 6) pairs.length = 6;
  return [
    {
      k: "match",
      q: text(q.stem) || text(q.label) || "Match each item with its partner.",
      qEs: text(q.stemEs) || text(q.labelEs) || "Empareja cada elemento con su pareja.",
      pairs,
      x: text(q.explanation) || "Each pair describes the same idea in two ways.",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints)
        ? q.hints
        : text(q.hint)
          ? [q.hint]
          : ["Start with the pair you are surest about.", "Cross out matches as you use them."],
      hEs: Array.isArray(q.hintsEs) ? q.hintsEs : undefined,
    },
    null,
  ];
}

function numberLine(/** @type {any} */ q) {
  const t = Array.isArray(q.targets) ? q.targets : [];
  if (t.length !== 1 || !Number.isFinite(t[0].value) || !(q.min < q.max) || !(q.step > 0))
    return [null, "multi-target number line"];
  if (t[0].value < q.min || t[0].value > q.max) return [null, "target out of range"];
  return [
    {
      k: "nline",
      q: text(q.instructions) || text(q.label) || "Place the point on the number line.",
      qEs: text(q.instructionsEs) || text(q.labelEs),
      min: q.min,
      max: q.max,
      step: q.step,
      a: t[0].value,
      x: text(q.explanation) || "",
      xEs: text(q.explanationEs),
      h: Array.isArray(q.hints) && q.hints.length ? q.hints : text(q.hint) ? [q.hint] : undefined,
      hEs: Array.isArray(q.hintsEs) ? q.hintsEs : undefined,
    },
    null,
  ];
}

const CONVERT = /** @type {Record<string, (q: any) => any[]>} */ ({
  "multiple-choice": mc,
  "error-analysis": err,
  "fill-table": tbl,
  "open-response": wr,
  "drag-sort": sortFrom,
  matching,
  "matching-game": matching,
  "number-line": numberLine,
});

const num = (/** @type {any} */ x) => Number(x);
const niceStep = (/** @type {number} */ span) =>
  [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => span / s <= 12) || 1000;

/**
 * A lesson's Connect diagram as a Practice Studio figure, or null when no figure type draws it faithfully.
 * The Connect check questions refer to this picture ("the histogram", "Team B's box"); converting only the questions
 * left students looking for data that was not on the screen.
 */
export function diagramToViz(/** @type {any} */ d) {
  if (!d || typeof d !== "object") return null;
  const label = (/** @type {any} */ s) => (typeof s === "string" ? s : undefined);
  try {
    if (d.kind === "histogram" && Array.isArray(d.bars)) {
      const m = d.bars.map((/** @type {any} */ b) =>
        /^\s*(-?\d+(?:\.\d+)?)\s*[–-]\s*(-?\d+(?:\.\d+)?)\s*$/.exec(String(b.label)),
      );
      if (m.some((x) => !x)) return null;
      const from = m.map((x) => num(x?.[1]));
      // intervals like 0–2, 3–5 cover whole numbers; draw the bars touching, as a histogram must
      const width = from.length > 1 ? from[1] - from[0] : num(m[0]?.[2]) - from[0] + 1;
      return {
        t: "hist",
        bins: d.bars.map((/** @type {any} */ b, /** @type {number} */ i) => ({
          from: from[i],
          to: i + 1 < from.length ? from[i + 1] : from[i] + width,
          n: num(b.value),
        })),
        ...(label(d.xLabel) ? { xlabel: d.xLabel } : {}),
        ...(label(d.yLabel) ? { ylabel: d.yLabel } : {}),
      };
    }
    if (d.kind === "dot-plot" && Array.isArray(d.values) && d.values.length) {
      const lo = Math.min(...d.values.map(num));
      const hi = Math.max(...d.values.map(num));
      const step = niceStep(hi - lo);
      return {
        t: "dots",
        data: d.values.map(num),
        min: Math.floor(lo / step) * step,
        max: Math.max(Math.ceil(hi / step) * step, Math.floor(lo / step) * step + step),
        step,
        ...(label(d.xLabel) ? { label: d.xLabel } : {}),
      };
    }
    if (
      d.kind === "box-plot" &&
      [d.min, d.q1, d.median, d.q3, d.max].every((x) => Number.isFinite(num(x)))
    ) {
      const lo = Number.isFinite(num(d.axisMin)) ? num(d.axisMin) : num(d.min);
      const hi = Number.isFinite(num(d.axisMax)) ? num(d.axisMax) : num(d.max);
      return {
        t: "box",
        min: num(d.min),
        q1: num(d.q1),
        med: num(d.median),
        q3: num(d.q3),
        max: num(d.max),
        scale: { min: lo, max: hi, step: niceStep(hi - lo) },
      };
    }
    if (d.kind === "bar-chart" && Array.isArray(d.bars) && d.bars.length) {
      return {
        t: "bars",
        labels: d.bars.map((/** @type {any} */ b) => String(b.label)),
        values: d.bars.map((/** @type {any} */ b) => num(b.value)),
        show: true,
        ...(label(d.yLabel) ? { ylabel: d.yLabel } : {}),
      };
    }
    if (d.kind === "tape-diagram" && Array.isArray(d.rows) && d.rows.length) {
      return {
        t: "tape",
        rows: d.rows.map((/** @type {any} */ r) => ({
          ...(label(r.label) ? { label: r.label } : {}),
          parts: (r.parts || []).map((/** @type {any} */ p) => ({
            v: num(p.value),
            l: String(p.label ?? p.value),
          })),
        })),
      };
    }
    if (d.kind === "number-line" && Array.isArray(d.points) && Number.isFinite(num(d.max))) {
      return {
        t: "nline",
        min: num(d.min),
        max: num(d.max),
        step: num(d.step) || niceStep(num(d.max) - num(d.min)),
        marks: d.points.map((/** @type {any} */ p) => ({
          v: num(p.value),
          l: String(p.label ?? p.value),
        })),
      };
    }
    if (d.kind === "coordinate-plane" && Array.isArray(d.points) && Number.isFinite(num(d.max))) {
      return {
        t: "coord",
        xmin: 0,
        xmax: num(d.max),
        ymin: 0,
        ymax: num(d.max),
        grid: true,
        points: d.points.map((/** @type {any} */ p) => ({
          x: num(p.x),
          y: num(p.y),
          l: label(p.label),
        })),
      };
    }
  } catch {
    return null;
  }
  return null;
}

/* ---- which Connect questions the Connect figure belongs to -------------------------------------- */
// The figure is one picture of one data set; the Connect questions around it are a mix. Some read it ("Which interval has
// the most players?"), some ask about another data set the scenario only describes ("Team A's IQR" under Team B's box),
// some are conceptual ("Why round up instead of down?"), and some are answered BY it (the reflections of (3, 2) plotted
// and labelled under "Where is the ship after reflecting (3, 2)?"). Showing it on all of them put a soccer dot plot under
// "How tall are the students in my class?".
const FIGURE_MARKS =
  /\b(graph|plot|histogram|box|dots?|points?|line|intervals?|whiskers?|grid|map|path)\b/i;
const STOP = new Set(
  "about after also axis before both does each every from have into many more most much only over same than that their them then there they this what when where which while with would your".split(
    " ",
  ),
);
const unminus = (/** @type {any} */ s) => String(s ?? "").replace(/[−–]/g, "-");
/** "(−3, 4)" and "(-3,4)" as one key */
const pairsIn = (/** @type {any} */ s) =>
  unminus(s)
    .replace(/\s+/g, "")
    .match(/\(-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?\)/g) || [];
/** "Team B", "Class A": a scenario comparing two groups usually draws only one of them */
const groupsIn = (/** @type {any} */ s) =>
  [...String(s ?? "").matchAll(/\b(Team|Class|Group)\s+([A-Z])\b/g)].map((m) =>
    `${m[1]} ${m[2]}`.toLowerCase(),
  );
/** content words, cut to five letters so "scored"/"Scores" and "triangular"/"Triangle" meet */
const wordsIn = (/** @type {any} */ s) =>
  (
    String(s ?? "")
      .toLowerCase()
      .match(/[a-z]{4,}/g) || []
  )
    .filter((w) => !STOP.has(w))
    .map((w) => w.slice(0, 5));

/**
 * Whether a Connect question uses the Connect figure, and why. A question gets the figure when its stem names the figure
 * or its marks, cites a value it plots, or names what it is a picture of (its title, axis or point labels) — and not when
 * the stem is about another group than the one drawn, or when the figure marks the right answer but not every other point the choices name.
 * `item` is a converted studio item; `d` is the authored `connect.diagram`.
 */
export function figureServes(/** @type {any} */ item, /** @type {any} */ d) {
  const stem = String(item?.q ?? item?.p ?? item?.t ?? "");
  const names = [
    d?.title,
    d?.xLabel,
    d?.yLabel,
    ...(d?.points || []).map((/** @type {any} */ p) => p.label),
  ];
  const drawn = groupsIn(names.join(" "));
  const other = groupsIn(stem).find((g) => drawn.length && !drawn.includes(g));
  if (other)
    return { use: false, why: `asks about ${other}; the figure draws ${drawn.join(", ")}` };

  const plotted = new Set(
    (d?.points || []).map((/** @type {any} */ p) => `(${num(p.x)},${num(p.y)})`),
  );
  if (Array.isArray(item?.c) && Number.isInteger(item?.a) && plotted.size) {
    const inStem = new Set(pairsIn(stem));
    const marked = (/** @type {any} */ c) =>
      pairsIn(c).some((p) => plotted.has(p) && !inStem.has(p));
    // all the points the choices name are on the figure: reading it is the task, not a giveaway
    const named = item.c.filter((/** @type {any} */ c) => pairsIn(c).length);
    if (marked(item.c[item.a]) && !named.every(marked))
      return { use: false, why: "the figure plots the right answer" };
  }

  if (FIGURE_MARKS.test(stem))
    return { use: true, why: `names the figure (${FIGURE_MARKS.exec(stem)?.[0]})` };
  const cited = pairsIn(stem).find((p) => plotted.has(p));
  if (cited) return { use: true, why: `cites the plotted point ${cited}` };
  const values = [...(d?.values || []), ...["min", "q1", "median", "q3", "max"].map((k) => d?.[k])]
    .filter((v) => v !== undefined && Number.isFinite(num(v)))
    .map((v) => String(num(v)));
  const cites = (String(stem).match(/-?\d+(?:\.\d+)?/g) || []).find((n) => values.includes(n));
  if (cites) return { use: true, why: `cites the plotted value ${cites}` };
  const label = new Set(wordsIn(names.join(" ")));
  const shared = wordsIn(stem).find((w) => label.has(w));
  if (shared) return { use: true, why: `names what the figure shows (${shared}…)` };
  return { use: false, why: "does not refer to the figure" };
}

/** Convert authored config items; report what stays in the lesson, and why. */
export function convertItems(
  /** @type {any[]} */ list,
  /** @type {Record<string, number>} */ left,
) {
  const out = [];
  for (const q of list || []) {
    const kind = q.type || "multiple-choice";
    const fn = CONVERT[kind];
    if (!fn) {
      left[kind] = (left[kind] || 0) + 1;
      continue;
    }
    const [item, why] = fn(q);
    if (item) out.push(item);
    else left[`${kind} (${why})`] = (left[`${kind} (${why})`] || 0) + 1;
  }
  return out;
}

/** A short stable id from an item's own content, so reordering a section never moves a child's progress. */
export function contentId(/** @type {any} */ it, /** @type {Set<string>} */ used) {
  const basis = JSON.stringify([
    it.k,
    it.q || it.t || it.p,
    it.c || it.a || it.s || it.cards || it.pairs || "",
  ]);
  let id = `h${createHash("sha1").update(basis).digest("hex").slice(0, 8)}`;
  let n = 1;
  while (used.has(id)) id = `${id.slice(0, 9)}${n++}`;
  used.add(id);
  return id;
}

/**
 * The ten sections of a lesson (five Practice, five Challenge) as { practice, challenge }.
 * `ld` is data/practice-studio/<id>.json; `worlds` is data/practice-studio/worlds.json.
 */
export function buildSections(
  /** @type {any} */ cfg,
  /** @type {any} */ ld,
  /** @type {any} */ worlds,
  /** @type {string} */ id,
) {
  const left = /** @type {Record<string, number>} */ ({});
  // `configTags` in the studio file names the misconception behind each wrong choice of a lesson-config item, keyed by its
  // exact stem, where the lesson's own engine tags leave a choice unnamed. It replaces the whole tag array.
  const named = /** @type {Record<string, (string|null)[]>} */ (ld.configTags || {});
  const convert = (/** @type {any[]} */ list, /** @type {Record<string, number>} */ l) =>
    convertItems(list, l).map((it) =>
      it.k === "mc" && Array.isArray(named[it.q]) ? { ...it, tag: named[it.q] } : it,
    );
  const p = cfg.practice || {};
  const connect = Array.isArray(cfg.connect?.check)
    ? cfg.connect.check
    : cfg.connect?.check
      ? [cfg.connect.check]
      : [];
  const exit = cfg.reflect?.exitTicket ? [cfg.reflect.exitTicket] : [];
  const world = worlds.worlds[worlds.lessons[id]];
  const used = new Set();
  const stamp = (/** @type {any[]} */ list, /** @type {number} */ tab) =>
    list.map((it, i) =>
      it.k === "gen" || it.k === "act" || it.k === "pool"
        ? { ...it, id: `t${tab}i${i + 1}` }
        : { ...it, id: contentId(it, used) },
    );

  // A studio file may replace a config-derived list (tryIt, onYourOwn, showWhatYouKnow, stretch), the way `getReady`
  // replaces the warm-up: the studio then practises what the file names, and the lesson config stays as it is.
  const own = (/** @type {string} */ key) => (Array.isArray(ld[key]) ? ld[key] : null);
  const spare = convert(p.optional, left);
  const l2 = own("onYourOwn") ?? convert(p.onLevel, left);
  while (!own("onYourOwn") && l2.length < 3 && spare.length) l2.push(spare.shift());
  const getReady = ld.getReady ?? convert(cfg.warmup?.questions, left);
  // The Connect questions refer to the Connect scenario and picture; carry both with them.
  const scenario = cfg.connect?.scenario;
  // Only figures that show what the problem GIVES. A bar chart, tape or number line in a Connect section usually shows the
  // worked result (the 7,776 and 3,024 in 5-5 are the answers), so attaching it to the question would hand over the answer.
  // And only to the questions that use it (figureServes): not every Connect question is about the picture.
  const GIVEN = new Set(["histogram", "dot-plot", "box-plot", "coordinate-plane"]);
  const picture = GIVEN.has(cfg.connect?.diagram?.kind) ? diagramToViz(cfg.connect.diagram) : null;
  const connected = convert(connect, left).map((it) => ({
    ...it,
    ...(scenario && !it.ctx
      ? { ctx: scenario, ...(cfg.connect.scenarioEs ? { ctxEs: cfg.connect.scenarioEs } : {}) }
      : {}),
    ...(picture && !it.viz && figureServes(it, cfg.connect.diagram).use ? { viz: picture } : {}),
  }));
  const mastery = [
    ...(own("showWhatYouKnow") ?? [...connected, ...convert(exit, left)]),
    ...(ld.mastery || []),
  ];

  const climb = Array.isArray(ld.challenge.climb)
    ? { items: ld.challenge.climb }
    : {
        items: Array.from({ length: ld.challenge.climb.slots }, () => ({ k: "pool" })),
        pool: ld.challenge.climb.pool,
      };
  const stretch = (own("stretch") ?? convert(p.extending, left)).slice(0, 3);

  const compactFresh = (f) => {
    if (Array.isArray(f)) {
      const acts = f.filter((x) => x.k === "act");
      const others = f.filter((x) => x.k !== "act");
      const byLevel = new Map();
      for (const it of others) {
        const lvl = it.level ?? 1;
        if (!byLevel.has(lvl)) byLevel.set(lvl, it);
      }
      const diverse = [...byLevel.values()];
      for (const it of others) {
        if (!diverse.includes(it)) diverse.push(it);
      }
      return { items: [...diverse.slice(0, 4), ...acts] };
    }
    return {
      items: Array.from({ length: Math.min(f?.slots || 3, ld.bench ? 2 : 3) }, () => ({
        k: "pool",
      })),
      pool: f.pool,
    };
  };
  const freshPractice = compactFresh(ld.fresh);
  // A few optional challenge questions in every Practice studio: the lesson's own extending items first, then
  // its generators at level 4. Each carries `ch` so the runtime labels it "Challenge · optional".
  const gens = (Array.isArray(ld.fresh) ? ld.fresh : []).filter((x) => x.k === "gen");
  const challengeGens = [...new Set(gens.map((x) => x.g))].map((g) => ({ k: "gen", g, level: 4 }));
  const optionalChallenge = [...stretch.slice(0, 2), ...challengeGens, ...challengeGens]
    .slice(0, 3)
    .map((it) => ({ ...it, ch: 1 }));

  const isHinge = (it) =>
    it &&
    it.k === "mc" &&
    !it.viz &&
    Array.isArray(it.c) &&
    Array.isArray(it.tag) &&
    it.c.length >= 3 &&
    it.c.length <= 5 &&
    it.tag.length === it.c.length &&
    it.tag.filter((t, i) => i !== it.a && t).length === it.c.length - 1 &&
    new Set(it.tag.filter((t, i) => i !== it.a && t)).size >= 2;

  const compactList = (list, count) => {
    if (!list || list.length <= count) return { items: list || [] };
    const hIdx = list.findIndex(isHinge);
    if (hIdx >= count) {
      const chosen = [...list.slice(0, count - 1), list[hIdx]];
      const remaining = list.filter((it) => !chosen.includes(it));
      return { items: chosen, pool: remaining };
    }
    return { items: list.slice(0, count), pool: list.slice(count) };
  };

  const allApproaching = own("tryIt") ?? convert(p.approaching, left);
  const allL2 = l2;
  const allMastery = mastery;

  const lists = {
    practice: [
      compactList(getReady, 3),
      compactList(allApproaching, 5),
      compactList(allL2, 5),
      { ...freshPractice, items: [...freshPractice.items, ...optionalChallenge] },
      compactList(allMastery, 4),
    ],
    challenge: [
      climb,
      { items: [...stretch, ...ld.challenge.missions] },
      { items: ld.challenge.lab },
      { items: ld.challenge.detective },
      { items: ld.challenge.boss },
    ],
  };
  const out = {};
  for (const mode of /** @type {const} */ (["practice", "challenge"])) {
    out[mode] = lists[mode].map((sec, i) => {
      const g = worlds.generic[mode][i];
      // Plain, predictable stage names, the same in every lesson, so a student reads one interface and not ten worlds.
      // World-themed names ("First Course", "Taste Test") made students decode vocabulary before they could start.
      // The lesson's own scenario stays in the problems. Practice stage 1 opens with the lab model, so it carries the
      // "see it" step; Challenge names follow its sections (ladder, missions, lab, detective, boss).
      const STAGES = {
        practice: [
          { n: "Get Ready", nEs: "Prepárate" },
          { n: "Try It", nEs: "Inténtalo" },
          { n: "On Your Own", nEs: "Por tu cuenta" },
          { n: "Practice More", nEs: "Practica más" },
          { n: "Show What You Know", nEs: "Demuestra lo que sabes" },
        ],
        challenge: [
          { n: "Start Strong", nEs: "Empieza fuerte" },
          { n: "Stretch Your Thinking", nEs: "Amplía tu pensamiento" },
          { n: "Investigate", nEs: "Investiga" },
          { n: "Find and Fix", nEs: "Encuentra y corrige" },
          { n: "Prove Your Understanding", nEs: "Demuestra tu comprensión" },
        ],
      };
      const sectionLabels = STAGES[mode];
      const ov =
        mode === "practice"
          ? ld.stageOverrides?.[String(i)]
          : ld.challengeStageOverrides?.[String(i)] || null;
      const nm = sectionLabels[i] || world.sections[mode][i];
      const baseItems = Array.isArray(ov?.replaceItems)
        ? ov.replaceItems
        : [
            ...(Array.isArray(ov?.prependItems) ? ov.prependItems : []),
            ...sec.items,
            ...(Array.isArray(ov?.appendItems) ? ov.appendItems : []),
          ];
      const items = stamp(baseItems, i + 1);
      // The lab bench joins one section per page (Practice 4, Challenge 3). Its items carry explicit ids and are added
      // AFTER the rest are stamped, so a student's saved progress on the existing items keeps its keys.
      // bench.studio === false: the model still drives the lesson-path figure, but the studio carries no lab.
      const bench = ld.bench && ld.bench.studio !== false ? benchItems(ld.bench)[mode] : null;
      const benched = bench && i === (mode === "practice" ? 3 : 2) && !ov?.practiceOnly;
      // Explore first: in Practice the lab's explore-and-write items open the studio (section 1) instead of waiting in section 4;
      // the mission stays in section 4. Their ids are unchanged, so saved progress keeps its keys.
      // A long model challenge and writing task used to precede the first short question in every
      // practice studio. Keep both available, but place them with optional hands-on practice.
      const modelPractice = bench && mode === "practice" && i === 3 ? bench.before : [];
      // The "Which move?" item joins Practice section 3 and Challenge section 4, after the stamped items, with a fixed id.
      const move =
        !Array.isArray(ov?.replaceItems) && ld.moves?.[mode] && i === (mode === "practice" ? 2 : 3)
          ? [{ ...ld.moves[mode], k: "mc", id: `mv-${mode[0]}` }]
          : [];
      return {
        name: ov?.name || nm.n,
        nameEs: ov?.nameEs || nm.nEs,
        // Practice More is extra repetition on fresh numbers: offered, never required to finish the studio.
        ...(mode === "practice" && i === 3 ? { optional: true } : {}),
        desc: ov?.desc || g.d,
        descEs: ov?.descEs || g.dEs,
        h: ov?.h || g.h,
        hEs: ov?.hEs || g.hEs,
        p: ov?.p || g.p,
        pEs: ov?.pEs || g.pEs,
        ...(Array.isArray(ov?.notes) && ov.notes.length ? { notes: ov.notes } : {}),
        items: benched
          ? mode === "practice"
            ? [...items, ...modelPractice, ...bench.after]
            : [...bench.before, ...items, ...bench.after]
          : [...items, ...move],
        ...(sec.pool ? { pool: stamp(sec.pool, i + 1) } : {}),
      };
    });
  }
  if (ld.focusPractice) {
    out.practice = ld.focusPractice.sections.map((section, i) => ({
      ...section,
      items: stamp(section.items, i + 1),
    }));
  }
  if (ld.focusPracticePart2) {
    out.part2 = ld.focusPracticePart2.sections.map((section, i) => ({
      ...section,
      items: stamp(section.items, i + 1),
    }));
  }
  return { sections: out, left };
}
