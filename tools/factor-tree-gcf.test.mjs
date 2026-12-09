// Interactive 3-step Factor Tree GCF Lab (engine/components/factor-tree.js):
// verifies hands-on splitting, shared-prime matching, leftover/mismatch nudges,
// coprime (GCF = 1) handling, Step 3 multiplication check, Spanish mode, and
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
  const { renderFactorTree } = await import("../engine/components/factor-tree.js");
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

  // Match all 3 shared pairs (2, 2, 3) via helper
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  assert.match(host.textContent, /Step 3/);

  // Wrong answer gives a gentle step-by-step hint
  const inp = host.querySelector("#ftlab-gcf-ans");
  inp.value = "6";
  host.querySelector('[data-act="check-gcf"]').click();
  assert.match(host.querySelector(".ftlab-feedback").textContent, /Not quite/);

  // Right answer reveals GCF(24, 36) = 12 and division check
  host.querySelector("#ftlab-gcf-ans").value = "12";
  host.querySelector('[data-act="check-gcf"]').click();
  assert.match(host.textContent, /GCF\(24, 36\) = 12/);
  assert.match(host.textContent, /24 ÷ 12 = 2/);
  assert.match(host.textContent, /36 ÷ 12 = 3/);

  lab.destroy();
});

test("GCF mode: coprime pair (8 and 9) explains GCF = 1 directly", async () => {
  const host = setupDom();
  const { renderFactorTree } = await import("../engine/components/factor-tree.js");
  const lab = renderFactorTree(host, { mode: "gcf", start: 8, startB: 9 });
  host.querySelector('[data-act="auto-split"]').click();
  assert.match(host.textContent, /GCF\(8, 9\) = 1/);
  assert.match(host.textContent, /No shared primes/);
  lab.destroy();
});

test("GCF mode: Spanish mode renders MCD and Spanish steps", async () => {
  const host = setupDom("lang-mode-es");
  const { renderFactorTree } = await import("../engine/components/factor-tree.js");
  const lab = renderFactorTree(host, { mode: "gcf", start: 12, startB: 18 });
  assert.match(host.textContent, /Laboratorio del MCD/);
  assert.match(host.textContent, /Paso 1/);
  host.querySelector('[data-act="auto-split"]').click();
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="match-next"]').click();
  host.querySelector('[data-act="reveal-gcf"]').click();
  assert.match(host.textContent, /MCD\(12, 18\) = 6/);
  lab.destroy();
});

test("single and LCM modes keep working without regression", async () => {
  const host = setupDom();
  const { renderFactorTree } = await import("../engine/components/factor-tree.js");
  const single = renderFactorTree(host, { mode: "single", start: 60 });
  assert.match(host.textContent, /60 = 2 × 2 × 3 × 5/);
  single.destroy();

  const lcm = renderFactorTree(host, { mode: "lcm", start: 4, startB: 6 });
  assert.match(host.textContent, /LCM\(4, 6\) = 12/);
  lcm.destroy();
});
