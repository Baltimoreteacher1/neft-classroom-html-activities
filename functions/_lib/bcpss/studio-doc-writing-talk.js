// Language Studio print: WRITING LAB talk-and-plan steps — Answer the Other Side (argue units), Draw and Tell (K-2)
// and Say It, Then Write It (every unit). One builder for all three print paths, the same way the screen draws them
// (bcpss-teachers/writing-lab/wl-steps-d.js, wl-steps-pic.js; copy from shared/bcpss/writing-talk.js):
//   blank packet  ctx.work absent, ctx.answerKey false → write-on lines
//   answer key    ctx.answerKey true                  → lines pre-filled with the authored models
//   student file  ctx.work = the student's saved work  → the student's own words only (never a model)
// The teacher guide section (talkKeySection) keeps model content in its own clearly labelled section.

import {
  COUNTER_DIRECTIONS,
  COUNTER_FRAMES,
  COUNTER_JOIN_LABEL,
  COUNTER_PARTS,
  decodeStickers,
  ORAL_DIRECTIONS,
  ORAL_FRAMES,
  ORAL_SAID_LABEL,
  ORAL_WRITE_LABEL,
  PIC_DIRECTIONS,
  PIC_FRAMES,
  PIC_PAPER_NOTE,
  PIC_SCENES,
  PIC_TELL_LABEL,
  stickerLines,
  TALK_KEYS,
  TALK_STEPS,
  talkApplies,
} from "../../../shared/bcpss/writing-talk.js";
import { B, b, frameRuns, i, LEVEL_LABEL, section, t } from "./studio-doc.js";

const LEVELS = ["l1_2", "l3_4", "l5_6"];
const LEVEL_NAME = { l1_2: "Starter", l3_4: "Core", l5_6: "Stretch" };
const text = (v) => (typeof v === "string" ? v.trim() : "");
const paras = (v) =>
  text(v)
    .split(/\n+/)
    .filter(Boolean)
    .map((p) => B.para([t(p)]));
/** The student's answer, else write-on lines (pre-filled with `model` on the answer key). */
const answer = (ctx, v, n, label, model) =>
  ctx.work && text(v)
    ? [B.para([b(label)], { size: "sm" }), ...paras(v)]
    : [B.lines(n, { label, ...(ctx.answerKey && model ? { fill: [model] } : {}) })];
const frames = (list, label) =>
  B.callout(
    "Writing",
    list.map((f) => B.para(frameRuns(f), { size: "sm" })),
    { label, icon: "pencil" },
  );
const band = (key, n) =>
  B.band({
    number: n,
    domain: key === "pic" ? "Vocabulary" : "Speaking",
    title: TALK_STEPS[key].title,
    minutes: 10,
    grouping: key === "pic" ? "Solo" : "Partners",
  });

function counterBlocks(w, ctx, n) {
  const c = w.counter;
  const s = ctx.work?.counter || {};
  const model = { claim: c.claim, opp: c.opposing, reb: c.rebuttal };
  return [
    band("counter", n),
    B.para([t(COUNTER_DIRECTIONS)], { mission: true }),
    B.chips(c.evidence, { label: "Evidence notes" }),
    ...COUNTER_PARTS.flatMap((p) => answer(ctx, s[p.k], 2, p.label, model[p.k])),
    frames(COUNTER_FRAMES[ctx.level] || COUNTER_FRAMES.l3_4, "Frames"),
    ...answer(ctx, s.join, ctx.early ? 3 : 4, COUNTER_JOIN_LABEL, c.model[ctx.level]),
  ];
}

function picBlocks(w, ctx, n) {
  const s = ctx.work?.pic || {};
  const stickers = stickerLines(decodeStickers(s.st));
  const scene = PIC_SCENES.find((x) => x.id === s.scene);
  const placed = ctx.work && stickers.length;
  return [
    band("pic", n),
    B.para([t(PIC_DIRECTIONS)], { mission: true }),
    placed
      ? B.callout(
          "neutral",
          [
            ...(scene ? [B.para([b("Picture: "), t(scene.label)])] : []),
            B.checklist(stickers, { style: "bubble", label: "My word stickers" }),
          ],
          { label: "My picture", plain: true },
        )
      : B.callout("neutral", [B.spacer(150)], {
          label: "Draw your picture here. Add labels.",
          plain: true,
        }),
    ...(ctx.work && s.paper ? [B.para([i(PIC_PAPER_NOTE)], { size: "sm" })] : []),
    frames(PIC_FRAMES, "Frames"),
    ...answer(ctx, s.tell, 3, PIC_TELL_LABEL, ctx.answerKey ? w.model.l1_2 : ""),
  ];
}

function oralBlocks(w, ctx, n) {
  const s = ctx.work?.oral || {};
  const plan = text(ctx.work?.spo?.ts) || w.spo.topic[ctx.level];
  return [
    band("oral", n),
    B.para([t(ORAL_DIRECTIONS)], { mission: true }),
    B.callout("Speaking", [B.para(frameRuns(plan))], {
      label: "Say this part first",
      icon: "speech",
    }),
    frames(ORAL_FRAMES[ctx.level] || ORAL_FRAMES.l3_4, "Talk frames"),
    B.checklist(["I said it out loud to a partner (or to myself)."], {
      style: "box",
      ...(ctx.work && s.told ? { mark: 0 } : {}),
    }),
    ...answer(ctx, s.said, 2, ORAL_SAID_LABEL, ""),
    ...answer(ctx, s.text, 3, ORAL_WRITE_LABEL, ""),
  ];
}

const BUILD = { counter: counterBlocks, pic: picBlocks, oral: oralBlocks };
const hasWork = (key, work) =>
  Object.values(work?.[key] || {}).some((v) => (typeof v === "string" ? v.trim() : v));

/**
 * The steps that apply to this unit, as pages. detail: { unit, writing }. ctx: { level, answerKey?, early?, work? }.
 * With ctx.work, `pages` holds only steps the student worked on; `byStep` always holds every applicable step.
 * Band numbers continue the plan page (7): 7a, 7b, 7c in screen order.
 */
export function talkPages(detail, ctx) {
  const w = detail.writing;
  const keys = TALK_KEYS.filter((k) => talkApplies(k, w, detail.unit.grade));
  const byStep = {};
  keys.forEach((k, idx) => {
    byStep[k] = [section(BUILD[k](w, ctx, `7${"abc"[idx]}`), { tone: "Speaking" })];
  });
  const pages = keys.filter((k) => !ctx.work || hasWork(k, ctx.work)).flatMap((k) => byStep[k]);
  return { pages, byStep };
}

/** The essay plan's counterargument paragraph (argue units): the student's key words, lines, or the key's model. */
export function mpoCounterBlocks(w, ctx) {
  if (!w.mpo || !talkApplies("counter", w)) return [];
  const v = ctx.work?.mpo?.ctr;
  if (ctx.work)
    return text(v)
      ? [B.callout("neutral", paras(v), { label: "Counterargument paragraph", plain: true })]
      : [];
  const fill = ctx.answerKey ? { fill: [`${w.counter.opposing} → ${w.counter.rebuttal}`] } : {};
  return [
    B.lines(3, { label: "Counterargument paragraph: the other side + my answer back", ...fill }),
  ];
}

/** One talk step's blocks for "print / download this step only" (work.only), or null when `only` is not one. */
export function talkStepBlocks(detail, ctx, only) {
  if (!TALK_KEYS.includes(only)) return null;
  return (talkPages(detail, ctx).byStep[only] || []).flatMap((s) => s.blocks);
}

/** Teacher guide: what the talk-and-plan steps ask, and the counterargument models (teacher-only content). */
export function talkKeySection(detail) {
  const w = detail.writing;
  const keys = TALK_KEYS.filter((k) => talkApplies(k, w, detail.unit.grade));
  const c = w.counter;
  const how = {
    counter:
      "Claim, the strongest view on the other side, then an answer back with evidence. The coach names one next move and never writes for the student.",
    pic: "Choose a picture, place word stickers (or draw on paper), then tell about it in 1-3 sentences. Every action works with the keyboard.",
    oral: "Say it first (partner or microphone), then write it and change at least one thing before it joins the draft. Recordings stay on the device.",
  };
  return section([
    B.heading("Talk and plan steps", 1, { icon: "speech", tone: "Speaking" }),
    B.table(
      keys.map((k) => [{ runs: [b(TALK_STEPS[k].title)] }, { runs: [t(how[k])] }]),
      { headers: ["Step", "What students do"], widths: [28, 72], compact: true, tone: "Speaking" },
    ),
    ...(keys.includes("counter")
      ? [
          B.heading("Answer the Other Side: teacher key (models, not shown to students)", 2, {
            icon: "star",
            tone: "Reading",
          }),
          B.table(
            [
              [{ runs: [b("Claim")] }, { runs: [t(c.claim)] }],
              [{ runs: [b("Other side")] }, { runs: [t(c.opposing)] }],
              [{ runs: [b("Answer back")] }, { runs: [t(c.rebuttal)] }],
              [{ runs: [b("Evidence")] }, { runs: [t(c.evidence.join("; "))] }],
            ],
            { widths: [22, 78], compact: true, tone: "Reading" },
          ),
          ...LEVELS.map((l) =>
            B.callout("Reading", [B.para([t(c.model[l])])], {
              label: `${LEVEL_NAME[l]} · ${LEVEL_LABEL[l]}`,
              icon: "book",
            }),
          ),
        ]
      : []),
  ]);
}
