// Deterministic unit tests for the 4-Domain 3D + Rive Studios (Listening, Reading, Speaking, Writing).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { studioWorkbenchString } from "../access-practice-lab/src/domain-studios/stage-3d.js";
import {
  DOMAIN_STUDIO_META,
  STUDIO_DOMAINS,
  studioFallbackSVG,
} from "../access-practice-lab/src/domain-studios/studio-art.js";
import {
  computeStudioState,
  countLinkingWords,
  NODE_COACHING,
} from "../access-practice-lab/src/domain-studios/studio-model.js";
import { toRiveValues } from "../access-practice-lab/src/domain-studios/studio-rive.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BANNED_PURPLE = /#(4a2580|6b21a8|7c3aed|8b5cf6|6366f1|9333ea|a855f7)/i;
const BANNED_SCORE_OR_TIMER = /\b(wida level|scale score|countdown|beat the clock|time limit)\b/i;

test("all 4 domain studio SVG fallbacks are well-formed and free of purple", () => {
  for (const domain of STUDIO_DOMAINS) {
    const svg0 = studioFallbackSVG(domain, { progress: 0, stage: 0 }, `${domain} stage`);
    const svg1 = studioFallbackSVG(
      domain,
      { progress: 1, stage: 3, active: true },
      `${domain} complete`,
    );
    assert.ok(svg0.startsWith("<svg") && svg0.endsWith("</svg>"), `${domain}: balanced svg`);
    assert.ok(svg0.includes('role="img"'), `${domain}: accessible role when labeled`);
    assert.ok(svg0.includes("2.5D · 0%"), `${domain}: 0% badge`);
    assert.ok(svg1.includes("2.5D · 100%"), `${domain}: 100% badge`);
    assert.ok(!BANNED_PURPLE.test(svg0) && !BANNED_PURPLE.test(svg1), `${domain}: no purple hex`);
  }
});

test("computeStudioState advances milestones honestly across all 4 domains", () => {
  const l0 = computeStudioState("Listening", {});
  assert.equal(l0.litCount, 0);
  const l4 = computeStudioState("Listening", { plays: 2, clues: 1, answered: true, solved: true });
  assert.equal(l4.litCount, 4);
  assert.equal(l4.stage, 3);

  const r4 = computeStudioState("Reading", { read: true, pins: 2, answered: true, solved: true });
  assert.equal(r4.litCount, 4);
  assert.equal(r4.stage, 3);

  const s4 = computeStudioState("Speaking", { planCount: 2, pins: 3, takes: 1, checks: 2 });
  assert.equal(s4.litCount, 4);
  assert.equal(s4.stage, 3);

  assert.equal(
    countLinkingWords(
      "Plants store energy because they absorb sunlight; therefore, herbivores gain energy.",
    ),
    2,
  );
  const w4 = computeStudioState("Writing", {
    text: "Plants capture sunlight during photosynthesis because their leaves contain chlorophyll. For example, grass stores energy in glucose. Therefore, rabbits that eat grass gain stored energy for movement.",
    checked: true,
  });
  assert.equal(w4.litCount, 4);
  assert.equal(w4.stage, 3);
});

test("toRiveValues matches every compiled Rive contract property", () => {
  for (const domain of STUDIO_DOMAINS) {
    const meta = DOMAIN_STUDIO_META[domain];
    const contract = JSON.parse(readFileSync(join(ROOT, "rive", meta.id, "contract.json"), "utf8"));
    const props = contract.viewModel.properties;
    const values = toRiveValues(domain, { progress: 0.75, stage: 2, active: true, energy: 0.65 });
    for (const [k, v] of Object.entries(values)) {
      assert.ok(k in props, `${meta.id}: ${k} is declared in contract.json`);
      if (props[k].type === "number") assert.equal(typeof v, "number");
      if (props[k].type === "boolean") assert.equal(typeof v, "boolean");
    }
  }
});

test("workbench markup carries WCAG controls, Save/Resume ignore guard, and zero score/timer claims", () => {
  for (const domain of STUDIO_DOMAINS) {
    const html = studioWorkbenchString(domain, { progress: 0.5, stage: 1 });
    assert.ok(
      html.includes('data-nsr-ignore="true"'),
      `${domain}: protected from Save/Resume DOM collision`,
    );
    assert.ok(html.includes('data-ds3-mode="rive"'), `${domain}: Rive 2.5D mode button`);
    assert.ok(html.includes('data-ds3-mode="3d"'), `${domain}: 3D Lab mode button`);
    assert.ok(html.includes('data-ds3-mode="calm"'), `${domain}: Calm 2D mode button`);
    assert.ok(html.includes('aria-live="polite"'), `${domain}: live status callout`);
    assert.ok(!BANNED_SCORE_OR_TIMER.test(html), `${domain}: no score or timer language`);
    for (const [en, es] of NODE_COACHING[domain]) {
      assert.ok(
        !BANNED_SCORE_OR_TIMER.test(en) && !BANNED_SCORE_OR_TIMER.test(es),
        `${domain}: clean coaching copy`,
      );
    }
  }
});
