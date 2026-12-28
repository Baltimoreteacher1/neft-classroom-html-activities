// Student start card (access-teacher/classroom/start-card.js): the model validates its inputs, the card says what the
// link opens, and the QR drawn for it reads back (with the repo's independent decoder in tools/lib/qr-decode.mjs) as
// exactly the typed web address printed beside it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { GRADES, studentLink, USES } from "../access-teacher/classroom/frames.js";
import {
  CARDS_PER_BILINGUAL_SHEET,
  CARDS_PER_SHEET,
  cleanOrigin,
  MAX_TITLE,
  startCardHTML,
  startCardModel,
  startSheetHTML,
} from "../access-teacher/classroom/start-card.js";
import { MAX_BYTES, qrModules, qrSvg } from "../shared/qr/qr-code.mjs";
import { decodeQr } from "./lib/qr-decode.mjs";

const ORIGIN = "https://thelanguagepage.com";
const ok = (over = {}) =>
  startCardModel({ grade: "6", use: "explain", origin: ORIGIN, maxBytes: MAX_BYTES, ...over });

test("every grade and language use gives a card whose address is the kit's own student link", () => {
  for (const grade of GRADES)
    for (const u of USES) {
      const m = ok({ grade, use: u.id });
      assert.equal(m.ok, true, `${grade}/${u.id}`);
      assert.equal(m.url, `${ORIGIN}${studentLink(grade, u.id)}`);
      assert.ok(m.opens[0] && m.opens[1] && m.title[0] && m.steps.length === 3);
    }
});

test("every QR the card would print decodes back to the printed address", () => {
  let checked = 0;
  for (const grade of GRADES)
    for (const u of USES) {
      const m = ok({ grade, use: u.id });
      assert.equal(m.qrFits, true, `${grade}/${u.id} fits (${m.url.length} bytes)`);
      assert.equal(decodeQr(qrModules(m.url)), m.url);
      checked++;
    }
  assert.equal(checked, GRADES.length * USES.length);
});

test("the decoder can fail: a corrupted QR for a start card does not read", () => {
  const m = qrModules(ok().url).map((r) => r.slice());
  m[m.length - 1][m.length - 1] = !m[m.length - 1][m.length - 1];
  assert.throws(() => decodeQr(m), /syndrome|byte mode/);
});

test("bad inputs are refused with a code, never a card", () => {
  assert.deepEqual(ok({ grade: "9" }), { ok: false, error: "grade" });
  assert.deepEqual(ok({ grade: "" }), { ok: false, error: "grade" });
  assert.deepEqual(ok({ grade: undefined }), { ok: false, error: "grade" });
  assert.deepEqual(ok({ use: "shout" }), { ok: false, error: "use" });
  assert.deepEqual(ok({ use: "" }), { ok: false, error: "use" });
  for (const origin of [
    "",
    "null",
    "file://",
    "javascript:alert(1)",
    "ftp://x.org",
    "https://u:p@x.org",
    "https://x.org/path",
    "https://x.org/?a=1",
    "not a url",
    undefined,
  ])
    assert.deepEqual(ok({ origin }), { ok: false, error: "origin" }, String(origin));
});

test("an address too long for the QR is flagged and printed without one", () => {
  const long = ok({ origin: `https://${"a".repeat(80)}.example.org` });
  assert.equal(long.ok, true);
  assert.equal(long.qrFits, false);
  assert.throws(() => qrModules(long.url), /does not fit/);
  const html = startCardHTML(long, { qr: "<svg></svg>" });
  assert.ok(!html.includes("lc-start-qr"), "no QR block when it does not fit");
  assert.ok(html.includes("lc-start-noqr") && html.includes(long.url.replaceAll("&", "&amp;")));
});

test("the topic is escaped, trimmed and capped; an empty topic falls back to a plain title", () => {
  const m = ok({ topic: `  <img src=x onerror=alert(1)>\n"fractions"  ` });
  const html = startCardHTML(m);
  assert.ok(!html.includes("<img"), "markup in the topic is escaped");
  assert.ok(html.includes("&lt;img"));
  assert.equal(ok({ topic: "x".repeat(500) }).title[0].length, MAX_TITLE);
  assert.equal(ok({ topic: "   " }).title[0], "English practice");
  assert.equal(ok({ topic: null }).title[0], "English practice");
});

test("the card names what the link opens, early grades differently, and shows Spanish only when asked", () => {
  const upper = ok({ grade: "7", use: "explain" });
  assert.match(upper.opens[0], /grade 7.*Speaking/);
  const early = ok({ grade: "K", use: "explain" });
  assert.match(early.opens[0], /Picture-first/);
  assert.equal(early.skill, "");
  const en = startCardHTML(upper);
  const both = startCardHTML(upper, { spanish: true });
  assert.ok(!en.includes('lang="es"'));
  assert.ok(both.includes('lang="es"'));
  assert.ok(both.includes("Práctica de inglés"));
});

test("the printed address is in the card, a page makes four cards, and no card claims a score or level", () => {
  const m = ok();
  const html = startCardHTML(m, { qr: qrSvg(m.url) });
  assert.ok(
    html.includes(m.url.replaceAll("&", "&amp;")),
    "the typed address is printed (HTML-escaped)",
  );
  assert.equal(startSheetHTML(m).split('class="lc-start-card"').length - 1, CARDS_PER_SHEET);
  assert.equal(
    startSheetHTML(m, { spanish: true }).split('class="lc-start-card"').length - 1,
    CARDS_PER_BILINGUAL_SHEET,
  );
  assert.doesNotMatch(html, /\b(score|level \d|proficien|WIDA test)\b/i);
});

test("cleanOrigin keeps an origin and nothing else", () => {
  assert.equal(cleanOrigin("https://thelanguagepage.com"), ORIGIN);
  assert.equal(cleanOrigin("http://localhost:4499"), "http://localhost:4499");
  assert.equal(cleanOrigin("https://thelanguagepage.com/"), ORIGIN);
  assert.equal(cleanOrigin("https://thelanguagepage.com/a"), "");
});

test("a card for the teacher's own lesson carries that lesson: a code, no typed address, three steps", () => {
  const link = `/access-practice-lab/my-lesson#n=${"0123456789".repeat(40)}`;
  const m = ok({ topic: "photosynthesis", question: "How do plants make food?", lesson: link });
  assert.equal(m.ok && m.lesson, true);
  assert.equal(m.url, ORIGIN + link);
  assert.equal(m.steps.length, 3);
  const html = startCardHTML(m, { qr: "<svg></svg>", spanish: true });
  assert.ok(html.includes("lc-start-qr") && html.includes("How do plants make food?"));
  assert.ok(!html.includes(link), "the address is the whole lesson, so it is never printed");
  const long = ok({ lesson: link, fits: () => false });
  assert.equal(long.qrFits, false);
  assert.match(long.steps[0][0], /link your teacher shared/);
  assert.ok(!startCardHTML(long).includes("camera"));
});

test("a card only ever opens a lesson link of this site", () => {
  for (const lesson of [
    "https://x.org/#l=zabc",
    "/access-practice-lab/my-lesson",
    "/access-practice-lab/my-lesson#l=z<b>",
    "javascript:alert(1)",
    "/access-practice-lab/my-lesson?x=1#l=zabc",
  ])
    assert.deepEqual(ok({ lesson }), { ok: false, error: "lesson" }, lesson);
});
