// WIDA Practice Tests analysis: Key Language Use and proficiency-level breakdowns,
// deterministic writing X-Ray (zero-API, DOM-free), and targeted next practice moves.
import {
  DOMAINS,
  ROUTED,
  isAnswered,
  isCorrect,
  levelsFor,
  routeForRecord,
  standardBreakdown,
} from "./engine.js";

/** Canonical WIDA 2020 Key Language Uses. */
export const KEY_USES = ["narrate", "inform", "explain", "argue"];

/** Bilingual [en, es] labels for the four WIDA Key Language Uses. */
export const KEY_USE_LABELS = {
  narrate: ["Narrate", "Narrar"],
  inform: ["Inform", "Informar"],
  explain: ["Explain", "Explicar"],
  argue: ["Argue", "Argumentar"],
};

/** Curated WIDA discourse connectors grouped by rhetorical function. */
export const DISCOURSE_CONNECTORS = {
  sequence: ["first", "next", "then", "after that", "finally", "before", "during"],
  cause: ["because", "so", "therefore", "as a result", "since"],
  contrast: ["however", "although", "even though", "but", "while", "whereas"],
  evidence: ["for example", "for instance", "according to", "shows that"],
};

const ALL_CONNECTORS = Object.entries(DISCOURSE_CONNECTORS).flatMap(([category, list]) =>
  list.map((phrase) => ({ category, phrase })),
);

const pct = (right, total) => (total > 0 ? Math.round((right / total) * 100) : 0);
const round1 = (n) => Math.round(n * 10) / 10;
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Tally routed Listening + Reading answered items by `item.keyUse`.
 * Returns `{ keyUse, right, total, pct }[]` in canonical order (`narrate`, `inform`, `explain`, `argue`),
 * omitting keyUses with `total === 0`.
 */
export function keyUseBreakdown(form, rec = {}) {
  const tally = new Map();
  if (!form) return [];
  for (const domain of ROUTED) {
    if (!form[domain]?.folders) continue;
    const answers = rec?.domains?.[domain]?.answers || {};
    for (const folder of routeForRecord(form, domain, rec).folders) {
      for (const item of folder.items) {
        if (!isAnswered(item, answers[item.id])) continue;
        const ku = String(item.keyUse || "").toLowerCase();
        if (!KEY_USES.includes(ku)) continue;
        const row = tally.get(ku) || { keyUse: ku, right: 0, total: 0 };
        row.total += 1;
        if (isCorrect(item, answers[item.id])) row.right += 1;
        tally.set(ku, row);
      }
    }
  }
  return KEY_USES.filter((ku) => tally.has(ku)).map((ku) => {
    const row = tally.get(ku);
    return { ...row, pct: pct(row.right, row.total) };
  });
}

/**
 * Tally routed Listening + Reading answered items by `item.targetLevel` (1–5).
 * Returns `{ level, right, total, pct }[]` sorted ascending by level.
 */
export function levelBreakdown(form, rec = {}) {
  const tally = new Map();
  if (!form) return [];
  for (const domain of ROUTED) {
    if (!form[domain]?.folders) continue;
    const answers = rec?.domains?.[domain]?.answers || {};
    for (const folder of routeForRecord(form, domain, rec).folders) {
      for (const item of folder.items) {
        if (!isAnswered(item, answers[item.id])) continue;
        const lv = Number(item.targetLevel);
        if (!Number.isFinite(lv) || lv < 1) continue;
        const row = tally.get(lv) || { level: lv, right: 0, total: 0 };
        row.total += 1;
        if (isCorrect(item, answers[item.id])) row.right += 1;
        tally.set(lv, row);
      }
    }
  }
  return [...tally.values()]
    .sort((a, b) => a.level - b.level)
    .map((row) => ({ ...row, pct: pct(row.right, row.total) }));
}

/** Strip HTML tags and decode common entities without any DOM dependency. */
function stripHtml(rawText) {
  if (rawText == null) return "";
  return String(rawText)
    .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr)\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** Extract word-bank terms from `task.stimulus` (a line starting with `Word bank:`). */
function extractWordBank(task) {
  const raw = task?.stimulus;
  const lines = Array.isArray(raw) ? raw : typeof raw === "string" ? raw.split(/\r?\n/) : [];
  const wbLine = lines.find((line) => /^\s*word bank\s*:/i.test(String(line || "")));
  if (!wbLine) return [];
  const body = String(wbLine).replace(/^\s*word bank\s*:/i, "");
  return body
    .split(/[·,]/)
    .map((term) => term.trim())
    .filter(Boolean);
}

/** Match a single word-bank term (allowing simple regular English inflections for single words). */
function matchesWordBankTerm(lowerText, term) {
  const clean = term.trim().toLowerCase();
  if (!clean) return false;
  if (/\s/.test(clean)) {
    return new RegExp(`\\b${escapeRegex(clean)}\\b`, "i").test(lowerText);
  }
  if (new RegExp(`\\b${escapeRegex(clean)}\\b`, "i").test(lowerText)) return true;
  if (clean.length < 4) return false;
  if (clean.endsWith("e")) {
    const stem = escapeRegex(clean.slice(0, -1));
    return new RegExp(`\\b${stem}(?:e|es|ed|ing)\\b`, "i").test(lowerText);
  }
  if (clean.endsWith("s") && !clean.endsWith("ss")) {
    const stem = escapeRegex(clean.slice(0, -1));
    return new RegExp(`\\b${stem}(?:s|es|ed|ing)?\\b`, "i").test(lowerText);
  }
  return new RegExp(`\\b${escapeRegex(clean)}(?:s|es|ed|ing)?\\b`, "i").test(lowerText);
}

/** Collect unique numeric tokens from a string. */
function extractNumbers(text) {
  const matches = String(text || "").match(/\b\d+(?:\.\d+)?\b/g) || [];
  return [...new Set(matches)];
}

const UNIT =
  /^\s*(?:%|°|percent|degrees?|centimeters?|cm|millimeters?|mm|meters?|kilometers?|km|inches|inch|feet|foot|miles?|minutes?|min|hours?|seconds?|days?|weeks?|months?|years?|grams?|kilograms?|kg|pounds?|liters?|cups?|dollars?|cents?|students?|people|points?|times)\b/i;

/**
 * Numbers in a task's source that are data a student could cite. Panel and step labels ("Picture 1",
 * "Pictures 1 and 2", "Step 3") are dropped, and a bare 1–9 counts only with a unit ("4 centimeters"),
 * because pictures are numbered in order and those indexes are not evidence.
 */
function extractDataNumbers(text) {
  const clean = String(text || "").replace(
    /\b(?:pictures?|panels?|steps?|boxes|box|frames?)\s+\d+(?:\s*(?:and|,|-|–)\s*\d+)*/gi,
    " ",
  );
  const out = new Set();
  for (const m of clean.matchAll(/\b(\d+(?:\.\d+)?)\b/g)) {
    const n = m[1];
    const after = clean.slice(m.index + n.length, m.index + n.length + 14);
    if (n.includes(".") || Number(n) >= 10 || UNIT.test(after)) out.add(n);
  }
  return [...out];
}

/**
 * Deterministic, zero-API linguistic X-Ray of a student's writing response.
 * Accepts plain text or HTML and works in both browser and Node.
 *
 * @param {string} rawText
 * @param {object} [task]
 * @returns {{
 *   words: number,
 *   sentences: number,
 *   avgWordsPerSentence: number,
 *   wordBankUsed: string[],
 *   wordBankTotal: number,
 *   connectorsUsed: string[],
 *   numbersCited: string[],
 *   suggestedLevel: number | null,
 *   tips: [string, string][],
 * }}
 */
export function analyzeWriting(rawText, task = {}) {
  const text = stripHtml(rawText);
  const lower = text.toLowerCase();
  const wordTokens = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || [];
  const words = wordTokens.length;

  const sentenceParts = text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => /[A-Za-z0-9]/.test(s));
  const sentences = words > 0 ? Math.max(1, sentenceParts.length) : 0;
  const avgWordsPerSentence = sentences > 0 ? round1(words / sentences) : 0;

  const wordBank = extractWordBank(task);
  const wordBankUsed = wordBank.filter((term) => matchesWordBankTerm(lower, term));
  const wordBankTotal = wordBank.length;

  const connectorsUsed = [];
  const connectorCats = new Set();
  for (const { category, phrase } of ALL_CONNECTORS) {
    if (new RegExp(`\\b${escapeRegex(phrase)}\\b`, "i").test(lower)) {
      connectorsUsed.push(phrase);
      connectorCats.add(category);
    }
  }

  const sourceText = [
    ...(Array.isArray(task?.stimulus) ? task.stimulus : task?.stimulus ? [task.stimulus] : []),
    task?.picture?.alt || "",
  ]
    .filter((line) => !/^\s*word bank\s*:/i.test(String(line || "")))
    .join(" ");
  const sourceNumbers = new Set(extractDataNumbers(sourceText));
  const numbersCited = extractNumbers(text).filter((n) => sourceNumbers.has(n));

  // Suggested level bounded to the numeric keys of task.anchors (fallback 1..6).
  let suggestedLevel = null;
  if (words >= 3) {
    const anchorKeys = Object.keys(task?.anchors || {})
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    const minLevel = anchorKeys.length ? anchorKeys[0] : 1;
    const maxLevel = anchorKeys.length ? anchorKeys.at(-1) : 6;

    let score = 0.8;
    // Length progression
    if (words >= 15) score += 0.5;
    if (words >= 50) score += 0.6;
    if (words >= 105) score += 0.6;
    if (words >= 150) score += 0.5;
    // Sentence elaboration
    if (sentences >= 3 && avgWordsPerSentence >= 6) score += 0.3;
    if (sentences >= 4 && avgWordsPerSentence >= 11) score += 0.3;
    if (sentences >= 5 && avgWordsPerSentence >= 19) score += 0.3;
    // Discourse connectors
    if (connectorsUsed.length >= 1) score += 0.15;
    if (connectorsUsed.length >= 2) score += 0.15;
    if (connectorCats.size >= 2) score += 0.15;
    // Word bank coverage
    if (wordBankTotal > 0) {
      const ratio = wordBankUsed.length / wordBankTotal;
      if (ratio >= 0.3) score += 0.15;
      if (ratio >= 0.55) score += 0.15;
      if (ratio >= 0.75) score += 0.15;
    }
    // Evidence numbers cited from stimulus or picture
    if (sourceNumbers.size > 0 && numbersCited.length >= 2 && words >= 15) score += 0.2;

    const rounded = Math.round(score);
    suggestedLevel = Math.min(maxLevel, Math.max(minLevel, rounded));
  }

  // Up to 2 short, encouraging, specific bilingual [en, es] next-step tips.
  const tips = [];
  if (words < 3) {
    tips.push([
      "Write at least one complete sentence to see your writing check.",
      "Escribe al menos una oración completa para ver tu revisión de escritura.",
    ]);
  } else {
    const keyUse = String(task?.keyUse || "").toLowerCase();
    if (words < 15 || sentences < 2) {
      tips.push([
        "Add another complete sentence with more detail about what you notice.",
        "Agrega otra oración completa con más detalles sobre lo que observas.",
      ]);
    }
    if ((keyUse === "explain" || keyUse === "argue") && !connectorCats.has("cause")) {
      tips.push([
        "Add a cause-and-effect word like 'because' or 'so' to explain why.",
        "Agrega una palabra de causa y efecto como 'because' o 'so' para explicar por qué.",
      ]);
    } else if (keyUse === "narrate" && !connectorCats.has("sequence")) {
      tips.push([
        "Add order words like 'first', 'next', or 'finally' to show each stage.",
        "Agrega palabras de orden como 'first', 'next' o 'finally' para mostrar cada etapa.",
      ]);
    } else if (connectorsUsed.length === 0) {
      tips.push([
        "Connect your ideas with linking words like 'because', 'next', or 'however'.",
        "Conecta tus ideas con palabras de enlace como 'because', 'next' o 'however'.",
      ]);
    }
    if (sourceNumbers.size > 0 && numbersCited.length === 0) {
      tips.push([
        "Include numbers from the picture or note to back up your answer.",
        "Incluye números de la imagen o la nota para respaldar tu respuesta.",
      ]);
    }
    if (wordBankTotal > 0 && wordBankUsed.length < Math.min(3, wordBankTotal)) {
      const need = Math.min(2, wordBankTotal - wordBankUsed.length);
      tips.push([
        `Try using ${need} more ${need === 1 ? "word" : "words"} from the word bank.`,
        `Intenta usar ${need} ${need === 1 ? "palabra más" : "palabras más"} del banco de palabras.`,
      ]);
    }
    if ((words < 25 || sentences < 3) && tips.length < 2) {
      tips.push([
        "Add another complete sentence with more detail about what you notice.",
        "Agrega otra oración completa con más detalles sobre lo que observas.",
      ]);
    }
    if (connectorCats.size < 2 && words >= 40) {
      tips.push([
        "Try a contrast or example phrase like 'however', 'whereas', or 'for example' to expand your ideas.",
        "Prueba una frase de contraste o ejemplo como 'however', 'whereas' o 'for example' para ampliar tus ideas.",
      ]);
    }
    if (!tips.length) {
      tips.push([
        "Strong detail and clear connections — read your response once more to check spelling and punctuation.",
        "Buen detalle y conexiones claras: vuelve a leer tu respuesta para revisar la ortografía y la puntuación.",
      ]);
    }
  }

  return {
    words,
    sentences,
    avgWordsPerSentence,
    wordBankUsed,
    wordBankTotal,
    connectorsUsed,
    numbersCited,
    suggestedLevel,
    tips: tips.slice(0, 2),
  };
}

const DOMAIN_PRACTICE = {
  listening: {
    route: "/listen-for-clue",
    titleEn: "Listen for Clues",
    titleEs: "Escucha para encontrar pistas",
    domainEn: "Listening",
    domainEs: "Comprensión auditiva",
  },
  reading: {
    route: "/reading",
    titleEn: "Reading Room",
    titleEs: "Sala de lectura",
    domainEn: "Reading",
    domainEs: "Lectura",
  },
  speaking: {
    route: "/voice",
    titleEn: "Voice Studio",
    titleEs: "Estudio de voz",
    domainEn: "Speaking",
    domainEs: "Expresión oral",
  },
  writing: {
    route: "/write",
    titleEn: "Writing Studio",
    titleEs: "Estudio de escritura",
    domainEn: "Writing",
    domainEs: "Escritura",
  },
};

const STD_NAMES = {
  SIL: ["Social & Instructional Language", "Lenguaje social y de instrucción"],
  LoLA: ["Language Arts", "Artes del lenguaje"],
  LoMa: ["Mathematics", "Matemáticas"],
  LoSc: ["Science", "Ciencias"],
  LoSS: ["Social Studies", "Estudios sociales"],
};

/**
 * Recommend up to 3 targeted next practice moves based on domain levels,
 * WIDA standard accuracy, and Key Language Use accuracy.
 * Every `href` resolves to a real route in `access-practice-lab/src/main.js`.
 */
export function nextPracticeMoves(form, rec = {}, cluster = "", base = "/access-practice-lab") {
  const b = String(base || "/access-practice-lab").replace(/\/+$/, "");
  const levels = form ? levelsFor(form, rec) : {};
  const standards = form ? standardBreakdown(form, rec) : [];
  const keyUses = form ? keyUseBreakdown(form, rec) : [];

  const moves = [];
  const seen = new Set();
  const pushMove = (move) => {
    if (moves.length >= 3 || seen.has(move.id) || seen.has(move.href)) return;
    seen.add(move.id);
    seen.add(move.href);
    moves.push(move);
  };

  // 1. Lowest rated/routed domain so far.
  const scoredDomains = DOMAINS.filter((d) => levels[d] != null).sort(
    (a, bDom) => levels[a] - levels[bDom],
  );
  if (scoredDomains.length) {
    const weakest = scoredDomains[0];
    const info = DOMAIN_PRACTICE[weakest];
    const lv = levels[weakest].toFixed(1);
    pushMove({
      id: `domain-${weakest}`,
      domain: weakest,
      titleEn: info.titleEn,
      titleEs: info.titleEs,
      reasonEn: `${info.domainEn} is currently at practice level ${lv} — build confidence with short focused reps.`,
      reasonEs: `${info.domainEs} está en el nivel de práctica ${lv}: gana confianza con prácticas cortas y enfocadas.`,
      href: `${b}${info.route}`,
    });
  }

  // 2. Weakest Key Language Use (if below 80% accuracy).
  const weakKeyUse = [...keyUses].filter((k) => k.pct < 80).sort((a, z) => a.pct - z.pct)[0];
  if (weakKeyUse) {
    const [kuEn, kuEs] = KEY_USE_LABELS[weakKeyUse.keyUse] || [
      weakKeyUse.keyUse,
      weakKeyUse.keyUse,
    ];
    const isAnalytical = weakKeyUse.keyUse === "explain" || weakKeyUse.keyUse === "argue";
    pushMove({
      id: `keyuse-${weakKeyUse.keyUse}`,
      domain: "reading",
      titleEn: isAnalytical ? "Language Labs" : "Language Quest",
      titleEs: isAnalytical ? "Laboratorios de lenguaje" : "Misión de lenguaje",
      reasonEn: `You got ${weakKeyUse.right} of ${weakKeyUse.total} on ${kuEn} questions — practice that language move next.`,
      reasonEs: `Acertaste ${weakKeyUse.right} de ${weakKeyUse.total} en preguntas de ${kuEs}: practica ese uso del lenguaje ahora.`,
      href: `${b}${isAnalytical ? "/language-labs" : "/quest"}`,
    });
  }

  // 3. Weakest WIDA standard (if below 80% accuracy).
  const weakStd = [...standards]
    .map((s) => ({ ...s, pct: pct(s.right, s.total) }))
    .filter((s) => s.pct < 80)
    .sort((a, z) => a.pct - z.pct)[0];
  if (weakStd) {
    const [stdEn, stdEs] = STD_NAMES[weakStd.standard] || [weakStd.standard, weakStd.standard];
    pushMove({
      id: `std-${weakStd.standard}`,
      domain: weakStd.domain,
      titleEn: "ACCESS Prep Skill Builders",
      titleEs: "Constructores de habilidades ACCESS",
      reasonEn: `You answered ${weakStd.right} of ${weakStd.total} in ${stdEn} (${weakStd.standard}) — review key academic phrases here.`,
      reasonEs: `Respondiste ${weakStd.right} de ${weakStd.total} en ${stdEs} (${weakStd.standard}): repasa frases académicas clave aquí.`,
      href: `${b}/access-prep`,
    });
  }

  // 4. Fill remaining slots with second-lowest domain or unfinished domain / general prep.
  if (scoredDomains.length > 1) {
    const second = scoredDomains[1];
    const info = DOMAIN_PRACTICE[second];
    pushMove({
      id: `domain-${second}`,
      domain: second,
      titleEn: info.titleEn,
      titleEs: info.titleEs,
      reasonEn: `Keep building ${info.domainEn} (level ${levels[second].toFixed(1)}) with another short practice round.`,
      reasonEs: `Sigue fortaleciendo ${info.domainEs} (nivel ${levels[second].toFixed(1)}) con otra ronda corta.`,
      href: `${b}${info.route}`,
    });
  }

  const nextUnfinished = DOMAINS.find((d) => levels[d] == null);
  if (nextUnfinished && cluster) {
    const info = DOMAIN_PRACTICE[nextUnfinished];
    pushMove({
      id: `finish-${nextUnfinished}`,
      domain: nextUnfinished,
      titleEn: `Try ${info.domainEn} Practice Test`,
      titleEs: `Prueba de práctica de ${info.domainEs}`,
      reasonEn: `Finish ${info.domainEn} to see results for all four skills.`,
      reasonEs: `Termina ${info.domainEs} para ver los resultados de las cuatro destrezas.`,
      href: `${b}/wida-test/${encodeURIComponent(cluster)}/${nextUnfinished}`,
    });
  }

  // Fallback so we always return at least one helpful move even on a fresh record.
  pushMove({
    id: "general-prep",
    domain: "reading",
    titleEn: "ACCESS Prep Skill Builders",
    titleEs: "Constructores de habilidades ACCESS",
    reasonEn: "Warm up with short listening, reading, speaking, and writing skill builders.",
    reasonEs: "Calienta con prácticas cortas de escucha, lectura, expresión oral y escritura.",
    href: `${b}/access-prep`,
  });

  return moves.slice(0, 3);
}
