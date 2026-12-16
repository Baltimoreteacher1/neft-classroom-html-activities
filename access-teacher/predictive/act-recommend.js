// Act: what to do next for one student or one group, as links to resources that already exist on the site.
// Pure: it reads a reported level and grade, the authored-content bundle (act-sources.js) and the lab's activity
// index (practice.js), and returns plain objects. Nothing here is invented: every item names the file or page it
// came from in `ref`, and tools/access-predict-act.test.mjs checks that every `ref` and `href` resolves.
//
// A recommendation: { id, domain, level, kind, rule: { id, text }, why, summary, item, alternatives: [item] }.
// An item is one concrete resource: { key, kind, title, detail: [string], href, ref, assign }, where `assign` is the
// class-assignment { id, title, path } when the class platform can carry it, else null.
import { FRAMES } from "../classroom/frames.js";
import { STRATEGIES } from "../../access-practice-lab/src/twr/registry.js";
import { BAND_INFO } from "../../access-practice-lab/src/bands.js";
import { DEST_BY_ID } from "../../access-practice-lab/src/sitemap.js";
import { toAssignment } from "../../access-practice-lab/src/class/assign.js";
import {
  studioItem,
  toClassAssignment,
  unitLabel,
  writingItem,
} from "../../shared/class-platform/bcpss-assignments.js";
import { DEFAULT_KLU, KLUS } from "./instruction-data.js";
import { activitiesFor, bandForGrade, specificActivities, supportLevelFor } from "./practice.js";
import { DOMAINS } from "./rules.js";

const LAB = "/access-practice-lab";
export const FRAMES_PAGE = "/access-teacher/classroom/#kitFrames";
const STAGE_WORDS = { A: "starting", B: "growing", C: "expanding" };
const FRAME_LEVEL = { A: "more", B: "some", C: "own" };
const FRAME_BAND = (band) => (["K", "1", "2-3"].includes(band) ? "k2" : "38");
const TIER_OF = { A: "1_2", B: "3_4", C: "5_6" };
const picker = (band) => BAND_INFO[band]?.picker || band;

/** Sentence-first writing sets worth trying first at each support stage, in teaching order (src/twr/registry.js). */
const TWR_BY_STAGE = {
  A: ["sentence-sense", "expand", "because-but-so"],
  B: ["because-but-so", "combine", "conjunctions", "expand"],
  C: ["paragraph-parts", "transitions", "thesis", "revise", "summarize"],
};

/** The Key Language Use to ask for: the teacher's choice, else the studio's default (and the item says so). */
export const kluOf = (klu) => (KLUS.includes(klu) ? klu : DEFAULT_KLU);

/** Plain-language score pattern for one domain: what was reported and how the rest of the profile compares. */
export function patternOf(domain, level, domainLevels = {}) {
  const stage = supportLevelFor(level);
  const num = (d) => (Number.isFinite(domainLevels[d]) ? domainLevels[d] : null);
  const mean = (a) => {
    const v = a.map(num).filter((x) => x != null);
    return v.length === 2 ? (v[0] + v[1]) / 2 : null;
  };
  const rec = mean(["Listening", "Reading"]);
  const prod = mean(["Speaking", "Writing"]);
  const gap =
    rec != null && prod != null && rec - prod >= 1 && ["Speaking", "Writing"].includes(domain)
      ? rec - prod
      : 0;
  return { stage, gap, stageWord: STAGE_WORDS[stage] };
}

const levelText = (domain, level) =>
  level == null
    ? `${domain} has no reported level`
    : `${domain} is reported at ${level.toFixed(1)}`;

function rule(domain, level, pat, extra) {
  const gap = pat.gap
    ? ` Listening and Reading average ${pat.gap.toFixed(1)} levels above Speaking and Writing, so production gets the first look.`
    : "";
  return {
    id: pat.gap ? `${pat.stage}-production-gap` : `${pat.stage}-stage`,
    text: `${levelText(domain, level)}, which maps to the ${pat.stageWord} support choice (${pat.stage}).${gap} ${extra}`.trim(),
  };
}

const item = (key, kind, title, detail, href, ref, assign = null) => ({
  key,
  kind,
  title,
  detail,
  href,
  ref,
  assign,
});

/* ── candidates per kind ─────────────────────────────────────────────────── */

function frameItems({ klu, band, stage, sources }) {
  const use = klu.toLowerCase();
  const out = [];
  const set = FRAMES[use]?.[FRAME_BAND(band)]?.[FRAME_LEVEL[stage]];
  if (set?.length)
    out.push(
      item(
        `frames:${use}:${FRAME_BAND(band)}:${FRAME_LEVEL[stage]}`,
        "frames",
        `${klu} sentence frames (${FRAME_LEVEL[stage]} support)`,
        set,
        FRAMES_PAGE,
        { type: "frames", use, band: FRAME_BAND(band), level: FRAME_LEVEL[stage] },
      ),
    );
  const fn = sources?.sentencePack?.functions?.find((f) => f.function === klu);
  if (fn?.frames?.length)
    out.push(
      item(
        `pack:sentence-building:${klu}`,
        "frames",
        `${klu} frames from the Sentence building pack`,
        fn.frames,
        `${LAB}/packs/sentence-building`,
        { type: "pack", id: "sentence-building", fn: klu },
      ),
    );
  return out;
}

function unitFrameItems({ unit, stage, sources }) {
  const tier = sources?.details?.[unit?.id]?.esol_pack?.ladder?.tiers?.[TIER_OF[stage]];
  if (!tier?.frames?.length) return [];
  return [
    item(
      `unit-frames:${unit.id}:${TIER_OF[stage]}`,
      "frames",
      `${unitLabel(unit.id)} sentence frames`,
      tier.frames.slice(0, 4),
      `/bcpss-teachers/language-studio/?unit=${unit.id}`,
      { type: "unit-frames", unit: unit.id, tier: TIER_OF[stage] },
    ),
  ];
}

function twrItems({ band, stage, sources }) {
  const out = [];
  for (const slug of TWR_BY_STAGE[stage]) {
    const s = STRATEGIES[slug];
    const set = sources?.twr?.[`${band}/${slug}`]?.sets?.[0];
    if (!s || !s.bands.includes(band) || !set) continue;
    out.push(
      item(
        `twr:${band}:${slug}`,
        "twr",
        `${s.title[0]}: ${set.title}`,
        [set.learn?.rule, set.write?.prompt].filter(Boolean),
        `${LAB}/twr/${slug}/${set.id}?grades=${picker(band)}`,
        { type: "twr", band, slug, set: set.id },
      ),
    );
  }
  return out;
}

function talkItems({ band, klu, sources }) {
  const rows = sources?.talk?.bands?.[band]?.[klu];
  if (!rows?.length) return [];
  const t = rows[0];
  return [
    item(
      `talk:${band}:${klu}`,
      "talk",
      `Talk Table: ${t.q[0]}`,
      [t.starter[0], t.followUp?.[0]].filter(Boolean),
      `${LAB}/talk-table?grades=${picker(band)}`,
      { type: "talk", band, klu, id: t.id },
    ),
  ];
}

function practiceItems({ domain, level, band, seed, n = 3 }) {
  const rows = specificActivities(domain, level, band, n, seed);
  return rows
    .filter((a) => a.row)
    .map((a) =>
      item(
        `act:${a.row.id}`,
        "practice",
        a.title,
        a.why ? [a.why] : [],
        a.href,
        { type: "activity", band, domain, level: a.row.level, id: a.row.id },
        toAssignment(a.row),
      ),
    );
}

function siteItems({ domain, level, band }) {
  return activitiesFor(domain, level, band, 4)
    .filter((a) => !a.id.startsWith("prep:") && a.id !== "early" && DEST_BY_ID[a.id])
    .map((a) =>
      item(`site:${a.id}`, "page", a.title, a.why ? [a.why] : [], a.href, {
        type: "site",
        id: a.id,
        band,
      }),
    );
}

function unitItems({ unit, domain }) {
  if (!unit?.id) return [];
  const si = studioItem(unit.id);
  const out = [
    item(
      `bcpss:su:${unit.id}`,
      "bcpss",
      si.title,
      ["Unit vocabulary and activities in the Language Studio."],
      si.path,
      { type: "bcpss", unit: unit.id, part: "studio" },
      toClassAssignment(si),
    ),
  ];
  if (["Writing", "Reading"].includes(domain)) {
    const wi = writingItem(unit.id);
    out.push(
      item(
        `bcpss:wl:${unit.id}`,
        "bcpss",
        wi.title,
        ["Sentence-first writing tied to this unit."],
        wi.path,
        { type: "bcpss", unit: unit.id, part: "writing" },
        toClassAssignment(wi),
      ),
    );
  }
  return out;
}

const SUMMARY = {
  frames: "Put these frames where students can see them while they speak or write.",
  twr: "Run this short sentence set with the group, then ask for one sentence of their own.",
  talk: "Open the group with this question and the starter, then ask the follow-up.",
  practice: "Assign these activities for the next few days.",
  bcpss: "Connect the practice to the unit you are teaching.",
};

const rec = (id, domain, level, kind, ruleObj, why, cands) => {
  if (!cands.length) return null;
  const [primary, ...alternatives] = cands;
  return {
    id,
    domain,
    level,
    kind,
    rule: ruleObj,
    why: `${ruleObj.text} ${why}`,
    summary: SUMMARY[kind],
    item: primary,
    alternatives: alternatives.slice(0, 4),
  };
};

/**
 * Recommendations for one domain at a level and grade. `idBase` keeps ids stable per student or group;
 * `domainLevels` ({Listening: 2.1, ...}) lets the production-gap rule fire; `unit` ({ id }) adds the BCPSS bridge.
 */
export function suggest({
  idBase,
  domain,
  level = null,
  grade = null,
  domainLevels = {},
  klu = null,
  unit = null,
  sources = {},
  band: bandOverride = null,
}) {
  if (!DOMAINS.includes(domain)) throw new TypeError(`suggest: unknown domain "${domain}"`);
  const band = bandOverride || bandForGrade(grade);
  const k = kluOf(klu);
  const pat = patternOf(domain, level, domainLevels);
  const seed = `${idBase}:${domain}`;
  const kluNote = klu ? "" : ` No Key Language Use was chosen, so ${DEFAULT_KLU} is used.`;
  const out = [
    rec(
      `${idBase}:${domain}:frames`,
      domain,
      level,
      "frames",
      rule(domain, level, pat, "Authored sentence frames at that support choice."),
      `Frames are for ${k}.${kluNote}`,
      [
        ...unitFrameItems({ unit, stage: pat.stage, sources }),
        ...frameItems({ klu: k, band, stage: pat.stage, sources }),
      ],
    ),
  ];
  if (domain === "Writing" || (domain === "Reading" && band !== "K"))
    out.push(
      rec(
        `${idBase}:${domain}:twr`,
        domain,
        level,
        "twr",
        rule(
          domain,
          level,
          pat,
          "Sentence-first writing sets start with sentences, then paragraphs.",
        ),
        domain === "Reading"
          ? "Reading is helped by writing one sentence about what was read."
          : "",
        twrItems({ band, stage: pat.stage, sources }),
      ),
    );
  if (domain === "Speaking" || domain === "Listening")
    out.push(
      rec(
        `${idBase}:${domain}:talk`,
        domain,
        level,
        "talk",
        rule(domain, level, pat, "Talk Table gives one question, a starter and a follow-up."),
        `The prompt is for ${k}.${kluNote}`,
        talkItems({ band, klu: k, sources }),
      ),
    );
  out.push(
    rec(
      `${idBase}:${domain}:practice`,
      domain,
      level,
      "practice",
      rule(
        domain,
        level,
        pat,
        "Practice activities come from the lab's own list for that choice and grade band.",
      ),
      "",
      [...practiceItems({ domain, level, band, seed }), ...siteItems({ domain, level, band })],
    ),
  );
  if (unit?.id)
    out.push(
      rec(
        `${idBase}:${domain}:bcpss`,
        domain,
        level,
        "bcpss",
        {
          id: "unit-bridge",
          text: `You chose ${unitLabel(unit.id)}. Its Language Studio and Writing Lab carry that unit's words and tasks for ${domain.toLowerCase()} practice.`,
        },
        "",
        unitItems({ unit, domain }),
      ),
    );
  return out.filter(Boolean);
}

/** Recommendations for one record's two lowest domains (the same two findingsFor offers). */
export function suggestForRecord(record, opts = {}) {
  if (!record) return [];
  const levels = Object.fromEntries(DOMAINS.map((d) => [d, record.domains[d].level]));
  const focus = DOMAINS.filter((d) => levels[d] != null).sort((a, b) => levels[a] - levels[b]);
  return focus.slice(0, 2).flatMap((domain) =>
    suggest({
      idBase: `${record.studentId}:${record.assessmentId}`,
      domain,
      level: levels[domain],
      grade: record.grade,
      domainLevels: levels,
      ...opts,
    }),
  );
}

/** Recommendations for a group working on one domain at its median level. */
export function suggestForGroup({ groupId, domain, level, grade, ...opts }) {
  return suggest({ idBase: `group:${groupId}`, domain, level, grade, ...opts });
}
