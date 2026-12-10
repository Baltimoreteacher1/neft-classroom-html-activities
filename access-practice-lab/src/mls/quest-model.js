// Math Literacy Studio: Language Quest, the pure model behind /math-literacy/quest/<skill>.
//
// One skill, four short stations, one per WIDA language domain, built only from that skill's authored content
// (content/mls/skills/g*.json): Listen (listening.script + listening.tasks), Read (reading text + its questions),
// Speak (the skill's because / but / so sentences and its sentence frames) and Write (the because-sentence rebuilt
// from phrase tiles, then the learner's own sentence). Every station is the mathematics of the skill said in a
// different language domain, so a learner practises the math and the language together.
//
// Rules the view relies on: nothing is timed; a wrong try gets a reason and a retry, never the answer; the language
// support dial changes the scaffolds (text, tile count, word bank), never the mathematics. No DOM here, so
// tools/mls-quest.test.mjs covers all of it.

import { DOMAIN_ORDER } from "./quest-art.js";

/** The order a learner walks: input before output (listen, read), then talk, then write. */
export const STATION_ORDER = ["listen", "read", "speak", "write"];
export const SUPPORTS = ["more", "standard", "extension"];
export const cleanSupport = (s) => (SUPPORTS.includes(s) ? s : "standard");

/** WIDA ELD Standards Framework (2020) Key Language Uses, said for mathematics. Text is { en, es }. */
export const KEY_LANGUAGE_USES = Object.freeze({
  Narrate: {
    en: "Tell what happened in order: the steps you took, first to last.",
    es: "Contar lo que pasó en orden: los pasos que diste, del primero al último.",
  },
  Inform: {
    en: "Give facts: name, define, describe and compare amounts, shapes and data.",
    es: "Dar datos: nombrar, definir, describir y comparar cantidades, figuras y datos.",
  },
  Explain: {
    en: "Tell how or why: how you solved it and why the math works.",
    es: "Decir cómo o por qué: cómo lo resolviste y por qué funcionan las matemáticas.",
  },
  Argue: {
    en: "Make a claim and back it up with evidence; agree or disagree with a strategy.",
    es: "Hacer una afirmación y apoyarla con evidencia; estar de acuerdo o no con una estrategia.",
  },
});

/** The three WIDA dimensions of language a skill's languageDemands already lists. */
export const DIMENSIONS = Object.freeze([
  { key: "vocabulary", en: "Words and phrases", es: "Palabras y frases" },
  { key: "syntax", en: "Sentences", es: "Oraciones" },
  {
    key: "discourse",
    en: "Discourse: how ideas connect",
    es: "Discurso: cómo se conectan las ideas",
  },
]);

/* ------------------------------------------------------------------------------------------------ helpers */
/** Small deterministic PRNG so a skill always shuffles the same way for the same seed (repeatable for teachers). */
function rng(seed) {
  let s = (Number(seed) >>> 0 || 1) ^ 0x9e3779b9;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (str) =>
  [...String(str)].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
function shuffle(list, seed) {
  const r = rng(seed);
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** "Students listen to ..." -> "I listen to ..." (the authored domain notes are written for teachers). */
export function studentize(text) {
  return String(text || "")
    .replace(/^(Students|Children)\s+/, "I ")
    .replace(/\btheir\b/g, "my")
    .replace(/\bthemselves\b/g, "myself")
    .replace(/\bthey\b/g, "I");
}

/* ------------------------------------------------------------------------------------------------ write: tiles */
const TILE_COUNT = { more: 4, standard: 6, extension: 8 };

// A cut never falls right after these (they lean on the next word) ...
const LEANS_FORWARD = new Set(
  "a an the of to by in on at for with than as is are was were be each every per and or this that its their my your out times past plus minus from half".split(
    " ",
  ),
);
// ... and prefers to fall right before these (they start a phrase).
const STARTS_PHRASE = new Set(
  "because but so since when which that where then and by in for with than to i we he she they it is are was were".split(" "),
);
const isNum = (w) => /\d/.test(w);
const bare = (w) => w.toLowerCase().replace(/[^a-z0-9]/g, "");

/** How good a place is "start a new tile at word c". Number phrases ("2 to 3", "4 cups") never split. */
function cutScore(words, c) {
  const prev = words[c - 1];
  const cur = bare(words[c]);
  const next = words[c + 1] || "";
  let s = 0;
  if (/[,;:]$/.test(prev)) s += 4;
  if (STARTS_PHRASE.has(cur)) s += 2;
  if (LEANS_FORWARD.has(bare(prev))) s -= 9;
  // "2 to 3", "15 out of 20", "3 of the 4", "4 cups": a number and the words that measure or pair it stay together
  if (isNum(prev) && (cur === "to" || cur === "out" || cur === "of")) s -= 12;
  if (bare(prev) === "out" && cur === "of") s -= 12;
  if (isNum(prev) && cur !== "and" && /^[a-z]/.test(cur) && !STARTS_PHRASE.has(cur)) s -= 4;
  if (isNum(cur) && LEANS_FORWARD.has(bare(prev))) s -= 2;
  return s;
}

/**
 * Split a sentence into `n` phrase tiles of near-equal length at natural phrase boundaries (after commas, before
 * connectives and prepositions, never inside "2 to 3" or after "the"). "because" always starts a tile, so the tile that
 * carries the reason begins with the connecting word students are learning. Never more tiles than words.
 */
export function chunkSentence(sentence, n) {
  const words = String(sentence).trim().split(/\s+/).filter(Boolean);
  const L = words.length;
  // about one tile per 3 words at most, so a short sentence is never cut into single-word scraps
  const count = Math.max(2, Math.min(n, Math.floor(L / 3)));
  if (L <= count) return words;
  const must = words.findIndex((w) => /^because$/i.test(w)); // "because" starts a tile
  const target = L / count;
  const minLen = L >= 2 * count ? 2 : 1;
  // dp[k][i]: best score for k tiles covering words[0..i); the best cut set overall, not one cut at a time
  const dp = Array.from({ length: count + 1 }, () => new Array(L + 1).fill(-Infinity));
  const from = Array.from({ length: count + 1 }, () => new Array(L + 1).fill(-1));
  dp[0][0] = 0;
  for (let k = 1; k <= count; k++)
    for (let i = 1; i <= L; i++)
      for (let j = 0; j < i; j++) {
        if (dp[k - 1][j] === -Infinity || i - j < minLen) continue;
        if (must > j && must < i) continue;
        const sc = dp[k - 1][j] - 0.8 * (i - j - target) ** 2 + (j > 0 ? cutScore(words, j) : 0);
        if (sc > dp[k][i]) {
          dp[k][i] = sc;
          from[k][i] = j;
        }
      }
  if (dp[count][L] === -Infinity) return [words.slice(0, Math.ceil(L / 2)).join(" "), words.slice(Math.ceil(L / 2)).join(" ")];
  const cuts = [];
  for (let k = count, i = L; k > 0; k--) {
    cuts.unshift(i);
    i = from[k][i];
  }
  const out = [];
  let a = 0;
  for (const b of cuts) {
    out.push(words.slice(a, b).join(" "));
    a = b;
  }
  return out;
}

/** Tiles in a shuffled order that is never already the answer (when more than one tile). */
export function shuffledTiles(chunks, seed) {
  const idx = chunks.map((_, i) => i);
  if (idx.length < 2) return idx;
  for (let k = 0; k < 6; k++) {
    const s = shuffle(idx, seed + k);
    if (s.some((v, i) => v !== i)) return s;
  }
  return [...idx].reverse();
}

/** Is tile `t` the next phrase? Compared by text, so two identical phrases are interchangeable. */
export function checkTile(chunks, placed, t) {
  if (placed.length >= chunks.length) return false;
  return chunks[t] === chunks[placed.length] && !placed.includes(t);
}

/** Bridge share for the Rive deck and the readout: phrases in place / all phrases. */
export const bridgeProgress = (chunks, placed) =>
  chunks.length ? Math.min(1, placed.length / chunks.length) : 0;

/** The learner's own sentence: does it give a reason and use the math words? Feedback, never a grade. */
export function checkOwnSentence(text, vocabTerms) {
  const t = String(text || "").trim();
  const words = t.split(/\s+/).filter(Boolean).length;
  const reason = /\b(because|so|since)\b/i.test(t);
  const used = vocabTerms.filter((v) =>
    new RegExp(`\\b${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i").test(t),
  );
  const status =
    words >= 6 && reason && used.length
      ? "right"
      : words >= 4 && (reason || used.length)
        ? "partly"
        : "notyet";
  return { status, words, reason, used };
}

/* ------------------------------------------------------------------------------------------------ speak: connectives */
const CONNECTIVES = ["because", "but", "so"];
/** What each connecting word does, the reason given when a learner picks it in the wrong place. */
export const CONNECTIVE_JOB = Object.freeze({
  because: {
    en: "Because gives a reason: it answers why.",
    es: "Because da una razón: responde por qué.",
  },
  but: {
    en: "But shows a difference: the second part turns against the first.",
    es: "But muestra una diferencia: la segunda parte va en contra de la primera.",
  },
  so: {
    en: "So tells a result: what happens next because of the first part.",
    es: "So dice un resultado: lo que pasa por la primera parte.",
  },
});

/** Blank the connecting word in an authored sentence: "A because B" -> { before: "A", after: "B", answer: "because" }. */
export function blankConnective(sentence, word) {
  const re = new RegExp(`^(.*?)(,?\\s+)${word}(\\s+)(.*)$`, "i");
  const m = String(sentence).match(re);
  if (!m) return null;
  return { before: `${m[1]}${m[2].includes(",") ? "," : ""}`, after: m[4], answer: word };
}

/* ------------------------------------------------------------------------------------------------ the quest */
/**
 * Build the four stations for one merged skill. `support` changes scaffolds only.
 * Returns { id, title, stations: { listen, read, speak, write } }; each station has `items` the view walks.
 */
export function buildQuest(skill, { support = "standard", seed = 1 } = {}) {
  if (!skill?.id) throw new Error("quest-model: a skill is required");
  const sup = cleanSupport(support);
  const base = hash(skill.id) + Number(seed || 1);

  const listen = {
    domain: "listen",
    skill: studentize(skill.domains?.listening),
    script: skill.listening.script,
    items: skill.listening.tasks.map((t, i) => ({
      id: `l${i}`,
      q: t.q,
      options: t.options,
      answer: t.answer,
      why: t.why || "",
      kind: t.type || "identify",
    })),
  };

  const qs = skill.reading.questions;
  const answers = qs.map((q) => q.a);
  const read = {
    domain: "read",
    skill: studentize(skill.domains?.reading),
    title: skill.reading.title,
    text: sup === "more" && skill.reading.simple ? skill.reading.simple : skill.reading.text,
    simpler: Boolean(skill.reading.simple) && sup !== "more" ? skill.reading.simple : "",
    items: qs.map((q, i) => {
      const order = shuffle(
        answers.map((_, k) => k),
        base + i,
      );
      return {
        id: `r${i}`,
        q: q.q,
        kind: q.kind || "literal",
        options: order.map((k) => answers[k]),
        answer: order.indexOf(i),
      };
    }),
  };

  const speakItems = CONNECTIVES.map((w) => {
    const b = blankConnective(skill.sentence?.[w === "because" ? "because" : w], w);
    return b
      ? {
          id: `s-${w}`,
          ...b,
          options: CONNECTIVES,
          answerIndex: CONNECTIVES.indexOf(w),
          full: skill.sentence[w],
        }
      : null;
  }).filter(Boolean);
  const speak = {
    domain: "speak",
    skill: studentize(skill.domains?.speaking),
    frames: skill.languageDemands?.syntax || [],
    models: speakItems.map((s) => s.full),
    items: speakItems,
  };

  const chunks = chunkSentence(skill.sentence.because, TILE_COUNT[sup]);
  const write = {
    domain: "write",
    skill: studentize(skill.domains?.writing),
    sentence: skill.sentence.because,
    chunks,
    order: shuffledTiles(chunks, base),
    frame:
      (skill.languageDemands?.syntax || []).find((s) => /because/i.test(s)) ||
      skill.languageDemands?.syntax?.[0] ||
      "",
    wordBank:
      sup === "extension"
        ? []
        : (skill.vocab || []).map((v) => v.term).slice(0, sup === "more" ? 6 : 4),
    items: [{ id: "w-bridge" }],
  };

  return {
    id: skill.id,
    title: skill.title,
    grade: skill.grade,
    support: sup,
    objective: skill.studentObjective || skill.objective,
    languageObjective: skill.languageObjective,
    keyUses: (skill.keyLanguageUses || []).filter((k) => KEY_LANGUAGE_USES[k]),
    demands: skill.languageDemands || {},
    vocab: (skill.vocab || []).map((v) => v.term),
    stations: { listen, read, speak, write },
  };
}

/* ------------------------------------------------------------------------------------------------ progress */
/** An empty progress record for one skill. `done` lists item ids answered correctly; `tries` counts misses per item. */
export const emptyProgress = () => ({ done: {}, tries: {}, placed: [], own: "", ownStatus: "" });

/** Share of one station finished (0..1). Write counts the bridge; the learner's own sentence is a bonus, not a gate. */
export function stationShare(quest, progress, station) {
  const st = quest.stations[station];
  if (station === "write") return bridgeProgress(st.chunks, progress.placed || []) >= 1 ? 1 : 0;
  const done = progress.done?.[station] || [];
  return st.items.length
    ? st.items.filter((it) => done.includes(it.id)).length / st.items.length
    : 0;
}

/** The numbers the compass draws, keyed by domain id (listen, speak, read, write). */
export function questValues(quest, progress) {
  return Object.fromEntries(DOMAIN_ORDER.map((d) => [d, stationShare(quest, progress, d)]));
}
export const questComplete = (quest, progress) =>
  STATION_ORDER.every((s) => stationShare(quest, progress, s) >= 1);
/** Compass focus: 0 none, 1..4 in DOMAIN_ORDER (listen, speak, read, write). */
export const focusIndex = (station) => DOMAIN_ORDER.indexOf(station) + 1;
/** The first station not finished, in walking order (or null when all are done). */
export const nextStation = (quest, progress) =>
  STATION_ORDER.find((s) => stationShare(quest, progress, s) < 1) || null;

/** Record an answer to a choice item. Returns { correct, progress } with a new progress object. */
export function answerItem(quest, progress, station, itemId, choice) {
  const st = quest.stations[station];
  const it = st?.items.find((x) => x.id === itemId);
  if (!it) throw new Error(`quest-model: no item ${station}/${itemId}`);
  const key = station === "speak" ? "answerIndex" : "answer";
  const correct = Number(choice) === it[key];
  const next = structuredClone(progress);
  if (correct) next.done[station] = [...new Set([...(next.done[station] || []), itemId])];
  else next.tries[itemId] = (next.tries[itemId] || 0) + 1;
  return { correct, progress: next };
}

/** Place a tile on the bridge. Returns { ok, complete, progress }. */
export function placeTile(quest, progress, t) {
  const { chunks } = quest.stations.write;
  const placed = progress.placed || [];
  const ok = checkTile(chunks, placed, t);
  const next = structuredClone(progress);
  if (ok) next.placed = [...placed, t];
  else next.tries["w-bridge"] = (next.tries["w-bridge"] || 0) + 1;
  return { ok, complete: ok && next.placed.length === chunks.length, progress: next };
}

/** The progress sentence in words (the accessible name of the compass). */
export function progressSentence(quest, progress, T = (en) => en) {
  const v = questValues(quest, progress);
  const name = {
    listen: T("Listen", "Escuchar"),
    speak: T("Speak", "Hablar"),
    read: T("Read", "Leer"),
    write: T("Write", "Escribir"),
  };
  const parts = STATION_ORDER.map((s) =>
    v[s] >= 1
      ? `${name[s]}: ${T("done", "terminado")}`
      : v[s] > 0
        ? `${name[s]}: ${T("started", "empezado")}`
        : `${name[s]}: ${T("not started", "sin empezar")}`,
  );
  return `${T("Language Quest progress", "Progreso de la misión de lenguaje")}. ${parts.join(". ")}.`;
}
