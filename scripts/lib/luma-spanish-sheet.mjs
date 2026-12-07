/**
 * The printable review sheet for Luma's Spanish: safety wording and factual claims first, each row with
 * the screen a family meets it on, its source file and line, and the recorded source for what it claims.
 */
import { INTENTS, SOURCES } from "../../lp/assets/luma/knowledge.js";
import { digestOf, RISKS, riskOf, scanLumaSpanish, surfaceOf } from "./luma-spanish.mjs";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

/** What backs a claim, from the code's own records. Nothing is guessed. */
export function sourceFor(row) {
  const intent = row.key.match(/^INTENTS\[([a-z0-9-]+)\]/)?.[1];
  const sources = INTENTS.find((i) => i.id === intent)?.sources ?? [];
  if (sources.length)
    return sources.map((k) => `${SOURCES[k].title} <${SOURCES[k].url}>`).join("; ");
  if (row.file.endsWith("report.js"))
    return "Site page <https://thelanguagepage.com/access-guide/scores/>";
  return "No source recorded";
}

export function renderLumaSheetHtml(
  root,
  entries,
  { generated = new Date().toISOString().slice(0, 10) } = {},
) {
  const lines = new Map(scanLumaSpanish(root).rows.map((r) => [`${r.file}\u0000${r.key}`, r.line]));
  const rows = entries.map((e) => ({
    ...e,
    risk: riskOf(e),
    line: lines.get(`${e.file}\u0000${e.key}`),
  }));
  let n = 0;
  const table = (list, withSource) => `<table>
<thead><tr><th class="n">#</th><th>English</th><th>Español</th><th class="mark">OK</th><th class="fix">Change it to…</th></tr></thead>
<tbody>
${list
  .map(
    (r) =>
      `<tr><td class="n">${++n}</td><td lang="en">${esc(r.en)}<div class="key">${esc(r.file)}:${r.line ?? "?"} · ${esc(r.key)}</div>${withSource ? `<div class="src">Source: ${esc(sourceFor(r))}</div>` : ""}</td><td lang="es">${esc(r.es)}</td><td class="mark">☐</td><td class="fix"></td></tr>`,
  )
  .join("\n")}
</tbody></table>`;
  const sections = RISKS.map(({ id, label }) => {
    const inRisk = rows.filter((r) => r.risk === id);
    if (!inRisk.length) return "";
    const bySurface = Map.groupBy(inRisk, surfaceOf);
    return `<section><h2>${esc(label)} <small>${inRisk.length}</small></h2>
${[...bySurface]
  .map(
    ([surface, list]) =>
      `<h3>${esc(surface)} <small>${list.length}</small></h3>${table(list, id === "safety" || id === "claim")}`,
  )
  .join("\n")}
</section>`;
  }).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Luma Spanish review</title>
<style>
:root{--ink:#17324d;--line:#c9d6e2;--soft:#eef4f9;--warn:#fff4d6}
*{box-sizing:border-box}
body{margin:0;padding:24px;font:16px/1.5 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--ink);background:#fff}
main{max-width:1000px;margin:0 auto}
h2{margin:32px 0 8px;break-after:avoid}h3{margin:20px 0 6px;font-size:1rem;break-after:avoid}
h2 small,h3 small{font-weight:400;color:#51657a}
.notice{background:var(--warn);border:1px solid #e3c875;border-radius:10px;padding:12px 16px}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th,td{border:1px solid var(--line);padding:6px 8px;vertical-align:top;text-align:left;overflow-wrap:anywhere}
th{background:var(--soft);font-size:.85rem}
.n{width:52px;color:#51657a}.mark{width:44px;text-align:center}.fix{width:22%}
.key,.src{margin-top:4px;font-size:12px;color:#5b6f83}.key{font-family:ui-monospace,Menlo,monospace}
.sign td{height:2.6em}
tr{break-inside:avoid}
@media print{body{padding:0}}
</style>
</head>
<body>
<main>
<h1>Luma, the family guide: Spanish review</h1>
<p>Generated ${esc(generated)} · ${rows.length} strings · wording set <code>${digestOf(entries)}</code></p>
<div class="notice"><strong>Status: draft.</strong> This Spanish was machine-assisted and no qualified native-speaking educator has reviewed it. Nothing here is certified or validated until a reviewer records decisions and they are imported.</div>
<h2>Who should review</h2>
<p>A native or near-native Spanish speaker who works with multilingual families in a school setting (for example an ESOL or bilingual educator, or a school-district interpreter).</p>
<table class="sign"><tbody>
<tr><td>Reviewer name</td><td></td></tr><tr><td>Role and qualification</td><td></td></tr>
<tr><td>Spanish varieties you know well</td><td></td></tr><tr><td>Dates reviewed</td><td></td></tr>
<tr><td>Sections reviewed</td><td></td></tr><tr><td>Signature</td><td></td></tr>
</tbody></table>
<h2>How to review</h2>
<ol>
<li>Work from section 1 down. Sections 1 and 2 matter most.</li>
<li>Check meaning, respect (<em>usted</em> throughout), plain wording an adult understands on first reading, and expressions that differ between Central American, Caribbean, Mexican and South American families.</li>
<li>For claims, open the source. If the English claim itself looks wrong or has no source, write that in the last column.</li>
<li>Safety screen rows are search patterns, not sentences. Add everyday phrases families might use that are missing.</li>
<li>Keep words in {braces} unchanged.</li>
<li>Record decisions in the matching CSV (<code>approve</code> or <code>change</code>, your name on every decided row), then import it.</li>
</ol>
<p>Not covered: AI replies are written at the moment of asking and cannot be reviewed in advance (they are labeled as AI answers), and Spanish elsewhere on the site outside Luma.</p>
${sections}
</main>
</body>
</html>
`;
}
