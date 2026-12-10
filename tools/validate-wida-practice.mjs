#!/usr/bin/env node
// Gate for the WIDA Practice Tests forms: access-practice-lab/content/wida/<cluster>/{form,listening,reading,
// speaking,writing}.json. Contract: access-practice-lab/WIDA-PRACTICE.md (v2, the ACCESS Online design).
// Self-tests its detectors on broken fixtures first, then sweeps; a sweep of zero files fails.
//   node tools/validate-wida-practice.mjs                 every cluster, every domain
//   node tools/validate-wida-practice.mjs 6-8             one cluster
//   node tools/validate-wida-practice.mjs 6-8 reading     one cluster, one domain
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const LAB = join(ROOT, "access-practice-lab");
export const CLUSTERS = ["K", "1", "2-3", "4-5", "6-8"];
export const FILES = ["form", "listening", "reading", "speaking", "writing"];
const PREFIX = { K: "K-", 1: "1-", "2-3": "23-", "4-5": "45-", "6-8": "68-", "9-12": "912-" };
const STANDARDS = ["SIL", "LoLA", "LoMa", "LoSc", "LoSS"];
const CONTENT_STDS = ["LoLA", "LoMa", "LoSc", "LoSS"];
const KEY_USES = ["narrate", "inform", "explain", "argue"];
export const STAGES = { listening: 8, reading: 10 };
export const LADDER = { A: [1, 2, 3], B: [2, 3, 4], C: [3, 4, 5] };
const ENTRY_LADDER = { 1: [1, 2, 3], 2: [2, 3, 4] };
const SPEAK_LEVELS = { pl1: 1, pl3: 3, pl5: 5 };

const str = (v) => typeof v === "string" && v.trim().length > 0;
const early = (cluster) => cluster === "1" || cluster === "2-3";

function checkPicture(p, where, errs, fileExists) {
  if (p == null) return;
  if (!str(p.alt)) errs.push(`${where}: picture needs alt text`);
  if (p.svg) {
    if (!/^pictures\/wida\/[\w-]+\.svg$/.test(p.svg))
      errs.push(`${where}: picture.svg must be pictures/wida/<name>.svg`);
    else if (!fileExists(p.svg)) errs.push(`${where}: picture file missing ${p.svg}`);
  } else if (!Array.isArray(p.emoji) || !p.emoji.length)
    errs.push(`${where}: picture needs svg or emoji[]`);
}

function optionCount(domain, cluster, level) {
  if (domain === "listening" || early(cluster)) return 3;
  return level <= 2 ? 3 : 4;
}

function checkItem(item, w, domain, cluster, errs, ids, fileExists, wantLevel) {
  if (!str(item?.id)) return errs.push(`${w}: item id missing`);
  w = `${w}/${item.id}`;
  if (ids.has(item.id)) errs.push(`${w}: duplicate id`);
  ids.add(item.id);
  if (!["mc", "picture"].includes(item.type)) errs.push(`${w}: type must be mc|picture`);
  if (!str(item.stem)) errs.push(`${w}: stem missing`);
  if (!str(item.rationale)) errs.push(`${w}: rationale missing`);
  if (!KEY_USES.includes(item.keyUse)) errs.push(`${w}: keyUse must be ${KEY_USES.join("|")}`);
  if (wantLevel != null && item.targetLevel !== wantLevel)
    errs.push(`${w}: targetLevel must be ${wantLevel}, is ${item.targetLevel}`);
  if (!Number.isInteger(item.targetLevel) || item.targetLevel < 1 || item.targetLevel > 6)
    errs.push(`${w}: targetLevel 1-6`);
  if (
    item.audio != null &&
    (domain !== "listening" || !Array.isArray(item.audio) || !item.audio.every(str))
  )
    errs.push(`${w}: audio is a Listening-only array of lines`);
  const opts = Array.isArray(item.options) ? item.options : [];
  const want = optionCount(domain, cluster, item.targetLevel);
  if (opts.length !== want)
    errs.push(`${w}: needs ${want} options for PL ${item.targetLevel}, has ${opts.length}`);
  const optIds = opts.map((o) => o.id);
  if (new Set(optIds).size !== optIds.length) errs.push(`${w}: duplicate option ids`);
  if (
    new Set(
      opts.map((o) =>
        String(o.text || "")
          .toLowerCase()
          .trim(),
      ),
    ).size !== opts.length
  )
    errs.push(`${w}: duplicate option text`);
  for (const o of opts) {
    if (!str(o.id) || !str(o.text)) errs.push(`${w}: every option needs id and text`);
    if (item.type === "picture" && !str(o.emoji) && !str(o.svg))
      errs.push(`${w}: picture option ${o.id} needs emoji or svg`);
    if (o.svg && !fileExists(o.svg)) errs.push(`${w}: option picture missing ${o.svg}`);
  }
  if (!optIds.includes(item.answer)) errs.push(`${w}: answer "${item.answer}" is not an option id`);
}

export function checkRouted(data, domain, cluster, fileExists = () => true, ids = new Set()) {
  const errs = [];
  const nStages = STAGES[domain];
  const folders = Array.isArray(data?.folders) ? data.folders : [];
  const want = 2 + (nStages - 2) * 3;
  if (folders.length !== want) errs.push(`${domain}: needs ${want} folders, has ${folders.length}`);
  const practice = Array.isArray(data?.practice) ? data.practice : [];
  if (practice.length < 1 || practice.length > 2) errs.push(`${domain}: needs 1-2 practice items`);
  for (const p of practice) {
    checkItem(p, `${domain}/practice`, domain, cluster, errs, ids, fileExists, null);
    if (
      domain === "listening" &&
      (!Array.isArray(p.script) || !p.script.every(str) || !p.script.length)
    )
      errs.push(`${domain}/practice/${p.id}: practice item needs script[]`);
  }
  for (let stage = 1; stage <= nStages; stage += 1) {
    const here = folders.filter((f) => f.stage === stage);
    const levels = here
      .map((f) => f.level)
      .sort()
      .join();
    const expect = stage <= 2 ? "entry" : "A,B,C";
    if (levels !== expect)
      errs.push(`${domain}: stage ${stage} must hold ${expect}, holds ${levels || "nothing"}`);
    if (stage <= 2 && here[0] && here[0].standard !== "SIL")
      errs.push(`${domain}: entry stage ${stage} must be SIL`);
    if (stage > 2 && new Set(here.map((f) => f.standard)).size > 1)
      errs.push(`${domain}: stage ${stage} A/B/C folders must share one standard`);
  }
  const routedStds = new Set(folders.filter((f) => f.stage > 2).map((f) => f.standard));
  for (const s of CONTENT_STDS)
    if (!routedStds.has(s)) errs.push(`${domain}: routed stages never use ${s}`);
  const answers = {};
  for (const f of folders) {
    const w = `${domain}/${f.id || "?"}`;
    if (!str(f.id) || !f.id.startsWith(PREFIX[cluster] || "~"))
      errs.push(`${w}: id must start with ${PREFIX[cluster]}`);
    if (ids.has(f.id)) errs.push(`${w}: duplicate id`);
    ids.add(f.id);
    if (!STANDARDS.includes(f.standard)) errs.push(`${w}: standard must be ${STANDARDS.join("|")}`);
    if (!str(f.theme) || !str(f.intro)) errs.push(`${w}: theme and intro required`);
    checkPicture(f.picture, w, errs, fileExists);
    if (domain === "listening") {
      if (!Array.isArray(f.script) || f.script.length < 2 || !f.script.every(str))
        errs.push(`${w}: script needs 2+ speaker lines`);
      if (f.passage) errs.push(`${w}: Listening folders have a script, not a passage`);
    } else {
      if (
        !str(f.passage?.title) ||
        !Array.isArray(f.passage?.paragraphs) ||
        !f.passage.paragraphs.length ||
        !f.passage.paragraphs.every(str)
      )
        errs.push(`${w}: passage needs title and paragraphs`);
      if (f.script) errs.push(`${w}: Reading folders have a passage, not a script`);
    }
    const items = Array.isArray(f.items) ? f.items : [];
    if (items.length !== 3) errs.push(`${w}: needs exactly 3 items, has ${items.length}`);
    const ladder = f.level === "entry" ? ENTRY_LADDER[f.stage] : LADDER[f.level];
    items.forEach((item, i) => {
      checkItem(item, w, domain, cluster, errs, ids, fileExists, ladder?.[i]);
      if (str(item?.answer)) answers[item.answer] = (answers[item.answer] || 0) + 1;
    });
  }
  const total = Object.values(answers).reduce((a, b) => a + b, 0);
  for (const [k, n] of Object.entries(answers))
    if (total >= 12 && n / total > 0.42)
      errs.push(`${domain}: answer "${k}" is right on ${n}/${total} items (over 42%)`);
  return errs;
}

// ---------- rigor: the item-writing tells that make a form easy ----------
export const normText = (t) =>
  String(t)
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export const wordsIn = (t) => (normText(t) ? normText(t).split(" ").length : 0);
/** Minimum stimulus words for B and C folders, by domain and cluster. */
export const MIN_WORDS = {
  reading: {
    entry: { 1: 35, "2-3": 70, "4-5": 100, "6-8": 120 },
    A: { 1: 25, "2-3": 45, "4-5": 65, "6-8": 85 },
    B: { 1: 55, "2-3": 120, "4-5": 190, "6-8": 250 },
    C: { 1: 85, "2-3": 190, "4-5": 280, "6-8": 360 },
  },
  listening: {
    entry: { 1: 60, "2-3": 100, "4-5": 120, "6-8": 140 },
    A: { 1: 40, "2-3": 80, "4-5": 95, "6-8": 105 },
    B: { 1: 55, "2-3": 110, "4-5": 145, "6-8": 195 },
    C: { 1: 75, "2-3": 155, "4-5": 205, "6-8": 260 },
  },
};
export const RIGOR = { longestKeyMax: 0.25, verbatimKeyMax: 0.1, shortOptionRatio: 0.45 };

/** Findings that make a routed domain easier than its target levels say. */
export function checkRigor(data, domain, cluster) {
  const errs = [];
  const folders = Array.isArray(data?.folders) ? data.folders : [];
  let n = 0;
  let longest = 0;
  let hi = 0;
  let verbatim = 0;
  for (const f of folders) {
    const text =
      domain === "listening" ? (f.script || []).join(" ") : (f.passage?.paragraphs || []).join(" ");
    const min = MIN_WORDS[domain]?.[f.level]?.[cluster];
    if (min && wordsIn(text) < min)
      errs.push(
        `${domain}/${f.id}: a ${f.level} folder needs at least ${min} words of ${domain === "listening" ? "script" : "passage"}, has ${wordsIn(text)}`,
      );
    for (const it of f.items || []) {
      const opts = it.options || [];
      const key = opts.find((o) => o.id === it.answer);
      if (!key) continue;
      n += 1;
      const lens = opts.map((o) => String(o.text).length);
      const max = Math.max(...lens);
      if (key.text.length === max && lens.filter((x) => x === max).length === 1) longest += 1;
      if (it.targetLevel >= 3) {
        hi += 1;
        const hay = normText(`${text} ${(it.audio || []).join(" ")}`);
        if (wordsIn(key.text) >= 2 && hay.includes(normText(key.text))) verbatim += 1;
        if (it.type !== "picture" && lens.some((x) => x < max * RIGOR.shortOptionRatio))
          errs.push(
            `${domain}/${it.id}: a PL ${it.targetLevel} item has a throwaway short choice (under ${Math.round(RIGOR.shortOptionRatio * 100)}% of the longest)`,
          );
      }
    }
  }
  if (n && longest / n > RIGOR.longestKeyMax)
    errs.push(
      `${domain}: the right answer is the longest choice on ${longest}/${n} items (${Math.round((100 * longest) / n)}%, max ${RIGOR.longestKeyMax * 100}%)`,
    );
  if (hi && verbatim / hi > RIGOR.verbatimKeyMax)
    errs.push(
      `${domain}: on PL 3+ items the right answer is copied word for word from the text on ${verbatim}/${hi} (${Math.round((100 * verbatim) / hi)}%, max ${RIGOR.verbatimKeyMax * 100}%)`,
    );
  return errs;
}

/** Speaking and Writing rigor: rich input, demanding top tasks, and top samples that model extended language. */
export const SW_MIN = {
  speakIntro: { 1: 40, "2-3": 60, "4-5": 80, "6-8": 100 },
  speakTopSample: { 1: 25, "2-3": 40, "4-5": 55, "6-8": 70 },
  writeStimA: { 1: 30, "2-3": 50, "4-5": 80, "6-8": 100 },
  writeStimBC: { 1: 50, "2-3": 90, "4-5": 150, "6-8": 200 },
  writeTopAnchorBC: { 1: 40, "2-3": 70, "4-5": 120, "6-8": 170 },
  // Picture-sequence tasks carry their input in the pictures, so the printed source is shorter.
  writeSeq: { tierA: 45, tierBC: 100 },
  writeSeqTopAnchorBC: 130,
};
const REASONING =
  /\b(why|because|explain|reason|convince|persuade|compare|contrast|predict|what would happen|evidence|agree|disagree|best|should)\b/i;
export function checkSpeakingRigor(data, cluster) {
  const errs = [];
  for (const f of data?.folders || []) {
    const intro = (f.intro || []).join(" ");
    if (wordsIn(intro) < SW_MIN.speakIntro[cluster])
      errs.push(
        `speaking/${f.id}: intro needs at least ${SW_MIN.speakIntro[cluster]} words of input, has ${wordsIn(intro)}`,
      );
    for (const t of f.tasks || []) {
      if (t.level === "pl5" && !REASONING.test(t.prompt))
        errs.push(
          `speaking/${t.id}: the PL 5 prompt must ask for reasoning (why, explain, compare, convince, predict, evidence...)`,
        );
      if (t.level === "pl5") {
        const top = String(t.exemplars?.["6"] || t.exemplars?.["5"] || "");
        if (wordsIn(top) < SW_MIN.speakTopSample[cluster])
          errs.push(
            `speaking/${t.id}: the top sample answer needs at least ${SW_MIN.speakTopSample[cluster]} words, has ${wordsIn(top)}`,
          );
      }
    }
  }
  return errs;
}
export function checkWritingRigor(data, cluster) {
  const errs = [];
  for (const [key, min] of [
    ["tierA", SW_MIN.writeStimA],
    ["tierBC", SW_MIN.writeStimBC],
  ])
    for (const t of data?.[key] || []) {
      const stim = (t.stimulus || []).join(" ");
      const seq = t.format === "sequence";
      const need = seq ? SW_MIN.writeSeq[key] : min[cluster];
      if (wordsIn(stim) < need)
        errs.push(
          `writing/${t.id}: the source material needs at least ${need} words, has ${wordsIn(stim)}`,
        );
      if (key === "tierBC") {
        const lv = Object.keys(t.anchors || {})
          .map(Number)
          .sort((a, b) => b - a)[0];
        const top = String(t.anchors?.[lv] || "");
        const topMin = seq ? SW_MIN.writeSeqTopAnchorBC : SW_MIN.writeTopAnchorBC[cluster];
        if (wordsIn(top) < topMin)
          errs.push(
            `writing/${t.id}: the top anchor needs at least ${topMin} words, has ${wordsIn(top)}`,
          );
      }
    }
  return errs;
}

export function checkSpeaking(data, cluster, fileExists = () => true, ids = new Set()) {
  const errs = [];
  const folders = Array.isArray(data?.folders) ? data.folders : [];
  if (folders.length !== 3) return ["speaking: needs exactly 3 folders"];
  const stds = folders.map((f) => f.standard);
  if (!stds.includes("SIL")) errs.push("speaking: one folder must be SIL");
  if (!stds.some((s) => s === "LoMa" || s === "LoSc"))
    errs.push("speaking: one folder must be LoMa or LoSc");
  if (!stds.some((s) => s === "LoLA" || s === "LoSS"))
    errs.push("speaking: one folder must be LoLA or LoSS");
  for (const f of folders) {
    const w = `speaking/${f.id || "?"}`;
    if (!str(f.id) || !f.id.startsWith(PREFIX[cluster] || "~")) errs.push(`${w}: id prefix`);
    if (ids.has(f.id)) errs.push(`${w}: duplicate id`);
    ids.add(f.id);
    if (!str(f.theme) || !Array.isArray(f.intro) || !f.intro.length || !f.intro.every(str))
      errs.push(`${w}: theme and intro[] required`);
    checkPicture(f.picture, w, errs, fileExists);
    const tasks = Array.isArray(f.tasks) ? f.tasks : [];
    if (tasks.map((t) => t.level).join() !== "pl1,pl3,pl5")
      errs.push(`${w}: tasks must be [pl1, pl3, pl5]`);
    for (const t of tasks) {
      const tw = `${w}/${t.id || "?"}`;
      if (ids.has(t.id)) errs.push(`${tw}: duplicate id`);
      ids.add(t.id);
      if (t.targetLevel !== SPEAK_LEVELS[t.level])
        errs.push(`${tw}: ${t.level} targets PL ${SPEAK_LEVELS[t.level]}`);
      if (!KEY_USES.includes(t.keyUse)) errs.push(`${tw}: keyUse`);
      for (const k of ["modelQuestion", "modelResponse", "prompt"])
        if (!str(t[k])) errs.push(`${tw}: ${k} required`);
      if (!(t.responseSeconds >= 20 && t.responseSeconds <= 120))
        errs.push(`${tw}: responseSeconds 20-120`);
      if (!Array.isArray(t.lookFor) || t.lookFor.length < 2) errs.push(`${tw}: lookFor needs 2+`);
      const ex = Object.keys(t.exemplars || {}).map(Number);
      const okEx =
        t.level === "pl1"
          ? ex.length >= 2 && ex.every((n) => n >= 1 && n <= 2)
          : ex.length === 3 && ex.every((n) => Math.abs(n - t.targetLevel) <= 1);
      if (!okEx) errs.push(`${tw}: exemplars must be the levels around PL ${t.targetLevel}`);
      if (Object.values(t.exemplars || {}).some((v) => !str(v)))
        errs.push(`${tw}: exemplar text required`);
    }
  }
  return errs;
}

export function checkWriting(data, cluster, fileExists = () => true, ids = new Set()) {
  const errs = [];
  const want = {
    tierA: [["LoLA"], ["LoSc"]],
    tierBC: [
      ["LoLA", "LoSS"],
      ["LoMa", "LoSc"],
    ],
  };
  for (const [key, tier] of [
    ["tierA", "A"],
    ["tierBC", "BC"],
  ]) {
    const tasks = data?.[key];
    // Grades 6-8 test three picture-sequence tasks; every other cluster tests the 2 core tasks.
    const seqOnly = cluster === "6-8";
    if (!Array.isArray(tasks) || tasks.length !== (seqOnly ? 3 : 2)) {
      errs.push(`writing.${key}: needs exactly ${seqOnly ? "3 picture-sequence" : "2"} tasks`);
      continue;
    }
    tasks.forEach((t, i) => {
      if (seqOnly) {
        // Extra tasks (grades 6-8): "describe what is happening" over a numbered picture sequence.
        const sw = `writing/${t.id || "?"}`;
        if (t.format !== "sequence") errs.push(`${sw}: tasks must have format "sequence"`);
        if (!t.picture?.svg) errs.push(`${sw}: a sequence task needs a picture.svg`);
        if (
          !Array.isArray(t.standards) ||
          !t.standards.includes("LoSc") ||
          t.standards.some((x) => !["LoSc", "LoMa"].includes(x))
        )
          errs.push(`${sw}: sequence standards must be LoSc, optionally with LoMa`);
      } else if (t.format != null)
        errs.push(`writing/${t.id || "?"}: only tasks after the first 2 may set a format`);
      const w = `writing/${t.id || "?"}`;
      if (!str(t.id) || !t.id.startsWith(PREFIX[cluster] || "~")) errs.push(`${w}: id prefix`);
      if (ids.has(t.id)) errs.push(`${w}: duplicate id`);
      ids.add(t.id);
      if (t.tier !== tier) errs.push(`${w}: tier must be "${tier}"`);
      if (!seqOnly && JSON.stringify(t.standards) !== JSON.stringify(want[key][i]))
        errs.push(`${w}: standards must be ${JSON.stringify(want[key][i])}`);
      if (!KEY_USES.includes(t.keyUse)) errs.push(`${w}: keyUse`);
      for (const k of ["title", "directions", "prompt"])
        if (!str(t[k])) errs.push(`${w}: ${k} required`);
      if (t.model != null && !str(t.model)) errs.push(`${w}: model must be text when present`);
      if (!Array.isArray(t.stimulus) || !t.stimulus.every(str))
        errs.push(`${w}: stimulus must be an array of strings`);
      if (!Array.isArray(t.planning) || t.planning.length < 2) errs.push(`${w}: planning needs 2+`);
      if (!Array.isArray(t.checklist) || t.checklist.length < 3)
        errs.push(`${w}: checklist needs 3+`);
      if (!(t.suggestedMinutes >= 5 && t.suggestedMinutes <= 45))
        errs.push(`${w}: suggestedMinutes 5-45`);
      checkPicture(t.picture, w, errs, fileExists);
      const lv = Object.keys(t.anchors || {})
        .map(Number)
        .sort((a, b) => a - b);
      if (lv.length !== 3 || lv[2] - lv[0] !== 2)
        errs.push(`${w}: anchors need three consecutive levels`);
      else if (tier === "A" && (lv[0] < 1 || lv[2] > 4))
        errs.push(`${w}: Tier A anchors stay within 1-4`);
      else if (tier === "BC" && (lv[0] < 2 || lv[2] > 6))
        errs.push(`${w}: Tier B/C anchors stay within 2-6`);
      if (Object.values(t.anchors || {}).some((v) => !str(v)))
        errs.push(`${w}: anchor text required`);
    });
  }
  return errs;
}

export function checkMeta(data, cluster) {
  const errs = [];
  if (data?.cluster !== cluster) errs.push(`form: cluster must be "${cluster}"`);
  if (!Array.isArray(data?.grades) || !data.grades.length) errs.push("form: grades[] required");
  if (!str(data?.title)) errs.push("form: title required");
  if (data?.writingMode !== (early(cluster) ? "paper" : "keyboard"))
    errs.push(`form: writingMode must be "${early(cluster) ? "paper" : "keyboard"}"`);
  return errs;
}

export function checkKinder(d, fileExists = () => true) {
  const errs = [];
  const ids = new Set();
  const id = (x, w) => {
    if (!str(x)) errs.push(`${w}: id missing`);
    else if (!x.startsWith("K-")) errs.push(`${w}: id must start with K-`);
    else if (ids.has(x)) errs.push(`${w}: duplicate id ${x}`);
    ids.add(x);
  };
  const point = (it, w, reading = false) => {
    id(it?.id, w);
    if (!str(it?.say)) errs.push(`${w}: say required`);
    const opts = it?.options || [];
    if (opts.length < 3 || opts.length > 4) errs.push(`${w}: 3-4 options`);
    for (const o of opts) {
      if (!str(o.id) || !str(o.text)) errs.push(`${w}: option id/text`);
      if (!reading && !str(o.emoji) && !str(o.svg))
        errs.push(`${w}: listening option needs emoji or svg`);
      if (o.svg && !fileExists(o.svg)) errs.push(`${w}: missing ${o.svg}`);
    }
    if (!opts.some((o) => o.id === it?.answer)) errs.push(`${w}: answer not an option`);
    if (!(it?.targetLevel >= 1 && it?.targetLevel <= 5)) errs.push(`${w}: targetLevel 1-5`);
    if (!str(it?.rationale)) errs.push(`${w}: rationale`);
    checkPicture(it?.picture, w, errs, fileExists);
  };
  if (d?.cluster !== "K") errs.push("cluster must be K");
  if (!str(d?.title) || !str(d?.theme)) errs.push("title and theme required");
  const pages = d?.story?.pages || [];
  if (!str(d?.story?.title) || pages.length < 6 || pages.length > 10)
    errs.push("story needs a title and 6-10 pages");
  pages.forEach((p, i) => {
    if (!str(p.text)) errs.push(`story page ${i + 1}: text`);
    checkPicture(p.picture, `story page ${i + 1}`, errs, fileExists);
  });
  const ls = d?.listenSpeak || {};
  if (!str(ls.model?.say) || !(ls.model?.options || []).some((o) => o.id === ls.model?.answer))
    errs.push("listenSpeak.model needs say, options and answer");
  const rounds = ls.rounds || [];
  if (rounds.length < 3 || rounds.length > 4) errs.push("listenSpeak needs 3-4 rounds");
  for (const r of rounds) {
    id(r.id, "round");
    if ((r.listening || []).length < 3 || (r.listening || []).length > 4)
      errs.push(`${r.id}: 3-4 listening items`);
    if ((r.speaking || []).length < 1 || (r.speaking || []).length > 2)
      errs.push(`${r.id}: 1-2 speaking items`);
    (r.listening || []).forEach((it) => point(it, `${r.id}/listening`));
    for (const it of r.speaking || []) {
      id(it.id, `${r.id}/speaking`);
      for (const k of ["say", "expect"]) if (!str(it[k])) errs.push(`${r.id}/${it.id}: ${k}`);
      if (!str(it.exemplars?.meets) || !str(it.exemplars?.approaches))
        errs.push(`${r.id}/${it.id}: exemplars meets/approaches`);
      if (!(it.targetLevel >= 1 && it.targetLevel <= 5)) errs.push(`${r.id}/${it.id}: targetLevel`);
      checkPicture(it.picture, `${r.id}/${it.id}`, errs, fileExists);
    }
    if (!Number.isInteger(r.stopIfFewerThan)) errs.push(`${r.id}: stopIfFewerThan`);
  }
  const w = d?.writing || {};
  if (!str(w.warmup?.say) || !str(w.name?.say)) errs.push("writing warmup and name need say");
  const sets = w.sets || [];
  if (sets.map((s) => s.level).join() !== "1,1,2,2")
    errs.push("writing sets must be levels 1,1,2,2");
  for (const s of sets) {
    id(s.id, "writing set");
    if ((s.items || []).length !== 3) errs.push(`${s.id}: 3 items`);
    for (const it of s.items || []) {
      id(it.id, s.id);
      if (!str(it.say) || !str(it.expect)) errs.push(`${s.id}/${it.id}: say and expect`);
      checkPicture(it.picture, `${s.id}/${it.id}`, errs, fileExists);
    }
    if (!Number.isInteger(s.stopIfFewerThan)) errs.push(`${s.id}: stopIfFewerThan`);
  }
  const ext = w.extended || {};
  id(ext.id, "writing extended");
  if (
    !str(ext.say) ||
    !str(ext.starter) ||
    !Array.isArray(ext.wordBank) ||
    Object.keys(ext.anchors || {}).length < 3
  )
    errs.push("writing.extended needs say, starter, wordBank, 3 anchors");
  checkPicture(ext.picture, "writing extended", errs, fileExists);
  const rd = d?.reading || {};
  if (rd.model) point(rd.model, "reading model", true);
  else errs.push("reading.model required");
  const rsets = rd.sets || [];
  if (rsets.length < 3 || rsets.length > 4) errs.push("reading needs 3-4 sets");
  for (const s of rsets) {
    id(s.id, "reading set");
    if ((s.items || []).length !== 3) errs.push(`${s.id}: 3 items`);
    (s.items || []).forEach((it) => point(it, s.id, true));
    if (!Number.isInteger(s.stopIfFewerThan)) errs.push(`${s.id}: stopIfFewerThan`);
  }
  // Rigor: later rounds and sets ask for more than naming.
  const avg = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
  const lateSay = rounds.slice(-2).flatMap((r) => (r.listening || []).map((it) => wordsIn(it.say)));
  if (avg(lateSay) < 8)
    errs.push(
      `listenSpeak: the last two rounds' listening directions average ${avg(lateSay).toFixed(1)} words (need 8+: prepositions, actions, sequence, why)`,
    );
  const lateOpts = rsets
    .slice(-2)
    .flatMap((st) =>
      (st.items || []).flatMap((it) => (it.options || []).map((o) => wordsIn(o.text))),
    );
  if (avg(lateOpts) < 4)
    errs.push(
      `reading: the last two sets' choices average ${avg(lateOpts).toFixed(1)} words (need 4+: sentences, not single words)`,
    );
  const extTop =
    Object.entries(ext.anchors || {}).sort((a, b) => Number(b[0]) - Number(a[0]))[0]?.[1] || "";
  if (wordsIn(extTop) < 12)
    errs.push(`writing.extended: the top anchor needs 12+ words, has ${wordsIn(extTop)}`);
  return errs;
}

export function checkFile(file, data, cluster, fileExists, ids = new Set()) {
  if (cluster === "K") return checkKinder(data, fileExists);
  if (file === "form") return checkMeta(data, cluster);
  if (file === "speaking")
    return [...checkSpeaking(data, cluster, fileExists, ids), ...checkSpeakingRigor(data, cluster)];
  if (file === "writing")
    return [...checkWriting(data, cluster, fileExists, ids), ...checkWritingRigor(data, cluster)];
  return [...checkRouted(data, file, cluster, fileExists, ids), ...checkRigor(data, file, cluster)];
}

// ---------- self-test ----------
function fixtureRouted(domain, cluster = "6-8") {
  const n = STAGES[domain];
  const std = (s) => (s <= 2 ? "SIL" : CONTENT_STDS[(s - 3) % 4]);
  const item = (id, lvl, k) => ({
    id,
    type: "mc",
    stem: "Q?",
    targetLevel: lvl,
    keyUse: "inform",
    rationale: "r",
    answer: "abc"[k % 3],
    options: Array.from({ length: optionCount(domain, cluster, lvl) }, (_, i) => ({
      id: "abcd"[i],
      text: `c${i}`,
    })),
  });
  const folder = (stage, level) => {
    const id = `68-${domain[0]}-s${stage}-${level}`;
    const ladder = level === "entry" ? ENTRY_LADDER[stage] : LADDER[level];
    return {
      id,
      stage,
      level,
      standard: std(stage),
      theme: "t",
      intro: "i",
      ...(domain === "listening"
        ? { script: ["Teacher: a", "Boy: b"] }
        : { passage: { title: "p", paragraphs: ["x"] } }),
      items: ladder.map((lvl, k) => item(`${id}-${k}`, lvl, stage + k)),
    };
  };
  const folders = [];
  for (let s = 1; s <= n; s += 1)
    for (const l of s <= 2 ? ["entry"] : ["A", "B", "C"]) folders.push(folder(s, l));
  const practice = [
    {
      ...item(`68-${domain[0]}-p1`, 2, 0),
      ...(domain === "listening" ? { script: ["Narrator: hi"] } : {}),
    },
  ];
  return { practice, folders };
}
function fixtureSpeaking() {
  const task = (id, level, t) => ({
    id,
    level,
    targetLevel: t,
    keyUse: "explain",
    modelQuestion: "q",
    modelResponse: "r",
    prompt: "p",
    responseSeconds: 45,
    lookFor: ["a", "b"],
    exemplars: t === 1 ? { 1: "a", 2: "b" } : { [t - 1]: "a", [t]: "b", [t + 1]: "c" },
  });
  const sf = (id, s) => ({
    id,
    standard: s,
    theme: "t",
    intro: ["Narrator: hi"],
    tasks: [task(`${id}-1`, "pl1", 1), task(`${id}-3`, "pl3", 3), task(`${id}-5`, "pl5", 5)],
  });
  return { folders: [sf("68-s-1", "SIL"), sf("68-s-2", "LoSc"), sf("68-s-3", "LoLA")] };
}
function fixtureWriting() {
  const wt = (id, tier, standards, anchors) => ({
    id,
    tier,
    standards,
    keyUse: "explain",
    title: "t",
    directions: "d",
    stimulus: ["s"],
    prompt: "p",
    planning: ["a", "b"],
    checklist: ["a", "b", "c"],
    suggestedMinutes: 20,
    anchors,
  });
  return {
    tierA: [
      wt("45-w-a1", "A", ["LoLA"], { 1: "a", 2: "b", 3: "c" }),
      wt("45-w-a2", "A", ["LoSc"], { 1: "a", 2: "b", 3: "c" }),
    ],
    tierBC: [
      wt("45-w-b1", "BC", ["LoLA", "LoSS"], { 3: "a", 4: "b", 5: "c" }),
      wt("45-w-b2", "BC", ["LoMa", "LoSc"], { 3: "a", 4: "b", 5: "c" }),
    ],
  };
}
function fixtureSequence() {
  const wt = (id, tier, standards, anchors) => ({
    id,
    tier,
    format: "sequence",
    standards,
    keyUse: "explain",
    title: "t",
    directions: "d",
    stimulus: ["s"],
    picture: { svg: "pictures/wida/68-sw-seed-to-tree.svg", alt: "a" },
    prompt: "p",
    planning: ["a", "b"],
    checklist: ["a", "b", "c"],
    suggestedMinutes: 20,
    anchors,
  });
  const set = (tier, anchors) => [
    wt(`68-w-${tier}1`, tier, ["LoSc"], anchors),
    wt(`68-w-${tier}2`, tier, ["LoMa", "LoSc"], anchors),
    wt(`68-w-${tier}3`, tier, ["LoSc"], anchors),
  ];
  return {
    tierA: set("A", { 1: "a", 2: "b", 3: "c" }),
    tierBC: set("BC", { 3: "a", 4: "b", 5: "c" }),
  };
}
function selfTest() {
  const yes = () => true;
  const clean = [
    ...checkRouted(fixtureRouted("listening"), "listening", "6-8", yes),
    ...checkRouted(fixtureRouted("reading"), "reading", "6-8", yes),
    ...checkSpeaking(fixtureSpeaking(), "6-8", yes),
    ...checkWriting(fixtureWriting(), "4-5", yes),
    ...checkWriting(fixtureSequence(), "6-8", yes),
    ...checkMeta({ cluster: "6-8", grades: ["6"], title: "T", writingMode: "keyboard" }, "6-8"),
  ];
  if (clean.length)
    throw new Error(`self-test: clean fixtures flagged:\n  ${clean.slice(0, 6).join("\n  ")}`);
  const cases = {
    "wrong answer id": () => {
      const d = fixtureRouted("listening");
      d.folders[0].items[0].answer = "z";
      return checkRouted(d, "listening", "6-8", yes);
    },
    "ladder broken": () => {
      const d = fixtureRouted("reading");
      d.folders[3].items[2].targetLevel = 2;
      return checkRouted(d, "reading", "6-8", yes);
    },
    "missing C folder": () => {
      const d = fixtureRouted("listening");
      d.folders.pop();
      return checkRouted(d, "listening", "6-8", yes);
    },
    "entry not SIL": () => {
      const d = fixtureRouted("reading");
      d.folders[0].standard = "LoMa";
      return checkRouted(d, "reading", "6-8", yes);
    },
    "stage standards differ": () => {
      const d = fixtureRouted("listening");
      d.folders[3].standard = "LoSS";
      return checkRouted(d, "listening", "6-8", yes);
    },
    "4 choices on a PL2 reading item": () => {
      const d = fixtureRouted("reading");
      const it = d.folders[2].items[1];
      it.options.push({ id: "d", text: "extra" });
      return checkRouted(d, "reading", "6-8", yes);
    },
    "4 choices in listening": () => {
      const d = fixtureRouted("listening");
      d.folders[4].items[2].options.push({ id: "d", text: "extra" });
      return checkRouted(d, "listening", "6-8", yes);
    },
    "duplicate id": () => {
      const d = fixtureRouted("reading");
      d.folders[1].items[0].id = d.folders[0].items[0].id;
      return checkRouted(d, "reading", "6-8", yes);
    },
    "missing picture": () => {
      const d = fixtureRouted("listening");
      d.folders[0].picture = { svg: "pictures/wida/nope.svg", alt: "x" };
      return checkRouted(d, "listening", "6-8", () => false);
    },
    "answer skew": () => {
      const d = fixtureRouted("reading");
      for (const f of d.folders) for (const it of f.items) it.answer = "a";
      return checkRouted(d, "reading", "6-8", yes);
    },
    "speaking order": () => {
      const d = fixtureSpeaking();
      d.folders[0].tasks.reverse();
      return checkSpeaking(d, "6-8", yes);
    },
    "writing standards": () => {
      const d = fixtureWriting();
      d.tierBC[1].standards = ["LoSc"];
      return checkWriting(d, "4-5", yes);
    },
    "writing three tasks": () => {
      const d = fixtureWriting();
      d.tierA.push(d.tierA[0]);
      return checkWriting(d, "4-5", yes);
    },
    "sequence task without a picture": () => {
      const d = fixtureWriting();
      d.tierA.push({
        ...d.tierA[0],
        id: `${d.tierA[0].id}-seq`,
        format: "sequence",
        picture: undefined,
      });
      return checkWriting(d, "4-5", yes);
    },
    "paper mode": () =>
      checkMeta({ cluster: "6-8", grades: ["6"], title: "T", writingMode: "paper" }, "6-8"),
  };
  cases["key is the longest choice"] = () => {
    const d = fixtureRouted("listening");
    for (const f of d.folders)
      for (const it of f.items)
        it.options.find((o) => o.id === it.answer).text = "the clearly longest answer choice here";
    return checkRigor(d, "listening", "6-8").filter((e) => e.includes("longest"));
  };
  cases["key copied from the text"] = () => {
    const d = fixtureRouted("reading");
    for (const f of d.folders) {
      f.passage.paragraphs = ["The class planted beans near the window."];
      for (const it of f.items)
        it.options.find((o) => o.id === it.answer).text = "beans near the window";
    }
    return checkRigor(d, "reading", "6-8").filter((e) => e.includes("word for word"));
  };
  cases["short C passage"] = () =>
    checkRigor(fixtureRouted("reading"), "reading", "6-8").filter((e) => e.includes("at least"));
  cases["thin speaking input and PL 5 prompt"] = () => checkSpeakingRigor(fixtureSpeaking(), "6-8");
  cases["thin writing sources"] = () => checkWritingRigor(fixtureWriting(), "4-5");
  for (const [name, run] of Object.entries(cases))
    if (!run().length) throw new Error(`self-test: "${name}" was not caught`);
  return Object.keys(cases).length;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const n = selfTest();
  const args = process.argv.slice(2);
  const clusters = args.filter((a) => CLUSTERS.includes(a));
  const files = args.filter((a) => FILES.includes(a));
  const fileExists = (rel) => existsSync(join(LAB, rel));
  let swept = 0;
  let failed = 0;
  for (const c of clusters.length ? clusters : CLUSTERS) {
    const ids = new Set();
    for (const f of c === "K" ? ["kinder"] : files.length ? files : FILES) {
      const path = join(LAB, "content", "wida", c, `${f}.json`);
      const label = `${c}/${f}`;
      if (!existsSync(path)) {
        console.log(`FAIL ${label}: missing`);
        failed += 1;
        continue;
      }
      let data;
      try {
        data = JSON.parse(readFileSync(path, "utf8"));
      } catch (e) {
        console.log(`FAIL ${label}: ${e.message}`);
        failed += 1;
        continue;
      }
      swept += 1;
      const errs = checkFile(f, data, c, fileExists, ids);
      if (errs.length) {
        failed += 1;
        console.log(`FAIL ${label}: ${errs.length} problem(s)`);
        for (const e of errs.slice(0, 40)) console.log(`  - ${e}`);
      } else console.log(`ok   ${label}`);
    }
  }
  if (!swept) failed += 1;
  console.log(
    `${failed ? "FAIL" : "PASS"} validate:wida-practice (${n} self-tests, ${swept} file(s))`,
  );
  process.exit(failed ? 1 : 0);
}
