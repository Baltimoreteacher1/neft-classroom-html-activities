import assert from "node:assert/strict";
import test from "node:test";
import { BAND_INFO } from "../access-practice-lab/src/bands.js";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import {
  exploreViewHTML,
  missionCoverHTML,
} from "../access-practice-lab/src/future-language/hub-view.js";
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
// Everything behind the doors, so "still reachable" is checked across all of them.
const playHtml = (band) =>
  ["missions", "museums", "practice", "play", "guides"]
    .map((door) => hubHtml(band, { door }))
    .join("");

test("hub: the front page is four doors and one quiet row, and each door opens only its own list", () => {
  for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
    const front = hubHtml(band).replaceAll("&amp;", "&");
    const picker = BAND_INFO[band].picker;
    for (const id of ["missions", "museums", "practice", "play", "guides"])
      assert.ok(
        front.includes(`href="${BASE}/future-language?grades=${picker}&door=${id}"`),
        `${band}: ${id}`,
      );
    assert.equal((front.match(/class="fl-door /g) || []).length, 4, "four doors");
    assert.equal((front.match(/class="fl-door-pic"/g) || []).length, 4, "every door has a picture");
    assert.match(front, /tab=passport/);
    assert.doesNotMatch(front, /fl-mcard|fl-place|fl-teacher-table/, "no list on the front page");
  }
  assert.doesNotMatch(hubHtml("3-5", { door: "museums" }), /fl-mcard|class="fl-door /);
  assert.equal(
    (hubHtml("6-8", { door: "missions" }).match(/data-fl-open=/g) || []).length,
    ALL_MISSIONS.filter((m) => m.gradeBand === "6-8").length,
  );
  assert.match(hubHtml("3-5", { door: "guides" }), /fl-teacher-table/);
});

const cover = (band, state) => toHtml(missionCoverHTML(I, band, state));
const fresh = { evidence: [], activeDrafts: {}, activeMissionId: "" };

test("hub: one action starts the mission for this grade, and Continue needs real saved work", () => {
  for (const band of ["K", "1", "2-3", "3-5", "6-8"]) {
    const out = cover(band, fresh);
    assert.equal((out.match(/data-fl-open=/g) || []).length, 1, band);
    assert.match(out, /Start your mission/);
    assert.match(out, /href="\/access-practice-lab\/future-language\/quick" data-fl-quick/);
    assert.doesNotMatch(out, /Continue/, `${band}: nothing to continue yet`);
  }
  const started = {
    ...fresh,
    activeMissionId: "w68-lunar-habitat",
    activeDrafts: { "w68-lunar-habitat": { draft: "The rim" } },
  };
  assert.match(cover("6-8", started), /Continue my mission/);
  assert.match(cover("6-8", started), /data-fl-open="w68-lunar-habitat"/);
  assert.match(cover("6-8", fresh), /data-fl-open="c68-heat-action-council"/);
});

test("hub: every destination is behind a door for every grade band", () => {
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
  assert.equal(
    (out.match(/class="fl-place /g) || []).length,
    21,
    "a picture tile for 9 art activities, 5 skills, 3 language places, WorldQuest and 3 things to make or play",
  );
});

test("hub: missions are chosen by what you want to do; the lab is a labelled select that keeps its choice", () => {
  const out = hubHtml("3-5", { door: "missions" });
  assert.match(
    out,
    /<details class="fl-filter" data-fl-filter-fold\s*>/,
    "the filters start folded",
  );
  assert.equal(
    (out.match(/data-fl-verb=/g) || []).length,
    5,
    "everything plus four plain-language choices",
  );
  assert.match(out, /<select id="flLabSelect"[^>]*data-fl-filter-select/);
  assert.equal((out.match(/<option /g) || []).length, 7, "all labs plus the six");
  const chosen = hubHtml("3-5", { door: "missions", systemFilter: "voice" });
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
    // The partner speaks in the talk (talk.js, future-language-talk.test.mjs), so the words appear once on the page.
    assert.doesNotMatch(out, /What your partner says/, m.id);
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
