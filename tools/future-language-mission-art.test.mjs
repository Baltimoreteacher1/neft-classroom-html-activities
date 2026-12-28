// Every Future Language mission opens on its own painting: the files exist, are small enough, and have words in both languages.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import test from "node:test";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import {
  cardSrc,
  faceOf,
  missionHasArt,
  missionHasSolvedArt,
  sceneAlt,
  sceneSrc,
} from "../access-practice-lab/src/future-language/mission-art.js";
import { PAINTED_POS } from "../access-practice-lab/src/future-language/worlds-hotspots.js";

const DIR = "access-practice-lab/pictures/future-language/missions/";
const file = (src) => src.replace(/^\//, "").replace(/\?.*$/, "");
const used = new Set();
const check = (src, maxKB) => {
  const f = file(src);
  used.add(f);
  assert.ok(existsSync(f), `${f} is missing`);
  assert.ok(statSync(f).size <= maxKB * 1024, `${f} is over ${maxKB} KB`);
};

test("every mission has a scene, a card and a listener, with alt text in English and Spanish", () => {
  for (const m of ALL_MISSIONS) {
    assert.ok(missionHasArt(m.id), `${m.id} has no painting`);
    for (const solved of missionHasSolvedArt(m.id) ? [false, true] : [false]) {
      check(sceneSrc(m.id, solved), 260);
      const alt = sceneAlt(m.id, solved);
      assert.equal(alt.length, 2);
      for (const t of alt) assert.ok(t.length > 20 && t.length < 200, `${m.id}: alt text "${t}"`);
      const face = faceOf(m.id, solved);
      assert.ok(face || m.id === "c68-heat-action-council", `${m.id} has no listener portrait`);
      if (face) check(face.src, 260);
      if (face?.box) {
        const [x, y, side] = face.box;
        assert.ok(
          x >= 0 && y >= 0 && side >= 40 && x + side <= 640 && y + side <= 360,
          `${m.id}: ${face.box}`,
        );
      }
    }
    check(cardSrc(m.id), 80);
  }
});

test("no painting is shipped that no page uses", () => {
  assert.deepEqual(
    readdirSync(DIR)
      .map((f) => DIR + f)
      .filter((f) => !used.has(f) && !/\/(set|plan|person)-/.test(f)), // those: future-language-stage-paint.test.mjs
    [],
  );
});

test("a painted clue sits inside the picture and belongs to a real hotspot", () => {
  for (const [id, pins] of Object.entries(PAINTED_POS)) {
    const m = ALL_MISSIONS.find((x) => x.id === id);
    assert.deepEqual(Object.keys(pins).sort(), m.hotspots.map((h) => h.id).sort(), id);
    for (const p of Object.values(pins))
      assert.ok(p.x > 30 && p.x < 650 && p.y > 30 && p.y < 330, id);
  }
});

test("the paintings stay out of the background offline download", () => {
  assert.ok(
    !readFileSync("access-practice-lab/sw.js", "utf8").includes(
      "pictures/future-language/missions/",
    ),
  );
});
