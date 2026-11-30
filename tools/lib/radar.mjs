// Misconception Radar: load the data and run the build gate. One source for the generator, the gate and the tests.
import { buildMiniPractice, canPractice } from "@eduwonderlab/engine/core/radar/mini-practice.js";
import { itemKey } from "@eduwonderlab/engine/core/radar/radar.js";
import { registerFindings } from "./family-spanish.mjs";

export { loadRegistry, loadSidecar } from "./radar-data.mjs";

import { verifyCheckBlock } from "./lesson-cas.mjs";

export const MIN_PATTERNS = 40;
export const SEEDS_PER_TAG = 25;
export const MINI_SEEDS = [11, 23, 37, 41, 59, 61, 73, 89];
const RADAR_FIELDS = ["family", "label", "labelEs", "kind", "kindEs", "ask", "askEs"];
// Asset-based tone (brief rule 6): feedback names the thinking, never the child or the family.
const BLAME =
  /\b(wrong|incorrect|bad at|careless|should have|stupid|failed|fail)\b|\b(mal|incorrecto|incorrecta|equivocad[oa]|tonto)\b/i;

/** Every multiple-choice item of a lesson as one shape: { path, stem, correct, count, en[], es[] }. */
export function multipleChoiceItems(notes, config) {
  const rows = [];
  const add = (path, stem, count, correct, en, es) =>
    rows.push({ path, stem, count, correct, en: en || [], es: es || [] });
  (notes?.basicPractice || []).forEach((it, i) =>
    add(
      `basicPractice[${i}]`,
      it.stem,
      it.choices.length,
      it.correctIndex,
      it.choiceFeedback,
      it.choiceFeedbackEs,
    ),
  );
  const p = notes?.corner?.powerUp;
  if (p) add("powerUp", p.qEn, p.choices.length, p.correctIndex);
  const t = notes?.v3?.transfer;
  if (t)
    add(
      "transfer",
      t.stem.en,
      t.choices.length,
      t.choices.findIndex((c) => c.correct),
    );
  (notes?.v3?.spiral || []).forEach((s, i) =>
    add(`spiral[${i}]`, s.q.en, s.options.length, s.correctIdx),
  );
  (config?.practice?.optional || []).forEach((it, i) => {
    if (it.type === "multiple-choice")
      add(
        `practice.optional[${i}]`,
        it.stem,
        it.choices.length,
        it.correctIndex,
        it.choiceFeedback,
        it.choiceFeedbackEs,
      );
  });
  for (const tier of ["approaching", "onLevel", "extending"])
    (config?.practice?.[tier] || []).forEach((it, i) => {
      if (it.type === "multiple-choice")
        add(
          `practice.${tier}[${i}]`,
          it.stem,
          it.choices.length,
          it.correctIndex,
          it.choiceFeedback,
          it.choiceFeedbackEs,
        );
    });
  (config?.warmup?.questions || []).forEach((it, i) =>
    add(
      `warmup[${i}]`,
      it.stem,
      it.choices.length,
      it.correctIndex,
      it.choiceFeedback,
      it.choiceFeedbackEs,
    ),
  );
  const f = config?.familyCheck;
  if (f)
    add(
      "familyCheck",
      f.stem,
      f.choices.length,
      f.correctIndex,
      f.choiceFeedback,
      f.choiceFeedbackEs,
    );
  return rows;
}

/** The feedback a family will read for one choice, in a language, from the cascade the page uses. */
export function resolveFeedback(sidecarItem, item, index, lang, spanishMap = () => "") {
  const side = sidecarItem?.feedback?.[lang]?.[index];
  if (side) return side;
  if (lang === "en") return item.en[index] || "";
  return item.es[index] || spanishMap(item.en[index]) || "";
}

export function checkRegistry(registry, taxonomy) {
  const errors = [];
  const ids = Object.keys(registry);
  if (ids.length < MIN_PATTERNS)
    errors.push(`registry has ${ids.length} patterns, needs ${MIN_PATTERNS}+`);
  for (const [id, e] of Object.entries(registry)) {
    if (e.source !== "radar") continue;
    for (const f of RADAR_FIELDS)
      if (!String(e[f] ?? "").trim()) errors.push(`${id}: missing ${f}`);
    if (e.label === e.labelEs || e.kind === e.kindEs) errors.push(`${id}: Spanish copies English`);
    if (e.insightTag && !taxonomy[e.insightTag])
      errors.push(`${id}: insightTag ${e.insightTag} is not a taxonomy key`);
    for (const field of ["label", "kind", "ask"])
      if (BLAME.test(e[field]) || BLAME.test(e[`${field}Es`]))
        errors.push(`${id}: ${field} blames the learner`);
    if (!/\b(may|might)\b/i.test(e.kind)) errors.push(`${id}: kind does not hedge ("may have")`);
    if (!/quizás|tal vez|puede que/i.test(e.kindEs)) errors.push(`${id}: kindEs does not hedge`);
    for (const m of registerFindings(`radar.basicPractice[${id}].kindEs`, e.kindEs))
      errors.push(`${id}: Spanish register: ${m}`);
    for (const m of registerFindings(`radar.basicPractice[${id}].askEs`, e.askEs))
      errors.push(`${id}: Spanish register: ${m}`);
  }
  return errors;
}

export function checkLessonRadar({
  lessonId,
  notes,
  config,
  sidecar,
  registry,
  html = null,
  spanishMap = () => "",
}) {
  const errors = [];
  if (!sidecar) return [`${lessonId}: no radar sidecar`];
  if (sidecar.esStatus !== "needs_review")
    errors.push(`${lessonId}: radar Spanish is not tagged needs_review`);
  const items = multipleChoiceItems(notes, config);
  const byPath = new Map((sidecar.items || []).map((s) => [s.path, s]));
  if (byPath.size !== (sidecar.items || []).length)
    errors.push(`${lessonId}: duplicate sidecar paths`);
  for (const item of items) {
    const side = byPath.get(item.path);
    if (!side) {
      errors.push(`${item.path}: no radar entry`);
      continue;
    }
    if (itemKey(side.stem) !== itemKey(item.stem))
      errors.push(`${item.path}: radar stem does not match the item`);
    if (!Array.isArray(side.tags) || side.tags.length !== item.count) {
      errors.push(`${item.path}: radar tags do not cover ${item.count} choices`);
      continue;
    }
    for (let i = 0; i < item.count; i++) {
      const tag = side.tags[i];
      if (i === item.correct) {
        if (tag) errors.push(`${item.path}[${i}]: the correct choice carries a tag`);
        continue;
      }
      if (!tag) errors.push(`${item.path}[${i}]: distractor has no named misconception`);
      else if (!registry[tag]) errors.push(`${item.path}[${i}]: unknown radar tag ${tag}`);
      for (const lang of ["en", "es"]) {
        const text = resolveFeedback(side, item, i, lang, spanishMap);
        if (!text.trim()) errors.push(`${item.path}[${i}]: no ${lang.toUpperCase()} feedback`);
        else if (BLAME.test(text))
          errors.push(`${item.path}[${i}]: ${lang.toUpperCase()} feedback blames the learner`);
      }
      const es = resolveFeedback(side, item, i, "es", spanishMap);
      if (side.feedback?.es?.[i])
        for (const m of registerFindings(
          `${lessonId}.basicPractice[radar.${item.path}.${i}].es`,
          es,
        ))
          errors.push(`${item.path}[${i}]: Spanish register: ${m}`);
    }
  }
  for (const s of sidecar.items || [])
    if (!items.some((it) => it.path === s.path))
      errors.push(`${s.path}: radar entry for a missing item`);
  const used = new Set((sidecar.items || []).flatMap((s) => s.tags || []).filter(Boolean));
  const stems = items.map((it) => it.stem);
  for (const tag of used) {
    if (!canPractice(tag)) {
      errors.push(`${tag}: used by ${lessonId} but has no mini-practice template`);
      continue;
    }
    errors.push(...checkMiniPractice(tag, stems, registry));
  }
  if (html !== null) errors.push(...checkRenderedPage(lessonId, html, registry));
  return errors;
}

/**
 * The page a family gets: every multiple-choice box and every Learn-stop choice button of a radar lesson carries its
 * tags, every named tag is registered, and the radar runtime and practice file the page loads are present and hashed.
 */
export function checkRenderedPage(lessonId, html, registry) {
  const errors = [];
  const boxes = [...html.matchAll(/<div class="mc-options"([^>]*)>/g)];
  if (!boxes.length) errors.push(`${lessonId}: page has no multiple-choice items`);
  boxes.forEach((m, i) => {
    const attrs = m[1];
    const tags = /data-radar-tags='([^']*)'/.exec(attrs);
    const correct = Number(/data-correct="(\d+)"/.exec(attrs)?.[1]);
    if (!tags || !/data-radar-item="/.test(attrs))
      return void errors.push(`page mc-options #${i}: no radar tags`);
    let list;
    try {
      list = JSON.parse(tags[1].replace(/&quot;/g, '"'));
    } catch {
      return void errors.push(`page mc-options #${i}: radar tags are not JSON`);
    }
    list.forEach((tag, j) => {
      if (j === correct && tag) errors.push(`page mc-options #${i}: correct choice carries a tag`);
      if (j !== correct && !registry[tag])
        errors.push(`page mc-options #${i}[${j}]: unregistered tag ${tag}`);
    });
    const fb = /data-choice-feedback='([^']*)'/.exec(attrs);
    const fbEs = /data-choice-feedback-es='([^']*)'/.exec(attrs);
    const read = (x) => {
      try {
        return JSON.parse(x[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
      } catch {
        return [];
      }
    };
    list.forEach((_, j) => {
      if (j === correct) return;
      if (!(fb && read(fb)[j]?.trim()))
        errors.push(`page mc-options #${i}[${j}]: no EN feedback on the page`);
      if (!(fbEs && read(fbEs)[j]?.trim()))
        errors.push(`page mc-options #${i}[${j}]: no ES feedback on the page`);
    });
  });
  const buttons = [
    ...html.matchAll(
      /<button type="button" class="(hw-spiral-opt-btn|hw-transfer-choice-btn|powerup-choice-btn)"([^>]*)>/g,
    ),
  ];
  for (const [, cls, attrs] of buttons) {
    const isCorrect = /data-correct="1"/.test(attrs) || /data-is-correct="true"/.test(attrs);
    if (!/data-radar-item="/.test(attrs)) errors.push(`page ${cls}: choice has no radar item`);
    else if (!isCorrect) {
      const tag = /data-radar-tag="([^"]+)"/.exec(attrs)?.[1];
      if (!registry[tag]) errors.push(`page ${cls}: distractor has no registered tag (${tag})`);
      if (!/data-radar-fb-en="[^"]+"/.test(attrs))
        errors.push(`page ${cls}: distractor has no EN feedback`);
      if (!/data-radar-fb-es="[^"]+"/.test(attrs))
        errors.push(`page ${cls}: distractor has no ES feedback`);
    }
  }
  const runtime =
    /src":?\s*"?(\/assets\/homework\/homework-radar-[0-9a-f]{10}\.bundle\.js)/.exec(html) ||
    /(\/assets\/homework\/homework-radar-[0-9a-f]{10}\.bundle\.js)/.exec(html);
  const practice = /(\/assets\/homework\/homework-radar-practice-[\w-]+-[0-9a-f]{10}\.json)/.exec(
    html,
  );
  if (!runtime) errors.push(`${lessonId}: page does not load a content-hashed radar runtime`);
  if (!practice) errors.push(`${lessonId}: page does not point at a content-hashed practice file`);
  return errors;
}

export function checkMiniPractice(tag, avoid, registry, seeds = SEEDS_PER_TAG) {
  const errors = [];
  for (let seed = 1; seed <= seeds; seed++) {
    let set;
    try {
      set = buildMiniPractice(tag, seed, { avoid });
    } catch (e) {
      errors.push(`${tag} seed ${seed}: ${e.message}`);
      continue;
    }
    if (set.problems.length !== 3) errors.push(`${tag} seed ${seed}: not three problems`);
    set.problems.forEach((p, i) => {
      for (const m of verifyCheckBlock(p.check)) errors.push(`${tag} seed ${seed} #${i + 1}: ${m}`);
      if (p.choices.filter((c) => c.correct).length !== 1)
        errors.push(`${tag} seed ${seed} #${i + 1}: not one correct choice`);
      if (!p.choices.some((c) => c.tag === tag))
        errors.push(`${tag} seed ${seed} #${i + 1}: no choice catches ${tag}`);
      for (const c of p.choices)
        if (c.tag && !registry[c.tag])
          errors.push(`${tag} seed ${seed} #${i + 1}: unknown tag ${c.tag}`);
      if (
        p.check.some(
          (s) => s.role === "answer" && s.choiceIndex !== p.choices.findIndex((c) => c.correct),
        )
      )
        errors.push(`${tag} seed ${seed} #${i + 1}: answer check is on the wrong choice`);
      if (!p.stem.en || !p.stem.es || p.stem.en === p.stem.es)
        errors.push(`${tag} seed ${seed} #${i + 1}: stem EN/ES parity`);
      if (!p.explanation.en || !p.explanation.es)
        errors.push(`${tag} seed ${seed} #${i + 1}: explanation EN/ES parity`);
    });
    if (new Set(set.problems.map((p) => itemKey(p.stem.en))).size !== 3)
      errors.push(`${tag} seed ${seed}: repeated problem`);
  }
  return errors;
}
