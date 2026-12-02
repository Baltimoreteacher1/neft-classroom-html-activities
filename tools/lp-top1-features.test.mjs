// Verification suite for top-1% Language Page upgrades:
//  1) Content-Area Leveled Reading & Language Studio (content-studio.json + diagrams.js + content-studio.js)
//  2) WIDA Can Do Compass & Calm Spaced Review (can-do.json + can-do.js)
//  3) Bilingual Family Co-Learning Toolkit (family-toolkit.json + family/toolkit.js)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { JSDOM } from "jsdom";

const ROOT = new URL("../", import.meta.url);
const LAB = new URL("../access-practice-lab/", import.meta.url);
const PURPLE_RE = /#(4a2580|6d28d9|7c3aed|8b5cf6|9333ea|a855f7|5b21b6|4c1d95)/i;

const readJson = (rel) => JSON.parse(readFileSync(new URL(rel, LAB), "utf8"));

test("content-studio.json has 18 cross-curricular 3-level units with bespoke non-purple SVGs", async () => {
  const data = readJson("content/content-studio.json");
  const { renderDiagramSVG } = await import(new URL("src/content-studio/diagrams.js", LAB));
  assert.equal(data.units.length, 18, "expected 18 cross-curricular units");

  const bySubject = { science: 0, "social-studies": 0, ela: 0, math: 0 };
  const byBand = { "K-2": 0, "3-5": 0, "6-8": 0 };
  const ids = new Set();

  for (const u of data.units) {
    assert.ok(!ids.has(u.id), `duplicate unit id ${u.id}`);
    ids.add(u.id);
    assert.ok(u.subject in bySubject, `${u.id}: valid subject`);
    assert.ok(u.band in byBand, `${u.id}: valid band`);
    bySubject[u.subject] += 1;
    byBand[u.band] += 1;
    assert.ok(["Narrate", "Inform", "Explain", "Argue"].includes(u.klu), `${u.id}: valid KLU`);
    assert.ok(u.title.en && u.title.es && u.title.en !== u.title.es, `${u.id}: bilingual title`);

    for (const lvl of ["support", "steady", "stretch"]) {
      const tier = u.levels?.[lvl];
      assert.ok(tier && tier.text && tier.text.length >= 40, `${u.id}: ${lvl} text`);
      assert.ok(
        tier.kluFeatures && Array.isArray(tier.kluFeatures.discourse),
        `${u.id}: ${lvl} KLU features`,
      );
    }

    assert.ok(Array.isArray(u.vocab) && u.vocab.length >= 4, `${u.id}: at least 4 vocab words`);
    for (const v of u.vocab) {
      assert.ok(v.word && v.es && v.def?.en && v.def?.es, `${u.id}: bilingual vocab ${v.word}`);
    }

    assert.equal(u.questions?.length, 3, `${u.id}: 3 comprehension questions`);
    for (const q of u.questions) {
      assert.ok(q.q?.en && q.q?.es, `${u.id}: bilingual question`);
      assert.equal(q.choices?.length, 3, `${u.id}: 3 choices`);
      assert.ok([0, 1, 2].includes(q.answer), `${u.id}: valid answer index`);
      assert.equal(q.feedback?.length, 3, `${u.id}: feedback for every choice`);
    }

    const svg = renderDiagramSVG(u.diagram, "en");
    assert.ok(svg.includes("<svg") && svg.includes("<title>"), `${u.id}: accessible SVG diagram`);
    assert.ok(!PURPLE_RE.test(svg), `${u.id}: SVG contains no purple hex`);
  }

  assert.deepEqual(bySubject, { science: 6, "social-studies": 6, ela: 3, math: 3 });
  assert.deepEqual(byBand, { "K-2": 6, "3-5": 6, "6-8": 6 });
});

test("can-do.json covers all 4 bands x 4 domains with bilingual milestones and spaced review deck", () => {
  const data = readJson("content/can-do.json");
  assert.equal(data.bands.length, 4);
  assert.equal(data.milestones.length, 48);
  const ids = new Set();
  for (const m of data.milestones) {
    assert.ok(!ids.has(m.id), `duplicate milestone ${m.id}`);
    ids.add(m.id);
    assert.ok(m.canDo?.en && m.canDo?.es && m.canDo.en !== m.canDo.es, `${m.id}: bilingual canDo`);
    assert.ok(m.nextStep?.en && m.nextStep?.es, `${m.id}: bilingual nextStep`);
    assert.ok(m.route && m.routeLabel?.en && m.routeLabel?.es, `${m.id}: route`);
  }
  assert.ok(data.reviewDeck.length >= 20, "at least 20 spaced review cards");
  for (const c of data.reviewDeck) {
    assert.ok(
      c.word && c.es && c.def?.en && c.def?.es && c.cloze.includes("___"),
      `${c.id}: valid review card`,
    );
  }
});

test("family-toolkit.json has 4 KLU guides, 12 talk cards, and 4 bilingual EN/ES tip sheets", () => {
  const data = readJson("content/family-toolkit.json");
  assert.equal(data.kluGuides.length, 4);
  assert.ok(data.talkCards.length >= 12);
  assert.equal(data.tipSheets.length, 4);
  for (const c of data.talkCards) {
    assert.ok(c.title?.en && c.title?.es, `${c.id}: bilingual title`);
    assert.ok(c.homeFirst?.en && c.homeFirst?.es, `${c.id}: bilingual prompt`);
    assert.ok(c.englishBridge, `${c.id}: English bridge`);
  }
  for (const t of data.tipSheets) {
    assert.ok(t.title?.en && t.title?.es && t.bullets.length >= 3, `${t.id}: bilingual tip sheet`);
  }
});

test("new stylesheets contain zero purple hex values", () => {
  for (const cssFile of ["content-studio.css", "can-do.css", "family-toolkit.css"]) {
    const css = readFileSync(new URL(cssFile, LAB), "utf8");
    assert.ok(!PURPLE_RE.test(css), `${cssFile} contains forbidden purple hex`);
  }
});

test("JSDOM renders Can Do Compass, Family Toolkit, and Content Studio cleanly", async () => {
  const win = new JSDOM(
    "<head></head><body><main id='app'></main><div id='labLive'></div></body>",
    {
      url: "https://thelanguagepage.com/access-practice-lab/can-do?grades=3-5",
    },
  ).window;
  for (const key of [
    "window",
    "document",
    "localStorage",
    "location",
    "history",
    "navigator",
    "HTMLElement",
    "Node",
  ]) {
    Object.defineProperty(globalThis, key, { value: win[key], configurable: true, writable: true });
  }
  globalThis.fetch = async (url) => ({
    ok: true,
    json: async () =>
      JSON.parse(await readFile(new URL(String(url).replace(/^\//, ""), ROOT), "utf8")),
  });

  const { makeI18n } = await import(new URL("src/i18n.js", LAB));
  const { toHtml } = await import(new URL("src/util.js", LAB));
  const canDo = await import(new URL("src/views/can-do.js", LAB));
  const toolkit = await import(new URL("src/family/toolkit.js", LAB));
  const contentStudio = await import(new URL("src/views/content-studio.js", LAB));

  const ctx = {
    band: "3-5",
    prefs: { lang: "en" },
    route: { view: "can-do", id: "" },
    rerender() {},
  };
  const cdRes = await canDo.render(ctx);
  const cdMarkup = toHtml(cdRes.html);
  assert.ok(cdMarkup.includes("My Can Do Compass"), "Can Do Compass rendered");
  assert.ok(cdMarkup.includes('role="progressbar"'), "Can Do 4-domain progressbars rendered");
  assert.ok(cdMarkup.includes("data-cd-copy-summary"), "Can Do Copy Summary button rendered");
  assert.ok(cdMarkup.includes("data-cd-klu="), "Can Do KLU filter rendered");

  const ftHtml = toHtml(await toolkit.familyToolkitHTML(makeI18n("bi"), "3-5"));
  assert.ok(
    ftHtml.includes("Kitchen-Table Talk Cards") && ftHtml.includes("Tarjetas de conversación"),
    "Bilingual Family Toolkit rendered",
  );
  assert.ok(ftHtml.includes("data-ftk-pick="), "Family Tonight's Pick button rendered");
  assert.ok(ftHtml.includes("data-ftk-done="), "Family We Talked tracker rendered");
  assert.ok(ftHtml.includes("data-ftk-copy="), "Family Copy to Share button rendered");

  const csHub = await contentStudio.render({ ...ctx, route: { view: "content-studio", id: "" } });
  const csHubHtml = toHtml(csHub.html);
  assert.ok(csHubHtml.includes("data-cs-search"), "Content Studio hub search rendered");

  const csUnit = await contentStudio.render({
    ...ctx,
    route: { view: "content-studio", id: "g35-water-cycle" },
  });
  const csUnitHtml = toHtml(csUnit.html);
  assert.ok(csUnitHtml.includes("data-cs-line-focus"), "Content Studio Line Focus rendered");
  assert.ok(
    csUnitHtml.includes("data-cs-comfort="),
    "Content Studio Reader Comfort toggles rendered",
  );
  assert.ok(csUnitHtml.includes("data-cs-copy-link"), "Content Studio Teacher Copy Link rendered");
  assert.ok(csUnitHtml.includes("data-cs-oral-toggle"), "Content Studio Oral Rehearsal rendered");
});

test("enhanced stylesheets include print rules and visible keyboard focus outlines", () => {
  for (const cssFile of ["content-studio.css", "can-do.css", "family-toolkit.css"]) {
    const css = readFileSync(new URL(cssFile, LAB), "utf8");
    assert.ok(css.includes("@media print"), `${cssFile} missing @media print rules`);
    assert.ok(css.includes(":focus-visible"), `${cssFile} missing :focus-visible rules`);
  }
});
