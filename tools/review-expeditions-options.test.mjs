// Grading keys in the Grade 6 Review Expeditions (hub + unit 2–9 adventure reviews).
//
// Runs the shipping generators and fails when:
//   - an option repeats the text of a keyed option, or has the same numeric value;
//   - a match, sort or sequence item has a twin that is graded differently;
//   - an equation story asks for a total that is not bigger than its part;
//   - a typed mixed number ("9 1/2") is not read as one.
//
// Usage: node tools/review-expeditions-options.test.mjs
//        QA_REVIEW_SLOW=1 node tools/review-expeditions-options.test.mjs   (deep run)
//
// The unit pages inline the same code as the hub and its packs. The sweep runs on
// hub + pack, checks that each page script matches that code, and runs a page's own
// generators too wherever it does not.
//
// PINS replays the seeds that showed each known defect. The sample then gives every
// variant with choices SEEDS seeds. A variant with no choices in its first
// NO_CHOICE_SEEDS has nothing to compare and stops there. A rare collision can need
// the deep run, so use it after changing a generator. The sweep uses child
// processes: worker threads contend and run no faster than one.

import assert from "node:assert/strict";
import { fork } from "node:child_process";
import { readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DEEP = Boolean(process.env.QA_REVIEW_SLOW);
const SEEDS = DEEP ? 5000 : 1000;
const NO_CHOICE_SEEDS = DEEP ? 500 : 200;
const CHOICE_TYPES = new Set("mc who rep ms tf error cr cloze match sort seq".split(" "));
const UNITS = [2, 3, 4, 5, 6, 7, 8, 9];
const VARIANTS = { std: {}, hard: { hard: true } };

// `id` is "u<unit>:<generator>". `pair(keyed, other)` narrows an entry to the one
// comparison it is about, so anything else in the same generator still fails.
const firstNumber = (text) => Number.parseInt(text, 10);

// Equal values that are intended: the item asks about the FORM of the expression.
const INTENDED = [
  {
    id: "u6:e1_kcfSteps",
    rule: "value",
    pair: (keyed, other) => /^\d+\/\d+$/.test(keyed) && /^\d+\/\d+$/.test(other),
    why: "the prompt requires simplest form",
  },
  {
    id: "u6:e3_matchPowers",
    rule: "value",
    pair: (keyed, other) => firstNumber(keyed) !== firstNumber(other),
    why: "each power matches its own repeated multiplication",
  },
  {
    id: "u6:e3_whichExpanded",
    rule: "value",
    pair: (keyed, other) => firstNumber(keyed) !== firstNumber(other),
    why: "base and exponent swapped",
  },
  {
    id: "u6:e4_exprToWords",
    rule: "value",
    pair: () => true,
    why: "words are matched by structure, not by value",
  },
];

// Seeds that showed a defect before its fix. They run every time, on the hub and on
// the unit page: [unit, generator, variant, seeds].
const PINS = [
  [5, "g1_whichHeight", "std", [7]],
  [5, "g1_whichHeight", "hard", [116]],
  [5, "g2_crHeight", "std", [15]],
  [5, "g4_msExpressions", "hard", [18, 188]],
  [5, "g5_whichVolume", "std", [10]],
  [6, "e1_kcfSteps", "std", [7]],
  [6, "e4_wordsToExpr", "std", [12, 94, 193, 1198]],
  [6, "e4_wordsToExpr", "hard", [259, 1548]],
  [6, "e5_storyCloze", "std", [15]],
  [8, "q1_substituteCloze", "std", [839]],
  [8, "q1_writeEquation", "std", [134, 522, 1508]],
  [8, "q1_writeEquation", "hard", [194, 522, 2262]],
];

/* ---------------------------------- loading ---------------------------------- */

/** Fresh RX namespace built by running the given script sources in order. */
function loadRX(sources) {
  const window = {};
  for (const code of sources) new Function("window", code)(window);
  return window.RX;
}

/* ------------------------------ option comparison ---------------------------- */

const ENTITIES = {
  "&times;": "×",
  "&divide;": "÷",
  "&minus;": "−",
  "&frac12;": "½",
  "&middot;": "·",
  "&nbsp;": " ",
  "&lt;": "<",
  "&gt;": ">",
  "&le;": "≤",
  "&ge;": "≥",
  "&quot;": '"',
  "&#39;": "'",
  "&amp;": "&",
};
const FRAC_HTML =
  /<span class="frac"><span class="num-top">([\s\S]*?)<\/span><span class="num-bot">([\s\S]*?)<\/span><\/span>/g;

/** What the student can tell apart. Pictures and tables are compared as markup. */
function textOf(html) {
  const s = String(html);
  if (/<svg|<table/i.test(s)) return s.replace(/\s+/g, " ").trim();
  return s
    .replace(FRAC_HTML, " ⟨$1/$2⟩ ")
    .replace(/<sup>([\s\S]*?)<\/sup>/g, "^$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z0-9#]+;/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ")
    .trim();
}

const GLYPHS = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125 };
const SUPERS = "⁰¹²³⁴⁵⁶⁷⁸⁹";
const NUM = String.raw`\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+`;
const TOKEN = new RegExp(
  String.raw`\s*(?:(⟨\s*\d+\s*/\s*\d+\s*⟩)|(\d+/\d+)|(${NUM})|([½¼¾⅓⅔⅛])|([⁰¹²³⁴⁵⁶⁷⁸⁹]+)|([-+−×·*÷/()^]))`,
  "y",
);

function tokenize(src) {
  const out = [];
  TOKEN.lastIndex = 0;
  let end = 0;
  for (let m = TOKEN.exec(src); m; m = TOKEN.exec(src)) {
    end = TOKEN.lastIndex;
    const [, frac, tight, num, glyph, sup, op] = m;
    let value = null;
    if (frac || tight) {
      const [a, b] = (frac || tight).replace(/[⟨⟩\s]/g, "").split("/");
      value = Number(a) / Number(b);
    } else if (num) value = Number(num.replace(/,/g, ""));
    else if (glyph) value = GLYPHS[glyph];
    const prev = out.at(-1);
    // "2½" or "2 ⟨1/2⟩" is one mixed number.
    if ((frac || glyph) && prev?.t === "num" && Number.isInteger(prev.v)) prev.v += value;
    else if (value != null) out.push({ t: "num", v: value });
    else if (sup)
      out.push({ t: "sup", v: Number([...sup].map((c) => SUPERS.indexOf(c)).join("")) });
    else out.push({ t: op });
  }
  return end === src.trimEnd().length ? out : null;
}

/** Value of a purely numeric expression, or null. */
function evaluate(src) {
  const toks = tokenize(src);
  if (!toks || !toks.length) return null;
  let i = 0;
  let bad = false;
  const peek = () => toks[i]?.t;
  const primary = () => {
    const tok = toks[i++];
    if (tok?.t === "num") return tok.v;
    if (tok?.t === "(") {
      const v = sum();
      if (toks[i++]?.t !== ")") bad = true;
      return v;
    }
    bad = true;
    return 0;
  };
  const unary = () => {
    if (["-", "−"].includes(peek())) {
      i++;
      return -unary();
    }
    let v = primary();
    if (peek() === "sup") v **= toks[i++].v;
    else if (peek() === "^") {
      i++;
      v **= unary();
    }
    return v;
  };
  const product = () => {
    let v = unary();
    for (;;) {
      if (["×", "·", "*"].includes(peek())) {
        i++;
        v *= unary();
      } else if (["÷", "/"].includes(peek())) {
        i++;
        v /= unary();
      } else if (peek() === "(") v *= unary();
      else return v;
    }
  };
  const sum = () => {
    let v = product();
    for (;;) {
      if (peek() === "+") {
        i++;
        v += product();
      } else if (["-", "−"].includes(peek())) {
        i++;
        v -= product();
      } else return v;
    }
  };
  const result = sum();
  return bad || i !== toks.length || !Number.isFinite(result) ? null : result;
}

const UNIT_TAIL =
  /^(.*?[\d)⟩½¼¾⅓⅔⅛⁰¹²³⁴⁵⁶⁷⁸⁹])(\s*%|\s+(?:square |cubic )?(?:[a-zA-Z]{2,}|m|g|L)[²³]?(?:\s+per\s+[a-zA-Z]+)?)?$/;

/** { v, unit } for an option that is only a number or numeric expression, else null. */
function valueOf(text) {
  const ratio = text.match(/^(\d+(?:\.\d+)?)\s*(?::|\bto\b)\s*(\d+(?:\.\d+)?)$/);
  if (ratio) return { v: ratio[1] / ratio[2], unit: "ratio" };
  const money = text.startsWith("$");
  const body = (money ? text.slice(1) : text).replace(/(\s)\$/g, "$1");
  const m = body.match(UNIT_TAIL);
  if (!m) return null;
  const v = evaluate(m[1]);
  if (v == null) return null;
  const unit = (m[2] || "").trim();
  if (unit === "%") return { v: v / 100, unit: "" };
  return { v, unit: money ? "$" : unit };
}

// Option strings repeat across seeds and comparisons, so each is parsed once.
const parsed = new Map();
function read(html) {
  let hit = parsed.get(html);
  if (!hit) {
    const text = textOf(html);
    // Only an option that starts like a number can have a value.
    hit = { text, value: /^[\d$(.\-−½¼¾⅓⅔⅛⟨]/.test(text) ? valueOf(text) : null };
    if (parsed.size > 20000) parsed.clear();
    parsed.set(html, hit);
  }
  return hit;
}

function sameAs(a, b) {
  if (a.text === b.text) return "text";
  if (!a.value || !b.value || a.value.unit !== b.value.unit) return null;
  const tol = 1e-9 * Math.max(1, Math.abs(a.value.v));
  return Math.abs(a.value.v - b.value.v) <= tol ? "value" : null;
}

/** Comparisons for one question: each keyed entry against every entry graded differently. */
function comparisons(q) {
  const out = [];
  const choice = (options, keyed) => out.push({ options: options.map(read), keyed });
  const html = (list) => list.map((o) => o.html);
  switch (q.type) {
    case "mc":
    case "who":
    case "rep":
    case "error":
      choice(html(q.options), [q.answer]);
      break;
    case "ms":
      choice(html(q.options), q.answers);
      break;
    case "tf":
      choice(
        html(q.reasons),
        q.reasons.flatMap((r, i) => (r.correct ? [i] : [])),
      );
      break;
    case "cr":
      choice(html(q.check.options), [q.check.answer]);
      break;
    case "cloze":
      q.choices.forEach((c, i) => choice(c, [q.answers[i]]));
      break;
    case "match": {
      const left = q.left.map(read);
      const right = q.right.map(read);
      for (const [l, r] of q.pairs) {
        out.push({ options: left, keyed: [l] });
        out.push({ options: right, keyed: [r] });
      }
      break;
    }
    case "sort": {
      const items = html(q.items).map(read);
      q.items.forEach((it, i) => {
        const others = items.filter((_, j) => q.items[j].bin !== it.bin);
        out.push({ options: [items[i], ...others], keyed: [0] });
      });
      const bins = q.bins.map(read);
      bins.forEach((_, i) => out.push({ options: bins, keyed: [i] }));
      break;
    }
    case "seq": {
      const items = html(q.items).map(read);
      items.forEach((_, i) => out.push({ options: items, keyed: [i] }));
      break;
    }
    case "num":
    case "blanks":
    case "table":
    case "tape":
    case "dnl":
    case "plot":
    case "nl":
    case "ineq":
    case "shade":
      if (q.options || q.choices) throw new Error(`${q.type} item has unchecked choices`);
      break;
    default:
      throw new Error(`Unknown question type: ${q.type}`);
  }
  return out;
}

/** [rule, keyed text, other text] for each defect in one question. `id` as in INTENDED. */
function defectsOf(q, id) {
  const found = [];
  // "x + part = total" tells a story about a total, so the total is the bigger number.
  if (id === "u8:q1_writeEquation") {
    const key = q.options[q.answer].html;
    const [, part, total] = key.match(/^[a-z] \+ ([\d.]+) = ([\d.]+)$/) ?? [];
    if (part && Number(total) <= Number(part)) found.push(["impossible-story", key, ""]);
  }
  for (const { options, keyed } of comparisons(q)) {
    for (const k of keyed) {
      if (!options[k]) {
        found.push(["bad-key", String(k), `${options.length} options`]);
        continue;
      }
      options.forEach((other, i) => {
        if (keyed.includes(i)) return;
        const rule = sameAs(options[k], other);
        if (rule) found.push([rule, options[k].text, other.text]);
      });
    }
  }
  return found;
}

/** Index of the INTENDED entry that covers a defect, or -1. */
const intendedIndex = (id, [rule, keyed, other]) =>
  INTENDED.findIndex((e) => e.id === id && e.rule === rule && e.pair(keyed, other));

/** Question and defects for one seed; a generator that throws is a defect. */
function probe(RX, id, key, variant, seed) {
  try {
    const q = RX.G.make(key, RX.R.make(seed), { ...VARIANTS[variant] });
    return { q, defects: defectsOf(q, id) };
  } catch (err) {
    return { q: null, defects: [["threw", err.message, ""]] };
  }
}

/* ----------------------------------- child ----------------------------------- */

/** Run one generator variant over its seeds; `found` counts defective seeds. */
function sweep(RX, { surface, key, variant }) {
  const id = `u${surface.split("-u")[1]}:${key}`;
  const found = new Map();
  let choices = false;
  let seed = 1;
  for (; seed <= (choices ? SEEDS : NO_CHOICE_SEEDS); seed++) {
    const { q, defects } = probe(RX, id, key, variant, seed);
    choices ||= CHOICE_TYPES.has(q?.type);
    const counted = new Set();
    for (const defect of defects) {
      const [rule, keyed, other] = defect;
      const listed = intendedIndex(id, defect);
      const tag = `${rule}:${listed}`;
      if (counted.has(tag)) continue;
      counted.add(tag);
      const hit = found.get(tag) ?? { rule, listed, count: 0, seed, keyed, other };
      hit.count++;
      found.set(tag, hit);
    }
  }
  return { surface, key, variant, seeds: seed - 1, found: [...found.values()] };
}

function serve() {
  const cache = new Map();
  let surfaces;
  process.on("message", (message) => {
    if (message.surfaces) {
      surfaces = message.surfaces;
      return;
    }
    if (!cache.has(message.surface)) cache.set(message.surface, loadRX(surfaces[message.surface]));
    process.send(sweep(cache.get(message.surface), message));
  });
}

/** Hand the tasks to `size` child processes, one at a time each. */
async function runTasks(surfaces, tasks, size) {
  const results = [];
  let next = 0;
  const run = () =>
    new Promise((resolve, reject) => {
      const child = fork(fileURLToPath(import.meta.url), ["--sweep-child"], { execArgv: [] });
      const give = () => {
        if (next < tasks.length) child.send(tasks[next++]);
        // A normal exit (not a kill) lets `npm run test:reads` collect the child's trace.
        else child.disconnect();
      };
      child.on("message", (result) => {
        results.push(result);
        give();
      });
      child.on("error", reject);
      child.on("exit", (code) =>
        code === 0 ? resolve() : reject(new Error(`sweep child exited ${code}`)),
      );
      child.send({ surfaces });
      give();
    });
  await Promise.all(Array.from({ length: size }, run));
  return results;
}

if (process.argv.includes("--sweep-child")) serve();
else await main();

/* ------------------------------------ main ----------------------------------- */

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..", "curriculum");
  const scripts = (file) =>
    [...readFileSync(join(root, file), "utf8").matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)]
      .filter((m) => !/\bsrc=/.test(m[1]))
      .map((m) => m[2]);
  const hubFile = "review-expeditions/index.html";
  const pageFile = (u) => `unit-${u}-adventure-review/index.html`;
  const hub = scripts(hubFile);
  const one = (re) => {
    const hits = hub.filter((code) => re.test(code));
    assert.equal(hits.length, 1, `hub script matching ${re}`);
    return hits[0];
  };
  const core = [
    "shared utilities",
    "pure HTML/SVG builders",
    "additional pure SVG builders",
    "pure answer checkers",
    "inline SVG icon set",
    "generator registry",
  ].map((name) => one(new RegExp(`Review Expeditions — ${name}`)));

  /* ---- typed mixed numbers, in every file that carries this parseNum ---- */
  const TYPED = [
    ["9 1/2", 9.5],
    ["9  1/2", 9.5],
    ["9 1 / 2", 9.5],
    ["-1 3/4", -1.75],
    ["- 1 3/4", -1.75],
    ["$9 1/2", 9.5],
    ["9 1/0", null],
    ["3/4", 0.75],
    ["3 / 4", 0.75],
    ["-3/4", -0.75],
    ["19/2", 9.5],
    ["9.5", 9.5],
    [".5", 0.5],
    ["1,200", 1200],
    ["$5.65", 5.65],
    [" 7 ", 7],
    ["1/0", null],
    ["", null],
    ["nine", null],
  ];
  const parseFailures = [];
  for (const file of [hubFile, ...UNITS.map(pageFile)]) {
    const all = scripts(file);
    const utils = all.filter((c) => c.includes("function parseNum("));
    assert.equal(utils.length, 1, `${file}: one parseNum`);
    const RX = loadRX([...utils, ...all.filter((c) => c.includes("pure answer checkers"))]);
    const wrong = [];
    for (const [typed, want] of TYPED) {
      const got = RX.parseNum(typed);
      const graded = RX.check({ type: "num", answer: want ?? 0 }, typed).correct;
      if (got !== want || graded !== (want !== null))
        wrong.push(`${JSON.stringify(typed)} -> ${got} (want ${want})`);
    }
    if (wrong.length) parseFailures.push(`${file}: ${wrong.join("; ")}`);
  }

  /* ---- surfaces and tasks ---- */
  const norm = (code) =>
    code
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/^\s*\/\/.*$/gm, "")
      .replace(/\s+/g, "")
      .replace(/"/g, "'")
      .replace(/,([\])}])/g, "$1");
  const hubNorm = new Set(hub.map(norm));
  const surfaces = {};
  const pages = {};
  const tasks = [];
  const addTasks = (surface, unit, keys) => {
    for (const key of keys)
      for (const variant of Object.keys(VARIANTS)) tasks.push({ surface, unit, key, variant });
  };

  for (const u of UNITS) {
    const meta = one(new RegExp(String.raw`^\s*/\* Unit ${u} — `));
    const pack = readFileSync(join(root, `review-expeditions/packs/u${u}.js`), "utf8");
    surfaces[`hub-u${u}`] = [...core, meta, pack];
    const RX = loadRX(surfaces[`hub-u${u}`]);
    const keys = RX.G.keys();
    const defines = pack.match(/G\.define\(/g).length;
    assert.ok(keys.length >= defines, `u${u}: ${keys.length} generators for ${defines} defines`);

    // Every generator a mission names exists, and no mission passes an untested option.
    const visit = (x) => {
      if (Array.isArray(x)) return x.forEach(visit);
      if (typeof x === "string") return assert.ok(keys.includes(x), `u${u}: unknown ${x}`);
      if (x && typeof x === "object")
        for (const opt of Object.keys(x))
          assert.ok(["hard", "xp"].includes(opt), `u${u}: add a variant for option "${opt}"`);
    };
    RX.ZONES.forEach((z) => z.missions.forEach((m) => visit(m.gens ?? [])));
    addTasks(`hub-u${u}`, u, keys);

    const all = scripts(pageFile(u));
    const end = all.findIndex((c) => c.includes("Review Expeditions — save state"));
    assert.ok(end > 0, `u${u} page: save-state script not found`);
    const page = all.slice(0, end);
    pages[u] = page;
    const packNorm = norm(pack);
    const running = {};
    const own = [];
    let sharedDrift = false;
    let registered = [];
    for (const code of page) {
      new Function("window", code)(running);
      const now = running.RX?.G?.keys() ?? [];
      const added = now.filter((k) => !registered.includes(k));
      registered = now;
      const n = norm(code);
      if (/^window\.RX_CONFIG=/.test(n) || hubNorm.has(n) || packNorm.includes(n)) continue;
      if (added.length) own.push(...added);
      else sharedDrift = true;
    }
    assert.deepEqual([...registered].sort(), [...keys].sort(), `u${u}: page and pack generators`);
    if (sharedDrift || own.length) {
      surfaces[`page-u${u}`] = page;
      addTasks(`page-u${u}`, u, sharedDrift ? keys : own);
      console.log(
        `u${u} page differs from the pack; also sweeping ${sharedDrift ? keys.length : own.length} page generators`,
      );
    }
  }

  /* ---- pinned seeds ---- */
  const pinFailures = [];
  let pinned = 0;
  for (const [u, key, variant, seeds] of PINS) {
    const id = `u${u}:${key}`;
    for (const [surface, sources] of [
      [`hub-u${u}`, surfaces[`hub-u${u}`]],
      [`page-u${u}`, pages[u]],
    ]) {
      const RX = loadRX(sources);
      for (const seed of seeds) {
        pinned++;
        const hit = probe(RX, id, key, variant, seed).defects.find((d) => intendedIndex(id, d) < 0);
        if (hit)
          pinFailures.push(
            `${surface} ${key} [${variant}] seed ${seed} ${hit[0]}: "${hit[1]}" vs "${hit[2]}"`,
          );
      }
    }
  }

  /* ---- sweep ---- */
  const started = Date.now();
  const size = Math.max(1, Math.min(4, availableParallelism() - 2));
  const results = await runTasks(surfaces, tasks, size);
  assert.equal(results.length, tasks.length, "every task reported");

  /* ---- report ---- */
  const used = new Set();
  const failures = [];
  for (const { surface, key, variant, seeds, found } of results)
    for (const hit of found) {
      if (hit.listed >= 0) used.add(hit.listed);
      else
        failures.push(
          `${surface} ${key} [${variant}] ${hit.rule}: ${hit.count}/${seeds}, seed ${hit.seed}: keyed "${hit.keyed.slice(0, 90)}" vs "${hit.other.slice(0, 90)}"`,
        );
    }
  INTENDED.forEach((e, i) => {
    console.log(`intended ${e.rule} ${e.id}: ${e.why}${used.has(i) ? "" : " (UNUSED)"}`);
  });
  const full = results.filter((r) => r.seeds === SEEDS).length;
  console.log(`${pinned} pinned cases, ${pinFailures.length} defective`);
  console.log(
    `${full} variants × ${SEEDS} seeds, ${results.length - full} without choices × ${NO_CHOICE_SEEDS}, in ${Math.round((Date.now() - started) / 1000)}s`,
  );
  if (parseFailures.length)
    console.error(
      `\nparseNum misreads in ${parseFailures.length} files:\n${parseFailures.join("\n")}`,
    );
  if (failures.length)
    console.error(`\n${failures.length} duplicate-option findings:\n${failures.sort().join("\n")}`);
  if (pinFailures.length)
    console.error(`\n${pinFailures.length} pinned-seed findings:\n${pinFailures.join("\n")}`);
  assert.equal(parseFailures.length, 0, "typed numbers are read correctly");
  assert.equal(pinFailures.length, 0, "pinned seeds stay fixed");
  assert.equal(failures.length, 0, "no option duplicates a keyed option");
  // A rare pair may not show up in the small sample, so only the deep run insists.
  if (DEEP) assert.equal(used.size, INTENDED.length, "remove unused INTENDED entries");
}
