/**
 * Misconception Radar on the family homework page, build side.
 *
 * A lesson takes part when `data/misconception-radar/<lesson>.json` exists; every other page is untouched, byte for
 * byte. For a taking-part lesson this module
 *   - fills each multiple-choice item's per-choice feedback (EN and ES) and tags every choice with a named pattern,
 *   - emits one content-hashed runtime (assets/homework/homework-radar-<hash>.bundle.js: the pure engine in
 *     engine/core/radar/radar.js, the pattern registry, and the page UI) loaded only on that page, and
 *   - emits one content-hashed practice file (three CAS-verified problems per pattern, several seeded sets) that the
 *     runtime fetches only when a family opens a mini-practice.
 * The runtime stays dark unless the `family_misconception_radar` flag is on. Nothing is sent anywhere.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { buildMiniPractice } from "@eduwonderlab/engine/core/radar/mini-practice.js";
import { itemKey } from "@eduwonderlab/engine/core/radar/radar.js";
import { loadRegistry, loadSidecar, PAGE_SEEDS } from "../../tools/lib/radar-data.mjs";
import { choiceFeedbackSpanish } from "./homework-problems.mjs";
import { RADAR_UI_JS } from "./homework-radar-ui.mjs";

const ENGINE_SOURCE = readFileSync(
  new URL("../../engine/core/radar/radar.js", import.meta.url),
  "utf8",
);
const cache = new Map();

/** { sidecar, registry, byStem } for a lesson that takes part, else null. */
export function radarLesson(lessonId) {
  if (!cache.has(lessonId)) {
    const sidecar = loadSidecar(lessonId);
    cache.set(
      lessonId,
      sidecar
        ? {
            sidecar,
            registry: loadRegistry(),
            byStem: new Map(sidecar.items.map((s) => [itemKey(s.stem), s])),
          }
        : null,
    );
  }
  return cache.get(lessonId);
}

const escAttr = (s) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

/** Per-choice feedback for one language: the sidecar's own where it has one, the item's authored line otherwise. */
function mergedFeedback(side, item, lang) {
  const own = side.feedback?.[lang];
  if (!own) return null;
  const base = lang === "en" ? item.choiceFeedback : item.choiceFeedbackEs;
  return item.choices.map((_, i) => own[i] || base?.[i] || "");
}

/**
 * A multiple-choice problem with its radar tags and feedback. Same object back when the lesson takes no part or the
 * problem is not one of the lesson's tagged items, so other pages cannot change.
 */
export function withRadar(lessonId, problem) {
  const lesson = radarLesson(lessonId);
  if (!lesson || problem?.type !== "multiple-choice") return problem;
  const side = lesson.byStem.get(itemKey(problem.stem));
  if (!side) return problem;
  const out = { ...problem, radarItem: itemKey(problem.stem), radarTags: side.tags };
  const en = mergedFeedback(side, problem, "en");
  const es = mergedFeedback(side, problem, "es");
  if (en) out.choiceFeedback = en;
  if (es) out.choiceFeedbackEs = es;
  return out;
}

/** The notes with `.radar` ({ tag, en, es }) on the transfer, spiral and power-up choices the Learn stop renders. */
export function radarNotes(lessonId, notes) {
  const lesson = radarLesson(lessonId);
  if (!lesson || !notes) return notes;
  const next = structuredClone(notes);
  const mark = (stem, count, hold, set) => {
    const side = lesson.byStem.get(itemKey(stem));
    if (!side) return;
    for (let i = 0; i < count; i++) {
      const tag = side.tags[i] || "";
      const fbEn = side.feedback?.en?.[i] || "";
      const fbEs = side.feedback?.es?.[i] || choiceFeedbackSpanish(fbEn) || "";
      set(i, { item: itemKey(stem), tag, en: fbEn, es: fbEs });
    }
    hold.radarItem = itemKey(stem);
  };
  const t = next.v3?.transfer;
  if (t) mark(t.stem.en, t.choices.length, t, (i, r) => (t.choices[i].radar = r));
  (next.v3?.spiral || []).forEach((sp) => {
    sp.radar = [];
    mark(sp.q.en, sp.options.length, sp, (i, r) => (sp.radar[i] = r));
  });
  const p = next.corner?.powerUp;
  if (p) mark(p.qEn, p.choices.length, p, (i, r) => (p.choices[i].radar = r));
  return next;
}

/** Attributes the runtime reads off a choice button of the Learn stop. */
export function radarButtonAttrs(r) {
  if (!r) return "";
  const tag = r.tag ? ` data-radar-tag="${escAttr(r.tag)}"` : "";
  return ` data-radar-item="${escAttr(r.item)}"${tag} data-radar-fb-en="${escAttr(r.en)}" data-radar-fb-es="${escAttr(r.es)}"`;
}

/** Attributes for a problem's `.mc-options` box. */
export function radarOptionsAttrs(problem) {
  if (!problem?.radarTags) return "";
  return ` data-radar-item="${escAttr(problem.radarItem)}" data-radar-tags='${escAttr(JSON.stringify(problem.radarTags))}'`;
}

const usedTags = (sidecar) =>
  [...new Set(sidecar.items.flatMap((s) => s.tags).filter(Boolean))].sort();

function practiceData(lesson) {
  const avoid = lesson.sidecar.items.map((s) => s.stem);
  const out = {};
  for (const tag of usedTags(lesson.sidecar)) {
    out[tag] = PAGE_SEEDS.map((seed) =>
      buildMiniPractice(tag, seed, { avoid }).problems.map((p) => ({
        s: p.stem,
        c: p.choices.map((c) => [c.en, c.es, c.tag || "", c.correct ? 1 : 0]),
        x: p.explanation,
      })),
    );
  }
  return out;
}

function registryForPage(lesson, practice) {
  const tags = new Set(usedTags(lesson.sidecar));
  for (const sets of Object.values(practice))
    for (const set of sets) for (const p of set) for (const c of p.c) if (c[2]) tags.add(c[2]);
  const out = {};
  for (const tag of [...tags].sort()) {
    const e = lesson.registry[tag];
    out[tag] = { l: e.label, ls: e.labelEs, k: e.kind, ks: e.kindEs, a: e.ask, as: e.askEs };
  }
  return out;
}

/** { urls, files: { name: content } } for a lesson that takes part, else null. */
export function radarAssets(lessonId) {
  const lesson = radarLesson(lessonId);
  if (!lesson) return null;
  const practice = practiceData(lesson);
  const practiceJson = `${JSON.stringify(practice).replace(/</g, "\\u003c")}\n`;
  const practiceName = `homework-radar-practice-${lessonId}-${createHash("sha256").update(practiceJson).digest("hex").slice(0, 10)}.json`;
  const registry = JSON.stringify(registryForPage(lesson, practice)).replace(/</g, "\\u003c");
  const engine = ENGINE_SOURCE.replace(/^export /gm, "");
  const runtime = `(function () {\n"use strict";\n${engine}\nvar RADAR_REGISTRY = ${registry};\n${RADAR_UI_JS}\n})();\n`;
  const runtimeName = `homework-radar-${createHash("sha256").update(runtime).digest("hex").slice(0, 10)}.bundle.js`;
  return {
    urls: {
      runtime: `/assets/homework/${runtimeName}`,
      practice: `/assets/homework/${practiceName}`,
    },
    files: { [runtimeName]: runtime, [practiceName]: practiceJson },
  };
}

/** The one inline line a taking-part page carries: where the runtime and practice live, and the loader. */
export function radarPageScript(lessonId) {
  const assets = radarAssets(lessonId);
  if (!assets) return "";
  const cfg = JSON.stringify({ lesson: lessonId, practice: assets.urls.practice });
  return `window.__HW_RADAR__ = ${cfg};
(function () { var s = document.createElement('script'); s.src = ${JSON.stringify(assets.urls.runtime)}; s.defer = true; document.head.appendChild(s); })();`;
}
