// Build a publisher-style planning draft from teacher choices and class-level evidence.
// Student rows and identifiers never enter the generated document.
import { CONTENT_AREAS, CONTENT_APPLICATIONS, DOMAIN_LIST, KLU_FUNCTIONS, KLUS, WIDA_LINKS } from "./instruction-data.js";
import { activitiesFor, bandForGrade } from "./practice.js";
import { recordsOf } from "./records.js";

const DOMAINS = DOMAIN_LIST;
const LANG_MOVES = Object.freeze({
  Narrate: "sequence events with first, next, then and finally",
  Inform: "define, classify and compare with precise topic vocabulary",
  Explain: "connect ideas with because, so, if and when",
  Argue: "state a claim, select evidence and respond to another view",
});
const ASSESSMENTS = Object.freeze({
  Narrate: "Oral or written retell scored for sequence, key details and comprehensibility.",
  Inform: "Annotated description or short presentation scored for accurate facts, categories and topic words.",
  Explain: "Short explanation scored for a clear relationship, relevant evidence and connecting language.",
  Argue: "Claim-evidence-reasoning response scored for a defensible claim, source use and response to a counterpoint.",
});

/** Use the most frequently lowest-reported domain in the latest available student records. */
export function classLanguageFocus(students = []) {
  const counts = Object.fromEntries(DOMAINS.map((d) => [d, 0]));
  let records = 0;
  for (const student of students) {
    const rec = recordsOf(student).at(-1);
    if (!rec) continue;
    const available = DOMAINS.map((domain) => ({ domain, level: rec.domains?.[domain]?.level }))
      .filter((row) => Number.isFinite(row.level));
    if (!available.length) continue;
    const lowest = Math.min(...available.map((row) => row.level));
    available.filter((row) => row.level === lowest).forEach(({ domain }) => { counts[domain] += 1; });
    records += 1;
  }
  const domain = DOMAINS.reduce((best, d) => counts[d] > counts[best] ? d : best, DOMAINS[0]);
  const tied = DOMAINS.filter((d) => counts[d] === counts[domain]);
  return { domain, count: counts[domain], records, counts, tied };
}

export function generateCurriculumMap({
  title = "Integrated Language and Content Curriculum",
  gradeCluster = "6-8",
  contentArea = "ELD-SC",
  weeks = 36,
  unitCount = 9,
  focusDomain = "Writing",
  focusCount = 0,
  focusRecords = 0,
  focusSource = "data",
  focusTied = false,
  localStandards = "",
  topic = "",
}) {
  const area = CONTENT_AREAS.find((x) => x.id === contentArea) || CONTENT_AREAS[0];
  const nWeeks = Math.max(4, Math.min(40, Number(weeks) || 36));
  const nUnits = Math.max(4, Math.min(12, Number(unitCount) || 9));
  const domain = DOMAINS.includes(focusDomain) ? focusDomain : "Writing";
  const grade = ({ K: "K", 1: 1, "2-3": 2, "4-5": 4, "6-8": 6, "9-12": 9 })[gradeCluster] ?? 6;
  const band = bandForGrade(grade);
  const standard = `WIDA ELD Standard ${({ "ELD-SI": 1, "ELD-LA": 2, "ELD-MA": 3, "ELD-SC": 4, "ELD-SS": 5 })[area.id] || 1}: Language for ${area.label}`;
  const topicLabel = String(topic || "").trim();
  const weeksEach = Math.floor(nWeeks / nUnits);
  const extraWeeks = nWeeks % nUnits;
  const units = Array.from({ length: nUnits }, (_, i) => {
    const klu = KLUS[i % KLUS.length];
    const contentTask = CONTENT_APPLICATIONS[klu]?.[area.id] || CONTENT_APPLICATIONS[klu]?.["ELD-SI"];
    const unitFocus = topicLabel ? `${topicLabel}: ${klu.toLowerCase()} and content meaning` : `${area.short || area.label}: ${klu} with grade-level ideas`;
    const domains = DOMAINS.map((d) => ({
      domain: d,
      practice: d === "Listening" ? "Listen for key ideas, sequence or evidence; record a note or sketch." :
        d === "Speaking" ? "Rehearse the unit task with a partner, then explain or discuss it." :
          d === "Reading" ? "Read a short, grade-appropriate source and annotate vocabulary and evidence." :
            "Draft, receive feedback against the criteria, revise and complete an independent transfer response.",
      activities: activitiesFor(d, null, band, 1),
    }));
    return {
      number: i + 1,
      weeks: weeksEach + (i < extraWeeks ? 1 : 0),
      klu,
      focus: unitFocus,
      question: `How can we ${KLU_FUNCTIONS[klu].toLowerCase()} about ${topicLabel || area.label.toLowerCase()}?`,
      contentTask,
      languageTarget: `Students will ${KLU_FUNCTIONS[klu].toLowerCase()} using language to ${LANG_MOVES[klu]}.`,
      vocabulary: "Build a short visual word bank from the unit's essential concepts, precise verbs and connecting words.",
      formative: `Collect one listening or reading check and one ${domain.toLowerCase()} sample. Use the ${klu.toLowerCase()} success criteria to choose the next model, practice or extension.`,
      summative: ASSESSMENTS[klu],
      domains,
    };
  });
  return {
    title: String(title || "Integrated Language and Content Curriculum").trim(),
    gradeCluster,
    contentArea: area.label,
    areaId: area.id,
    weeks: nWeeks,
    unitCount: nUnits,
    band,
    standard,
    localStandards: String(localStandards || "").trim(),
    focusDomain: domain,
    focusCount: Number(focusCount) || 0,
    focusRecords: Number(focusRecords) || 0,
    dataNote: focusSource === "teacher" ? "Teacher-selected language focus. Class score summaries were not used to choose it." : focusRecords ? focusTied ? `No single domain stood out in the latest class profiles; ${domain} is one of several tied starting points. This summarizes ordinal reports, not student ability; confirm the focus with recent work samples.` : `Available latest class profiles suggest ${domain} as a commonly lowest-reported domain. This summarizes ordinal reports, not student ability; confirm the focus with recent work samples.` : `No usable class scores were available. ${domain} is the starting focus; confirm or change it with recent work samples.`,
    topic: topicLabel,
    units,
    assessments: ["Entry task: brief, ungraded sample in the unit language function and content area.", "Formative checks: collect short receptive and productive language samples during each unit; note the support used.", "Midcourse review: compare work samples against the same success criteria and adjust models or supports.", "Culminating task: students independently transfer the language function to a new grade-level topic; review content understanding and language evidence separately."],
    differentiation: [
      "Entering and Emerging: picture or labeled diagram, a compact word bank, modeled language, oral rehearsal and a frame with key content left for students to supply.",
      "Developing and Expanding: partially completed organizer, fewer frame prompts, transition words and a choice of evidence to compare.",
      "Bridging and Reaching: precise vocabulary, varied sentence structures, synthesis across sources and a prompt to address a counterpoint or limitation.",
      "Keep the grade-level content goal and thinking demand consistent. Fade language supports as independent evidence grows; use each learner's current work and documented plans when selecting supports.",
    ],
    resources: [
      { title: "WIDA English Language Development Standards Framework", href: WIDA_LINKS.standards },
      { title: "WIDA Language Charts (released August 2026)", href: WIDA_LINKS.charts },
      { title: "WIDA ACCESS and Language Charts guidance", href: "https://wida.wisc.edu/revisingaccess" },
    ],
    pacingNote: "Pacing is a draft. Confirm it against the local content standards, adopted materials, school calendar and current WIDA Language Expectations for this grade cluster before teaching.",
  };
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export function curriculumMapHtml(plan) {
  const unitMarkup = plan.units.map((u) => `<section><h2>Unit ${u.number}: ${esc(u.focus)}</h2><p><strong>Pacing:</strong> ${u.weeks} weeks · <strong>Key Language Use:</strong> ${esc(u.klu)}</p><p><strong>Essential question:</strong> ${esc(u.question)}</p><p><strong>Content task:</strong> ${esc(u.contentTask)}</p><p><strong>Language target:</strong> ${esc(u.languageTarget)}</p><p><strong>Vocabulary:</strong> ${esc(u.vocabulary)}</p><p><strong>Formative check:</strong> ${esc(u.formative)}</p><p><strong>Performance evidence:</strong> ${esc(u.summative)}</p><h3>Language practice and activities</h3><ul>${u.domains.map((d) => `<li><strong>${d.domain}:</strong> ${esc(d.practice)} ${d.activities.map((a) => `<a href="${esc(a.href)}">${esc(a.title)}</a>`).join(" · ")}</li>`).join("")}</ul></section>`).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(plan.title)}</title><style>body{font:16px/1.55 Arial,sans-serif;color:#202b34;max-width:900px;margin:2rem auto;padding:0 1rem}h1,h2{color:#17324d}section{break-inside:avoid;border-top:2px solid #1fa6a2;padding:1rem 0}a{color:#125b78}@media print{body{margin:.5in}section{break-inside:avoid}}</style></head><body><h1>${esc(plan.title)}</h1><p>Grades ${esc(plan.gradeCluster)} · ${esc(plan.contentArea)} · ${plan.weeks} weeks · ${plan.unitCount} units</p><p>${esc(plan.standard)} · ${esc(plan.focusDomain)} focus</p>${plan.localStandards ? `<p><strong>Local content standards:</strong> ${esc(plan.localStandards)}</p>` : ""}<p>${esc(plan.dataNote)}</p><p>Review 2025–26 WIDA ACCESS scores with caution; use current work samples and the WIDA Language Charts when adapting language goals and assessment.</p>${unitMarkup}<section><h2>Assessment plan</h2><ul>${plan.assessments.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><h2>Language access by proficiency range</h2><ul>${plan.differentiation.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><h2>Framework and resources</h2><ul>${plan.resources.map((r) => `<li><a href="${esc(r.href)}">${esc(r.title)}</a></li>`).join("")}</ul><p>${esc(plan.pacingNote)}</p></section></body></html>`;
}
