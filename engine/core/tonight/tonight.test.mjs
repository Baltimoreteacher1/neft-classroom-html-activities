// node engine/core/tonight/tonight.test.mjs
import assert from "node:assert/strict";
import {
  fill,
  firstOpenIndex,
  flowEnabled,
  nextStep,
  otherLang,
  peekTarget,
  RING_RADIUS,
  ringCircumference,
  ringOffset,
  tonightParam,
} from "./tonight.js";

const C = 2 * Math.PI * RING_RADIUS;
assert.equal(ringCircumference(), C);
assert.equal(ringOffset(0, 5), Number(C.toFixed(3)), "empty ring hides the whole arc");
assert.equal(ringOffset(5, 5), 0, "full ring shows the whole arc");
assert.equal(ringOffset(9, 5), 0, "more than the total is clamped");
assert.equal(ringOffset(-2, 5), Number(C.toFixed(3)), "negative is clamped");
assert.equal(ringOffset(1, 4), Number((C * 0.75).toFixed(3)));
assert.equal(ringOffset(1, 0), 0, "a zero total behaves as one step");

assert.equal(firstOpenIndex([true, true, false, false]), 2);
assert.equal(firstOpenIndex([true, true]), -1);
assert.equal(firstOpenIndex([]), -1);

assert.equal(nextStep("3", true), "5");
assert.equal(nextStep("5", false), "10");
assert.equal(nextStep("10", true), "all");
assert.equal(nextStep("10", false), null);

assert.equal(tonightParam("?tonight=on"), "on");
assert.equal(tonightParam("?lang=es&tonight=off#x"), "off");
assert.equal(tonightParam("?tonight=maybe"), null);
assert.equal(tonightParam("?tonightx=on"), null);
assert.equal(tonightParam(""), null);
assert.equal(tonightParam(undefined), null);

// The device's own choice beats the flag, both ways; the flag decides only when the device has not chosen.
assert.equal(flowEnabled({ param: null, stored: null, flag: false }), false, "default is dark");
assert.equal(flowEnabled({ param: null, stored: null, flag: true }), true);
assert.equal(flowEnabled({ param: "on", stored: null, flag: false }), true, "preview");
assert.equal(flowEnabled({ param: null, stored: "on", flag: false }), true, "remembered preview");
assert.equal(flowEnabled({ param: null, stored: "off", flag: true }), false, "device opt-out");
assert.equal(flowEnabled({ param: "off", stored: "on", flag: true }), false, "param wins over stored");
assert.equal(flowEnabled({ param: null, stored: "weird", flag: false }), false);

assert.equal(fill("Problem {n} of {total}", { n: 2, total: 5 }), "Problem 2 of 5");
assert.equal(fill("Problem {n} of {nope}", { n: 2 }), "Problem 2 of {nope}");

assert.equal(otherLang("en"), "es");
assert.equal(otherLang("es"), "en");
assert.equal(peekTarget("en"), "es");
assert.equal(peekTarget("es"), "en");
assert.equal(peekTarget("bilingual"), null);

console.log("PASS tonight engine");
