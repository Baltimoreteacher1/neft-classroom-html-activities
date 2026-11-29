import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { validateContentPipeline } from "../shared/award/content-pipeline.js";
import {
  ACCESS_REDESIGN_EXPLAINER,
  buildDeidentifiedExport,
  DATA_DICTIONARY,
  exportToCsv,
  QUARTERLY_MEASURE_ITEMS,
} from "../shared/award/evidence-mode.js";
import { GUIDE_CHARACTERS, renderGuideAvatarSvg } from "../shared/award/guide-characters.js";

test("Content Pipeline validates 10 scenes, 6 labs, 60+ Puente patterns, 30+ minimal pairs, 600 vocab cards, 400 practice items", () => {
  const res = validateContentPipeline();
  assert.equal(res.ok, true, res.errors.join("; "));
  assert.equal(res.counts.vocabCards, 600);
  assert.equal(res.counts.practiceItemsK5, 200);
  assert.equal(res.counts.practiceItems68, 200);
  assert.ok(existsSync(join(process.cwd(), "docs/LICENSES.md")));
  assert.match(readFileSync(join(process.cwd(), "docs/LICENSES.md"), "utf8"), /Zero WIDA released/);
});

test("Evidence Mode exports de-identified CSV/JSON with data dictionary and honest ACCESS explainer", () => {
  assert.equal(QUARTERLY_MEASURE_ITEMS.length, 4);
  assert.ok(DATA_DICTIONARY.length >= 8);
  assert.match(ACCESS_REDESIGN_EXPLAINER.titleEn, /2025–26.*2027/);

  const exp = buildDeidentifiedExport(
    [
      {
        itemId: "q-listen-1",
        skills: ["ELD-SC.EXP.L.T2"],
        correct: true,
        scaffoldLevel: 2,
        durationMs: 4200,
        attemptNumber: 1,
        timestamp: Date.UTC(2026, 10, 29),
        source: "quarterly-pre",
      },
    ],
    { learnerSeed: "student-secret-name" },
  );
  assert.equal(exp.rows.length, 1);
  assert.ok(exp.rows[0].anon_learner_id.startsWith("L_"));
  assert.doesNotMatch(JSON.stringify(exp), /student-secret-name/);
  const csv = exportToCsv(exp);
  assert.match(csv, /anon_learner_id,quarter,phase/);
});

test("Craft Layer ships 4 original KLU guide characters with inline SVG portraits", () => {
  assert.equal(GUIDE_CHARACTERS.length, 4);
  for (const g of GUIDE_CHARACTERS) {
    assert.match(renderGuideAvatarSvg(g.klu), /<svg[^>]+role="img"/);
  }
});
