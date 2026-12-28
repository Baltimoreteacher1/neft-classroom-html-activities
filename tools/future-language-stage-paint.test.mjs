// Every place, council member and plan a student can see in the Future Language Lab has its painting on disk.
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { test } from "node:test";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import { sceneBoxesHTML } from "../access-practice-lab/src/future-language/director-stage.js";
import {
  personHTML,
  planHTML,
  SETS,
  setArt,
  shotStyle,
  slug,
} from "../access-practice-lab/src/future-language/stage-paint.js";
import { toHtml } from "../access-practice-lab/src/util.js";

const file = (src) => new URL(`..${src.replace(/\?.*$/, "")}`, import.meta.url);
const onDisk = (src) => {
  assert.ok(existsSync(file(src)), `${src} is missing`);
  assert.ok(statSync(file(src)).size < 260_000, `${src} is too heavy for a classroom connection`);
};
const films = ALL_MISSIONS.filter((m) => m.system === "director");
const councils = ALL_MISSIONS.filter(
  (m) => m.system === "council" && !m.interaction && !m.loop && m.stakeholders,
);

test("every film setting is a painting, full size and thumbnail", () => {
  assert.ok(films.length >= 12);
  const used = new Set();
  for (const m of films)
    for (const s of m.settings) {
      const art = setArt(m, s);
      assert.ok(art, `${m.id}: no painting for "${s}"`);
      onDisk(art.src);
      onDisk(art.thumb);
      if (!art.own) used.add(slug(s));
    }
  assert.deepEqual(
    [...used].sort(),
    [...SETS].sort(),
    "a painted set no mission uses, or the reverse",
  );
});

test("camera shots keep the picture edge to edge", () => {
  for (const m of films) {
    const art = setArt(m, m.settings[0]);
    assert.match(shotStyle(m, art, 0), /transform:none/);
    for (const act of [1, 2]) {
      const [, x, y, z] = shotStyle(m, art, act).match(
        /origin:(\d+)% (\d+)%;transform:scale\(([\d.]+)\)/,
      );
      assert.ok(
        +x >= 0 && +x <= 100 && +y >= 0 && +y <= 100 && +z >= 1,
        `${m.id} scene ${act + 1}`,
      );
    }
  }
});

test("every council member has a portrait and every plan a painting", () => {
  assert.ok(councils.length >= 10);
  for (const m of councils) {
    for (const st of m.stakeholders) {
      const src = toHtml(personHTML(m, st.name)).match(/src="([^"]+)"/)?.[1];
      assert.ok(src, `${m.id}: ${st.name} has no portrait`);
      onDisk(src);
    }
    for (const o of m.options) {
      const out = toHtml(planHTML(m.id, o.id));
      if (m.id === "c68-research-supply-council") assert.match(out, /<svg class="fl-option-paint"/);
      else onDisk(out.match(/src="([^"]+)"/)[1]);
    }
  }
});

test("the supply plans are drawn to scale", () => {
  const widths = (id) =>
    [
      ...toHtml(planHTML("c68-research-supply-council", id)).matchAll(/y="84" width="([\d.]+)"/g),
    ].map((w) => +w[1] + 6);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 0.2, `${a} is not ${b}`);
  widths("equal").forEach((w) => near(w, 110));
  widths("weighted").forEach((w, i) => near(w, 330 * [0.5, 0.3, 0.2][i]));
  near(widths("shared")[3], (330 * 180) / 1200);
});

test("a story has three scene boxes, each with its own label", () => {
  const I = { S: (en) => en, T: (en) => en };
  const out = toHtml(sceneBoxesHTML({ I, beats: ["a", "b", "c"], act: 1 }));
  assert.equal(out.match(/data-fl-beat="/g).length, 3);
  for (const n of [1, 2, 3]) assert.ok(out.includes(`aria-label="Write scene ${n}"`));
  assert.match(out, /is-on" data-fl-scene-row="1"/);
});
