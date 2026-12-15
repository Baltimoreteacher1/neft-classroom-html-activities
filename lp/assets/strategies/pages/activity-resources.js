// Resource generator content for one strategy page. Pure functions: strategy data + what the teacher typed -> a
// resource in a small block model that every format (print, .docx, .pptx, HTML file, text) renders from.
//
// Accuracy rule: nothing here adds facts about the teacher's topic. The only topic content on a page is what the
// teacher typed (topic, key words, content sentences, pasted reading text); everything else is the strategy's own
// text or generic, topic-free language support (frames, prompts, checklists) from the ss-act i18n fragment.
//
// Block kinds: h, p, list (ordered?), frames, checklist, words, lines (n, label), box (label), table (columns, rows),
// cards ([{title, rows: [block]}]), reveal (summary, items), slide (title, blocks). Any block may carry `lang`.
import { t } from "../ui.js";
import {
  chunkText,
  contentBlock,
  draft,
  framesFor,
  gradeLabel,
  hasWord,
  head,
  kluFrames,
  kluKey,
  list,
  orgBlocks,
  orgContent,
  orgFor,
  strategyFrames,
  teacherNotes,
  timing,
  tl,
  wordsBlock,
} from "./activity-content.js";

/* ---------- one builder per resource type ---------- */

const B = {
  organizer(a, input, lang) {
    const org = orgFor(a, input.org);
    return {
      title: orgContent(org, lang).title,
      org,
      student: [...head(input, lang), ...orgBlocks(org, lang)],
    };
  },
  frames(a, input, lang) {
    const groups = [
      [tl("ss.act.r.frames.strategy", lang), strategyFrames(a, lang)],
      ...a.keyLanguageUses.map((k) => [
        tl("ss.act.r.frames.klu", lang, { klu: tl(`ss.act.r.klu.${kluKey(k)}`, lang) }),
        kluFrames(k, lang),
      ]),
      [tl("ss.act.r.frames.talk", lang), list("ss.act.r.c.talk", lang)],
    ].filter(([, items]) => items.length);
    const student = [
      ...head(input, lang),
      ...wordsBlock(input, lang),
      { k: "p", cls: "note", text: tl("ss.act.r.frames.cut", lang) },
      ...groups.flatMap(([h, items]) => [
        { k: "h", text: h },
        { k: "frames", cards: true, items },
      ]),
    ];
    return {
      title: tl("ss.act.type.frames", lang),
      student,
      slides: groups.map(([h, items]) => ({ title: h, blocks: [{ k: "frames", items }] })),
    };
  },
  vocab(a, input, lang) {
    const card = (w) => ({
      title: w,
      rows: [
        { k: "lines", n: 2, label: tl("ss.act.r.v.def", lang) },
        { k: "box", label: tl("ss.act.r.v.sketch", lang) },
        { k: "lines", n: 2, label: tl("ss.act.r.v.use", lang) },
      ],
    });
    const cards = input.words.map(card);
    return {
      title: tl("ss.act.type.vocab", lang),
      student: [...head(input, lang), { k: "cards", cards }],
      slides: cards.map((c) => ({ title: c.title, blocks: c.rows })),
    };
  },
  speaking(a, input, lang) {
    const k = kluKey(a.keyLanguageUses[0]);
    const prompt = tl(`ss.act.r.s.${k}`, lang, { topic: input.topic });
    const body = [
      { k: "h", text: tl("ss.act.r.s.task", lang) },
      { k: "p", text: prompt },
      { k: "list", ordered: true, items: list("ss.act.r.s.turns", lang) },
      ...wordsBlock(input, lang),
      { k: "h", text: tl("ss.act.r.frames", lang) },
      { k: "frames", items: framesFor(a, lang) },
      { k: "h", text: tl("ss.act.r.s.listen", lang) },
      { k: "checklist", items: list("ss.act.r.s.listenItems", lang) },
    ];
    return {
      title: tl("ss.act.type.speaking", lang),
      student: [...head(input, lang), ...contentBlock(input, lang), ...body],
      slides: [
        {
          title: tl("ss.act.type.speaking", lang),
          blocks: [{ k: "p", text: prompt }, ...wordsBlock(input, lang)],
        },
        {
          title: tl("ss.act.r.frames", lang),
          blocks: [{ k: "frames", items: framesFor(a, lang) }],
        },
      ],
    };
  },
  collab(a, input, lang) {
    const org = orgFor(a, input.org);
    const steps = orgContent(org, lang).instructions;
    const roles = list("ss.act.r.c.roles", lang);
    const talk = list("ss.act.r.c.talk", lang);
    const student = [
      ...head(input, lang),
      ...contentBlock(input, lang),
      { k: "h", text: tl("ss.act.r.c.task", lang) },
      { k: "list", ordered: true, items: steps },
      { k: "p", text: tl("ss.act.r.c.product", lang, { org: orgContent(org, lang).title }) },
      { k: "h", text: tl("ss.act.r.c.rolesH", lang) },
      { k: "list", items: roles },
      { k: "h", text: tl("ss.act.r.c.talkH", lang) },
      { k: "frames", items: talk },
      ...wordsBlock(input, lang),
    ];
    return {
      title: tl("ss.act.type.collab", lang),
      student,
      slides: [
        {
          title: tl("ss.act.r.c.task", lang),
          blocks: [{ k: "list", ordered: true, items: steps }],
        },
        { title: tl("ss.act.r.c.rolesH", lang), blocks: [{ k: "list", items: roles }] },
        { title: tl("ss.act.r.c.talkH", lang), blocks: [{ k: "frames", items: talk }] },
      ],
    };
  },
  reading(a, input, lang) {
    const parts = chunkText(input.reading);
    const found = input.words.filter((w) => hasWord(input.reading, w));
    const student = [...head(input, lang)];
    parts.forEach((p, i) => {
      student.push(
        { k: "h", text: tl("ss.act.r.rd.part", lang, { n: i + 1 }) },
        { k: "p", cls: "passage", text: p },
        { k: "lines", n: 2, label: tl("ss.act.r.rd.gist", lang) },
      );
      for (const w of input.words.filter((x) => hasWord(p, x)))
        student.push({ k: "lines", n: 1, label: tl("ss.act.r.rd.word", lang, { w }) });
    });
    const k = kluKey(a.keyLanguageUses[0]);
    student.push(
      { k: "h", text: tl("ss.act.r.rd.after", lang) },
      { k: "p", text: tl(`ss.act.r.rd.${k}`, lang) },
      { k: "frames", items: kluFrames(a.keyLanguageUses[0], lang).slice(0, 3) },
      { k: "lines", n: 4, label: "" },
    );
    const missing = input.words.filter((w) => !found.includes(w));
    const extra = [
      { k: "h", text: t("ss.act.tn.chunk") },
      {
        k: "list",
        items: [
          t("ss.act.tn.chunkParts", { n: parts.length }),
          t("ss.act.tn.chunkRead"),
          t("ss.act.tn.chunkGist"),
        ],
      },
    ];
    if (found.length)
      extra.push({ k: "p", text: t("ss.act.tn.wordsFound", { words: found.join(", ") }) });
    if (missing.length)
      extra.push({
        k: "p",
        cls: "note",
        text: t("ss.act.tn.wordsMissing", { words: missing.join(", ") }),
      });
    return { title: tl("ss.act.type.reading", lang), student, extra };
  },
  writing(a, input, lang) {
    const k = kluKey(a.keyLanguageUses[0]);
    const student = [
      ...head(input, lang),
      ...contentBlock(input, lang),
      { k: "h", text: tl("ss.act.r.w.task", lang) },
      { k: "p", text: tl(`ss.act.r.w.${k}`, lang, { topic: input.topic }) },
      ...wordsBlock(input, lang),
      { k: "h", text: tl("ss.act.r.frames", lang) },
      { k: "frames", items: framesFor(a, lang) },
      { k: "lines", n: 8, label: "" },
      { k: "h", text: tl("ss.act.r.check", lang) },
      { k: "checklist", items: list("ss.act.r.w.checkItems", lang) },
    ];
    return { title: tl("ss.act.type.writing", lang), student };
  },
  exit(a, input, lang) {
    const k = kluKey(a.keyLanguageUses[0]);
    const q2 = input.words.length
      ? tl("ss.act.r.e.word", lang, { w: input.words[0], topic: input.topic })
      : tl("ss.act.r.e.newWord", lang);
    const student = [
      ...head(input, lang),
      { k: "h", text: tl("ss.act.r.goal", lang) },
      { k: "p", text: a.languageObjective[lang] || a.languageObjective.en },
      { k: "p", strong: true, text: `1. ${tl(`ss.act.r.e.${k}`, lang, { topic: input.topic })}` },
      { k: "lines", n: 3, label: "" },
      { k: "p", strong: true, text: `2. ${q2}` },
      { k: "lines", n: 2, label: "" },
      { k: "h", text: tl("ss.act.r.e.self", lang) },
      { k: "checklist", items: list("ss.act.r.e.selfItems", lang) },
    ];
    return {
      title: tl("ss.act.type.exit", lang),
      student,
      extra: [
        { k: "h", text: t("ss.p.assess") },
        { k: "list", items: a.assessment },
      ],
    };
  },
  group(a, input, lang) {
    const org = orgFor(a, input.org);
    const student = [
      ...head(input, lang),
      { k: "h", text: tl("ss.act.r.c.task", lang) },
      { k: "list", ordered: true, items: orgContent(org, lang).instructions },
      ...wordsBlock(input, lang),
      { k: "h", text: tl("ss.act.r.frames", lang) },
      { k: "frames", items: framesFor(a, lang, 3) },
    ];
    const m = timing(input.minutes);
    const seg = (key, min, items) => [
      { k: "p", strong: true, text: t("ss.act.tn.seg", { label: t(key), n: min }) },
      { k: "list", items },
    ];
    const extra = [
      { k: "h", text: t("ss.act.tn.plan", { n: input.minutes }) },
      ...seg(
        "ss.act.tn.warm",
        m[0],
        input.words.length
          ? [t("ss.act.tn.warmWords", { words: input.words.join(", ") })]
          : [t("ss.act.tn.warmTopic")],
      ),
      ...seg("ss.act.tn.model", m[1], a.teacherModeling),
      ...seg("ss.act.tn.guided", m[2], a.understand.during),
      ...seg("ss.act.tn.check", m[3], a.assessment),
      { k: "h", text: t("ss.act.tn.tiers") },
      ...["high", "moderate", "light"].flatMap((tier) => [
        {
          k: "p",
          strong: true,
          text: `${t(`ss.tier.${tier}`)} · ${t("ss.tier.levels")} ${a.scaffolds[tier].levels}`,
        },
        { k: "list", items: a.scaffolds[tier].tips },
      ]),
    ];
    return { title: tl("ss.act.type.group", lang), student, extra };
  },
  family(a, input) {
    const side = (l) => [
      { k: "h", lang: l, text: tl("ss.act.r.fam.title", l, { topic: input.topic }) },
      { k: "p", lang: l, text: tl("ss.act.r.fam.intro", l, { topic: input.topic }) },
      { k: "list", lang: l, ordered: true, items: list("ss.act.r.fam.steps", l) },
      ...(input.words.length
        ? [
            { k: "p", lang: l, strong: true, text: tl("ss.act.r.words", l) },
            { k: "words", items: input.words },
          ]
        : []),
      { k: "lines", lang: l, n: 3, label: tl("ss.act.r.fam.one", l) },
      { k: "p", lang: l, cls: "note", text: tl("ss.act.r.fam.note", l) },
    ];
    return {
      title: `${tl("ss.act.type.family", "en")} · ${tl("ss.act.type.family", "es")}`,
      student: [
        { k: "p", cls: "meta", text: tl("ss.act.r.grade", "en", { g: gradeLabel(input.grade) }) },
        ...side("en"),
        ...side("es"),
        ...draft("es"),
      ],
      extra: [
        { k: "h", text: t("ss.act.tn.family") },
        {
          k: "list",
          items: [t("ss.act.tn.family1"), t("ss.act.tn.family2"), t("ss.act.tn.family3")],
        },
      ],
    };
  },
  interactive(a, input, lang) {
    const org = orgFor(a, input.org);
    const k = kluKey(a.keyLanguageUses[0]);
    const student = [
      ...head(input, lang),
      { k: "p", cls: "note", text: tl("ss.act.r.i.nosave", lang) },
      { k: "h", text: tl("ss.act.r.goal", lang) },
      { k: "p", text: a.languageObjective[lang] || a.languageObjective.en },
      ...contentBlock(input, lang),
      { k: "h", text: tl("ss.act.r.i.steps", lang) },
      { k: "checklist", items: orgContent(org, lang).instructions },
    ];
    if (input.words.length)
      student.push(
        { k: "h", text: tl("ss.act.r.words", lang) },
        {
          k: "cards",
          cards: input.words.map((w) => ({
            title: w,
            rows: [
              { k: "lines", n: 2, label: tl("ss.act.r.v.def", lang) },
              { k: "lines", n: 2, label: tl("ss.act.r.v.use", lang) },
            ],
          })),
        },
      );
    student.push(
      { k: "h", text: tl("ss.act.r.i.write", lang) },
      { k: "p", text: tl(`ss.act.r.w.${k}`, lang, { topic: input.topic }) },
      { k: "reveal", summary: tl("ss.act.r.i.help", lang), items: framesFor(a, lang) },
      { k: "lines", n: 6, label: "" },
      { k: "h", text: tl("ss.act.r.check", lang) },
      { k: "checklist", items: list("ss.act.r.w.checkItems", lang) },
    );
    return { title: tl("ss.act.type.interactive", lang), student, interactive: true };
  },
  slides(a, input, lang) {
    const org = orgFor(a, input.org);
    const k = kluKey(a.keyLanguageUses[0]);
    const tierNotes = ["high", "moderate", "light"]
      .map(
        (tier) =>
          `${t(`ss.tier.${tier}`)} (${a.scaffolds[tier].levels}): ${a.scaffolds[tier].tips.join(" ")}`,
      )
      .join("\n");
    const slides = [
      {
        title: input.topic,
        blocks: [
          { k: "p", text: a.title[lang] || a.title.en },
          { k: "p", text: tl("ss.act.r.grade", lang, { g: gradeLabel(input.grade) }) },
        ],
        notes: `${t("ss.act.tn.strategy", { title: a.title.en })}\n${a.purpose}`,
      },
      {
        title: tl("ss.act.r.goal", lang),
        blocks: [
          { k: "p", text: a.languageObjective[lang] || a.languageObjective.en },
          ...(input.content ? [{ k: "p", text: input.content }] : []),
        ],
        notes: `${t("ss.u.before")}: ${a.understand.before.join(" ")}`,
      },
      ...(input.words.length
        ? [
            {
              title: tl("ss.act.r.words", lang),
              blocks: [{ k: "list", items: input.words }],
              notes: t("ss.act.tn.warmWords", { words: input.words.join(", ") }),
            },
          ]
        : []),
      {
        title: tl("ss.act.r.sl.steps", lang),
        blocks: [{ k: "list", ordered: true, items: orgContent(org, lang).instructions }],
        notes: `${t("ss.u.during")}: ${a.understand.during.join(" ")}`,
      },
      {
        title: tl("ss.act.r.frames", lang),
        blocks: [{ k: "frames", items: framesFor(a, lang) }],
        notes: tierNotes,
      },
      {
        title: tl("ss.act.r.sl.turn", lang),
        blocks: [{ k: "p", text: tl(`ss.act.r.s.${k}`, lang, { topic: input.topic }) }],
        notes: `${t("ss.u.after")}: ${a.understand.after.join(" ")}`,
      },
      {
        title: tl("ss.act.type.exit", lang),
        blocks: [{ k: "p", text: tl(`ss.act.r.e.${k}`, lang, { topic: input.topic }) }],
        notes: `${t("ss.p.evidence")}: ${a.prepare.evidenceOfSuccess.join(" ")}`,
      },
    ];
    return {
      title: tl("ss.act.type.slides", lang),
      student: slides.map((s, i) => ({ k: "slide", first: i === 0, title: s.title, blocks: s.blocks })),
      slides,
    };
  },
};

/** Build one resource. Returns {type, title, lang, student, teacher, slides?, org?, interactive?}. */
export function buildResource(type, a, input) {
  const lang = type === "family" ? "en" : input.lang;
  const r = (B[type] || B.organizer)(a, input, lang);
  const student = type === "family" ? r.student : [...r.student, ...draft(lang)];
  return {
    type,
    lang,
    title: r.title,
    student,
    teacher: teacherNotes(a, input, r.extra || []),
    slides: r.slides || null,
    org: r.org || null,
    interactive: Boolean(r.interactive),
  };
}

