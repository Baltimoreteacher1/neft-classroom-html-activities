import assert from "node:assert/strict";
import test from "node:test";
import { ALL_MISSIONS } from "../access-practice-lab/src/future-language/catalog.js";
import {
  listenerCheckHTML,
  listenerScene,
} from "../access-practice-lab/src/future-language/listener-check.js";
import { makeI18n } from "../access-practice-lab/src/i18n.js";
import { esc, toHtml } from "../access-practice-lab/src/util.js";

test("each mission has an age-matched listener scene with two distinct messages and meaningful replies", () => {
  const scenes = new Set();
  for (const m of ALL_MISSIONS) {
    const scene = listenerScene(m);
    assert.ok(scene, m.id);
    scenes.add(scene);
    for (const pair of Object.values(scene)) {
      assert.equal(pair.length, 2);
      assert.ok(
        pair.every((text) => Boolean(text.trim())),
        m.id,
      );
      assert.notEqual(pair[0], pair[1]);
    }
    assert.notDeepEqual(scene.useful, scene.other);
    assert.notDeepEqual(scene.understood, scene.stillMissing);
  }
  assert.equal(scenes.size, 20);
});

test("language help preserves both English message choices in every mode", () => {
  for (const m of ALL_MISSIONS) {
    const scene = listenerScene(m);
    for (const mode of ["en", "es", "bi"]) {
      const html = toHtml(listenerCheckHTML(makeI18n(mode), m));
      for (const message of [scene.useful, scene.other]) {
        assert.ok(html.includes(esc(message[0])));
        assert.equal(html.includes(esc(message[1])), mode !== "en");
      }
      assert.equal(html.match(/data-fl-listener-pick=/g).length, 2);
      assert.ok(html.includes("data-fl-listener-revise data-fl-focus-draft hidden"));
    }
  }
});
