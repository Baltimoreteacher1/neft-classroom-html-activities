import assert from "node:assert/strict";
import test from "node:test";

import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { labProgress } from "../access-practice-lab/src/future-language/engine-progress.js";
import { labCardsHTML, startCardHTML } from "../access-practice-lab/src/future-language/hub-top.js";
import {
  hasLiveArt,
  liveAnnouncement,
  liveCardHTML,
  storyLines,
} from "../access-practice-lab/src/future-language/live-card.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const I = makeI18n("en");
const VERB = { icon: "bulb", en: "Explain how or why", es: "Explicar cómo o por qué" };
const empty = { evidence: [] };

test("hub: six lab cards are real toggle buttons with progress as text", () => {
  const progress = labProgress(empty, "3-5", ALL_MISSIONS);
  const out = toHtml(labCardsHTML(I, progress, "all"));
  assert.equal((out.match(/<button/g) || []).length, 6);
  assert.equal((out.match(/aria-pressed="false"/g) || []).length, 6);
  assert.match(out, /0 of 4 finished/);
  const chosen = toHtml(labCardsHTML(I, progress, "voice"));
  assert.equal((chosen.match(/aria-pressed="true"/g) || []).length, 1);
  assert.match(chosen, /Showing/);
  assert.match(chosen, /Show all missions/);
});

test("hub: the Start card is a button, its art is decorative", () => {
  const m = ALL_MISSIONS.find((x) => x.gradeBand === "3-5");
  const out = toHtml(startCardHTML(I, { mission: m, kind: "first" }, VERB));
  assert.match(out, /<button[^>]*data-fl-open="/);
  assert.match(out, /class="fl-feature-art" aria-hidden="true"/);
  assert.match(out, /What you will do/);
  assert.match(toHtml(startCardHTML(I, { mission: m, kind: "continue" }, VERB)), /Keep going/);
  assert.equal(startCardHTML(I, null, VERB), "");
});

test("mission: every mission with changing art has a polite text twin and a labelled picture toggle", () => {
  for (const m of ALL_MISSIONS) {
    const out = toHtml(
      liveCardHTML(m, {
        I,
        evalRes: null,
        artOn: true,
        readout: "Plant height: 8 cm",
        storyLines: ["Setting: Stage."],
      }),
    );
    if (!hasLiveArt(m)) {
      assert.equal(out, "", m.id);
      continue;
    }
    assert.match(out, /aria-live="polite"/, m.id);
    assert.match(out, /data-fl-art-toggle aria-pressed="true"/, m.id);
    assert.match(out, /What changed in the world/, m.id);
    if (m.character) assert.match(out, /What your partner says/, m.id);
  }
});

test("mission: the announcement is plain text and the story is described in words", () => {
  const m = ALL_MISSIONS.find((x) => x.system === "worlds" && !x.interaction);
  const text = liveAnnouncement(m, null, I);
  assert.ok(text.length > 10);
  assert.doesNotMatch(text, /<|\[object/);
  const lines = storyLines(I, "Stage", "bright", ["A long first beat", "", "x"]);
  assert.match(lines.join(" "), /1 of 3 scenes written/);
});
