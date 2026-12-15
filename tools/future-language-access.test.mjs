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
import {
  missionMinutes,
  missionSubject,
  readFinder,
  SUBJECTS,
} from "../access-practice-lab/src/future-language/mission-finder.js";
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

// Joel's brief of 2026-12-15 puts Start, Continue and Find a mission first and the rest behind Explore.
test("hub: the mission finder leads; museums, practice and play sit in one Explore fold with a jump bar", () => {
  const out = hubHtml("3-5");
  for (const id of ["flPlacesTitle", "flPracticeTitle", "flPlayTitle"]) {
    assert.match(out, new RegExp(`id="${id}"`), id);
    assert.match(out, new RegExp(`data-fl-section-jump="${id}"`), `jump ${id}`);
  }
  const order = [
    "flPickTitle",
    'id="flExplore"',
    "flPlacesTitle",
    "flPracticeTitle",
    "flPlayTitle",
  ];
  const at = order.map((s) => out.indexOf(s));
  assert.ok(
    at.every((n, i) => n > (at[i - 1] ?? -1)),
    `${order} in order: ${at}`,
  );
  assert.doesNotMatch(out, /id="flExplore" open/, "Explore starts closed");
  assert.match(
    hubHtml("3-5", { exploreOpen: true }),
    /id="flExplore"\s+open/,
    "?show=explore opens it",
  );
  assert.doesNotMatch(out, /fl-more-play|Start here|fl-lab-card|fl-feature/);
});

const cover = (band, state) => toHtml(missionCoverHTML(I, band, state));
const fresh = { evidence: [], activeDrafts: {}, activeMissionId: "" };

test("hub: the front door starts the 90-second mission in one action, and Continue needs real saved work", () => {
  for (const band of ["3-5", "6-8"]) {
    const out = cover(band, fresh);
    assert.match(out, /href="\/access-practice-lab\/future-language\/quick" data-fl-quick/);
    assert.equal((out.match(/\/quick\?pick=/g) || []).length, 3, band);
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
  for (const band of ["K", "1", "2-3"])
    assert.match(cover(band, fresh), /fl-mission-cover[\s\S]*\/quick"/, band);
});

test("hub: missions are found by grade, skill, class time and subject, and every mission can be found", () => {
  const out = hubHtml("6-8");
  for (const name of ["grade", "skill", "time", "subject"])
    assert.match(out, new RegExp(`data-fl-find="${name}"`));
  const ids = (html) =>
    [...html.matchAll(/fl-mcard-open" data-fl-open="([^"]+)"/g)].map((m) => m[1]);
  const math = ids(hubHtml("6-8", { find: { subject: "MA" } }));
  assert.ok(math.length > 0);
  for (const id of math)
    assert.match(ALL_MISSIONS.find((m) => m.id === id).widaStandard, /^ELD-MA/);
  for (const id of ids(hubHtml("6-8", { find: { time: "15" } })))
    assert.ok(missionMinutes(ALL_MISSIONS.find((m) => m.id === id)) <= 15, id);
  for (const m of ALL_MISSIONS)
    assert.ok(
      SUBJECTS.some((s) => s.id === missionSubject(m)),
      m.id,
    );
  assert.deepEqual(readFinder({ skill: "x", time: "7", subject: "<b>" }), {
    skill: "all",
    time: "all",
    subject: "all",
  });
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
  const labSelect = out.slice(out.indexOf('id="flLabSelect"')).split("</select>")[0];
  assert.equal((labSelect.match(/<option /g) || []).length, 7, "all labs plus the six");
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
