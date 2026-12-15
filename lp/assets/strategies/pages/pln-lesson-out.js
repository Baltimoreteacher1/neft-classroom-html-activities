// Planner outputs: the printable lesson plan, plain text for copying, and the document model for .docx export.
import { BASE, esc, L, t } from "../ui.js";
import { gradeName, label } from "./pln-common.js";
import { totalMinutes } from "./pln-lesson.js";

const TIERS = ["high", "moderate", "light"];
const titleOf = (index, slug) => {
  const a = index.find((x) => x.slug === slug);
  return a ? L(a.title) : t("ss.pln.step.none");
};

/** Rows every output shares, in order. */
function parts(lesson, index, ref, cls) {
  const inp = lesson.inputs;
  const seq = ref.supports.sequence;
  const meta = [
    [t("ss.pln.f.grade"), gradeName(inp.grade)],
    [t("ss.pln.f.subject"), label(ref, "subjects", inp.subject)],
    [t("ss.pln.f.topic"), inp.topic],
    ...(inp.standard ? [[t("ss.pln.f.standard"), inp.standard]] : []),
    [t("ss.pln.f.minutes"), t("ss.pln.minN", { n: totalMinutes(lesson.steps) })],
    [t("ss.pln.f.klu"), label(ref, "keyLanguageUses", inp.klu)],
    [
      t("ss.pln.f.domains"),
      [inp.domain, inp.domain2]
        .filter(Boolean)
        .map((d) => label(ref, "domains", d))
        .join(", "),
    ],
    ...(inp.date ? [[t("ss.pln.f.date"), inp.date]] : []),
  ];
  const steps = lesson.steps.map((s, i) => {
    const q = seq.find((x) => x.id === s.id) || seq[i];
    return {
      n: i + 1,
      name: L(q.name),
      purpose: L(q.purpose),
      minutes: s.minutes,
      strategy: s.strategy ? titleOf(index, s.strategy) : t("ss.pln.step.none"),
      slug: s.strategy,
      supports: TIERS.map((k) => ({
        tier: k,
        label: t(`ss.pln.tier.${k}`),
        count: cls ? cls.mix[k] || 0 : null,
        text: L(q.supports?.[k]),
      })),
      notes: s.notes,
    };
  });
  const level = inp.level || cls?.level || "3";
  const dom = ref.supports.domains[inp.domain]?.[level];
  const lang = dom
    ? {
        title: t("ss.pln.lang.title", { domain: label(ref, "domains", inp.domain), level }),
        rows: [
          [t("ss.pln.lang.discourse"), L(dom.discourse)],
          [t("ss.pln.lang.sentence"), L(dom.sentence)],
          [t("ss.pln.lang.word"), L(dom.word)],
          [t("ss.pln.lang.fade"), L(dom.fadeTo)],
        ],
        moves: L(dom.teacherMoves) || [],
      }
    : null;
  return { inp, meta, steps, lang };
}

export function lessonSheetHtml(lesson, index, ref, cls) {
  const { inp, meta, steps, lang } = parts(lesson, index, ref, cls);
  return `<article class="ss-sheet pln-sheet">
<h2>${esc(inp.title)}</h2>
<dl class="pln-meta">${meta.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
<h3>${esc(t("ss.pln.f.cobj"))}</h3><p>${esc(inp.contentObj)}</p>
<h3>${esc(t("ss.pln.f.lobj"))}</h3><p>${esc(inp.langObj)}</p>
<p class="pln-demand"><strong>${esc(t("ss.pln.demand.title"))}</strong> ${esc(t("ss.pln.demand"))}</p>
<h3>${esc(t("ss.pln.steps"))}</h3>
<ol class="pln-print-steps">${steps
    .map(
      (
        s,
      ) => `<li><p><strong>${esc(s.name)}</strong> · ${esc(t("ss.pln.minN", { n: s.minutes }))} · ${esc(s.strategy)}</p>
<p class="muted">${esc(s.purpose)}</p>
<ul>${s.supports.map((x) => `<li><strong>${esc(x.label)}${x.count === null ? "" : ` (${esc(t("ss.pln.studentsN", { n: x.count }))})`}:</strong> ${esc(x.text)}</li>`).join("")}</ul>
${s.notes ? `<p><strong>${esc(t("ss.pln.step.notes"))}:</strong> ${esc(s.notes)}</p>` : ""}</li>`,
    )
    .join("")}</ol>
${
  lang
    ? `<h3>${esc(lang.title)}</h3><dl class="pln-meta pln-meta-wide">${lang.rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
<p><strong>${esc(t("ss.pln.lang.moves"))}</strong></p><ul>${lang.moves.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>`
    : ""
}
${inp.rubric ? `<h3>${esc(t("ss.pln.f.rubric"))}</h3><p class="pln-pre">${esc(inp.rubric)}</p>` : ""}
<p class="ss-sheet-draft">${esc(t("ss.pln.print.foot"))}</p>
</article>`;
}

export function lessonText(lesson, index, ref, cls) {
  const { inp, meta, steps, lang } = parts(lesson, index, ref, cls);
  const out = [
    inp.title,
    ...meta.map(([k, v]) => `${k}: ${v}`),
    "",
    `${t("ss.pln.f.cobj")}: ${inp.contentObj}`,
    `${t("ss.pln.f.lobj")}: ${inp.langObj}`,
    t("ss.pln.demand"),
    "",
  ];
  for (const s of steps) {
    out.push(
      `${s.n}. ${s.name} (${t("ss.pln.minN", { n: s.minutes })}): ${s.strategy}${s.slug ? ` ${location.origin}${BASE}${s.slug}/` : ""}`,
    );
    for (const x of s.supports)
      out.push(
        `   - ${x.label}${x.count === null ? "" : ` (${t("ss.pln.studentsN", { n: x.count })})`}: ${x.text}`,
      );
    if (s.notes) out.push(`   ${t("ss.pln.step.notes")}: ${s.notes}`);
  }
  if (lang) {
    out.push(
      "",
      lang.title,
      ...lang.rows.map(([k, v]) => `${k}: ${v}`),
      `${t("ss.pln.lang.moves")}:`,
      ...lang.moves.map((m) => `- ${m}`),
    );
  }
  if (inp.rubric) out.push("", `${t("ss.pln.f.rubric")}: ${inp.rubric}`);
  return out.join("\n");
}

/** Input for makeDocx in export.bundle.js: {title, sections: [{heading, meta, blocks, pageBreakBefore}]}. */
export function lessonDoc(lesson, index, ref, cls, filename) {
  const { inp, meta, steps, lang } = parts(lesson, index, ref, cls);
  const supports = (s) =>
    s.supports.map((x) => `${x.label}${x.count === null ? "" : ` (${t("ss.pln.studentsN", { n: x.count })})`}: ${x.text}`);
  return {
    title: inp.title,
    filename,
    sections: [
      {
        heading: inp.title,
        meta: meta.map(([k, v]) => `${k}: ${v}`),
        blocks: [
          { k: "h", text: t("ss.pln.f.cobj") },
          { k: "p", text: inp.contentObj },
          { k: "h", text: t("ss.pln.f.lobj") },
          { k: "p", text: inp.langObj },
          { k: "p", cls: "note", text: `${t("ss.pln.demand.title")} ${t("ss.pln.demand")}` },
        ],
      },
      {
        heading: t("ss.pln.steps"),
        blocks: steps.flatMap((s) => [
          { k: "h", text: `${s.n}. ${s.name} · ${t("ss.pln.minN", { n: s.minutes })}` },
          { k: "p", text: s.purpose },
          { k: "p", strong: true, text: `${t("ss.pln.step.strategy")}: ${s.strategy}` },
          { k: "list", items: supports(s) },
          ...(s.notes ? [{ k: "p", text: `${t("ss.pln.step.notes")}: ${s.notes}` }] : []),
        ]),
      },
      ...(lang
        ? [
            {
              heading: lang.title,
              blocks: [
                ...lang.rows.map(([k, v]) => ({ k: "p", text: `${k}: ${v}` })),
                { k: "list", summary: t("ss.pln.lang.moves"), items: lang.moves },
              ],
            },
          ]
        : []),
      ...(inp.rubric ? [{ heading: t("ss.pln.f.rubric"), blocks: [{ k: "p", text: inp.rubric }] }] : []),
    ],
  };
}
