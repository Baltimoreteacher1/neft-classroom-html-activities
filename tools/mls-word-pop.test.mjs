// Math Literacy Studio word popups (access-practice-lab/src/mls/word-pop.js) in jsdom with the real shared popup
// (shared/bcpss/word-popup.js): which skill a route shows, which text becomes a word button and which stays plain
// (headings, controls, tiles, panels that ask a question), re-attaching without double wrapping, and an exhaustive data
// check that every vocabulary word of every skill (Kindergarten to grade 8) has a definition and a picture.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { termSlug } from "../bcpss-teachers/bcpss-term-match.js";

const dom = new JSDOM('<!doctype html><html lang="en"><head></head><body></body></html>', {
  url: "https://example.test/access-practice-lab/math-literacy/skill/g6-ratios",
  pretendToBeVisual: true,
});
const { window } = dom;
for (const k of ["window", "document", "Node", "NodeFilter", "HTMLElement", "MutationObserver"])
  Object.defineProperty(globalThis, k, {
    value: k === "window" ? window : window[k],
    configurable: true,
    writable: true,
  });
globalThis.fetch = async () => ({ ok: false, status: 404 });

const popup = await import("../shared/bcpss/word-popup.js");
const {
  EXPLAIN_SKILLS,
  SKIP,
  entriesFor,
  inAnswerZone,
  pictureFor,
  skillIdsForRoute,
  attachSkillWords,
} = await import("../access-practice-lab/src/mls/word-pop.js");
const { MLS_WORD_PICTURES } = await import("../access-practice-lab/src/mls/word-pictures.js");
const { TASKS } = await import("../access-practice-lab/src/mls/explain-tasks.js");

const ROOT = new URL("..", import.meta.url);
const read = (p) => JSON.parse(readFileSync(new URL(p, ROOT), "utf8"));
const SHARED = read("shared/bcpss/term-pictures.json");
const GRADES = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const SKILLS = GRADES.flatMap(
  (g) => read(`access-practice-lab/content/mls/skills/g${g}.json`).skills,
);
const RATIOS = SKILLS.find((s) => s.id === "g6.ratios");

const page = (inner) => {
  document.body.innerHTML = `<main><div class="ml-page">${inner}</div></main>`;
  return document.querySelector(".ml-page");
};
const words = (el) => [...el.querySelectorAll("[data-wordpop]")].map((b) => b.textContent);
const attach = (el, skills = [RATIOS]) =>
  attachSkillWords(el, skills, { popup, slug: termSlug, shared: SHARED });

test("skillIdsForRoute: skill pages, activities, packets, tools, quests and Represent & Explain", () => {
  assert.deepEqual(skillIdsForRoute({ id: "skill", sub: "g6-ratios" }), ["g6.ratios"]);
  assert.deepEqual(skillIdsForRoute({ id: "family", sub: "g0.count" }), ["g0.count"]);
  assert.deepEqual(skillIdsForRoute({ id: "quest", sub: "g3-arrays" }), ["g3.arrays"]);
  assert.deepEqual(skillIdsForRoute({ id: "learn", sub: "g6-ratios", sub2: "vocab-explorer" }), [
    "g6.ratios",
  ]);
  assert.deepEqual(skillIdsForRoute({ id: "packet", sub: "weekly", sub2: "g7-scale" }), [
    "g7.scale",
  ]);
  assert.deepEqual(skillIdsForRoute({ id: "tool", sub: "auto" }, "?skill=g2-money"), ["g2.money"]);
  assert.deepEqual(skillIdsForRoute({ id: "explain", sub: "ratio-tape" }), ["g6.ratios"]);
  assert.deepEqual(skillIdsForRoute({ id: "teach" }), []);
  assert.deepEqual(skillIdsForRoute({ id: "skill", sub: "g9-nope" }), []);
  assert.deepEqual(skillIdsForRoute({}), []);
});

test("every Represent & Explain task names real skills", () => {
  const ids = new Set(SKILLS.map((s) => s.id));
  assert.deepEqual(Object.keys(EXPLAIN_SKILLS).sort(), TASKS.map((t) => t.id).sort());
  for (const list of Object.values(EXPLAIN_SKILLS))
    for (const id of list) assert.ok(ids.has(id), id);
});

test("running text: longest phrase first, whole words, case-insensitive, first per block", () => {
  const el = page(
    `<p>Equivalent ratios use the same ratio. A Ratio again.</p><p>The ratio for every cup.</p><p>ratiocination</p>`,
  );
  attach(el);
  assert.deepEqual(words(el), ["Equivalent ratios", "ratio", "ratio", "for every"]);
  const b = el.querySelector("[data-wordpop]");
  assert.equal(b.tagName, "BUTTON");
  assert.equal(b.getAttribute("type"), "button");
  assert.equal(b.getAttribute("aria-haspopup"), "dialog");
});

test("plain text stays plain: headings, hero, buttons, labels, tiles, no-wordpop zones, hidden text", () => {
  const el = page(`
    <div class="ml-hero"><p>ratio</p></div>
    <h1>ratio</h1><h2>ratio</h2>
    <button type="button">ratio</button><a href="#">ratio</a>
    <label>ratio <input type="checkbox"></label>
    <span class="mlq-tile">ratio</span>
    <div data-no-wordpop><p>ratio</p></div>
    <p hidden>ratio</p><span class="visually-hidden">ratio</span>
    <textarea>ratio</textarea><div contenteditable="true">ratio</div>`);
  attach(el);
  assert.deepEqual(words(el), []);
});

test("a panel that asks a question stays plain; the panel next to it does not", () => {
  const el = page(`
    <section class="quiz"><p>Which picture shows "ratio"?</p>
      <div class="mlea-choices" role="group"><button class="mlea-opt">a</button><button class="mlea-opt">b</button></div></section>
    <section class="cloze"><p>The ratio is ____.</p><input type="text"></section>
    <section class="teach"><p>A ratio compares two amounts.</p></section>`);
  attach(el);
  // a typed-answer box alone is not a choice: its prompt stays readable with help
  assert.deepEqual(words(el), ["ratio", "ratio"]);
  assert.equal(el.querySelector(".quiz [data-wordpop]"), null);
  assert.ok(el.querySelector(".teach [data-wordpop]"));
  assert.equal(inAnswerZone(el.querySelector(".quiz p")), true);
  assert.equal(inAnswerZone(el.querySelector(".teach p")), false);
});

test("a page that marks its own questions (Language Quest) is not guessed at", () => {
  const el = page(`
    <div class="mlq-page"><section class="panel"><p>Listen: a ratio of 3 to 2.</p>
      <div class="mlq-choices"><button>a</button></div><p data-no-wordpop>Which ratio?</p></section></div>`);
  attach(el);
  assert.deepEqual(words(el), ["ratio"]);
  assert.equal(el.querySelector("[data-no-wordpop] [data-wordpop]"), null);
});

test("re-attaching after a re-render does not double-wrap, and disconnect restores the text", () => {
  const el = page(`<p>A ratio and equivalent ratios.</p>`);
  const off = attach(el);
  const again = attach(el);
  assert.deepEqual(words(el), ["ratio", "equivalent ratios"]);
  assert.equal(el.querySelectorAll("[data-wordpop] [data-wordpop]").length, 0);
  again();
  off();
  assert.equal(el.querySelector("p").innerHTML, "A ratio and equivalent ratios.");
});

test("pressing a word opens a dialog with the math picture, definition, example and Spanish; Escape closes it and returns focus", () => {
  const el = page(`<p>A ratio compares.</p>`);
  attach(el);
  const btn = el.querySelector("[data-wordpop]");
  btn.focus();
  btn.click();
  const dialog = document.querySelector('[role="dialog"]');
  assert.ok(dialog);
  assert.equal(dialog.getAttribute("aria-modal"), "true");
  assert.equal(dialog.querySelector(".wp-term").textContent, "ratio");
  assert.match(dialog.querySelector(".wp-def").textContent, /comparison of two quantities/);
  assert.match(dialog.querySelector(".wp-example").textContent, /blue paint/);
  assert.equal(dialog.querySelector(".wp-es").textContent, "razón");
  const pic = dialog.querySelector(".wp-pic");
  assert.equal(pic.getAttribute("role"), "img");
  assert.match(pic.getAttribute("aria-label"), /Ratio table/);
  assert.match(pic.querySelector("img").getAttribute("src"), /^data:image\/svg\+xml/);
  dialog.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  assert.equal(document.querySelector('[role="dialog"]'), null);
  assert.equal(document.activeElement, btn);
});

test("the skip list is a valid selector", () => {
  assert.doesNotThrow(() => document.querySelector(SKIP));
});

test("picture sources: math picture first, then the studio's emoji, then the shared bank", () => {
  const withVisual = RATIOS.vocab.find((v) => v.visual);
  assert.ok(pictureFor(withVisual, termSlug(withVisual.term), SHARED).image);
  assert.equal(pictureFor({ term: "for every" }, "for-every", SHARED).emoji, "🛞🛞🚲");
  assert.equal(pictureFor({ term: "representation" }, "representation", SHARED).emoji, "📊");
  assert.equal(pictureFor({ term: "fewer" }, "fewer", SHARED).emoji, SHARED.fewer.emoji);
  assert.equal(pictureFor({ term: "zzz" }, "zzz", SHARED), null);
});

test("word-pictures.js: every entry is an emoji with short alt text, and every entry is used", () => {
  const slugs = new Set(SKILLS.flatMap((s) => (s.vocab || []).map((v) => termSlug(v.term))));
  const BANNED = /🍶|🍺|🍻|🍷|🍸|🍹|🥂|🥃|🔪|🗡|🎰|🃏|🀄|🚬|💣|🔫/u;
  for (const [slug, [emoji, alt]] of Object.entries(MLS_WORD_PICTURES)) {
    assert.ok(slugs.has(slug), `${slug}: not a Math Literacy Studio word`);
    assert.match(emoji, /\p{Extended_Pictographic}|[0-9]️⃣/u, slug);
    assert.doesNotMatch(emoji, BANNED, slug);
    assert.ok(alt && alt.length <= 80, `${slug}: alt text`);
  }
});

test("exhaustive: every vocabulary word of all 95 skills has a definition and a picture", () => {
  assert.equal(SKILLS.length, 95);
  let n = 0;
  let drawn = 0;
  const missing = [];
  for (const skill of SKILLS) {
    const entries = entriesFor([skill], { slug: termSlug, shared: SHARED });
    for (const v of skill.vocab || []) {
      n++;
      const e = entries.find((x) => termSlug(x.term) === termSlug(v.term));
      if (!e?.def) missing.push(`${skill.id} ${v.term}: no definition`);
      else if (!(e.image || e.emoji) || !e.alt) missing.push(`${skill.id} ${v.term}: no picture`);
      else if (e.image) drawn++;
    }
  }
  assert.deepEqual(missing, []);
  assert.ok(n >= 490, `${n} words`);
  console.log(
    `# ${n} words in ${SKILLS.length} skills: ${drawn} math pictures, ${n - drawn} emoji pictures`,
  );
});
