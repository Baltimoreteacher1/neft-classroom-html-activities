// One model per grade band for the Family–Teacher Conference Kit. The PDF and Word renderers both read it, so the
// two files can never disagree about a question, a label or a picture. Content comes from
// tools/lp/data/family-resources.json (questions for the teacher) and tools/lp/data/conference-kit.json
// (flow, feelings, talk-with-your-child questions). Anything missing or empty throws: no silent blanks in a handout.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ART } from "../site/conference-art.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), "utf8"));

export const ATLAS_DIR = path.join(ROOT, "access-practice-lab/pictures/atlas");

/** The pictures a grade band's kit uses, so the Word file rasterizes exactly these and no more. */
export function picturesFor(model) {
  const names = new Set(model.flow.map((f) => f.icon));
  for (const s of model.subjects) names.add(s.id);
  for (const f of model.feelings) names.add(`face-${f.id}`);
  for (const q of [...model.talk.before, ...model.talk.after]) names.add(q.icon);
  return [...names];
}

const bi = (o, where) => {
  if (!o || !o.en?.trim() || !o.es?.trim())
    throw new Error(`conference kit: missing en/es at ${where}`);
  return { en: o.en, es: o.es };
};

export function loadConferenceData() {
  return {
    fr: readJson("tools/lp/data/family-resources.json"),
    kit: readJson("tools/lp/data/conference-kit.json"),
  };
}

export function buildConferenceModels({ fr, kit }) {
  return fr.grades.map((g) => buildModel(fr, kit, g));
}

function buildModel(fr, kit, g) {
  const talk = kit.talk[g.id];
  const child = kit.childPage[g.id];
  if (!talk || !child) throw new Error(`conference kit: no talk/childPage content for ${g.id}`);

  const subjects = g.subjects.map((s) => {
    const label = kit.subjectLabels[s.id];
    if (!label || !ART[s.id])
      throw new Error(`conference kit: no label or picture for subject ${s.id}`);
    return {
      id: s.id,
      name: bi(label, `subjectLabels.${s.id}`),
      focus: bi(s.focus, `${g.id}.${s.id}.focus`),
      questions: s.questions.map((q) => ({ id: q.id, ...bi(q, q.id) })),
    };
  });

  const ids = subjects.map((s) => s.id);
  const talkSubjects = talk.subjects.map((t) => {
    if (!ids.includes(t.subject))
      throw new Error(`conference kit: talk subject ${t.subject} not in ${g.id}`);
    return {
      subject: t.subject,
      ask: bi(t.ask, `talk.${g.id}.${t.subject}.ask`),
      listen: bi(t.listen, `talk.${g.id}.${t.subject}.listen`),
    };
  });
  if (talkSubjects.length !== subjects.length) {
    throw new Error(
      `conference kit: ${g.id} talk covers ${talkSubjects.length} of ${subjects.length} subjects`,
    );
  }
  const moment = (list, where) =>
    list.map((q, i) => {
      if (!ART[q.icon])
        throw new Error(`conference kit: unknown icon "${q.icon}" in ${where}[${i}]`);
      return {
        icon: q.icon,
        ask: bi(q.ask, `${where}[${i}].ask`),
        try: q.try ? bi(q.try, `${where}[${i}].try`) : null,
      };
    });
  for (const f of kit.flow)
    if (!ART[f.icon]) throw new Error(`conference kit: unknown flow icon ${f.icon}`);

  // "What is on your mind?" topics: each one checks a set of this grade's questions for the family.
  const qids = new Set(subjects.flatMap((s) => s.questions.map((q) => q.id)));
  const concerns = (kit.concerns?.[g.id] || []).map((c) => {
    if (!ART[c.icon]) throw new Error(`conference kit: unknown concern icon ${c.icon} in ${g.id}`);
    for (const q of c.questions)
      if (!qids.has(q))
        throw new Error(`conference kit: concern ${g.id}.${c.id} names unknown ${q}`);
    return { id: c.id, icon: c.icon, ...bi(c, `concerns.${g.id}.${c.id}`), questions: c.questions };
  });
  if (!concerns.length) throw new Error(`conference kit: no concerns for ${g.id}`);
  const roles = (kit.teacherRoles?.[g.id] || []).map((r) => {
    for (const s of r.subjects)
      if (!ids.includes(s))
        throw new Error(`conference kit: role ${g.id}.${r.id} names subject ${s}`);
    return { id: r.id, ...bi(r, `teacherRoles.${g.id}.${r.id}`), subjects: r.subjects };
  });
  if (!roles.length) throw new Error(`conference kit: no teacher roles for ${g.id}`);
  const cues = (kit.noteCues?.[g.id] || []).map((c) => ({
    id: c.id,
    ...bi(c, `noteCues.${g.id}.${c.id}`),
    hint: bi(c.hint, `noteCues.${g.id}.${c.id}.hint`),
  }));
  if (!cues.length) throw new Error(`conference kit: no note cues for ${g.id}`);

  return {
    id: `conference-guide-${g.id}`,
    grade: { id: g.id, short: g.short, label: bi(g.label, `${g.id}.label`) },
    // Early grades get larger type, fewer words per line and picture cues; upper grades get more reflective prompts.
    early: g.id === "k-1" || g.id === "2-3",
    flow: kit.flow.map((f) => ({
      id: f.id,
      icon: f.icon,
      title: bi(f.title, f.id),
      text: bi(f.text, f.id),
    })),
    feelings: kit.feelings.map((f) => ({ id: f.id, ...bi(f, `feelings.${f.id}`) })),
    subjects,
    concerns,
    roles,
    cues,
    quickAnswers: (kit.quickAnswers || []).map((a) => ({
      id: a.id,
      ...bi(a, `quickAnswers.${a.id}`),
    })),
    talk: {
      intro: bi(talk.intro, `talk.${g.id}.intro`),
      before: moment(talk.before, `talk.${g.id}.before`),
      subjects: talkSubjects,
      after: moment(talk.after, `talk.${g.id}.after`),
    },
    labels: Object.fromEntries(
      Object.entries(kit.talkLabels).map(([k, v]) => [k, bi(v, `talkLabels.${k}`)]),
    ),
    child: {
      title: bi(child.title, `childPage.${g.id}.title`),
      intro: bi(child.intro, `childPage.${g.id}.intro`),
      draw: child.draw ? bi(child.draw, `childPage.${g.id}.draw`) : null,
      feelingAsk: bi(child.feelingAsk, `childPage.${g.id}.feelingAsk`),
      starters: child.starters.map((s, i) => bi(s, `childPage.${g.id}.starters[${i}]`)),
    },
    strengths: fr.strengthChips.map((c) => ({ id: c.id, ...bi(c, `strength.${c.id}`) })),
    phrases: fr.conferencePhrases.map((p, i) => bi(p, `conferencePhrases[${i}]`)),
    bring: fr.bringChecklist.map((b, i) => bi(b, `bringChecklist[${i}]`)),
    rights: fr.familyRights.map((r, i) => ({ title: bi(r.title, `familyRights[${i}].title`) })),
    title: bi(kit.name, "name"),
  };
}
