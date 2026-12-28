// Teaching visuals and hints must draw the problem that was asked, say only true things about it, and keep the
// answer hidden until it is earned. One test per defect found in the 2026-12-22 math audit.
// Run: node math/fluency-lab/visual-math.test.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";

Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: { getItem: () => null, setItem() {}, removeItem() {} },
});
Object.defineProperty(globalThis, "window", { configurable: true, value: globalThis });

const { createDrillToolbox } = await import("./drill-toolbox.js");
const { renderKCFStudio } = await import("./keep-change-flip-lab.js");
const { drawerSeed } = await import("./problem-numbers.js");
const { fractionPicture } = await import("./fraction-picture.js");
const { renderSocraticCounterexample, renderTactileExpressionDecomposer } = await import(
  "./fluency-2-innovations.js"
);
const { getModel, seeded } = await import("./e8/models.js");

// One shared document: a new JSDOM per question made the sweeps below take minutes.
const sandbox = new JSDOM("<body></body>").window.document;
const dom = (html) => {
  const box = sandbox.createElement("div");
  box.innerHTML = html;
  return box;
};
const plain = (node) => node.textContent.replace(/\s+/g, " ").trim();
const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));

/** The drawer as the app drives it, drawn into a real element. */
function openDrawer(question, { itemDone = false } = {}) {
  const item = { question, answers: ["set"] };
  const state = { item, itemDone };
  const box = createDrillToolbox({ getState: () => state, longDivision: {} });
  box.syncFromProblem(item);
  const page = new JSDOM("<body><div></div></body>").window;
  const view = page.document.querySelector("div");
  box.render(view);
  const click = (selector) =>
    view.querySelector(selector).dispatchEvent(new page.MouseEvent("click", { bubbles: true }));
  const type = (selector, value) => {
    const input = view.querySelector(selector);
    input.value = value;
    input.dispatchEvent(new page.Event("input", { bubbles: true }));
  };
  return { box, state, view, click, type };
}

const fractionsShown = (view) =>
  [...view.querySelectorAll(".v-frac")].map(
    (f) => `${f.querySelector(".v-num").textContent}/${f.querySelector(".v-den").textContent}`,
  );

test("A: the drawer's Keep-Change-Flip lab opens on the current problem and keeps its result hidden", () => {
  // 3/4 ÷ 2/3 = 9/8: an improper answer, so the unlocked lab also has a mixed-number section to hide.
  const { view, click, type } = openDrawer("3/4 ÷ 2/3 = ?");
  const lab = () => view.querySelector(".kcf-studio-container");
  assert.deepEqual(
    [lab().dataset.kcfA, lab().dataset.kcfB, lab().dataset.kcfC, lab().dataset.kcfD],
    ["3", "4", "2", "3"],
  );
  const hidden = (when) => {
    for (const shown of fractionsShown(view))
      assert.ok(["3/4", "2/3"].includes(shown), `${when}: the lab shows ${shown}`);
    assert.doesNotMatch(plain(view), /9\s*\/\s*8|1 1\/8/, `${when}: the answer is in the text`);
    assert.equal(view.querySelector(".kcf-hero-result").textContent.trim(), "?", when);
    for (const gone of ["#kcfViewExplore", "#kcfReductionSection", "#kcfMixedConverterSection"])
      assert.equal(view.querySelector(gone), null, `${when}: ${gone}`);
  };
  hidden("first open");

  type("#kcfSolveInKeepA", "3");
  click('[data-solve-op="×"]');
  assert.equal(view.querySelector("#kcfSolveInKeepA").value, "3", "choosing × keeps typed boxes");
  assert.match(plain(view.querySelector("#kcfFeedbackChange")), /Correct/);
  hidden("after Change to ×");

  type("#kcfSolveInProdNum", "1");
  type("#kcfSolveInProdDen", "1");
  click("#kcfCheckSolveRawBtn");
  const miss = plain(view.querySelector("#kcfFeedbackRaw"));
  assert.match(miss, /Not yet/);
  assert.doesNotMatch(miss, /\d/, "a miss states no number");
  hidden("after a wrong product");

  type("#kcfSolveInProdNum", "9");
  type("#kcfSolveInProdDen", "8");
  click("#kcfCheckSolveRawBtn");
  assert.match(plain(view.querySelector("#kcfFeedbackRaw")), /Correct/);

  // The multiplication view of a locked lab is just as closed.
  const mult = dom(renderKCFStudio({ a: 3, b: 4, c: 2, d: 3, opMode: "mult", locked: true }));
  assert.equal(mult.querySelector(".kcf-hero-result").textContent.trim(), "?");
  assert.equal(mult.querySelector("#kcfViewExplore"), null);
});

test("A: an earned answer and the learner's own numbers get the full lab", () => {
  const done = openDrawer("3/8 ÷ 6/8 = ?", { itemDone: true });
  assert.ok(done.view.querySelector("#kcfViewExplore"));
  assert.ok(fractionsShown(done.view).includes("24/48"));
  assert.equal(done.box.s.kcfLab.a, 3);
});

test("B: the lab never swaps in other numbers for negative or out-of-range terms", () => {
  for (const q of [
    "-7/10 ÷ (-1/5) = ?",
    "3/4 ÷ (-1/2) = ?",
    "30/7 ÷ 1/2 = ?",
    "1/2 ÷ 3/40 = ?",
    "0/5 ÷ 1/2 = ?",
  ]) {
    const seed = drawerSeed({ question: q });
    assert.equal(seed.kcfLab, undefined, q);
    assert.equal(seed.tool, "fractions", q);
    assert.ok(!seed.tools.includes("kcfLab"), q);
  }
  for (const terms of [
    { a: -3, b: 8, c: 6, d: 8 },
    { a: 30, b: 7, c: 1, d: 2 },
    { a: 1.5, b: 2, c: 1, d: 2 },
    { a: 1, b: 2, c: 0, d: 2 },
  ]) {
    const html = renderKCFStudio(terms);
    assert.ok(!html.includes("data-kcf-a"), JSON.stringify(terms));
    assert.match(html, /positive fractions/);
  }
  assert.deepEqual(drawerSeed({ question: "24/5 ÷ 1/24 = ?" }).kcfLab, { a: 24, b: 5, c: 1, d: 24 });
});

const tokens = (question, state = { expanded: true }) =>
  renderTactileExpressionDecomposer({ question }, state);
const parts = (html) =>
  [...dom(html).querySelectorAll(".fl2-token--part")].map((el) => el.textContent);

test("C: the token splitter leaves negatives alone and keeps the operand's decimal places", () => {
  for (const q of ["15 − (-7) = ?", "4 + (-12) = ?", "9 × (-6) = ?"]) assert.equal(tokens(q), "", q);
  assert.deepEqual(parts(tokens("15 − 7 = ?")), ["3", "4"]);
  for (let cents = 200; cents < 4000; cents += 1) {
    const b = (cents / 100).toFixed(2);
    for (const part of parts(tokens(`50 + ${b} = ?`)))
      assert.match(part, /^\d+(\.\d{1,2})?$/, `50 + ${b} splits into ${part}`);
  }
  // The − / + buttons hand back part1 = b − 1, which is a float for a decimal b.
  assert.deepEqual(parts(tokens("20 + 7.4 = ?", { expanded: true, part1: 7.4 - 1 })), ["6.4", "1"]);
});

const card = (question, submitted) =>
  renderSocraticCounterexample({ question, answers: ["set"] }, submitted);

test("D: the added-denominators card compares truthfully for every proper fraction pair", () => {
  let checked = 0;
  for (let b = 2; b <= 12; b += 1)
    for (let d = 2; d <= 12; d += 1)
      for (let a = 1; a < b; a += 1)
        for (const c of [1, d - 1]) {
          const mine = `${a + c}/${b + d}`;
          const text = plain(dom(card(`${a}/${b} + ${c}/${d} = ?`, mine)));
          const claim = text.match(/is (smaller than|the same size as) (\d+)\/(\d+),/);
          assert.ok(claim, `${a}/${b} + ${c}/${d}: ${text}`);
          const [n, m] = [Number(claim[2]), Number(claim[3])];
          const diff = (a + c) * m - n * (b + d);
          assert.ok(claim[1] === "smaller than" ? diff < 0 : diff === 0, `${mine} ${claim[0]}`);
          assert.ok(n * b >= a * m && n * d >= c * m, `${claim[0]} names the larger addend`);
          assert.doesNotMatch(text, /even smaller/);
          checked += 1;
        }
  assert.ok(checked > 1000);
});

test("D: only positive fraction addition gets the card, with bars scaled to the true sum", () => {
  for (const [q, mine] of [
    ["3/4 - 1/4 = ?", "4/8"],
    ["-1/4 + 3/4 = ?", "2/8"],
    ["3/4 + (-1/4) = ?", "2/8"],
  ])
    assert.doesNotMatch(card(q, mine), /fl2-counterexample-svg|added/, q);
  for (const [q, mine, total] of [
    ["7/4 + 3/4 = ?", "10/8", 2.5],
    ["5/6 + 5/6 = ?", "10/12", 5 / 3],
    ["1/3 + 2/3 = ?", "3/6", 1],
  ]) {
    const page = dom(card(q, mine));
    const rects = [...page.querySelectorAll("rect")];
    for (const rect of rects) {
      const [x, width] = [Number(rect.getAttribute("x")), Number(rect.getAttribute("width"))];
      assert.ok(width >= 0 && x + width <= 238.05, `${q}: a bar runs from ${x} for ${width}`);
    }
    const whole = Number(page.querySelector(".fl2-whole").getAttribute("width"));
    const drawn = [...page.querySelectorAll(".fl2-addend")].reduce(
      (sum, rect) => sum + Number(rect.getAttribute("width")),
      0,
    );
    assert.ok(Math.abs(drawn / whole - total) < 0.001, `${q}: the bars show ${drawn / whole} wholes`);
  }
});

test("E: the unbundle-a-ten diagnosis needs a real regrouping problem", () => {
  assert.doesNotMatch(card("11 - 15 = ?", "4"), /unbundle/);
  assert.doesNotMatch(card("5 - (-3) = ?", "18"), /unbundle/);
  assert.match(card("52 - 27 = ?", "35"), /unbundle/);
});

const shaded = (row) => row.querySelectorAll(".fp-cell.fp-a, .fp-cell.fp-b").length;

test("F: each practice division bar shades only the fraction it is labelled with", () => {
  for (let b = 2; b <= 12; b += 1)
    for (let d = 2; d <= 12; d += 1)
      for (const [a, c] of [
        [1, 1],
        [b - 1, d - 1],
        [1, d - 1],
        [1, d + 1], // a divisor above 1 needs a second whole bar
      ]) {
        const q = `${a}/${b} ÷ ${c}/${d} = ?`;
        const html = fractionPicture(q);
        if (!html) continue;
        const common = (b * d) / gcd(b, d);
        const [top, bottom] = dom(html).querySelectorAll(".fp-row");
        assert.equal(shaded(top), (a * common) / b, `${q}: dividend bar`);
        assert.equal(shaded(bottom), (c * common) / d, `${q}: divisor bar`);
        assert.equal(top.querySelector(".fp-note"), null, q);
        assert.equal(bottom.querySelector(".fp-note").textContent, `one ${c}/${d} piece`, q);
      }
});

const balance = getModel("balanceScale");
const drawBalance = (params, state = balance.init(params)) => {
  const page = dom(balance.render(state, params));
  return {
    tiles: page.querySelectorAll("rect.tile.u").length,
    blocks: [...page.querySelectorAll("rect.block.u")].map((el) => el.dataset.value),
  };
};

test("G: the balance draws unit tiles only when they match the value", () => {
  assert.deepEqual(drawBalance({ a: 7, b: -4, c: 0, d: 73 }), { tiles: 4, blocks: ["73"] });
  assert.deepEqual(drawBalance({ a: 2, b: 10, c: 0, d: 11 }), { tiles: 10, blocks: ["11"] });
  // Dividing can leave a fraction on a pan; it is a labelled block, never a rounded pile of tiles.
  const params = { a: 3, b: 2, c: 0, d: 9 };
  const divided = balance.reduce(balance.init(params), { type: "div", value: 3 }, params);
  assert.deepEqual(drawBalance(params, divided), { tiles: 3, blocks: ["2/3"] });
  for (let seed = 1; seed <= 300; seed += 1) {
    const p = balance.generate(seeded(seed), 6 + (seed % 3));
    assert.deepEqual(balance.verify(balance.init(p), p), [], JSON.stringify(p));
  }
});

test("G: verify() reports unit tiles that do not match the value", () => {
  const params = { a: 7, b: -4, c: 0, d: 73 };
  const state = balance.init(params);
  const good = balance.render(state, params);
  const short = good.replace(/<rect[^>]*class="tile u"[^>]*\/>/, "");
  const unlabelled = good.replace(/<rect[^>]*class="block u"[^>]*\/>/, "");
  for (const html of [short, unlabelled])
    assert.match(
      balance.verify.call({ render: () => html }, state, params).join(),
      /unit tiles/,
    );
});

test("H: a negative fraction seeds no pizza and never opens the default one", () => {
  for (const q of ["-2/10 − (-2/4) = ?", "-7/8 + 1/8 = ?", "What is -3/4 of 12?"]) {
    const seed = drawerSeed({ question: q });
    assert.equal(seed.pizza, undefined, q);
    assert.notEqual(seed.tool, "pizza", q);
    assert.ok(!seed.tools.includes("pizza"), q);
  }
  assert.deepEqual(drawerSeed({ question: "3/8 + 2/8 = ?" }).pizza, { slices: 8, shaded: 3 });
  assert.equal(drawerSeed({ question: "3/8 + 2/8 = ?" }).tool, "pizza");
});

test("I: a ratio too big for the tape is left off it, not clamped", () => {
  const big = drawerSeed({ question: "2:12 = 6:□" });
  assert.equal(big.tape, undefined);
  assert.deepEqual(big.tools, ["doublenumberline"]);
  assert.equal(big.rateLine.b, 12);
  assert.equal(drawerSeed({ question: "9:2 = □:4" }).tape, undefined);
  assert.deepEqual(drawerSeed({ question: "3:8 = 6:□" }).tape, { a: 3, b: 8 });
});
