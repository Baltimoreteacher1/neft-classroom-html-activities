import { PARTS_NOTE, partLines } from "./parts.js";
// Exports for the MSTAR lab: CSV, JSON, print-ready HTML, and reviewed family summaries in English and Spanish.
//
// Rules that hold everywhere in this file:
//  - Spreadsheet formula injection is blocked: a cell that starts with = + - @ or a tab/CR is prefixed with an
//    apostrophe, so a name or note can never run as a formula in Excel or Sheets.
//  - Every export carries its provenance and its limitations, including "not an official MSDE or WIDA product".
//  - A family summary is prepared for teacher review. The lab never sends anything anywhere.
export const EXPORTS_VERSION = "2026-12-12.1";

export const OFFICIAL_NOTE =
  "Prepared with the MSTAR Predictions & Planning Lab, an independent teacher tool. Not produced, reviewed or endorsed by MSDE or WIDA. No state score is predicted.";

export const escapeHTML = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/** One CSV cell: injection-guarded, then quoted when needed. */
export function csvCell(value) {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[",\n\r]/.test(s)) s = `"${s.replaceAll('"', '""')}"`;
  return s;
}

export function toCSV(headers, rows) {
  return [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\r\n");
}

export const planJSON = (plan) =>
  JSON.stringify(
    {
      kind: "mstar-instructional-plan",
      schema: 1,
      exportedAt: new Date().toISOString(),
      officialNote: OFFICIAL_NOTE,
      plan,
    },
    null,
    2,
  );

const li = (list) => list.map((x) => `<li>${escapeHTML(x)}</li>`).join("");

const planSections = (plan) => [
  {
    heading: "Evidence behind this plan",
    body: `<ul><li>${escapeHTML(plan.evidence.wida)}</li><li>${escapeHTML(plan.evidence.academic)}</li><li>Evidence completeness: ${escapeHTML(plan.evidence.completeness)}</li></ul>`,
  },
  plan.strengths.length
    ? { heading: "Demonstrated strengths", body: `<ul>${li(plan.strengths)}</ul>` }
    : null,
  {
    heading: "Priority content and language needs",
    body: `<ul>${plan.priorities.map((p) => `<li><strong>${escapeHTML(p.label)}</strong> (${escapeHTML(p.className)}) — ${escapeHTML(p.why)}</li>`).join("")}</ul>`,
  },
  plan.readinessParts?.length
    ? {
        heading: "Language readiness by test part",
        body: `<ul>${li(partLines(plan.readinessParts))}</ul><p class="small">${escapeHTML(PARTS_NOTE)}</p>`,
      }
    : null,
  {
    heading: "Standards",
    body: `<ul>${plan.standards.map((s) => `<li>${escapeHTML(s.academic)}<br><span class="small">${escapeHTML(s.wida)}</span></li>`).join("")}</ul>`,
  },
  {
    heading: "Objectives",
    body: `<ul>${plan.objectives.map((o) => `<li><strong>Content:</strong> ${escapeHTML(o.content)}<br><strong>Language:</strong> ${escapeHTML(o.language)}</li>`).join("")}</ul>`,
  },
  { heading: "Success criteria", body: `<ul>${li(plan.successCriteria)}</ul>` },
  { heading: "Weekly actions", body: `<ol>${li(plan.weeklyActions)}</ol>` },
  { heading: "Teaching strategies", body: `<ul>${li(plan.strategies)}</ul>` },
  {
    heading: "Vocabulary and language functions",
    body: `<p><strong>Vocabulary:</strong> ${escapeHTML(plan.vocabulary.join(", "))}</p><p><strong>Functions:</strong> ${escapeHTML(plan.languageFunctions.join("; "))}</p>`,
  },
  { heading: "Instructional supports", body: `<ul>${li(plan.supports)}</ul>` },
  {
    heading: "Formative assessment",
    body: plan.formative
      .map(
        (f) =>
          `<h3>${escapeHTML(f.title)}</h3><p><strong>Visual version:</strong> ${escapeHTML(f.visual.prompt)}</p><p><strong>Written version:</strong> ${escapeHTML(f.written.prompt)}</p><p><em>What the two versions separate:</em> ${escapeHTML(f.separates)}</p>`,
      )
      .join(""),
  },
  { heading: "Feedback, revision and a new attempt", body: `<ul>${li(plan.feedbackLoop)}</ul>` },
  {
    heading: "Independent transfer",
    body: `<p>${escapeHTML(plan.transfer.task)}</p><ul>${li(plan.transfer.criteria)}</ul>`,
  },
  {
    heading: "When to fade the scaffold",
    body: `<ul>${plan.fadeCriteria.map((f) => `<li>${escapeHTML(f.fade)}</li>`).join("")}</ul>`,
  },
  {
    heading: "Progress monitoring",
    body: `<ul>${li(plan.monitoring.measure)}</ul><p>${escapeHTML(plan.monitoring.cadence)} ${escapeHTML(plan.monitoring.note)}</p>`,
  },
  {
    heading: "Review dates",
    body: `<ul>${plan.reviewDates.map((r) => `<li>Week ${r.week}, ${escapeHTML(r.date)}: ${escapeHTML(r.what)}</li>`).join("")}</ul>`,
  },
  plan.resources?.length
    ? {
        heading: "Language Page resources",
        body: `<ul>${plan.resources.map((r) => `<li><a href="${escapeHTML(r.url)}">${escapeHTML(r.title)}</a> — ${escapeHTML(r.why)}</li>`).join("")}</ul>`,
      }
    : null,
  {
    heading: "Limitations",
    body: `<ul>${li(plan.limitations)}</ul><p class="small">${escapeHTML(OFFICIAL_NOTE)}</p>`,
  },
];

/** A print-ready, self-contained HTML document. The page prints on A4/Letter with headings that survive. */
export function planHTML(plan, { lang = "en" } = {}) {
  const title = `${plan.studentName} — ${plan.subjectLabel} plan, ${plan.weeks} weeks`;
  const sections = planSections(plan).filter(Boolean);
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHTML(title)}</title>
<style>
:root{--ink:#24323f;--navy:#17324d;--teal:#1fa6a2;--cream:#f7f4ec;--amber:#f2c15b}
*{box-sizing:border-box}
body{margin:0;padding:28px;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:#fff}
header{border-bottom:3px solid var(--teal);padding-bottom:10px;margin-bottom:18px}
h1{font-size:24px;color:var(--navy);margin:0 0 4px}
h2{font-size:18px;color:var(--navy);margin:22px 0 6px;break-after:avoid}
h3{font-size:16px;margin:10px 0 4px}
.meta{color:#4a5a68;font-size:1.0625rem}
.small{color:#4a5a68;font-size:1rem}
ul,ol{margin:6px 0 6px 20px;padding:0}
li{margin:3px 0}
a{color:#0e6f6b}
@media print{body{padding:0}header{margin-top:0}}
</style>
</head>
<body>
<header>
<h1>${escapeHTML(title)}</h1>
<p class="meta">Grade ${escapeHTML(plan.grade)} · ${escapeHTML(plan.schoolYear || "")} · ${escapeHTML(plan.assessment || "No state assessment applies")} · Cycle: ${plan.weeks} weeks from ${escapeHTML(plan.startDate)}</p>
<p class="meta">${escapeHTML(plan.synthetic ? "FICTIONAL DEMONSTRATION DATA — not a student record." : "Teacher working document. Review before sharing.")}</p>
</header>
${sections.map((s) => `<section><h2>${escapeHTML(s.heading)}</h2>${s.body}</section>`).join("\n")}
</body>
</html>`;
}

/**
 * Family summary, English or Spanish. Short, strengths first, one action for home, and an explicit statement
 * that nothing here is a test score. The teacher reviews it before anything leaves the room.
 */
export function familySummary(plan, lang = "en") {
  const first = (plan.studentName || "The student").split(" ")[0];
  const priority = plan.priorities[0]?.label?.toLowerCase() || (lang === "es" ? "explicar su trabajo" : "explaining their work");
  const strength =
    plan.strengths[0] ||
    (lang === "es" ? "participar en clase y intentar el trabajo" : "joining in and trying the work");
  const review = plan.reviewDates?.at(-1)?.date || plan.startDate;
  const resource = plan.resources?.[0]?.title || null;
  if (lang === "es")
    return {
      lang: "es",
      title: `Resumen del plan de aprendizaje: ${plan.studentName}`,
      reviewed: false,
      note: "El maestro revisa este resumen antes de compartirlo. No es un resultado de examen.",
      lines: [
        `Área: ${plan.subjectLabel}. Duración: ${plan.weeks} semanas, desde el ${plan.startDate}.`,
        `Lo que ya hace bien: ${strength}.`,
        `En qué estamos trabajando: ${first} practica cómo ${priority}.`,
        `Cómo ayudamos en clase: usamos dibujos y tablas primero, después una oración modelo, y después la explicación escrita.`,
        `Cómo puede ayudar en casa (10 minutos, 2 o 3 veces por semana): pida a ${first} que explique un dibujo con sus propias palabras y pregunte: «¿Cómo lo sabes?».`,
        resource ? `Recurso de práctica: ${resource}.` : null,
        `Revisaremos este plan el ${review}.`,
        "Este plan no predice un resultado de examen estatal. Es un plan de enseñanza.",
      ].filter(Boolean),
    };
  return {
    lang: "en",
    title: `Learning plan summary: ${plan.studentName}`,
    reviewed: false,
    note: "The teacher reviews this summary before sharing it. It is not a test result.",
    lines: [
      `Subject: ${plan.subjectLabel}. Cycle: ${plan.weeks} weeks from ${plan.startDate}.`,
      `What ${first} already does well: ${strength}.`,
      `What we are working on: ${first} is practising how to ${priority}.`,
      `How we help in class: a picture or table first, then a sentence frame, then the written explanation.`,
      `How you can help at home (10 minutes, two or three times a week): ask ${first} to explain a drawing in their own words, then ask, “How do you know?”.`,
      resource ? `Practice resource: ${resource}.` : null,
      `We will review this plan on ${review}.`,
      "This plan does not predict a state test result. It is a teaching plan.",
    ].filter(Boolean),
  };
}

/** Class summary rows for CSV: one row per student, with the evidence state stated rather than implied. */
export function classSummaryRows(bundles, students, subject = "math") {
  return students.map((st) => {
    const b = bundles[st.id];
    const r = b?.readinessBySubject?.[subject];
    return [
      st.name,
      b?.grade ?? "",
      r?.wida?.overall?.toFixed(1) ?? "",
      r?.wida?.levelVersion || "",
      r?.wida?.academicYear || "",
      r?.applicable?.entry?.short || "No state test",
      r?.standing?.label || "No academic record",
      r?.priorities?.[0]?.demand?.label || "No priority above profile",
      r?.completeness?.label || "",
      r?.differentiation?.label || "",
    ];
  });
}

export const CLASS_SUMMARY_HEADERS = [
  "Student",
  "Grade",
  "WIDA Overall",
  "Level version",
  "WIDA year",
  "State assessment",
  "Academic standing",
  "Top priority demand",
  "Evidence completeness",
  "Content or language",
];

/** Evidence-gap report as printable HTML, with the order of work and what each item would resolve. */
export function gapReportHTML({ studentName, gaps, synthetic = false }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Evidence gaps — ${escapeHTML(studentName)}</title>
<style>body{font:16px/1.55 system-ui,sans-serif;color:#24323f;padding:24px;max-width:760px}h1{font-size:22px;color:#17324d}li{margin:8px 0}.small{color:#4a5a68;font-size:1rem}</style></head>
<body><h1>Evidence gaps: ${escapeHTML(studentName)}</h1>
<p class="small">${escapeHTML(synthetic ? "Fictional demonstration data." : "Teacher working document.")} ${escapeHTML(OFFICIAL_NOTE)}</p>
<ol>${gaps.map((g) => `<li><strong>${escapeHTML(g.what)}</strong> — ${escapeHTML(g.why)}<br><span class="small">How: ${escapeHTML(g.how)} (${escapeHTML(g.effort)})</span></li>`).join("")}</ol>
</body></html>`;
}

/** Methodology and model-card report, so a reader can audit the lab without opening the code. */
export function methodologyHTML({ ladder, models, acceptance, sources }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Methodology — MSTAR Predictions & Planning Lab</title>
<style>body{font:16px/1.55 system-ui,sans-serif;color:#24323f;padding:24px;max-width:900px}h1{font-size:23px;color:#17324d}h2{font-size:18px;color:#17324d;margin-top:26px}table{border-collapse:collapse;width:100%;margin:8px 0}th,td{border:1px solid #cfd8e0;padding:6px 8px;text-align:left;vertical-align:top;font-size:1.0625rem}.small{color:#4a5a68;font-size:1rem}</style></head>
<body><h1>Methodology and model cards</h1>
<p class="small">${escapeHTML(OFFICIAL_NOTE)}</p>
<h2>Capability ladder</h2><table><thead><tr><th>Level</th><th>Capability</th><th>Status</th><th>Produces</th><th>Gate</th></tr></thead><tbody>
${ladder.map((l) => `<tr><td>${escapeHTML(l.level)}</td><td>${escapeHTML(l.label)}</td><td>${escapeHTML(l.status)}</td><td>${escapeHTML(l.produces)}</td><td>${escapeHTML(l.gate)}</td></tr>`).join("")}
</tbody></table>
<h2>Models evaluated</h2><table><thead><tr><th>Model</th><th>Family</th><th>Status</th><th>Built</th><th>Trained on</th><th>Limitations</th></tr></thead><tbody>
${models.map((m) => `<tr><td>${escapeHTML(m.label)}</td><td>${escapeHTML(m.family)}</td><td>${escapeHTML(m.status)}</td><td>${m.built ? "yes" : "no"}</td><td>${escapeHTML(m.trainedOn)}</td><td>${escapeHTML(m.limitations.join(" "))}</td></tr>`).join("")}
</tbody></table>
<h2>Acceptance criteria before any number is shown</h2><ul>
${Object.entries(acceptance).map(([k, v]) => `<li><strong>${escapeHTML(k)}</strong>: ${escapeHTML(Array.isArray(v) ? v.join(" to ") : v)}</li>`).join("")}
</ul>
<h2>Sources</h2><ul>${sources.map((s) => `<li><strong>${escapeHTML(s.title)}</strong>, ${escapeHTML(s.publisher)}${s.publishedOn ? `, ${escapeHTML(s.publishedOn)}` : ""}${s.url ? ` — <a href="${escapeHTML(s.url)}">${escapeHTML(s.url)}</a>` : ""}<br><span class="small">${escapeHTML(s.status === "read" ? `Read ${s.readOn}.` : "Cited reference.")} ${escapeHTML(s.limitations)}</span></li>`).join("")}</ul>
</body></html>`;
}
