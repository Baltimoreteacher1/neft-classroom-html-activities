// Translator workflow: export every translatable string for a language as a bundle (JSON or CSV) with context, maximum
// length and placeholders; validate and import what comes back. Imported text is always `draft-unreviewed`. Nothing in this
// file can set another state: only the human review system (review_state, dimension "translation") promotes a string.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  CORPORA,
  catalog,
  DRAFT,
  existingText,
  hasLegacySource,
  importedStrings,
  placeholders,
  sha,
  translationFile,
} from "./language-catalog.mjs";

export const COLUMNS = [
  "id",
  "corpus",
  "source",
  "context",
  "maxLen",
  "placeholders",
  "current",
  "translation",
];
const ALLOWED_TAG = /^<\/?(?:b|i|em|strong|br|span)\s*\/?>$/i;
const CODE_POINTS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f‪-‮]/u; // controls and bidi overrides
const FORMULA = /^[=+@\t\r]/;
const MAX_GLOSSARY_WORDS = 14;

/* ---------- export ---------- */

export function exportBundle(root, code, corpora = CORPORA) {
  const units = [];
  for (const corpus of corpora) {
    const have = existingText(root, code, corpus);
    for (const u of catalog(root, [corpus]))
      units.push({
        ...u,
        placeholders: u.placeholders,
        current: have.get(u.id) ?? "",
        translation: "",
      });
  }
  return { schema: 1, lang: code, corpora, units };
}

const cell = (v) => {
  const s = Array.isArray(v) ? v.join(" ") : String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export const toCsv = (bundle) =>
  `${[COLUMNS.join(","), ...bundle.units.map((u) => COLUMNS.map((c) => cell(u[c])).join(","))].join("\n")}\n`;

/** RFC 4180 reader: quoted fields, doubled quotes, newlines inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const s = text.replace(/^﻿/, "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((c) => c !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (field !== "" || row.length) {
    row.push(field);
    if (row.some((c) => c !== "")) rows.push(row);
  }
  if (quoted) throw new Error("csv: unterminated quoted field");
  const [head, ...body] = rows;
  if (!head) return [];
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), r[i] ?? ""])));
}

/** Rows from a bundle file's text. JSON bundles carry `units`; CSV carries a header row. */
export function readBundle(text, fileName = "") {
  if (fileName.endsWith(".csv")) return parseCsv(text);
  const doc = JSON.parse(text);
  return Array.isArray(doc) ? doc : doc.units;
}

/* ---------- validation ---------- */

const tags = (s) =>
  [...String(s).matchAll(/<[^>]*>/g)].map((m) => m[0].toLowerCase().replace(/\s+/g, ""));
const words = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
const norm = (s) => String(s).toLowerCase().normalize("NFC");

/** Target-language glossary: English term -> the term this language uses, from translated glossary:*:term units. */
export function glossaryTerms(root, code) {
  const have = existingText(root, code, "glossary");
  const out = new Map();
  for (const u of catalog(root, ["glossary"]))
    if (u.id.endsWith(":term") && have.get(u.id)) out.set(u.source, have.get(u.id));
  return out;
}

/**
 * Check one translation against its unit. Returns { errors, warnings }.
 * errors block the import; warnings (glossary terms absent) block it only in strict mode.
 */
export function checkTranslation(u, text, glossary = new Map()) {
  const errors = [];
  const warnings = [];
  const t = String(text);
  if (!t.trim()) return { errors: ["empty translation"], warnings };
  if (t !== t.trim()) errors.push("leading or trailing space");
  if (CODE_POINTS.test(t)) errors.push("control or bidi-override character");
  if (FORMULA.test(t)) errors.push("starts with a spreadsheet formula character");
  if (t.length > u.maxLen) errors.push(`too long: ${t.length} characters, limit ${u.maxLen}`);
  const want = [...u.placeholders].sort();
  const got = placeholders(t).sort();
  if (want.join("|") !== got.join("|"))
    errors.push(`placeholders must match: expected [${want.join(" ")}], got [${got.join(" ")}]`);
  const srcTags = tags(u.source);
  const myTags = tags(t);
  if (
    myTags.some((x) => !ALLOWED_TAG.test(x)) ||
    /<\s*(script|style|iframe|object|embed|link|meta)/i.test(t)
  )
    errors.push("HTML not allowed: only b, i, em, strong, br, span tags without attributes");
  else if (srcTags.join("") !== myTags.join("")) errors.push("HTML tags must match the English");
  if (/\bjavascript:|\bon[a-z]+\s*=|data:text\/html/i.test(t)) errors.push("script-like text");
  if (/[<>]/.test(t.replace(/<[^>]*>/g, ""))) errors.push("stray angle bracket");
  if (u.corpus === "glossary" && u.id.endsWith(":def")) {
    const term = u.id.slice("glossary:".length, -":def".length);
    if (norm(t).includes(norm(term))) errors.push("a definition must not contain the term itself");
    if (words(t) > MAX_GLOSSARY_WORDS) errors.push(`definition over ${MAX_GLOSSARY_WORDS} words`);
  }
  if (u.corpus !== "glossary" || !u.id.endsWith(":term"))
    for (const [en, target] of glossary)
      if (
        new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(u.source) &&
        !norm(t).includes(norm(target))
      )
        warnings.push(`glossary: English "${en}" should appear as "${target}"`);
  return { errors, warnings };
}

/**
 * Validate rows against the catalog. Returns { accepted: [{unit, text}], rejected: [{id, errors}], warnings, skipped }.
 * Rows with an empty translation are skipped. A row that names a state is rejected: imports cannot set state.
 */
export function validateRows(root, code, rows, { strict = false } = {}) {
  const units = new Map(catalog(root).map((u) => [u.id, u]));
  const glossary = glossaryTerms(root, code);
  const accepted = [];
  const rejected = [];
  const warnings = [];
  let skipped = 0;
  for (const row of rows) {
    const id = String(row.id ?? "").trim();
    const text = row.translation === undefined ? "" : String(row.translation).normalize("NFC");
    if (!text.trim() && !id) continue;
    if (!text.trim()) {
      skipped++;
      continue;
    }
    const u = units.get(id);
    if (!u) {
      rejected.push({ id, errors: ["unknown string id"] });
      continue;
    }
    const errs = [];
    if (row.state !== undefined && String(row.state).trim() && row.state !== DRAFT)
      errs.push(`state "${row.state}" refused: imports are always ${DRAFT}`);
    if (row.corpus && row.corpus !== u.corpus)
      errs.push(`corpus ${row.corpus} does not match ${u.corpus}`);
    if (row.source !== undefined && row.source !== u.source)
      errs.push("the English changed since this bundle was exported; export again");
    const { errors, warnings: w } = checkTranslation(u, text, glossary);
    errs.push(...errors);
    for (const m of w) (strict ? errs : warnings).push(...(strict ? [m] : [`${id}: ${m}`]));
    if (errs.length) rejected.push({ id, errors: errs });
    else accepted.push({ unit: u, text });
  }
  return { accepted, rejected, warnings, skipped };
}

/* ---------- import ---------- */

/**
 * Write accepted strings into data/translations/<code>/<corpus>.json as draft-unreviewed. Returns the files written.
 * Spanish keeps its existing homes; importing for it is refused.
 */
export function writeImport(root, code, accepted, { importedOn }) {
  if (hasLegacySource(code))
    throw new Error(`${code}: text lives in its existing files; edit those, not data/translations`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(importedOn)) throw new Error("importedOn must be YYYY-MM-DD");
  const byCorpus = new Map();
  for (const a of accepted) {
    if (!byCorpus.has(a.unit.corpus)) byCorpus.set(a.unit.corpus, []);
    byCorpus.get(a.unit.corpus).push(a);
  }
  const written = [];
  for (const [corpus, list] of byCorpus) {
    const strings = Object.fromEntries(importedStrings(root, code, corpus));
    for (const { unit, text } of list)
      strings[unit.id] = { text, state: DRAFT, sourceHash: sha(unit.source, 12), importedOn };
    const sorted = Object.fromEntries(
      Object.entries(strings).sort(([a], [b]) => a.localeCompare(b)),
    );
    const rel = translationFile(code, corpus);
    const abs = join(root, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(
      abs,
      `${JSON.stringify({ schema: 1, lang: code, corpus, note: "Written by tools/language-bundle.mjs. Every string is draft-unreviewed until the review system records a human review.", strings: sorted }, null, 1)}\n`,
    );
    written.push(rel);
  }
  return written;
}
