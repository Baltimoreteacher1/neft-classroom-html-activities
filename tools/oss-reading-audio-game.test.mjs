import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  analyzeSpeakingResponse,
  parseInkTags,
} from "../access-practice-lab/src/platform/oss-engines.js";
import { BRIDGE_MISSIONS } from "../access-practice-lab/src/platform/phaser-edu-game.js";
import { INK_STORAGE_KEY, INK_STORIES } from "../access-practice-lab/src/views/scenarios.js";
import { Compiler } from "../assets/vendor/inkjs-2.4.0/ink-full.mjs";
import { inspectAudioPipeline, sha256Text } from "./audio-pipeline.mjs";

const REPO_ROOT = fileURLToPath(new URL("../", import.meta.url));

describe("InkJS 2.4.0 Interactive Branching Stories", () => {
  test("exports both grade-banded original stories and lp.ink.story.v1 storage key", () => {
    assert.equal(INK_STORAGE_KEY, "lp.ink.story.v1");
    assert.equal(INK_STORIES.length, 2);

    const g35 = INK_STORIES.find((s) => s.band === "3-5");
    const g68 = INK_STORIES.find((s) => s.band === "6-8");
    assert.ok(g35, "Grades 3-5 story must exist");
    assert.ok(g68, "Grades 6-8 story must exist");
    assert.match(g35.title, /Science Fair Soil Mystery/i);
    assert.match(g68.title, /Baltimore Harbor Water Quality Investigation/i);
  });

  for (const storyDef of INK_STORIES) {
    test(`compiles, steps through, parses tags, and round-trips Save/Resume for "${storyDef.title}"`, () => {
      const compiler = new Compiler(storyDef.ink);
      const story = compiler.Compile();
      assert.ok(story, "InkJS Compiler should produce a Story instance");

      const collectedTags = { speakers: [], vocab: [], es: [], checkpoints: [] };
      const drain = (s) => {
        const out = [];
        while (s.canContinue) {
          const text = s.Continue().trim();
          const meta = parseInkTags(s.currentTags || []);
          if (meta.speaker) collectedTags.speakers.push(meta.speaker);
          if (meta.vocab.length) collectedTags.vocab.push(...meta.vocab);
          if (meta.es) collectedTags.es.push(meta.es);
          if (meta.checkpoint) collectedTags.checkpoints.push(meta.checkpoint);
          if (text) out.push({ text, meta });
        }
        return out;
      };

      // Step 1: initial opening scene
      const opening = drain(story);
      assert.ok(opening.length >= 2, "Opening should emit multiple paragraphs");
      assert.ok(story.currentChoices.length >= 2, "Opening should present branching choices");

      // Choose first branch and advance
      story.ChooseChoiceIndex(0);
      const midParagraphs = drain(story);
      assert.ok(midParagraphs.length >= 1, "Branch should produce narrative paragraphs");
      assert.ok(story.currentChoices.length >= 1, "Mid-story should offer further choices");

      // Save / Resume state round-trip
      const savedJson = story.state.ToJson();
      assert.ok(
        typeof savedJson === "string" && savedJson.length > 20,
        "ToJson should serialize state",
      );
      const expectedChoices = story.currentChoices.map((c) => c.text.trim());

      const resumedStory = new Compiler(storyDef.ink).Compile();
      resumedStory.state.LoadJson(savedJson);
      assert.deepEqual(
        resumedStory.currentChoices.map((c) => c.text.trim()),
        expectedChoices,
        "Resumed story must preserve exact active choices",
      );

      // Walk resumed story to completion
      let guard = 0;
      while ((resumedStory.canContinue || resumedStory.currentChoices.length > 0) && guard < 12) {
        if (resumedStory.currentChoices.length > 0) {
          resumedStory.ChooseChoiceIndex(0);
        }
        drain(resumedStory);
        guard += 1;
      }

      assert.equal(resumedStory.canContinue, false, "Story should reach a clean ending");
      assert.equal(
        resumedStory.currentChoices.length,
        0,
        "Ended story should have zero remaining choices",
      );
      assert.ok(collectedTags.speakers.length >= 2, "Must parse #speaker: tags");
      assert.ok(collectedTags.vocab.length >= 2, "Must parse #vocab:term|definition tags");
      assert.ok(
        collectedTags.vocab.every((v) => v.term && v.def),
        "Every #vocab tag must include term and definition",
      );
      assert.ok(collectedTags.es.length >= 2, "Must parse #es: Spanish gloss tags");
      assert.ok(collectedTags.checkpoints.length >= 1, "Must parse #checkpoint: tags");
    });
  }
});

describe("Unified Language Intelligence (analyzeSpeakingResponse)", () => {
  test("returns structured feedback, detects TWR connectors and vocab, and includes fairness disclaimer", () => {
    const sample =
      "Tray A stayed healthier because compost soil can absorb moisture, but sandy soil lets water drain fast, so the roots dried out.";
    const result = analyzeSpeakingResponse(sample, {
      targetVocab: ["moisture", "absorb", "drainage", "evidence"],
    });

    assert.ok(result.wordCount >= 20);
    assert.equal(result.sentenceCount, 1);
    assert.ok(result.usedVocab.includes("moisture"));
    assert.ok(result.usedVocab.includes("absorb"));
    assert.ok(result.missingVocab.includes("evidence"));
    assert.ok(result.usedConnectors.includes("because"));
    assert.ok(result.usedConnectors.includes("but"));
    assert.ok(result.usedConnectors.includes("so"));
    assert.ok(Array.isArray(result.strengths) && result.strengths.length >= 2);
    assert.ok(Array.isArray(result.nextSteps));
    assert.match(result.fairnessNote, /never your accent/i);
    assert.match(result.fairnessNote, /words and structure/i);
  });

  test("handles empty input gracefully with supportive next steps", () => {
    const empty = analyzeSpeakingResponse("", { targetVocab: ["watershed"] });
    assert.equal(empty.wordCount, 0);
    assert.equal(empty.usedConnectors.length, 0);
    assert.ok(empty.nextSteps.length >= 2);
    assert.match(empty.fairnessNote, /never your accent/i);
  });
});

describe("Phaser 3.80.1 Math-Literacy Game (BRIDGE_MISSIONS & lazy integration)", () => {
  test("BRIDGE_MISSIONS contains valid missions for Grades 3-5 and 6-8", () => {
    for (const band of ["3-5", "6-8"]) {
      const missions = BRIDGE_MISSIONS[band];
      assert.ok(
        Array.isArray(missions) && missions.length >= 2,
        `Band ${band} must have >=2 missions`,
      );
      for (const m of missions) {
        assert.ok(m.id && m.title && m.prompt && m.hint && m.explanation);
        assert.ok(
          m.visual &&
            m.visual.whole > 0 &&
            m.visual.shaded >= 0 &&
            m.visual.shaded <= m.visual.whole,
        );
        assert.ok(
          Array.isArray(m.slots) && m.slots.length === 3,
          "Each mission must have 3 reasoning slots",
        );
        for (const slot of m.slots) {
          assert.ok(slot.label && Array.isArray(slot.choices) && slot.choices.length >= 2);
          assert.ok(
            Number.isInteger(slot.answer) && slot.answer >= 0 && slot.answer < slot.choices.length,
            `Valid answer index required in ${m.id}`,
          );
        }
      }
    }
  });

  test("math-literacy.js dynamically imports phaser-edu-game.js without static top-level import", () => {
    const src = readFileSync(
      fileURLToPath(new URL("../access-practice-lab/src/views/math-literacy.js", import.meta.url)),
      "utf8",
    );
    assert.doesNotMatch(
      src,
      /^import\s+.*phaser-edu-game/m,
      "Must not statically import phaser-edu-game.js",
    );
    assert.match(src, /import\(\s*["']\.\.\/platform\/phaser-edu-game\.js["']\s*\)/);
  });
});

describe("Offline Listening Audio Pipeline CLI (tools/audio-pipeline.mjs)", () => {
  test("tools/audio-pipeline.mjs --check exits 0 and reports deterministic hashes", () => {
    const stdout = execFileSync(process.execPath, ["tools/audio-pipeline.mjs", "--check"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    assert.match(stdout, /Offline Listening Audio Pipeline/);
    assert.match(stdout, /License & integrity check: PASS/);

    const report = inspectAudioPipeline(REPO_ROOT);
    assert.equal(report.ok, true);
    assert.ok(report.summary.totalItems > 0);
    assert.ok(report.summary.cachedOnDiskFiles > 0);
    assert.equal(sha256Text("hello world"), sha256Text("  hello world  "));
  });
});
