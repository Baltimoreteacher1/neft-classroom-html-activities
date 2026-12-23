#!/usr/bin/env node
/**
 * Some lessons list one idea twice ("Distributive Property" and "The
 * Distributive Property"). The word list keeps both, because saved family work
 * is keyed by its positions. No matching or multiple-choice surface may then
 * mark a student wrong for choosing the other card of the same idea.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { JSDOM, VirtualConsole } from "jsdom";
import { termIdentity } from "../scripts/lib/family-plain-definitions.mjs";
import {
  lessonPath,
  listLessonDirs,
  loadLessonConfig,
  REPO_ROOT,
} from "./lib/curriculum-source.mjs";

const hasTwins = (list) => new Set(list.map((v) => termIdentity(v.term))).size < list.length;
const twinLessons = listLessonDirs().filter((id) =>
  hasTwins(loadLessonConfig(id).vocabulary || []),
);
const repeated = (terms) => {
  const seen = new Set();
  return terms.filter((term) => seen.size === seen.add(termIdentity(term)).size);
};
const read = (path) => readFileSync(path, "utf8");
const doc = (html) => new JSDOM(html, { virtualConsole: new VirtualConsole() }).window.document;

/** A generated homework page plus one of the shared files it loads on demand. */
function sharedFile(id, pattern) {
  const file = lessonPath(id, "homework.html");
  if (!existsSync(file)) return null;
  const name = pattern.exec(read(file))?.[0];
  return name ? read(join(REPO_ROOT, "assets/homework", name)) : null;
}

test("the lessons this file guards still have twin cards", () => {
  for (const id of ["3-3", "6-14", "6-14-group1", "3-7-catchup"])
    assert.ok(twinLessons.includes(id), `${id}: ${twinLessons}`);
});

test("family word match and word quiz use one card per idea", () => {
  let checked = 0;
  for (const id of twinLessons) {
    const panel = sharedFile(id, new RegExp(`homework-words-${id}-[0-9a-f]+\\.html`));
    if (!panel) continue;
    const document = doc(panel);
    const chips = [...document.querySelectorAll(".chip-term .chip-label-en")].map((el) =>
      el.textContent.trim(),
    );
    assert.deepEqual(repeated(chips), [], `${id} word match`);
    const total = document.querySelector("#vocab_match_shell").dataset.vocabTotal;
    assert.equal(Number(total), chips.length, `${id} word match count`);
    assert.equal(document.querySelectorAll(".chip-def").length, chips.length, id);
    const items = JSON.parse(sharedFile(id, new RegExp(`homework-vocab-${id}-[0-9a-f]+\\.json`)));
    assert.deepEqual(repeated(items.map((item) => item.term)), [], `${id} word quiz`);
    checked++;
  }
  assert.ok(checked >= 2, `only ${checked} pages checked`);
});

test("the family Word Match game never offers a twin meaning as a wrong choice", () => {
  let rounds = 0;
  for (const id of twinLessons) {
    const file = lessonPath(id, "homework.html");
    if (!existsSync(file)) continue;
    const vocab = loadLessonConfig(id).vocabulary;
    const data = /data-rounds='([^']*)'/.exec(read(file))?.[1];
    if (!data) continue;
    for (const round of JSON.parse(data.replace(/&#39;/g, "'").replace(/&amp;/g, "&"))) {
      const asked = /^What does "(.+)" mean\?$/.exec(round.q)?.[1];
      if (!asked) continue;
      rounds++;
      const twins = vocab.filter(
        (v) => v.term !== asked && termIdentity(v.term) === termIdentity(asked),
      );
      const offered = round.choices.map((choice) => choice.text ?? choice);
      for (const twin of twins)
        assert.ok(!offered.includes(twin.definition), `${id} ${round.q}: ${twin.definition}`);
      assert.ok(offered.length >= 2, `${id} ${round.q}`);
    }
  }
  assert.ok(rounds > 0, "no Word Match rounds found");
});

test("the Vocab page match uses one card per idea", () => {
  let checked = 0;
  for (const id of twinLessons) {
    const file = lessonPath(id, "vocab.html");
    if (!existsSync(file)) continue;
    const terms = [...doc(read(file)).querySelectorAll(".vx-mterm")].map((el) => el.textContent);
    assert.deepEqual(repeated(terms), [], id);
    checked++;
  }
  assert.ok(checked >= 2, `only ${checked} pages checked`);
});

/** Run an engine module against a detached document. */
async function withDom(run) {
  const { window } = new JSDOM("<!doctype html><body></body>", {
    url: "https://eduwonderlab.com/lessons/6-14/",
  });
  window.setTimeout = (fn) => fn();
  window.HTMLElement.prototype.scrollIntoView = () => {};
  const saved = new Map();
  const globals = {
    window,
    document: window.document,
    localStorage: window.localStorage,
    CSS: { escape: (value) => String(value).replace(/["\\]/g, "\\$&") },
    HTMLElement: window.HTMLElement,
    Node: window.Node,
    requestAnimationFrame: (fn) => fn(),
  };
  for (const [name, value] of Object.entries(globals)) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
  }
  try {
    return await run(window.document);
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

const tile = (host, title) =>
  [...host.querySelectorAll("button, [role='button'], .activity-tile")].find((el) =>
    el.textContent.includes(title),
  );

for (const [title, selector] of [
  ["Term Match", ".vocab-dm-term"],
  ["Memory Match", null],
]) {
  test(`lesson page ${title} uses one card per idea`, async () => {
    const { renderActivityChooser } = await import(
      "@eduwonderlab/engine/components/activity-chooser.js"
    );
    for (const id of ["3-3", "6-14"]) {
      const config = loadLessonConfig(id);
      await withDom((document) => {
        const host = document.body.appendChild(document.createElement("div"));
        renderActivityChooser(host, { config, only: "vocab", renderComponent: () => {} });
        tile(host, title).click();
        if (selector) {
          const terms = [...host.querySelectorAll(selector)].map((el) => el.dataset.termName);
          assert.ok(terms.length > 1, `${id}: ${terms.length} cards`);
          assert.deepEqual(repeated(terms), [], id);
          return;
        }
        const names = new Set(config.vocabulary.map((v) => v.term));
        const shown = [...host.querySelectorAll("*")]
          .filter((el) => !el.children.length && names.has(el.textContent.trim()))
          .map((el) => el.textContent.trim());
        assert.ok(shown.length > 1, `${id}: ${shown.length} cards`);
        assert.deepEqual(repeated(shown), [], id);
      });
    }
  });
}

test("small-group word rounds never offer the twin of the answer", async () => {
  const { createVocabularySection } = await import(
    "@eduwonderlab/engine/core/small-group-engagement.js"
  );
  let checked = 0;
  for (const id of twinLessons.filter((lesson) => /-(group\d|catchup)$/.test(lesson))) {
    const config = loadLessonConfig(id);
    const variant = /group2$/.test(id) ? "group2" : "group1";
    await withDom((document) => {
      for (let run = 0; run < 12; run++) {
        const section = createVocabularySection(config, variant, () => {});
        document.body.replaceChildren(section);
        const words = config.vocabulary.slice(0, 8);
        const match = section.querySelector(".sg-match");
        for (const word of words) {
          const offered = [...match.querySelectorAll(".sg-match-btn")];
          const terms = offered.map((el) => el.textContent.trim());
          const twins = terms.filter(
            (term) => term !== word.term && termIdentity(term) === termIdentity(word.term),
          );
          assert.deepEqual(twins, [], `${id}: round for "${word.term}"`);
          assert.ok(terms.length >= 2, `${id}: ${terms}`);
          offered.find((el) => el.textContent.trim() === word.term).click();
          checked++;
        }
        const cloze = section.querySelector(".sg-cloze:not(.sg-write)");
        if (!cloze) continue;
        for (const word of words.filter((entry) => entry.cloze?.includes("___"))) {
          const offered = [...cloze.querySelectorAll(".sg-match-btn")];
          const terms = offered.map((el) => el.textContent.trim());
          const twins = terms.filter(
            (term) => term !== word.term && termIdentity(term) === termIdentity(word.term),
          );
          assert.deepEqual(twins, [], `${id}: cloze for "${word.term}"`);
          offered.find((el) => el.textContent.trim() === word.term).click();
        }
      }
    });
  }
  assert.ok(checked > 0);
});
