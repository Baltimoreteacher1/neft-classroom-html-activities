import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  SCENE_SPOTS,
  sceneHTML,
  sceneIdsMatchPlaces,
  turnIndexForSpot,
} from "../access-practice-lab/src/family/family-scenes.js";
import {
  MINUTE_CHOICES,
  PLACE_IDS,
  pickMoment,
  shareText,
} from "../access-practice-lab/src/family/moments.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const catalog = JSON.parse(
  readFileSync(
    new URL("../access-practice-lab/content/family-moments.json", import.meta.url),
    "utf8",
  ),
);
const day = new Date(2026, 11, 10, 18);

test("every place has two bilingual variants with three turns and a grown-up line", () => {
  assert.deepEqual(
    catalog.places.map((p) => p.id),
    PLACE_IDS,
  );
  assert.ok(sceneIdsMatchPlaces(PLACE_IDS));
  for (const place of catalog.places) {
    assert.equal(place.variants.length, 2, place.id);
    assert.equal(place.spots?.length, 3, `${place.id} spots`);
    for (const s of place.spots) {
      assert.ok(s.id && s.label?.en && s.label?.es);
    }
    assert.equal(place.spots.length, 3, place.id);
    assert.ok(SCENE_SPOTS[place.id]);
    assert.ok(place.label.en && place.label.es);
    assert.ok(place.know.en && place.know.es);
    assert.doesNotMatch(JSON.stringify(place), /\bESOL\b/);
    for (const v of place.variants) {
      assert.equal(v.turns.length, 3);
      for (const t of v.turns) {
        assert.ok(t.en && t.es && t.en !== t.es);
      }
      assert.ok(v.bridge.includes("___"));
      assert.ok(v.grownup.en && v.grownup.es);
    }
  }
});

test("the same night, place and band always pick the same talk", () => {
  const a = pickMoment(catalog, { place: "dinner", minutes: 5, date: day, band: "3-5" });
  const b = pickMoment(catalog, { place: "dinner", minutes: 5, date: day, band: "3-5" });
  assert.deepEqual(a, b);
  const ids = new Set(
    [1, 2, 3, 4, 5, 6, 7].map(
      (d) =>
        pickMoment(catalog, {
          place: "dinner",
          minutes: 5,
          date: new Date(2026, 11, d),
          band: "3-5",
        }).variantId,
    ),
  );
  assert.ok(ids.size > 1, "different nights rotate dinner talks");
});

test("two minutes is one question; five and ten keep three turns; ten still has a bridge", () => {
  for (const mins of MINUTE_CHOICES) {
    const m = pickMoment(catalog, { place: "walk", minutes: mins, date: day, band: "6-8" });
    assert.equal(m.minutes, mins);
    assert.equal(m.turns.length, mins === 2 ? 1 : 3);
    if (mins === 2) assert.equal(m.bridge, "");
    else assert.ok(m.bridge);
  }
});

test("share text is bilingual and not a grade", () => {
  const m = pickMoment(catalog, { place: "chores", minutes: 10, date: day, band: "K" });
  const text = shareText(m);
  assert.match(text, /Practice, not a grade/);
  assert.ok(text.includes(m.turns[0].en));
  assert.ok(text.includes(m.turns[0].es));
  assert.doesNotMatch(text, /score|level|ESOL/i);
});

test("an empty catalog yields nothing to show", () => {
  assert.equal(pickMoment({ places: [] }, { place: "dinner" }), null);
});

test("every catalog place has a drawn scene and tap spots", () => {
  assert.equal(sceneIdsMatchPlaces(PLACE_IDS), true);
  const I = { T: (en) => en };
  const dinner = catalog.places[0];
  const markup = toHtml(sceneHTML(I, dinner.id, dinner.spots, { minutes: 5, label: dinner.label }));
  assert.match(markup, /data-fam-moment-stage="dinner"/);
  assert.match(markup, /data-fam-moment-spot="plate"/);
  assert.doesNotMatch(markup, /#7[cC]3[aA][eE][dD]|purple|violet|indigo/i);
});

test("tapping a spot maps to the matching turn, except 2-minute talks stay on turn 1", () => {
  const spots = catalog.places[0].spots;
  assert.equal(turnIndexForSpot(spots, "pitcher", 3, 5), 1);
  assert.equal(turnIndexForSpot(spots, "pitcher", 1, 2), 0);
  assert.equal(turnIndexForSpot(spots, "missing", 3, 5), -1);
});

test("spots map to turn indices for five-minute talks", () => {
  const spots = catalog.places.find((p) => p.id === "dinner").spots;
  assert.equal(turnIndexForSpot(spots, "pitcher", 3, 5), 1);
  assert.equal(turnIndexForSpot(spots, "", 3, 5), -1);
  assert.equal(turnIndexForSpot(spots, "window", 3, 2), 0);
});
