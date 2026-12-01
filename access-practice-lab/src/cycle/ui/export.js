// Editable Word and print versions, written by the lab's existing document writer (src/mls/export).
import { BASE } from "../../util.js";
import { plainProgress, summarize } from "../evidence.js";
import { DISCIPLINES } from "../model.js";

export const BRAND = "The Language Page";

export function downloadText(filename, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

const p = (text, style) => ({ t: "p", text, style });
const list = (items, ordered = false) => ({ t: "list", items: items.filter(Boolean), ordered });
const en = (pair) => (typeof pair === "string" ? pair : pair?.en || "");

/** The co-teaching plan for one setting, as a document model. Pure, so node tests can build real files from it. */
export function planResource(lesson, plan, settingId) {
  const setting = plan.settings.find((s) => s.id === settingId) || plan.settings[0];
  const std = lesson.contentStandards.map((s) => `${s.code}: ${s.summary}`);
  return {
    id: `${lesson.id}-${setting.id}`,
    brand: BRAND,
    title: lesson.title.en,
    subtitle: `${setting.name.en} plan · ${DISCIPLINES[lesson.discipline].en}`,
    grade: lesson.grade,
    meta: { minutes: setting.minutes },
    sections: [
      {
        heading: "Goals and alignment",
        blocks: [
          p(`Content: ${lesson.objectives.content.en}`),
          p(`Language: ${lesson.objectives.language.en}`),
          list([
            ...std,
            `ELD: ${lesson.eld.expectations.join(", ")} (mapping not yet reviewed by a WIDA-trained educator)`,
          ]),
        ],
      },
      {
        heading: "This setting",
        blocks: [
          p(setting.focus.en, "directions"),
          list(setting.steps.map(en), true),
          {
            t: "table",
            headers: ["Who", "What they do"],
            rows: setting.roles.map((r) => [en(r.who), en(r.does)]),
          },
        ],
      },
      {
        heading: "Words and language demands",
        blocks: [
          {
            t: "table",
            headers: ["Word", "Spanish", "Meaning"],
            rows: lesson.vocabulary.map((v) => [v.term, v.es, v.meaning.en]),
          },
          list([
            ...lesson.demands.functions.map(en),
            ...lesson.demands.features.map(en),
            en(lesson.demands.discourse),
            en(lesson.demands.sentence),
          ]),
        ],
      },
      {
        heading: "Listen for",
        blocks: [
          {
            t: "table",
            headers: ["Language help", "What students might say"],
            rows: plan.expected.map((e) => [en(e.level), en(e.says)]),
          },
        ],
      },
      { heading: "Talk moves", blocks: [list(plan.talkMoves.map(en))] },
      {
        heading: "Likely misconceptions",
        blocks: [
          {
            t: "table",
            headers: ["What you may see", "What to ask"],
            rows: lesson.misconceptions.map((m) => [m.label.en, m.ask.en]),
          },
        ],
      },
      {
        heading: "Rehearse, write, check",
        blocks: [
          p(`Oral rehearsal: ${lesson.stages.express.rehearsal.prompt.en}`),
          p(`Writing task: ${lesson.stages.express.task.prompt.en}`),
          list(plan.checks.map(en)),
          p(`Feedback and revision: ${plan.revision.en}`),
          p(
            `Independent evidence: ${lesson.stages.independent.prompt.en} ${lesson.stages.independent.task.prompt.en}`,
          ),
        ],
      },
      {
        heading: "Next steps from the evidence",
        blocks: [
          {
            t: "table",
            headers: ["If you see", "Then"],
            rows: plan.nextSteps.map((n) => [en(n.see), en(n.then)]),
          },
        ],
      },
    ],
  };
}

export function familyResource(lesson, events, lang = "en") {
  const L = (pair) => (typeof pair === "string" ? pair : pair?.[lang] || pair?.en || "");
  const progress = plainProgress(summarize(events));
  const es = lang === "es";
  return {
    id: `${lesson.id}-family-${lang}`,
    brand: BRAND,
    lang,
    title: L(lesson.title),
    subtitle: es ? "Para la familia" : "For your family",
    sections: [
      {
        heading: es ? "Lo que está aprendiendo" : "What your student is learning",
        blocks: [p(L(lesson.family.learning)), p(L(lesson.family.picture), "directions")],
      },
      {
        heading: es ? "Conversen" : "Talk together",
        blocks: [list(lesson.family.conversation.map(L))],
      },
      {
        heading: es ? "Práctica corta" : "Short practice",
        blocks: [
          list(
            lesson.family.practice.map((x) => L(x.q)),
            true,
          ),
        ],
      },
      { heading: es ? "Cómo ayudar" : "How to help", blocks: [list(lesson.family.help.map(L))] },
      ...(events.length
        ? [
            {
              heading: es ? "Lo que se vio en la práctica" : "What practice has shown",
              blocks: [
                list(progress.lines.map(L)),
                p(L(progress.next)),
                p(
                  es
                    ? "Este resumen es automático. Un docente no lo ha revisado."
                    : "This summary is automatic. A teacher has not reviewed it.",
                  "note",
                ),
              ],
            },
          ]
        : []),
    ],
  };
}

export async function saveResource(resource, format) {
  const mod = await import("../../mls/export/index.js");
  if (format === "print") return mod.printResource(resource);
  const result = await mod.exportResource(resource, format);
  mod.downloadResult(result);
  return result;
}

export const shareLink = (lessonId, query = "") => `${BASE}/learn-cycle/${lessonId}${query}`;
