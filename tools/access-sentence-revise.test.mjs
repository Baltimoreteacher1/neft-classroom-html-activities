// Sentence Lab revision tasks: run-on / comma-splice / fragment repair (structural checker), compare revisions,
// replace vague words, and the connector map. Content contracts, checker behaviour, and the views in jsdom driven
// with buttons, selects and radios only (no drag), including saved progress.
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

const dom = new JSDOM(
  "<!doctype html><html><body><main id=app></main><div id=labLive></div></body></html>",
  {
    url: "https://thelanguagepage.com/access-practice-lab/sentences",
  },
);
for (const k of [
  "window",
  "document",
  "location",
  "localStorage",
  "navigator",
  "HTMLElement",
  "Node",
  "CSS",
])
  Object.defineProperty(globalThis, k, {
    value: dom.window[k],
    configurable: true,
    writable: true,
  });

const LAB = "../access-practice-lab/src";
const { REPAIR_ITEMS, FAULT_CODE, SUBJECTS, repairFor } = await import(
  `${LAB}/content/craft-sentences-repair.js`
);
const { COMPARE_ITEMS, PRECISE_ITEMS } = await import(`${LAB}/content/craft-sentences-revise.js`);
const R = await import(`${LAB}/lang/craft-sentence-repair.js`);
const V = await import(`${LAB}/lang/craft-sentence-revise.js`);
const { MAP, MAP_WORDS, MAPS_FOR, connectorMapHTML } = await import(
  `${LAB}/views/sentences-map.js`
);
const craft = await import(`${LAB}/lang/craft.js`);
const sentences = await import(`${LAB}/views/sentences.js`);
const { toHtml } = await import(`${LAB}/util.js`);
const { i18nFor } = await import(`${LAB}/i18n.js`);

const GRADES = { "3-5": [3, 4, 5], "6-8": [6, 7, 8] };
const norm = (t) => t.toLowerCase().replace(/\s+/g, " ").trim();
const ctxFor = (lang, id = "", band = "6-8") => ({
  band,
  prefs: { lang, rate: 0.9 },
  route: { view: "sentences", id, sub: "" },
  rerender: () => draw(ctxFor(lang, id, band)),
});
async function draw(ctx) {
  const out = await sentences.render(ctx);
  const root = document.getElementById("app");
  root.innerHTML = toHtml(out.html);
  return { root, text: root.textContent, title: out.title };
}
const status = (out) => out.root.querySelector(".cs-task [role=status]");
const click = (ctx, el) => {
  assert.ok(el, "element to click exists");
  return sentences.onClick({ target: el }, ctx);
};
const change = (ctx, el, value) => {
  assert.ok(el, "control exists");
  el.value = value;
  if (el.type === "radio") el.checked = true;
  return sentences.onChange({ target: el }, ctx);
};

test("repair items: 24+, both bands, valid grade and subject tags, unique ids", () => {
  assert.ok(REPAIR_ITEMS.length >= 24);
  assert.equal(new Set(REPAIR_ITEMS.map((t) => t.id)).size, REPAIR_ITEMS.length);
  for (const band of ["3-5", "6-8"]) {
    const list = repairFor(band);
    assert.ok(list.length >= 12, band);
    for (const s of SUBJECTS)
      assert.ok(
        list.some((t) => t.subject === s),
        `${band} has ${s}`,
      );
    for (const f of Object.keys(FAULT_CODE))
      assert.ok(
        list.some((t) => t.fault === f),
        `${band} has ${f}`,
      );
  }
  for (const t of REPAIR_ITEMS) {
    assert.ok(GRADES[t.band]?.includes(t.grade), `${t.id} grade ${t.grade} in ${t.band}`);
    assert.ok(SUBJECTS.includes(t.subject), t.id);
    assert.match(t.rel, /^(cause|cond|negcond|time|example):[AB]$|^(contrast|add|choice)$/, t.id);
    assert.ok(
      !norm(t.a).includes(norm(t.b)) && !norm(t.b).includes(norm(t.a)),
      `${t.id} clauses distinct`,
    );
    assert.ok(t.accept.length >= 2, `${t.id} has several correct repairs`);
    assert.ok(t.errors.length >= 2, `${t.id} has common errors`);
  }
});

test("every authored repair is accepted, and the broken sentence and every common error get their own feedback", () => {
  for (const t of REPAIR_ITEMS) {
    for (const text of t.accept) {
      const r = R.checkRepair(t, text);
      assert.equal(r.ok, true, `${t.id} accepts: ${text} (${r.code})`);
      assert.equal(r.note, undefined, `${t.id} authored repair is a strong one: ${text}`);
    }
    const g = R.checkRepair(t, t.given);
    assert.equal(g.ok, false, `${t.id} given is broken`);
    assert.equal(g.code, FAULT_CODE[t.fault], `${t.id} given gets ${FAULT_CODE[t.fault]}`);
    for (const e of t.errors) {
      const r = R.checkRepair(t, e.text);
      assert.equal(r.ok, false, `${t.id} rejects: ${e.text}`);
      assert.equal(r.code, e.code, `${t.id} ${e.text}`);
      assert.deepEqual(r.fix, R.FEEDBACK[e.code]);
    }
  }
});

test("no item states its answer in the prompt", () => {
  for (const t of REPAIR_ITEMS) {
    assert.ok(!t.accept.some((a) => norm(a) === norm(t.given)), t.id);
    assert.ok(norm(t.given).includes(norm(t.a)) || t.fault === "frag", `${t.id} shows clause A`);
  }
  for (const t of PRECISE_ITEMS)
    for (const w of t.ok)
      assert.doesNotMatch(
        V.withWord(t.s, "___"),
        new RegExp(`\\b${w.word}\\b`, "i"),
        `${t.id} hides ${w.word}`,
      );
  for (const t of COMPARE_ITEMS)
    for (const f of t.frames) assert.ok(!norm(t.v1 + t.v2).includes(norm(f.text)), t.id);
});

test("the structural rules accept valid repairs that are not in an item's list", () => {
  const item = { rel: "cause:A", a: "the ice melted", b: "the river rose", also: [] };
  const ok = [
    "Since the ice melted, the river rose.",
    "The ice melted; therefore, the river rose.",
    "The ice melted. As a result, the river rose.",
    "The ice melted. So the river rose.",
    "The river rose because the ice melted!",
    "The ice melted; the river rose.",
    "The ice melted, and the river rose.",
  ];
  for (const text of ok) assert.equal(R.checkRepair(item, text).ok, true, text);
  // "and" is grammatical here: accepted, with a note that a stronger joining word shows the link.
  assert.ok(R.checkRepair(item, "The ice melted, and the river rose.").note);
  // Rewording is not marked wrong: the check says what it cannot see.
  const rew = R.checkRepair(item, "When the ice melted, the water in the river went up.");
  assert.equal(rew.unchecked, true);
  assert.equal(rew.code, "unchecked");
  assert.deepEqual(
    R.CHECK_LIMIT.en,
    "This check looks at punctuation and joining words, not your ideas.",
  );
  // One thing to fix next, in order.
  assert.equal(R.checkRepair(item, "the ice melted. The river rose.").code, "capital");
  assert.equal(R.checkRepair(item, "The ice melted. the river rose.").code, "capital-next");
  assert.equal(R.checkRepair(item, "The ice melted, the river rose").code, "end");
  assert.equal(R.checkRepair(item, "The ice melted, so, the river rose.").code, "extra-comma");
  assert.equal(R.checkRepair(item, "And the ice melted, the river rose.").code, "front-word");
});

test("the builder writes sentences the checker can always read, and offers semicolons only in grades 6-8", () => {
  assert.ok(!R.BUILDER_MARKS["3-5"].includes(";"));
  assert.ok(R.BUILDER_MARKS["6-8"].includes(";"));
  for (const t of REPAIR_ITEMS) {
    const methods = new Set();
    for (const order of ["AB", "BA"])
      for (const word of ["", ...R.BUILDER_WORDS[t.band]])
        for (const place of word ? ["mid", "front"] : ["mid"])
          for (const mark of R.BUILDER_MARKS[t.band]) {
            const text = R.assembleRepair(t, { order, word, place, mark });
            const r = R.checkRepair(t, text);
            assert.notEqual(r.code, "unchecked", `${t.id} builder: ${text}`);
            if (!r.ok) assert.ok(R.FEEDBACK[r.code].en && R.FEEDBACK[r.code].es, r.code);
            else if (!r.note) methods.add(r.method);
          }
    assert.ok(methods.size >= 2, `${t.id} the builder reaches ${[...methods]}`);
    for (const m of R.methodsIn(t))
      assert.ok(methods.has(m) || m === "semi", `${t.id} builder reaches ${m}`);
  }
});

test("feedback is bilingual and every message names one thing to change", () => {
  for (const [code, f] of Object.entries(R.FEEDBACK)) {
    assert.ok(f.en.length > 20 && f.es.length > 20, code);
    assert.notEqual(f.en, f.es, code);
  }
  for (const t of Object.values(V.CHANGE_TAGS)) assert.ok(t.name.es && t.look.es);
});

test("compare items: 12+, valid tags, the authored answer passes and each wrong part names the step", () => {
  assert.ok(COMPARE_ITEMS.length >= 12);
  for (const band of ["3-5", "6-8"])
    assert.ok(COMPARE_ITEMS.filter((t) => t.band === band).length >= 6);
  for (const t of COMPARE_ITEMS) {
    assert.ok(GRADES[t.band].includes(t.grade), t.id);
    assert.ok(SUBJECTS.includes(t.subject), t.id);
    assert.ok(Object.keys(V.MEANING_CHOICES).includes(t.meaning), t.id);
    for (const c of t.changes) assert.ok(V.CHANGE_TAGS[c], `${t.id} tag ${c}`);
    for (const f of t.frames) {
      assert.ok(V.CHANGE_TAGS[f.tag], t.id);
      assert.match(f.text, /\b(because|but|so)\b/, `${t.id} frame uses because/but/so`);
    }
    const right = t.frames.findIndex((f) => t.changes.includes(f.tag));
    const wrong = t.frames.findIndex((f) => !t.changes.includes(f.tag));
    assert.ok(right >= 0 && wrong >= 0, t.id);
    assert.equal(
      V.checkCompare(t, { meaning: t.meaning, tags: t.changes, frame: right }).ok,
      true,
      t.id,
    );
    const otherMeaning = Object.keys(V.MEANING_CHOICES).find((m) => m !== t.meaning);
    assert.equal(
      V.checkCompare(t, { meaning: otherMeaning, tags: t.changes, frame: right }).step,
      "meaning",
    );
    const miss = V.checkCompare(t, { meaning: t.meaning, tags: [], frame: right });
    assert.deepEqual(miss.fix, V.CHANGE_TAGS[t.changes[0]].look);
    const extra = Object.keys(V.CHANGE_TAGS).find((k) => !t.changes.includes(k));
    assert.equal(
      V.checkCompare(t, { meaning: t.meaning, tags: [...t.changes, extra], frame: right }).step,
      "tags",
    );
    assert.equal(
      V.checkCompare(t, { meaning: t.meaning, tags: t.changes, frame: wrong }).step,
      "frame",
    );
  }
});

test("precise words: 12+, several fitting words with meaning notes, and subject vocabulary", () => {
  assert.ok(PRECISE_ITEMS.length >= 12);
  const all = PRECISE_ITEMS.flatMap((t) => t.ok.map((w) => w.word));
  for (const w of ["ratio", "evidence", "cause"]) assert.ok(all.includes(w), w);
  for (const t of PRECISE_ITEMS) {
    assert.ok(GRADES[t.band].includes(t.grade), t.id);
    assert.ok(t.ok.length >= 2 && t.no.length >= 2, t.id);
    for (const w of [...t.ok, ...t.no])
      assert.ok(w.note.en.length > 5 && w.note.es.length > 5, `${t.id} ${w.word}`);
    for (const w of t.ok) {
      const r = V.checkPrecise(t, w.word);
      assert.equal(r.ok, true);
      assert.equal(r.others.length, t.ok.length - 1);
    }
    for (const w of t.no)
      assert.deepEqual(V.checkPrecise(t, w.word), { ok: false, note: w.note, others: [] });
  }
});

test("connector map: every word draws, labels the relation, and has a text equivalent", () => {
  const I = i18nFor({ prefs: { lang: "en" } });
  for (const k of ["because", "so", "but", "although", "if", "unless"]) assert.ok(MAP[k], k);
  for (const words of Object.values(MAPS_FOR)) for (const w of words) assert.ok(MAP[w], w);
  const root = document.getElementById("app");
  root.innerHTML = MAP_WORDS.map((w) => toHtml(connectorMapHTML(I, w))).join("");
  const figs = root.querySelectorAll("figure.cs-map");
  assert.equal(figs.length, MAP_WORDS.length);
  for (const f of figs) {
    assert.ok(f.querySelector("figcaption").textContent.length > 30);
    assert.equal(f.querySelector("svg").getAttribute("aria-hidden"), "true");
    assert.ok(f.querySelector(".cs-map-link small").textContent.length > 3);
  }
  const ids = [...root.querySelectorAll("marker")].map((m) => m.id);
  assert.equal(new Set(ids).size, ids.length, "marker ids are unique");
});

test("views: every revision page renders in English, Spanish and both, in both bands, with no drag", async () => {
  localStorage.clear();
  for (const band of ["3-5", "6-8"])
    for (const lang of ["en", "es", "bi"]) {
      const hub = await draw(ctxFor(lang, "", band));
      assert.ok(hub.root.querySelector(`a[href*="/sentences/repair"]`), "hub links to repair");
      for (const id of ["repair", "compare", "precise", "connectors"]) {
        const { root, text } = await draw(ctxFor(lang, id, band));
        const where = `${id} ${band} ${lang}`;
        assert.equal(root.querySelectorAll("h1").length, 1, where);
        assert.doesNotMatch(root.innerHTML, /undefined|\[object Object\]/, where);
        assert.equal(root.querySelectorAll("[draggable]").length, 0, where);
        assert.ok(root.querySelector("a[href*='/library']"), where);
        if (lang !== "en")
          assert.match(text, /no revisado|not yet reviewed/, `${where} labels unreviewed Spanish`);
        for (const el of root.querySelectorAll("select, textarea"))
          assert.ok(
            el.closest("label") || el.getAttribute("aria-label"),
            `${where} control has a label`,
          );
      }
    }
});

test("repair page: build a repair with selects and radios, check, and the result saves", async () => {
  localStorage.clear();
  sentences.unmount();
  const ctx = ctxFor("en", "repair", "3-5");
  let out = await draw(ctx);
  const task = repairFor("3-5")[0];
  assert.match(out.text, new RegExp(task.given.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(out.text, /not your ideas/);
  // A comma alone is a splice: the feedback names it.
  change(ctx, out.root.querySelector("[data-rv-mark]"), ",");
  out = await draw(ctx);
  click(ctx, out.root.querySelector("[data-rv-check]"));
  out = await draw(ctx);
  assert.match(status(out).textContent, /comma alone/);
  assert.equal(craft.loadCraft().sentences.tasks[task.id], undefined);
  // Comma + so: accepted, and other repairs are shown.
  change(ctx, out.root.querySelector("[data-rv-word]"), "so");
  out = await draw(ctx);
  assert.match(out.root.querySelector(".cs-preview").textContent, /, so each friend/);
  click(ctx, out.root.querySelector("[data-rv-hint]"));
  out = await draw(ctx);
  assert.ok(out.root.querySelector(".cs-map"), "show me draws the connector map");
  click(ctx, out.root.querySelector("[data-rv-check]"));
  out = await draw(ctx);
  assert.match(status(out).textContent, /This repair works.*Other repairs also work/s);
  const saved = craft.loadCraft().sentences.tasks[task.id];
  assert.equal(saved.ok, true);
  assert.equal(saved.hint, true);
  click(ctx, out.root.querySelector("[data-rv-go]"));
  out = await draw(ctx);
  assert.equal(craft.loadCraft().sentences.pos["3-5:repair"], 1);
  assert.match(out.root.querySelector("#sl-task").textContent, /Task 2/);
});

test("repair page: a typed repair is read by the same checker", async () => {
  localStorage.clear();
  sentences.unmount();
  const ctx = ctxFor("en", "repair", "6-8");
  let out = await draw(ctx);
  const task = repairFor("6-8")[0];
  const ta = out.root.querySelector("[data-rv-text]");
  ta.value = task.accept[1];
  sentences.onInput({ target: ta }, ctx);
  click(ctx, out.root.querySelector("[data-rv-check]"));
  out = await draw(ctx);
  assert.equal(craft.loadCraft().sentences.tasks[task.id]?.ok, true);
});

test("compare and precise pages: keyboard controls, specific feedback, saved results", async () => {
  localStorage.clear();
  sentences.unmount();
  const t = COMPARE_ITEMS.find((x) => x.band === "6-8");
  const ctx = ctxFor("en", "compare", "6-8");
  let out = await draw(ctx);
  change(ctx, out.root.querySelector(`[data-rv-meaning="${t.meaning}"]`), t.meaning);
  out = await draw(ctx);
  click(ctx, out.root.querySelector("[data-rv-check]"));
  out = await draw(ctx);
  assert.match(
    status(out).textContent,
    new RegExp(V.CHANGE_TAGS[t.changes[0]].look.en.slice(0, 20)),
  );
  for (const c of t.changes) {
    click(ctx, out.root.querySelector(`[data-rv-tag="${c}"]`));
    out = await draw(ctx);
  }
  const right = t.frames.findIndex((f) => t.changes.includes(f.tag));
  click(ctx, out.root.querySelector(`[data-rv-frame="${right}"]`));
  out = await draw(ctx);
  assert.equal(
    out.root.querySelector(`[data-rv-frame="${right}"]`).getAttribute("aria-pressed"),
    "true",
  );
  click(ctx, out.root.querySelector("[data-rv-check]"));
  out = await draw(ctx);
  assert.equal(craft.loadCraft().sentences.tasks[t.id]?.ok, true);

  sentences.unmount();
  const p = PRECISE_ITEMS.find((x) => x.band === "3-5");
  const pctx = ctxFor("es", "precise", "3-5");
  out = await draw(pctx);
  click(pctx, out.root.querySelector(`[data-rv-pick="${p.no[0].word}"]`));
  out = await draw(pctx);
  assert.match(status(out).textContent, new RegExp(p.no[0].note.es.slice(0, 15)));
  click(pctx, out.root.querySelector(`[data-rv-pick="${p.ok[0].word}"]`));
  out = await draw(pctx);
  assert.match(status(out).textContent, new RegExp(p.ok[1].word));
  const saved = craft.loadCraft().sentences.tasks[p.id];
  assert.equal(saved.ok, true);
  assert.equal(saved.first, false, "a wrong pick first is not a first-try success");
});

test("connector page: buttons switch the map", async () => {
  sentences.unmount();
  const ctx = ctxFor("en", "connectors");
  let out = await draw(ctx);
  click(ctx, out.root.querySelector('[data-rv-map="unless"]'));
  out = await draw(ctx);
  assert.equal(
    out.root.querySelector('[data-rv-map="unless"]').getAttribute("aria-pressed"),
    "true",
  );
  assert.match(out.root.querySelector(".cs-map").textContent, /Unless means if not/);
});
