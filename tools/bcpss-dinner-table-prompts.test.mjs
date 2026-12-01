// Dinner-Table Prompts (Part 2 Feature 2): family_card.dinner_table_prompts had zero writers anywhere
// in the codebase, so it read null (or a generic templated line) for every one of the 162 units even
// though each unit's Family Guide seed already authors 5 real bilingual talk prompts. This derives 3
// of them instead of leaving the field empty — never inventing new text.
import assert from "node:assert/strict";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { fillDinnerPromptsCard } from "../bcpss-teachers/studio-tab.js";
import { getFamilyCard } from "../functions/_lib/bcpss/db.js";
import {
  deriveDinnerTablePrompts,
  dinnerTablePromptsEnabled,
  selectDinnerPrompts,
} from "../shared/bcpss/dinner-table-prompts.mjs";
import { buildTips } from "../shared/bcpss-family-tips.js";
import registry from "../shared/flags/registry.js";

const dom = new JSDOM("<!doctype html><html><body></body></html>");
globalThis.document = dom.window.document;
globalThis.window = dom.window;

const TALK = [
  {
    en: "What shape did you work with today? Show me with your hands.",
    es: "¿Con qué figura trabajaste hoy? Muéstramela con las manos.",
  },
  { en: "How do you know your answer is right?", es: "¿Cómo sabes que tu respuesta es correcta?" },
  {
    en: "Is there a different way to break this shape into pieces?",
    es: "¿Hay otra manera de dividir esta figura en partes?",
  },
  {
    en: "When would a builder, a baker, or a painter need this?",
    es: "¿Cuándo necesitaría esto un albañil, un panadero o un pintor?",
  },
  { en: "What was tricky today, and what helped you?", es: "¿Qué fue difícil hoy y qué te ayudó?" },
];

test("selectDinnerPrompts picks 3, never invents a 4th when fewer exist (negative control)", () => {
  const three = selectDinnerPrompts(TALK);
  assert.equal(three.length, 3);
  for (const p of three)
    assert.ok(TALK.includes(p), "must be a real authored prompt, not invented text");

  assert.deepEqual(selectDinnerPrompts([TALK[0]]), [TALK[0]]);
  assert.deepEqual(selectDinnerPrompts([]), []);
  assert.deepEqual(selectDinnerPrompts(null), []);
  assert.deepEqual(selectDinnerPrompts(undefined), []);
  // A prompt missing either language is dropped, not half-translated.
  assert.deepEqual(selectDinnerPrompts([{ en: "Only English" }]), []);
});

test("deriveDinnerTablePrompts never overrides a real existing value (negative control)", () => {
  const real = {
    en: "A real authored question.",
    es: "Una pregunta real.",
    items: [{ en: "x", es: "y" }],
  };
  assert.deepEqual(deriveDinnerTablePrompts(real, TALK), real);
});

test("deriveDinnerTablePrompts enriches the generic fallback with the unit's own talk prompts", () => {
  const generic = {
    en: "Ask at home: generic line",
    es: "Pregunta en casa: línea genérica",
    ar: "...",
    fr_ht: "...",
  };
  const derived = deriveDinnerTablePrompts(generic, TALK);
  assert.equal(derived.items.length, 3);
  assert.equal(derived.en, derived.items[0].en);
  assert.equal(derived.es, derived.items[0].es);
  // ar/fr_ht are untouched — never fabricated from English/Spanish-only authored data.
  assert.equal(derived.ar, generic.ar);
  assert.equal(derived.fr_ht, generic.fr_ht);
});

test("deriveDinnerTablePrompts leaves a unit with no talk seed exactly as it was", () => {
  const generic = { en: "Ask at home: generic line", es: "Pregunta en casa: línea genérica" };
  assert.deepEqual(deriveDinnerTablePrompts(generic, undefined), generic);
  // No existing value AND no talk seed: nothing to show, nothing invented.
  assert.equal(deriveDinnerTablePrompts(null, undefined), null);
});

test("getFamilyCard: g6-math-u1 now carries 3 real per-unit prompts instead of the generic line (flag on)", async () => {
  const flag = registry.flags.find((f) => f.key === "bcpss_dinner_table_prompts");
  const wasDefault = flag.default;
  flag.default = true;
  try {
    const { family_card } = await getFamilyCard({}, "g6-math-u1");
    assert.ok(Array.isArray(family_card.dinner_table_prompts.items));
    assert.equal(family_card.dinner_table_prompts.items.length, 3);
    // Every selected prompt really exists in the unit's own authored talk list.
    const { loadFamily } = await import("../functions/_lib/bcpss/studio.js");
    const seed = await loadFamily("g6-math-u1");
    for (const item of family_card.dinner_table_prompts.items) {
      assert.ok(seed.talk.some((t) => t.en === item.en && t.es === item.es));
    }
  } finally {
    flag.default = wasDefault;
  }
});

test("dinnerTablePromptsEnabled: registry default off (ships dark), override wins when passed (test-only)", () => {
  assert.equal(dinnerTablePromptsEnabled(), false); // the shipped default
  assert.equal(dinnerTablePromptsEnabled(true), true);
  assert.equal(dinnerTablePromptsEnabled(false), false);
});

test("flag off: getFamilyCard falls back to exactly what it showed before this feature (negative control)", async () => {
  const flag = registry.flags.find((f) => f.key === "bcpss_dinner_table_prompts");
  const wasDefault = flag.default;
  flag.default = false;
  try {
    const { family_card } = await getFamilyCard({}, "g6-math-u1");
    // g6-math-u1 has a real (bespoke) seed card whose dinner_table_prompts column was always null —
    // exactly Joel's original observation. Flag off must reproduce that, not the enriched shape.
    assert.equal(family_card.dinner_table_prompts, null);
  } finally {
    flag.default = wasDefault; // always restore, even on failure
  }
});

test("flag off: the Studio-tab card renders nothing (negative control)", () => {
  const host = document.createElement("section");
  const detail = {
    unit: { id: "g6-math-u1", unit_number: 1, unit_title: "Area, Surface Area & Volume" },
    family_card: { dinner_table_prompts: { items: selectDinnerPrompts(TALK) } },
  };
  fillDinnerPromptsCard(host, detail, false);
  assert.equal(host.children.length, 0);

  fillDinnerPromptsCard(host, detail, true);
  assert.ok(host.children.length > 0, "flag on with real items must render something");
});

test("flag on, no selected items yet: the card still renders nothing (not a flag bug)", () => {
  const host = document.createElement("section");
  fillDinnerPromptsCard(host, { unit: { id: "g6-math-u1" }, family_card: {} }, true);
  assert.equal(host.children.length, 0);
});

test("the text-message version reuses the existing family-tips frame, not a new one", () => {
  const items = selectDinnerPrompts(TALK);
  const smsTips = buildTips({ talk: items }).filter((t) => t.kind === "ask");
  assert.ok(smsTips.length > 0);
  for (const tip of smsTips) {
    assert.ok(tip.en.startsWith("Ask tonight:"), "must use the established ask-tip frame");
    assert.ok(tip.es.startsWith("Pregunten esta noche:"));
    // Every character budget already enforced by buildTips itself (160 chars, both languages).
    assert.ok(tip.en.length <= 160 && tip.es.length <= 160);
  }
});

test("renderDinnerTableSheet: one page, both languages, nothing invented", async () => {
  const { renderDinnerTableSheet } = await import("../bcpss-teachers/dinner-table-sheet.js");
  const items = selectDinnerPrompts(TALK);
  const unit = {
    unit_number: 5,
    unit_title: "Area, Surface Area & Volume",
    grade: "6",
    subject: "math",
  };
  const html = renderDinnerTableSheet(unit, items);
  assert.ok(html.includes("<!doctype html>"));
  assert.ok(html.includes("@page"), "must declare a single print page, not multi-page flow");
  for (const item of items) {
    assert.ok(html.includes(item.en));
    assert.ok(html.includes(item.es));
  }
  // Escapes, never strips: an authored prompt containing HTML-significant characters must survive
  // legibly rather than being dropped (the renderer is a pure template, not a content filter —
  // selectDinnerPrompts already guarantees every item is real, tested above).
  const escaped = renderDinnerTableSheet(unit, [
    { en: "Rows & columns?", es: "¿Filas & columnas?" },
  ]);
  assert.ok(escaped.includes("Rows &amp; columns?"));
});
