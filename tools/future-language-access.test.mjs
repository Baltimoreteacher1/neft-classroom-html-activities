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
const empty = { evidence: [] };

test("hub: the Start here card is the first card, with the mission art and one Start button", () => {
  const mission = ALL_MISSIONS.find((m) => m.gradeBand === "3-5");
  const verb = { icon: "writing", en: "Tell a story", es: "Cuenta una historia" };
  const start = startCardHTML(I, { mission, kind: "first" }, verb);
  const out = toHtml(
    labCardsHTML(I, labProgress(empty, "3-5", ALL_MISSIONS), "all", "3-5", "", start),
  );
  assert.ok(
    out.indexOf("fl-start-li") < out.indexOf("fl-lab--worlds"),
    "Start here comes before the lab cards",
  );
  assert.match(out, /Start here: your first mission/);
  assert.match(out, /class="fl-feature-art" aria-hidden="true"><svg/);
  assert.equal((out.match(new RegExp(`data-fl-open="${mission.id}"`, "g")) || []).length, 1);
  assert.equal(startCardHTML(I, null, verb), "");
});

test("hub: every place card (museum, art museum, passport, case files) carries a picture", () => {
  const out = toHtml(labCardsHTML(I, labProgress(empty, "3-5", ALL_MISSIONS), "all", "3-5"));
  for (const cls of ["fl-lab--museum", "fl-lab--art", "fl-lab--passport", "fl-lab--casefile"]) {
    const card = out.split(cls)[1].split("</li>")[0];
    assert.match(card, /class="fl-lab-vignette/, `${cls} has no picture`);
    assert.match(card, /aria-hidden="true"/);
  }
  assert.match(out, /masterworks\/thumbs\/hokusai-wave\.webp/);
});

test("hub: six lab cards are toggle buttons, Museum is a link, Passport a button, progress is text", () => {
  const progress = labProgress(empty, "3-5", ALL_MISSIONS);
  const out = toHtml(labCardsHTML(I, progress, "all", "3-5"));
  assert.equal((out.match(/aria-pressed="false"/g) || []).length, 6);
  assert.equal((out.match(/<button/g) || []).length, 8); // six labs, Passport, and the Case Files card (5a1da52b35)
  assert.match(out, /<a[^>]*href="[^"]*\/art-museum\?grades=3-5"/);
  assert.match(out, /<a[^>]*href="[^"]*\/museum\?grades=3-5"/);
  assert.match(out, /Language Museum/);
  assert.match(out, /data-fl-tab="passport"/);
  assert.doesNotMatch(out, /Start here/);
  assert.match(out, /0 of 4 finished/);
  const chosen = toHtml(labCardsHTML(I, progress, "voice", "3-5"));
  assert.equal((chosen.match(/aria-pressed="true"/g) || []).length, 1);
  assert.match(chosen, /Showing/);
  assert.match(chosen, /Show all missions/);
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
