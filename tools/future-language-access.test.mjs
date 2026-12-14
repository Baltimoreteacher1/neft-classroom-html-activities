import assert from "node:assert/strict";
import test from "node:test";
import { BAND_INFO } from "../access-practice-lab/src/bands.js";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { exploreViewHTML } from "../access-practice-lab/src/future-language/hub-view.js";
import {
  hasLiveArt,
  liveAnnouncement,
  liveCardHTML,
  storyLines,
} from "../access-practice-lab/src/future-language/live-card.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { STUDIO_APP_PAGES } from "../access-practice-lab/src/studio-app.js";
import { BASE, toHtml } from "../access-practice-lab/src/util.js";

const I = makeI18n("en");

const hubHtml = (band, ui = {}, state = { evidence: [], activeDrafts: {}, activeMissionId: "" }) =>
  toHtml(
    exploreViewHTML(I, band, state, {
      systemFilter: "all",
      verbFilter: "all",
      showAllCards: true,
      ...ui,
    }),
  );
const playHtml = (band) => hubHtml(band);

test("hub: Explore shows museums, missions, practice and play in the open, with a jump bar", () => {
  const out = hubHtml("3-5");
  for (const id of ["flPlacesTitle", "flPickTitle", "flPracticeTitle", "flPlayTitle"]) {
    assert.match(out, new RegExp(`id="${id}"`), id);
    assert.match(out, new RegExp(`data-fl-section-jump="${id}"`), `jump ${id}`);
  }
  assert.ok(
    out.indexOf("flPlacesTitle") < out.indexOf("flPickTitle"),
    "museums and adventures come before the mission grid",
  );
  assert.doesNotMatch(out, /fl-more-play|Start here|fl-lab-card|fl-feature/);
});

test("hub: every destination is visible on the Explore page for every grade band", () => {
  for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
    const out = playHtml(band);
    const picker = BAND_INFO[band].picker;
    for (const href of [
      "/future-language/worldquest/",
      `/language-museum?grades=${picker}`,
      `/museum?grades=${picker}`,
      `/art-museum?grades=${picker}`,
      "/studios/language",
    ]) {
      assert.ok(
        out.includes(`href="${BASE}${href}"`) || out.includes(`href="${href}"`),
        `${band}: ${href}`,
      );
    }
    for (const page of STUDIO_APP_PAGES.filter((p) => p.label)) {
      assert.ok(out.includes(`href="${page.path}"`), `${band}: studio ${page.path}`);
    }
    assert.match(out, /data-fl-casefile/);
  }
  const out = playHtml("3-5");
  assert.equal((out.match(/class="fl-place /g) || []).length, 4, "four picture tiles");
});

test("hub: missions are chosen by what you want to do; the lab is a labelled select that keeps its choice", () => {
  const out = hubHtml("3-5");
  assert.equal(
    (out.match(/data-fl-verb=/g) || []).length,
    5,
    "everything plus four plain-language choices",
  );
  assert.match(out, /<select id="flLabSelect"[^>]*data-fl-filter-select/);
  assert.equal((out.match(/<option /g) || []).length, 7, "all labs plus the six");
  const chosen = hubHtml("3-5", { systemFilter: "voice" });
  assert.match(chosen, /<option value="voice"\s+selected>/);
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
