/**
 * Every Spanish string Luma can show a family, read from the source files themselves (parsed, not
 * imported, so interface strings that no module exports are included). The native-review queue
 * (data/luma-spanish-review.json), the reviewer's sheet and the browser's list of approved text all
 * come from here: `node scripts/spanish-review-sheet.mjs --set luma`.
 *
 * Shapes collected:
 *   { en, es } objects                      content banks, answers, interface strings
 *   lang === "es" ? "…" : "…"               one-off labels
 *   <span lang="es">…</span>, "A · B"       the Luma page template and page titles
 *   Spanish cues in the safety screen       not shown to families, but a reviewer should check them
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAst } from "vite";
import { esTextKey } from "../../lp/assets/luma/es-key.js";

export const LUMA_QUEUE_FILE = "data/luma-spanish-review.json";
export const LUMA_APPROVED_FILE = "lp/assets/luma/es-approved.generated.js";
const LUMA_DIR = "lp/assets/luma";
// guide.mjs renders much more than Luma, so only its Spanish blocks that name Luma are taken.
const TEMPLATE_FILES = ["tools/lp/site/luma-page.mjs", "tools/lp/site/guide.mjs"];
// Positional pairs elsewhere on the site that are about Luma: b("English", "Español") and [English, Spanish].
const PAIR_FILES = ["tools/lp/site/pathfinder.mjs", "access-practice-lab/src/views/privacy.js"];
const SCREEN_FILE = `${LUMA_DIR}/contract.js`;

/** Where a family meets each file's strings. */
const SURFACE = {
  "activities.js": "Family activities (parent says / child might say)",
  "canvas.js": "Visual lessons",
  "chat.js": "Buttons under answers",
  "find.js": "Practice recommendation for a grade and skill",
  "contract.js": "Safety screen: words Luma listens for",
  "demos.js": "Step-by-step guides (content)",
  "demo-player.js": "Step-by-step guides (screen)",
  "demo-art.js": "Step-by-step guides (picture labels)",
  "homework.js": "Homework directions helper",
  "hub.js": "Explore, Library and Progress",
  "journey.js": "Badges and progress",
  "guide.mjs": "Privacy page and family guide pages (Luma text)",
  "knowledge.js": "Typed-question answers and safety replies",
  "lessons.js": "Visual lesson scripts",
  "letter.js": "School letter helper (what each line asks)",
  "letterview.js": "School letter helper (screen)",
  "luma.js": "Welcome card and launcher",
  "luma-page.mjs": "Luma page heading and no-JavaScript text",
  "meeting.js": "My meeting card",
  "panel.js": "Conversation panel",
  "pathfinder.mjs": "Home page buttons that open Luma",
  "privacy.js": "Practice Lab privacy page (Luma)",
  "phrasebook.js": "School phrasebook (screen)",
  "phrases.js": "School phrasebook (sentences said to school staff)",
  "readalong.js": "Read Together (screen)",
  "report.js": "Score report helper",
  "scenarios.js": "Adult English role plays",
  "school.js": "Messages to the school",
  "settings.js": "Settings and action labels",
  "stories.js": "Read Together stories",
  "studio.js": "Adult English practice (screen)",
  "talk.js": "Talk Time cards",
  "together.js": "Family activity coach",
  "ui.js": "Panel buttons, notices and status",
  "upload.js": "Upload a letter",
  "voice.js": "Voice",
  "week.js": "Week planner",
  "wordquiz.js": "Letter word practice",
};

/** Review order: what can hurt a family if it is wrong comes first. */
export const RISKS = [
  { id: "safety", label: "1. Safety and crisis wording" },
  { id: "claim", label: "2. Claims: privacy, rights, interpreters, assessment and scores" },
  { id: "school", label: "3. Words families say or send to the school" },
  { id: "learning", label: "4. Learning content" },
  { id: "interface", label: "5. Buttons and labels" },
];

const SAFETY = /\b(911|988|suicid\w*|peligro|crisis|hacerse da[ñn]o|emergencia)\b/i;
const CLAIM =
  /\b(gratis|free|privad\w*|private|nunca|never|no (se )?(env[ií]a|guarda|graba)|nothing is (sent|saved|stored)|derecho\w*|rights?|int[ée]rprete|interpreter|ACCESS|WIDA|ESOL|puntaje\w*|scores?|nivel(es)?|levels?|ley|law|inteligencia artificial|\bIA\b|AI)\b/i;
const SCHOOL_FILES = new Set([
  "phrases.js",
  "school.js",
  "meeting.js",
  "letter.js",
  "letterview.js",
]);
const LEARNING_FILES = new Set([
  "activities.js",
  "lessons.js",
  "scenarios.js",
  "stories.js",
  "talk.js",
  "homework.js",
  "wordquiz.js",
  "practice-moves.js",
  "family-visuals.js",
]);

const keyName = (p) => p.key?.name ?? p.key?.value;

function walk(node, ancestors, visit) {
  if (!node || typeof node.type !== "string") return;
  visit(node, ancestors);
  const next = [...ancestors, node];
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) walk(child, next, visit);
    else if (value && typeof value.type === "string") walk(value, next, visit);
  }
}

/** The text of a string or template literal (expressions shown as {name}), or null. */
function literalText(node, source) {
  if (node?.type === "Literal" && typeof node.value === "string") return node.value;
  if (node?.type !== "TemplateLiteral") return null;
  return node.quasis
    .map((q, i) => {
      const e = node.expressions[i];
      return `${q.value.cooked}${e ? `{${source.slice(e.start, e.end)}}` : ""}`;
    })
    .join("");
}

const idOf = (node) => {
  if (node?.type !== "ObjectExpression") return null;
  const prop = node.properties.find((p) => p.type === "Property" && keyName(p) === "id");
  return typeof prop?.value?.value === "string" ? prop.value.value : null;
};

/** A path that survives line moves: INTENTS[hello].answer */
function pathOf(ancestors, leaf) {
  const chain = [...ancestors, leaf];
  let out = "";
  for (let i = 0; i < chain.length; i += 1) {
    const node = chain[i];
    const parent = chain[i - 1];
    if (node.type === "VariableDeclarator" || node.type === "FunctionDeclaration") {
      if (node.id?.name) out += `${out ? "." : ""}${node.id.name}`;
    } else if (node.type === "Property" && keyName(node) !== "es") out += `.${keyName(node)}`;
    if (parent?.type === "ArrayExpression") {
      const id = idOf(node);
      out += `[${id ?? parent.elements.indexOf(node)}]`;
    }
  }
  return out || "module";
}

/** Which branch of `x === "es" ? a : b` is Spanish, or null. */
function spanishBranch(test) {
  const found = [];
  walk(test, [], (n) => {
    if (n.type !== "BinaryExpression") return;
    const lit = [n.left, n.right].find((s) => s.type === "Literal")?.value;
    if (lit !== "es" && lit !== "en") return;
    const equal = n.operator === "===" || n.operator === "==";
    found.push((lit === "es") === equal ? "consequent" : "alternate");
  });
  return found[0] ?? null;
}

function fromModule(file, source) {
  const rows = [];
  const loose = [];
  const captured = new WeakSet();
  const lineOf = (pos) => source.slice(0, pos).split("\n").length;
  const add = (ancestors, node, en, es) => {
    walk(node, [], (n) => captured.add(n));
    const path = pathOf(ancestors, node);
    const key = node.type === "CallExpression" ? `${path}[${en}]` : path;
    rows.push({ file, key, en, es, line: lineOf(node.start) });
  };
  walk(parseAst(source), [], (node, ancestors) => {
    if (node.type === "Property" && keyName(node) === "es") {
      const es = literalText(node.value, source);
      if (es === null || !es.trim()) return;
      const sibling = ancestors
        .at(-1)
        .properties.find((p) => p.type === "Property" && keyName(p) === "en");
      // The Personal English Studio's blocks and word cards call the English field text or word.
      const english =
        sibling ??
        (file.endsWith("/agent.js") &&
          ancestors
            .at(-1)
            .properties.find(
              (p) => p.type === "Property" && ["text", "word"].includes(keyName(p)),
            ));
      add(ancestors, node, literalText(english?.value, source) ?? "", es);
    } else if (
      (/(?:entry|practice-moves)\.js$/.test(file) &&
        node.type === "ArrayExpression" &&
        node.elements.length === 2) ||
      (/(?:practice-loop|family-visuals)\.js$/.test(file) &&
        node.type === "CallExpression" &&
        ["bi", "translate"].includes(node.callee.name))
    ) {
      const [first, second] = node.elements || node.arguments;
      const en = literalText(first, source);
      const es = literalText(second, source);
      if (en?.trim() && es?.trim()) add(ancestors, node, en, es);
    } else if (node.type === "ConditionalExpression") {
      const branch = spanishBranch(node.test);
      if (!branch) return;
      const es = literalText(node[branch], source);
      const en = literalText(node[branch === "consequent" ? "alternate" : "consequent"], source);
      if (es?.trim() && en?.trim()) add(ancestors, node, en, es);
    } else if (!captured.has(node)) {
      const text = literalText(node, source);
      // Accented text, or an unaccented "English · Para familias" title.
      if (text === null || !/[áéíóúñ¿¡ÁÉÍÓÚÑ]| · (Para|Su|Recursos)\b/.test(text)) return;
      const both = text.match(/^([^·<]+?) · ([^·<]+)$/);
      if (both) add(ancestors, node, both[1].trim(), both[2].trim());
      else loose.push({ file, line: lineOf(node.start), text, path: pathOf(ancestors, node) });
    }
  });
  return { rows, loose };
}

/** `<span lang="es">…</span>` (or a paragraph) in a page template. */
function fromTemplate(file, source) {
  const rows = [];
  const blocks = [...source.matchAll(/<(span|p) lang="es">([\s\S]*?)<\/\1>/g)].filter(
    (m) => !file.endsWith("guide.mjs") || m[2].includes("Luma"),
  );
  for (const [i, m] of blocks.entries()) {
    const es = m[2]
      .replace(/<[^>]+>/g, "")
      .replace(/\s+/g, " ")
      .trim();
    rows.push({
      file,
      key: `lang-es[${i}]`,
      en: "(the English text beside it on the same page)",
      es,
      line: source.slice(0, m.index).split("\n").length,
    });
  }
  return rows;
}

/** The Spanish phrases the urgent and sensitive screens listen for, one row per pattern group. */
function screenRows(source) {
  const rows = [];
  const lines = source.split("\n");
  let comment = "";
  let inside = false;
  let n = 0;
  lines.forEach((line, i) => {
    if (line.startsWith("const URGENT_PARTS")) inside = true;
    else if (inside && line.startsWith("];")) inside = false;
    else if (inside && line.trim().startsWith("//")) comment = line.trim().slice(2).trim();
    else if (inside) {
      const body = line.match(/String\.raw`([\s\S]*)`,?\s*$/)?.[1];
      if (!body) return;
      rows.push({
        file: SCREEN_FILE,
        key: `URGENT_PARTS[${n++}]`,
        en: `Urgent screen pattern: ${comment}`,
        es: body,
        line: i + 1,
      });
    }
  });
  const sensitive = lines.findIndex((l) => l.startsWith("export const SENSITIVE"));
  if (sensitive >= 0)
    rows.push({
      file: SCREEN_FILE,
      key: "SENSITIVE",
      en: "Sensitive screen pattern: immigration, identity numbers, custody, disability, special education, health",
      es: lines[sensitive + 1].trim(),
      line: sensitive + 2,
    });
  return rows;
}

/** Pairs that name Luma, plus the line under a button that opens it. */
function pairRows(file, source) {
  const rows = [];
  const lineOf = (pos) => source.slice(0, pos).split("\n").length;
  walk(parseAst(source), [], (node, ancestors) => {
    let pair = null;
    let wanted = false;
    if (node.type === "CallExpression" && node.callee.name === "b" && node.arguments.length === 2) {
      pair = node.arguments;
      wanted = ancestors.some((a) => a.type === "CallExpression" && a.callee.name === "askLuma");
    } else if (node.type === "ArrayExpression" && node.elements.length === 2) pair = node.elements;
    if (!pair) return;
    const [en, es] = pair.map((n) => literalText(n, source));
    if (!en || !es || !(wanted || /\bLuma\b/.test(en))) return;
    rows.push({ file, key: `pair:${en.slice(0, 60)}`, en, es, line: lineOf(node.start) });
  });
  return rows;
}

export function riskOf(row) {
  const name = row.file.split("/").pop();
  if (row.key.startsWith("URGENT_PARTS") || row.key === "SENSITIVE") return "safety";
  if (/^GUARD\./.test(row.key) || SAFETY.test(`${row.en} ${row.es}`)) return "safety";
  if (CLAIM.test(`${row.en} ${row.es}`) || name === "report.js") return "claim";
  if (SCHOOL_FILES.has(name)) return "school";
  if (LEARNING_FILES.has(name)) return "learning";
  return "interface";
}

export const surfaceOf = (row) => SURFACE[row.file.split("/").pop()] ?? row.file;

function sourceFiles(root) {
  const modules = readdirSync(join(root, LUMA_DIR))
    .filter((f) => f.endsWith(".js") && !f.endsWith(".generated.js"))
    .sort()
    .map((f) => `${LUMA_DIR}/${f}`);
  return [...modules, ...TEMPLATE_FILES];
}

/** { rows, loose }: every Spanish row, and accented strings no shape claimed (the test audits those). */
export function scanLumaSpanish(root) {
  const rows = [];
  const loose = [];
  for (const file of sourceFiles(root)) {
    const source = readFileSync(join(root, file), "utf8");
    if (TEMPLATE_FILES.includes(file)) {
      rows.push(...fromTemplate(file, source));
      continue;
    }
    const found = fromModule(file, source);
    rows.push(...found.rows);
    loose.push(...found.loose);
    if (file === SCREEN_FILE) rows.push(...screenRows(source));
  }
  for (const file of PAIR_FILES)
    rows.push(...pairRows(file, readFileSync(join(root, file), "utf8")));
  const seen = new Map();
  for (const row of rows) {
    const id = `${row.file}\u0000${row.key}`;
    const n = (seen.get(id) ?? 0) + 1;
    seen.set(id, n);
    if (n > 1) row.key = `${row.key}#${n}`;
  }
  return { rows, loose };
}

/** The queue's collector: file, key, en, es. Line numbers stay out of the committed file. */
export const collectLumaSpanish = (root) =>
  scanLumaSpanish(root).rows.map(({ file, key, en, es }) => ({ file, key, en, es }));

/** An approval counts only with a named reviewer and the day it was recorded. */
export const isApproved = (e) =>
  e.status === "approved" &&
  Boolean(e.reviewer?.trim()) &&
  /^\d{4}-\d{2}-\d{2}$/.test(e.reviewedOn ?? "");

/**
 * The browser module listing approved wording. Text shared by several rows counts only when every
 * row holding it is approved, so one approval cannot vouch for the same words in another place.
 */
export function approvedModuleText(entries) {
  const state = new Map();
  for (const e of entries) {
    const k = esTextKey(e.en, e.es);
    state.set(k, (state.get(k) ?? true) && isApproved(e));
  }
  const keys = [...state].filter(([, ok]) => ok).map(([k]) => k);
  return `// GENERATED by \`node scripts/spanish-review-sheet.mjs --set luma --sync\`. Do not edit.
// Spanish wording a named reviewer approved (data/luma-spanish-review.json). Empty means all draft.
export const ES_APPROVED = Object.freeze(${JSON.stringify(keys.sort())});
export const ES_ALL_APPROVED = ${entries.length > 0 && entries.every(isApproved)};
`;
}

export const digestOf = (entries) =>
  createHash("sha256")
    .update(entries.map((e) => `${e.file}\0${e.key}\0${e.en}\0${e.es}`).join("\n"))
    .digest("hex")
    .slice(0, 12);
