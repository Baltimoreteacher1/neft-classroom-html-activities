/**
 * Pack: caregiver-confusion-sim. Turns persona replies into a prioritized fix list for the family pages.
 *
 * Output (outDir):
 *   caregiver-fix-list.csv        one row per issue, ranked: page, persona, issue type, quote, where, problem, suggested fix
 *   caregiver-page-summary.csv    one row per page: readiness (EN, ES), issue counts, priority, the model's top fixes
 *   jargon-by-term.csv            terms flagged on several pages (fix once in data/family-glossary.json or the sidecars)
 *   caregiver-sim-all.jsonl       every parsed reply
 * An issue's quote must appear in the page text the persona read; a quote that does not is kept but
 * marked quote_unverified and ranked lower. Suggested fixes are AI drafts, not edits: change the sidecar
 * (never a generated page) and keep Spanish labeled needs-review.
 */

import { writeCsv, writeJsonl, writeOut } from "../lib/io.mjs";
import { extractJson } from "../lib/json-reply.mjs";

const norm = (s) =>
  String(s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v, n = 300) => String(v ?? "").slice(0, n);
const WEIGHT = { unclear_step: 6, jargon: 5, assumed_knowledge: 4, missing: 3 };

/** One reply -> normalized issues, each with a verified flag. */
export function readReply(text, outline) {
  const j = text ? extractJson(text) : null;
  if (!j || typeof j !== "object") return null;
  const hay = norm(outline.map((l) => l.text).join(" "));
  const check = (q) => {
    const n = norm(q);
    return n.length >= 3 && hay.includes(n);
  };
  const issues = [];
  for (const x of arr(j.jargon))
    issues.push({
      type: "jargon",
      quote: str(x?.term, 120),
      where: str(x?.where, 80),
      problem: str(x?.why),
      fix: str(x?.plain_instead),
    });
  for (const x of arr(j.assumed_knowledge))
    issues.push({
      type: "assumed_knowledge",
      quote: str(x?.quote, 160),
      where: str(x?.where, 80),
      problem: str(x?.missing),
      fix: "",
    });
  for (const x of arr(j.unclear_steps))
    issues.push({
      type: "unclear_step",
      quote: str(x?.quote, 160),
      where: str(x?.where, 80),
      problem: str(x?.problem),
      fix: str(x?.fix),
    });
  for (const x of arr(j.missing))
    issues.push({ type: "missing", quote: "", where: "", problem: str(x), fix: "" });
  for (const i of issues) i.verified = i.type === "missing" ? true : check(i.quote);
  const readiness = Number.isFinite(Number(j.readiness))
    ? Math.max(1, Math.min(5, Number(j.readiness)))
    : null;
  return {
    readiness,
    wouldStopAt: str(j.would_stop_at),
    topFixes: arr(j.top_fixes)
      .map((f) => str(f))
      .slice(0, 3),
    issues,
  };
}

export const issuePriority = (i, readiness) =>
  Math.round(
    (WEIGHT[i.type] ?? 3) * (i.verified ? 1 : 0.4) * (readiness ? 1 + (5 - readiness) / 4 : 1) * 10,
  );

export async function parseResults({ results, requests, outDir }) {
  const byId = new Map(results.map((r) => [r.id, r]));
  const pages = new Map();
  const all = [];
  for (const req of requests) {
    const { page, persona, file, title, outline } = req.meta;
    const parsed = readReply(byId.get(req.id)?.text, outline);
    const p = pages.get(page) ?? { page, file, title, personas: {}, issues: [] };
    pages.set(page, p);
    if (!parsed) {
      p.personas[persona] = { readiness: null, topFixes: [] };
      continue;
    }
    p.personas[persona] = {
      readiness: parsed.readiness,
      topFixes: parsed.topFixes,
      wouldStopAt: parsed.wouldStopAt,
    };
    for (const i of parsed.issues) p.issues.push({ ...i, persona, readiness: parsed.readiness });
    all.push({ id: req.id, ...parsed });
  }
  const issueRows = [];
  const pageRows = [];
  const terms = new Map();
  for (const p of pages.values()) {
    const ranked = p.issues.map((i) => ({ ...i, priority: issuePriority(i, i.readiness) }));
    const pagePriority =
      ranked.reduce((s, i) => s + i.priority, 0) +
      ["en", "es"].reduce((s, k) => s + (5 - (p.personas[k]?.readiness ?? 3)) * 15, 0);
    pageRows.push({
      page: p.page,
      title: p.title,
      priority: pagePriority,
      readiness_en: p.personas.en?.readiness ?? "",
      readiness_es: p.personas.es?.readiness ?? "",
      jargon: ranked.filter((i) => i.type === "jargon").length,
      assumed_knowledge: ranked.filter((i) => i.type === "assumed_knowledge").length,
      unclear_steps: ranked.filter((i) => i.type === "unclear_step").length,
      missing: ranked.filter((i) => i.type === "missing").length,
      would_stop_at_en: p.personas.en?.wouldStopAt ?? "",
      would_stop_at_es: p.personas.es?.wouldStopAt ?? "",
      top_fixes_en: (p.personas.en?.topFixes ?? []).join(" | "),
      top_fixes_es: (p.personas.es?.topFixes ?? []).join(" | "),
      source_file: p.file,
      origin: "ai_simulation",
      review_state: "unreviewed",
    });
    for (const i of ranked) {
      issueRows.push({
        priority: i.priority,
        page: p.page,
        persona: i.persona,
        type: i.type,
        where: i.where,
        quote: i.quote,
        problem: i.problem,
        suggested_fix: i.fix,
        quote_verified: i.verified ? "yes" : "no",
        source_file: p.file,
        origin: "ai_simulation",
        review_state: "unreviewed",
      });
      if (i.type === "jargon" && i.verified) {
        const key = `${i.persona}:${norm(i.quote)}`;
        const t = terms.get(key) ?? {
          persona: i.persona,
          term: i.quote,
          pages: new Set(),
          fix: i.fix,
        };
        t.pages.add(p.page);
        terms.set(key, t);
      }
    }
  }
  pageRows.sort((a, b) => b.priority - a.priority || (a.page < b.page ? -1 : 1));
  issueRows.sort((a, b) => b.priority - a.priority || (a.page < b.page ? -1 : 1));
  pageRows.forEach((r, i) => {
    r.rank = i + 1;
  });
  issueRows.forEach((r, i) => {
    r.rank = i + 1;
  });
  const termRows = [...terms.values()]
    .filter((t) => t.pages.size > 1)
    .sort((a, b) => b.pages.size - a.pages.size)
    .map((t) => ({
      persona: t.persona,
      term: t.term,
      pages: t.pages.size,
      example_pages: [...t.pages].slice(0, 8).join(" "),
      plain_instead: t.fix,
    }));
  const files = [
    writeCsv(
      outDir,
      "caregiver-fix-list.csv",
      [
        "rank",
        "priority",
        "page",
        "persona",
        "type",
        "where",
        "quote",
        "problem",
        "suggested_fix",
        "quote_verified",
        "source_file",
        "origin",
        "review_state",
      ],
      issueRows,
    ),
    writeCsv(
      outDir,
      "caregiver-page-summary.csv",
      [
        "rank",
        "priority",
        "page",
        "title",
        "readiness_en",
        "readiness_es",
        "jargon",
        "assumed_knowledge",
        "unclear_steps",
        "missing",
        "would_stop_at_en",
        "would_stop_at_es",
        "top_fixes_en",
        "top_fixes_es",
        "source_file",
        "origin",
        "review_state",
      ],
      pageRows,
    ),
    writeCsv(
      outDir,
      "jargon-by-term.csv",
      ["persona", "term", "pages", "example_pages", "plain_instead"],
      termRows,
    ),
    writeJsonl(outDir, "caregiver-sim-all.jsonl", all),
  ];
  const summary = {
    pages: pages.size,
    runs: requests.length,
    replies: all.length,
    unparsed: requests.length - all.length,
    issues: issueRows.length,
    unverifiedQuotes: issueRows.filter((r) => r.quote_verified === "no").length,
    repeatedJargonTerms: termRows.length,
  };
  files.push(writeOut(outDir, "summary.json", `${JSON.stringify(summary, null, 2)}\n`));
  return { ...summary, files };
}
