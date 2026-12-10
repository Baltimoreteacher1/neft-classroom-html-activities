// Interactive 2-step Factor Tree GCF Lab (engine/components/factor-tree.js):
// verifies hands-on splitting, shared-prime matching, leftover/mismatch nudges,
// immediate GCF result, coprime (GCF = 1) handling, Spanish mode, and
// backwards compatibility for single and LCM modes.
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { JSDOM } from "jsdom";

let activeDom = null;

function setupDom(bodyClass = "") {
  const dom = new JSDOM(
    "<!doctype html><html><head></head><body><div id='host'></div></body></html>",
  );
  activeDom = dom;
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.MutationObserver = dom.window.MutationObserver;
  if (bodyClass) document.body.className = bodyClass;
  return document.getElementById("host");
}

afterEach(() => {
  if (activeDom) {
    activeDom.window.close();
    activeDom = null;
  }
});

test("GCF mode: interactive 3-step flow for 24 and 36 reaches GCF = 12", async () => {
  const host = setupDom();
  const { renderFactorTree } = await import("@eduwonderlab/engine/components/factor-tree.js");
  const lab = renderFactorTree(host, { mode: "gcf", start: 24, startB: 36 });

  // Step 1 starts active with factor pair picker for 24
  assert.match(host.textContent, /Step 1/);
  assert.match(host.textContent, /Split 24 into two factors/);
  // Split 24 -> 4 × 6
  const pair4x6 = [...host.querySelectorAll("[data-pick-p]")].find(
    (b) => b.dataset.pickP === "4" && b.dataset.pickQ === "6",
  );
  assert.ok(pair4x6, "4 × 6 pair must be offered for 24");
  pair4x6.click();
  // Auto-split the rest to enter Step 2
  host.querySelector('[data-act="auto-split"]').click();
  assert.match(host.textContent, /Step 2/);

  // Clicking a leftover prime (the 3rd 2 in 24 after matching two 2s, or mismatching 2 and 3)
  const pillsA = () => [...host.querySelectorAll('[data-pill-side="A"]')];
  const pillsB = () => [...host.querySelectorAll('[data-pill-side="B"]')];
  // Select a 2 in A, then tap a 3 in B -> mismatch nudge
  pillsA()
    .find((b) => b.textContent.trim() === "2")
    .click();
  pillsB()
    .find((b) => b.textContent.trim() === "3")
    .click();
  assert.match(host.querySelector(".ftlab-feedback").textContent, /different primes/);

  // Match all 3 shared pairs (2, 2, 3) via helper -> GCF appears immediately with no Step 3 input
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  assert.equal(host.querySelector("#ftlab-gcf-ans"), null, "no Step 3 input");
  assert.match(host.textContent, /GCF\(24, 36\) = 12/);
  assert.match(host.textContent, /2 × 2 × 3 = 12/);
  assert.match(host.textContent, /24 ÷ 12 = 2/);
  assert.match(host.textContent, /36 ÷ 12 = 3/);

  lab.destroy();
});

test("GCF mode: coprime pair (8 and 9) explains GCF = 1 directly", async () => {
  const host = setupDom();
  const { renderFactorTree } = await import("@eduwonderlab/engine/components/factor-tree.js");
  const lab = renderFactorTree(host, { mode: "gcf", start: 8, startB: 9 });
  host.querySelector('[data-act="auto-split"]').click();
  assert.match(host.textContent, /GCF\(8, 9\) = 1/);
  assert.match(host.textContent, /No shared primes/);
  lab.destroy();
});

test("GCF mode: Spanish mode renders MCD and Spanish steps", async () => {
  const host = setupDom("lang-mode-es");
  const { renderFactorTree } = await import("@eduwonderlab/engine/components/factor-tree.js");
  const lab = renderFactorTree(host, { mode: "gcf", start: 12, startB: 18 });
  assert.match(host.textContent, /Laboratorio del MCD/);
  assert.match(host.textContent, /Paso 1/);
  host.querySelector('[data-act="auto-split"]').click();
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  assert.match(host.textContent, /MCD\(12, 18\) = 6/);
  lab.destroy();
});

test("single and LCM modes keep working without regression", async () => {
  const host = setupDom();
  const { renderFactorTree } = await import("@eduwonderlab/engine/components/factor-tree.js");
  const single = renderFactorTree(host, { mode: "single", start: 60 });
  assert.match(host.textContent, /60 = 2 × 2 × 3 × 5/);
  single.destroy();

  const lcm = renderFactorTree(host, { mode: "lcm", start: 4, startB: 6 });
  assert.match(host.textContent, /LCM\(4, 6\) = 12/);
  lcm.destroy();
});

test("Stage 3 practice: detectFactorPractice reads GCF, common-factor, word, and prime-factorization stems", async () => {
  const { detectFactorPractice } = await import(
    "../assets/family-studio/factor-practice-widget.mjs"
  );
  assert.deepEqual(detectFactorPractice("What is the GCF of 14 and 21?"), {
    kind: "pair",
    a: 14,
    b: 21,
  });
  assert.deepEqual(
    detectFactorPractice(
      "A baker has 42 muffins and 56 cookies. She puts them on identical trays with nothing left over. What is the greatest number of trays?",
    ),
    { kind: "pair", a: 42, b: 56 },
  );
  assert.deepEqual(
    detectFactorPractice("28 = 2 × 2 × 7 and 42 = 2 × 3 × 7. What is the GCF of 28 and 42?"),
    { kind: "pair", a: 28, b: 42 },
  );
  assert.deepEqual(detectFactorPractice("What are the common factors of 16 and 40?"), {
    kind: "pair",
    a: 16,
    b: 40,
  });
  assert.deepEqual(detectFactorPractice("Which is the prime factorization of 24?"), {
    kind: "single",
    n: 24,
  });
  assert.equal(detectFactorPractice("What is the LCM of 6 and 8?"), null);
});

test("Stage 3 practice: Factor Tree and Factor Rainbow start with zero giveaway and work interactively", async () => {
  const host = setupDom();
  const { mountFactorPractice } = await import(
    "../assets/family-studio/factor-practice-widget.mjs"
  );
  const w = mountFactorPractice(host, { kind: "pair", a: 14, b: 21 });

  // Factor Tree starts unsplit (no giveaway of 7)
  assert.match(host.textContent, /Split 14:/);
  host.querySelector('[data-fp-p="2"][data-fp-q="7"]').click();
  assert.match(host.textContent, /Split 21:/);
  host.querySelector('[data-fp-p="3"][data-fp-q="7"]').click();
  // Match the shared 7 across both trees
  const pill0 = [...host.querySelectorAll('[data-fp-pill-side="0"]')].find(
    (b) => b.textContent.trim() === "7",
  );
  const pill1 = [...host.querySelectorAll('[data-fp-pill-side="1"]')].find(
    (b) => b.textContent.trim() === "7",
  );
  pill0.click();
  pill1.click();
  assert.match(host.querySelector(".fpf-tray").textContent, /7/);

  // Switch to Factor Rainbow tab
  host.querySelector('[data-fp-tab="rainbow"]').click();
  assert.match(host.textContent, /Factors of 14/);
  assert.match(host.textContent, /Factors of 21/);
  // Non-factor gives gentle remainder feedback before all pairs are found
  host.querySelector('[data-fp-rb-side="0"][data-fp-rb-k="3"]').click();
  assert.match(host.querySelector(".fpf-fb").textContent, /does not divide 14 evenly/);
  // Test factor 2 on 14 -> adds 2 × 7; test 3 on 21 -> adds 3 × 7; shared factors now include 7!
  host.querySelector('[data-fp-rb-side="0"][data-fp-rb-k="2"]').click();
  host.querySelector('[data-fp-rb-side="1"][data-fp-rb-k="3"]').click();
  assert.match(host.querySelector(".fpf-tray").textContent, /17|1.*7/);

  w.destroy();
});
