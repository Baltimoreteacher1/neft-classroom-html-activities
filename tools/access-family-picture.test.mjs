import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { SCENE_SPOTS } from "../access-practice-lab/src/family/family-scenes.js";
import { places } from "../access-practice-lab/src/family/picture-rounds.js";
import { mountPicture } from "../access-practice-lab/src/family/picture-talk.js";

test("Each picture has three matching clues with Spanish support", () => {
  assert.deepEqual(
    places.map((p) => p.id),
    Object.keys(SCENE_SPOTS),
  );
  for (const p of places) {
    assert.deepEqual(
      p.items.map((i) => i.key),
      Object.keys(SCENE_SPOTS[p.id]),
    );
    assert.equal(p.items.length, 3);
    for (const i of p.items) {
      assert.ok(i.ask && i.pregunta && i.gloss && i.frame && i.translation);
      assert.ok(!i.clue.toLowerCase().includes(i.word));
    }
  }
});

test("Partner handoff hides the target, fades examples and allows restoring help", () => {
  const { window } = new JSDOM(
    '<section data-picture-talk="Speaking"><select data-place><option value="0">Dinner</option></select><div data-round></div></section>',
  );
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const panel = window.document.querySelector("section");
  const get = (s) => panel.querySelector(s);
  const click = (k) => get('[data-fp="' + k + '"]').click();
  mountPicture(panel, { prefs: { lang: "en" } });
  for (let n = 0; n < 2; n++) {
    click("pick" + n);
    assert.equal(get(".fp-word").textContent.trim(), places[0].items[n].word);
    click("pass");
    assert.equal(get(".fp-word"), null);
    assert.equal(get(".fp-right"), null);
    click("pick" + n);
    assert.ok(get(".fp-right"));
    click("next");
  }
  assert.equal(get("[data-fp=level1]").getAttribute("aria-pressed"), "true");
  click("level2");
  assert.equal(get("[data-fp=level2]").getAttribute("aria-pressed"), "true");
});
