// Scaffold fade signal (access-practice-lab/src/practice-fade.js): derived only from the room's own saved results,
// only an offer, ended by any miss, retry or opened help, and safe on every kind of odd record.
import assert from "node:assert/strict";
import { test } from "node:test";

// lesson-frame.js and util.js read these browser globals at import time; the card renderer itself touches none.
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document ??= {
  getElementById: () => null,
  querySelector: () => null,
  querySelectorAll: () => [],
};
globalThis.location ??= { search: "", href: "http://lab.test/access-practice-lab/" };
const frame = await import("../access-practice-lab/src/lesson-frame.js");
const { makeI18n } = await import("../access-practice-lab/src/i18n.js");
const { toHtml } = await import("../access-practice-lab/src/util.js");
const { FADE_STREAK, fadeSignal, helpFree } = await import(
  "../access-practice-lab/src/practice-fade.js"
);
const EN = makeI18n("en");
const ES = makeI18n("es");

let day = 0;
const good = (extra = {}) => ({
  ok: true,
  evidence: "independent",
  supportUsed: false,
  meaningful: true,
  tries: 1,
  date: new Date(Date.UTC(2026, 10, 1 + day++)).toISOString(),
  ...extra,
});
const rec = (...results) => ({ results: Object.fromEntries(results.map((r, i) => [`a${i}`, r])) });

test("three help-free results in a row offer the fade; two do not", () => {
  day = 0;
  assert.equal(FADE_STREAK, 3);
  assert.deepEqual(fadeSignal(rec(good(), good())), { fade: false, streak: 2 });
  assert.deepEqual(fadeSignal(rec(good(), good(), good())), { fade: true, streak: 3 });
  assert.equal(fadeSignal(rec(good(), good(), good(), good())).streak, 4);
});

test("a miss, a retry, opened help or a draft ends the streak where it stands", () => {
  for (const bad of [
    { ok: false, evidence: "attempted" },
    { evidence: "supported" },
    { supportUsed: true },
    { tries: 2 },
    { meaningful: false },
    { evidence: "draft", ok: undefined },
  ]) {
    day = 0;
    const newest = fadeSignal(rec(good(), good(), good(), good(bad)));
    assert.deepEqual(newest, { fade: false, streak: 0 }, `newest ${JSON.stringify(bad)}`);
    day = 0;
    const older = rec(good(bad), good(), good(), good());
    assert.deepEqual(
      fadeSignal(older),
      { fade: true, streak: 3 },
      `older ${JSON.stringify(bad)} does not count against a newer streak`,
    );
  }
});

test("results are read newest first by their own date, not by key order", () => {
  day = 0;
  const old = good({ ok: false, evidence: "attempted" });
  const r = { results: { z: good(), y: good(), x: good(), a: old } };
  assert.equal(fadeSignal(r).fade, true);
  const swapped = {
    results: {
      a: good(),
      b: good(),
      c: good(),
      z: good({ date: "2027-01-01T00:00:00Z", ok: false, evidence: "attempted" }),
    },
  };
  assert.equal(fadeSignal(swapped).fade, false);
});

test("odd records never throw and never offer a fade", () => {
  for (const r of [
    null,
    undefined,
    0,
    "x",
    [],
    {},
    { results: null },
    { results: "x" },
    { results: [] },
    { results: { a: null, b: 4, c: "x" } },
    { results: { a: { ok: true, evidence: "independent" } } },
    {
      results: {
        a: good({ date: "not a date" }),
        b: good({ date: "" }),
        c: good({ date: undefined }),
      },
    },
  ])
    assert.deepEqual(fadeSignal(r), { fade: false, streak: 0 }, JSON.stringify(r));
});

test("helpFree is strict about what counts", () => {
  assert.equal(helpFree(good()), true);
  assert.equal(helpFree(good({ tries: undefined })), true);
  assert.equal(helpFree(good({ ok: "yes" })), false);
  assert.equal(helpFree(good({ tries: 0 })), false);
  assert.equal(helpFree(null), false);
  assert.equal(helpFree("x"), false);
});

test("next best step: the offer appears only after supported help-free success, as links, never a label", () => {
  const base = {
    ok: true,
    supportUsed: false,
    mode: "supported",
    nextHref: "/n",
    independentHref: "/n?mode=independent",
    roomHref: "/r",
    hasLearn: true,
  };
  const t = (n, I = EN) => toHtml(frame.nextStepHTML(I, n));
  const offer = t({ ...base, fade: true });
  assert.match(offer, /Try the next one with help closed/);
  assert.match(offer, /href="\/n\?mode=independent"[^>]*>\s*Next: help closed/);
  assert.match(offer, /href="\/n">Next with help/);
  assert.match(offer, /turn help back on any time/);
  assert.match(t({ ...base, fade: true }, ES), /ayuda cerrada/);
  assert.doesNotMatch(offer, /\b(level \d|score|proficien|great job|smart)\b/i);
  // no offer without the signal, after a miss, in independent mode, with help used, or with nowhere to go
  assert.match(t(base), /Keep going/);
  for (const off of [
    { ok: false },
    { mode: "independent" },
    { supportUsed: true },
    { nextHref: "", independentHref: "" },
  ])
    assert.doesNotMatch(
      t({ ...base, fade: true, ...off }),
      /Try the next one with help closed/,
      JSON.stringify(off),
    );
});
