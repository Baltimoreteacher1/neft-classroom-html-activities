// Teach-Back Postcard + Home Echo codec (lp/assets/teachback/codec.js, contract docs/teach-back-echo-contracts.md):
// round trips over every enum value, exhaustive single-character mutation, truncation, version, garbage input,
// hand-copy normalization, ISO weeks across year boundaries, the exact decoded field sets, pinned activity keys,
// and the QR size budget of the worst-case URLs.
import assert from "node:assert/strict";
import test from "node:test";
import {
  ALPHABET,
  activityKey,
  CHECK_LENGTH,
  checksum,
  decodeEcho,
  decodePostcard,
  ECHO_FIELDS,
  ECHO_LANGS,
  ECHO_PANEL_PATH,
  echoUrl,
  encodeEcho,
  encodePostcard,
  GRADE_BANDS,
  isoWeek,
  LEVELS,
  NONCE_LENGTH,
  newNonce,
  normalizeCode,
  POSTCARD_FIELDS,
  POSTCARD_LANGS,
  POSTCARD_PATH,
  postcardUrl,
  REFLECTIONS,
} from "../lp/assets/teachback/codec.js";
import { MAX_BYTES, qrModules } from "../shared/qr/qr-code.mjs";

const ORIGIN = "https://thelanguagepage.com";
const KEY = activityKey("lp:grades-6-8-reading-1");
const REASONS = new Set(["empty", "version", "format", "checksum"]);
const postcard = (over = {}) =>
  encodePostcard({ key: KEY, words: [0, 7, 31], level: 2, week: "2650", lang: "es", ...over });
const echo = (over = {}) =>
  encodeEcho({
    key: KEY,
    week: "2650",
    completed: true,
    lang: "es",
    reflection: "taught",
    grade: "6-8",
    nonce: "SQWT",
    ...over,
  });
const failed = (r) => r.ok === false && REASONS.has(r.reason);

test("activityKey: stable values pinned (a change orphans every printed postcard)", () => {
  assert.equal(activityKey("lp:grades-6-8-reading-1"), "PD70WP");
  assert.equal(activityKey("lp:home-echo"), "HN5YF7");
  assert.match(activityKey("anything at all"), new RegExp(`^[${ALPHABET}]{6}$`));
  assert.equal(checksum("pc1").length, CHECK_LENGTH);
});

test("postcard: round trip over every level, language and word index", () => {
  let n = 0;
  for (const level of Object.keys(LEVELS).map(Number))
    for (const lang of Object.values(POSTCARD_LANGS))
      for (let w = 0; w < 32; w++) {
        const words = [w, (w + 1) % 32, (w + 17) % 32];
        const frag = encodePostcard({ key: KEY, words, level, week: "2653", lang });
        const r = decodePostcard(`#${frag}`);
        assert.equal(r.ok, true, frag);
        assert.deepEqual(r.postcard, { v: 1, key: KEY, words, level, week: "2653", lang });
        n++;
      }
  assert.equal(n, 3 * 3 * 32);
});

test("echo: round trip over every completed x lang x reflection x grade value", () => {
  let n = 0;
  for (const completed of [true, false])
    for (const lang of Object.values(ECHO_LANGS))
      for (const reflection of Object.values(REFLECTIONS))
        for (const grade of Object.values(GRADE_BANDS)) {
          const code = encodeEcho({ key: KEY, week: "2101", completed, lang, reflection, grade });
          const r = decodeEcho(code);
          assert.equal(r.ok, true, code);
          assert.equal(r.code, code, "canonical code is the encoded code");
          const { nonce, ...rest } = r.echo;
          assert.match(nonce, new RegExp(`^[${ALPHABET}]{${NONCE_LENGTH}}$`));
          assert.deepEqual(rest, {
            v: 1,
            key: KEY,
            week: "2101",
            completed,
            lang,
            reflection,
            grade,
          });
          n++;
        }
  assert.equal(n, 2 * 4 * 4 * 5);
  // An omitted grade is "not given".
  const r = decodeEcho(
    encodeEcho({ key: KEY, week: "2101", completed: false, lang: "en", reflection: "cognate" }),
  );
  assert.equal(r.echo.grade, null);
});

test("the reflection and language codes are the contract's (never renumbered)", () => {
  assert.deepEqual(REFLECTIONS, { 1: "taught", 2: "cognate", 3: "home-language", 4: "more-help" });
  assert.deepEqual(ECHO_LANGS, { E: "en", S: "es", B: "both", X: "other" });
  assert.deepEqual(POSTCARD_LANGS, { E: "en", S: "es", B: "both" });
  assert.deepEqual(LEVELS, { 1: "L1-2", 2: "L3-4", 3: "L5-6" });
  // completed=1, lang S, reflection 1 (taught), grade 6 (6-8): the flag block is positional.
  assert.equal(echo().slice(0, 24), "E1-PD70WP-2650-1S16-SQWT");
  assert.equal(echo().slice(25), checksum(echo().slice(0, 24)));
});

test("newNonce: 4 alphabet characters from the given random source", () => {
  const fixed = { getRandomValues: (b) => b.fill(33) }; // 33 & 31 = 1
  assert.equal(newNonce(fixed), "1111");
  for (let i = 0; i < 50; i++) assert.match(newNonce(), new RegExp(`^[${ALPHABET}]{4}$`));
});

/** Every single-character substitution of `code` (alphabet + dash) that changes it after normalization. */
function* mutations(code) {
  for (let i = 0; i < code.length; i++)
    for (const ch of `${ALPHABET}-`) {
      const m = code.slice(0, i) + ch + code.slice(i + 1);
      if (normalizeCode(m) !== normalizeCode(code)) yield m;
    }
}

test("checksum: every single-character mutation of a valid postcard is rejected", () => {
  const frag = postcard();
  let n = 0;
  for (const m of mutations(frag)) {
    const r = decodePostcard(m);
    assert.ok(failed(r), `accepted mutation ${m} -> ${JSON.stringify(r)}`);
    n++;
  }
  assert.ok(n >= frag.length * 30, `only ${n} mutations tried`);
});

test("checksum: every single-character mutation of a valid Echo code is rejected (dashed and dashless)", () => {
  for (const code of [echo(), echo().replace(/-/g, "")]) {
    let n = 0;
    for (const m of mutations(code)) {
      const r = decodeEcho(m);
      assert.ok(failed(r), `accepted mutation ${m} -> ${JSON.stringify(r)}`);
      n++;
    }
    assert.ok(n >= code.length * 30, `only ${n} mutations tried`);
  }
});

test("truncation at every length: ok:false with a reason, never a throw", () => {
  for (const [decode, code] of [
    [decodePostcard, postcard()],
    [decodeEcho, echo()],
    [decodeEcho, echo().replace(/-/g, "")],
  ])
    for (let len = 0; len < code.length; len++) {
      const r = decode(code.slice(0, len));
      assert.ok(failed(r), `${code.slice(0, len)} -> ${JSON.stringify(r)}`);
      if (len === 0) assert.equal(r.reason, "empty");
    }
});

test("version mismatch: pc2 and E2 decode to reason 'version'", () => {
  const frag = postcard();
  const pc2body = frag.replace(/^pc1/, "pc2").slice(0, -5);
  assert.deepEqual(decodePostcard(`${pc2body}-${checksum(pc2body)}`), {
    ok: false,
    reason: "version",
  });
  assert.deepEqual(decodePostcard(frag.replace(/^pc1/, "pc2")), { ok: false, reason: "version" });
  assert.deepEqual(decodePostcard(frag.replace(/^pc1/, "PC9")), { ok: false, reason: "version" });
  const code = echo();
  const e2body = code.replace(/^E1/, "E2").slice(0, -5);
  assert.deepEqual(decodeEcho(`${e2body}-${checksum(e2body)}`), { ok: false, reason: "version" });
  assert.deepEqual(decodeEcho(code.replace(/^E1/, "E2")), { ok: false, reason: "version" });
});

test("garbage, huge, unicode and null inputs never throw", () => {
  const junk = [
    null,
    undefined,
    "",
    " ",
    "#",
    "##",
    "-",
    "------",
    0,
    123,
    Number.NaN,
    true,
    {},
    [],
    ["pc1"],
    { toString: () => postcard() },
    Symbol.for("x").description,
    "pc1",
    "pc1-",
    "E1",
    "E1-",
    "E1-------",
    "😀".repeat(40),
    "𐏿\uD800",
    "ｐｃ１-ＰＤ７０ＷＰ",
    "pc1-PD70WP-07Z-2-2650-S-ÄÖÜ!",
    "E1-PD70WP-2650-1S16-SQWT-\u0000\u0000\u0000\u0000",
    "x".repeat(1_000_000),
    "E1".padEnd(1_000_000, "0"),
    "pc1-".repeat(250_000),
    `#${"E1-".repeat(100_000)}`,
    "<script>alert(1)</script>",
    "../../etc/passwd",
    `${ORIGIN}${POSTCARD_PATH}`,
    `${ORIGIN}${ECHO_PANEL_PATH}#`,
  ];
  for (const decode of [decodePostcard, decodeEcho])
    for (const j of junk) {
      let r;
      assert.doesNotThrow(
        () => {
          r = decode(j);
        },
        `${decode.name}(${String(j).slice(0, 40)})`,
      );
      assert.equal(typeof r.ok, "boolean");
      if (!r.ok) assert.ok(REASONS.has(r.reason), `reason ${r.reason}`);
    }
  // Only strings are decoded: an object is never coerced, even one whose toString returns a valid code.
  assert.equal(decodePostcard({ toString: () => postcard() }).reason, "empty");
});

test("inputs String() cannot convert (null-prototype object, throwing toString) never throw", () => {
  assert.doesNotThrow(() => decodeEcho(Object.create(null)));
  assert.doesNotThrow(() => decodePostcard(Object.create(null)));
  const hostile = {
    toString() {
      throw new Error("no");
    },
  };
  assert.equal(decodeEcho(hostile).ok, false);
  assert.equal(decodePostcard(hostile).ok, false);
});

test("normalization: lower case, no dashes, O/0, I/L/1, spaces, URL with fragment all decode", () => {
  // A code with 0 and 1 in it, so the O/I/L substitutions are real.
  const nonce = "0110";
  const code = echo({ nonce });
  assert.match(code, /[01]/);
  const expected = decodeEcho(code);
  assert.equal(expected.ok, true);
  const variants = [
    code.toLowerCase(),
    code.replace(/-/g, ""),
    code.toLowerCase().replace(/-/g, ""),
    code.replace(/0/g, "O"),
    code.replace(/0/g, "o"),
    code.replace(/1/g, "I"),
    code.replace(/1/g, "L"),
    code.replace(/1/g, "l"),
    `  ${code}  `,
    code.replace(/-/g, " - "),
    code.replace(/-/g, "--"),
    echoUrl(ORIGIN, code),
    echoUrl(ORIGIN, code.toLowerCase().replace(/-/g, "")),
    `http://localhost:4810${ECHO_PANEL_PATH}?x=1#${code}`,
    `#${code}`,
  ];
  for (const v of variants) {
    const r = decodeEcho(v);
    assert.equal(r.ok, true, `${v} -> ${JSON.stringify(r)}`);
    assert.equal(r.code, expected.code, "the dedupe key is the canonical code");
    assert.deepEqual(r.echo, expected.echo);
  }
  const frag = postcard({ key: "PD70WP" });
  for (const v of [
    frag.toLowerCase(),
    `#${frag}`,
    `#${frag.toLowerCase()}`,
    ` ${frag} `,
    frag.replace(/0/g, "O"),
  ]) {
    const r = decodePostcard(v);
    assert.equal(r.ok, true, `${v} -> ${JSON.stringify(r)}`);
    assert.equal(r.postcard.key, "PD70WP");
  }
});

test("isoWeek: known dates, including both sides of the year boundary", () => {
  const cases = [
    [[2020, 11, 31], "2053"],
    [[2021, 0, 3], "2053"],
    [[2021, 0, 4], "2101"],
    [[2024, 11, 30], "2501"],
    [[2025, 11, 29], "2601"],
    [[2026, 0, 1], "2601"],
    [[2026, 11, 11], "2650"],
    [[2026, 11, 31], "2653"],
    [[2027, 0, 1], "2653"],
    [[2027, 0, 4], "2701"],
  ];
  for (const [ymd, week] of cases) assert.equal(isoWeek(new Date(...ymd)), week, ymd.join("-"));
  // Time of day never moves the week.
  assert.equal(
    isoWeek(new Date(2026, 11, 11, 0, 0, 1)),
    isoWeek(new Date(2026, 11, 11, 23, 59, 59)),
  );
  assert.match(isoWeek(), /^\d{4}$/);
});

test("decoded objects carry exactly POSTCARD_FIELDS / ECHO_FIELDS, with closed-set values", () => {
  const p = decodePostcard(postcard()).postcard;
  assert.deepEqual(Object.keys(p).sort(), [...POSTCARD_FIELDS].sort());
  const e = decodeEcho(echo()).echo;
  assert.deepEqual(Object.keys(e).sort(), [...ECHO_FIELDS].sort());
  assert.ok(Object.values(ECHO_LANGS).includes(e.lang));
  assert.ok(Object.values(REFLECTIONS).includes(e.reflection));
  assert.ok(Object.values(GRADE_BANDS).includes(e.grade));
  assert.equal(typeof e.completed, "boolean");
});

test("encoders reject bad input instead of producing a bad code", () => {
  const bad = [
    { key: "SHORT" },
    { key: "PD70WU" }, // U is not in the alphabet
    { words: [1, 2] },
    { words: [1, 1, 2] },
    { words: [0, 1, 32] },
    { words: [0, 1, 1.5] },
    { level: 4 },
    { week: "2654" },
    { week: "2600" },
    { lang: "fr" },
  ];
  for (const b of bad) assert.throws(() => postcard(b), JSON.stringify(b));
  for (const b of [
    { completed: "yes" },
    { lang: "fr" },
    { reflection: "other" },
    { grade: "9-12" },
    { nonce: "ABC" },
    { nonce: "ABCU" },
    { week: "26-50" },
  ])
    assert.throws(() => echo(b), JSON.stringify(b));
});

test("worst-case URLs fit the QR encoder (shared/qr/qr-code.mjs MAX_BYTES) and qrModules() succeeds", () => {
  const worstPostcard = postcardUrl(
    ORIGIN,
    encodePostcard({ key: "ZZZZZZ", words: [29, 30, 31], level: 3, week: "9953", lang: "both" }),
  );
  const worstEcho = echoUrl(
    ORIGIN,
    encodeEcho({
      key: "ZZZZZZ",
      week: "9953",
      completed: true,
      lang: "other",
      reflection: "more-help",
      grade: "6-8",
      nonce: "ZZZZ",
    }),
  );
  for (const url of [
    worstPostcard,
    worstEcho,
    `https://www.thelanguagepage.com${ECHO_PANEL_PATH}#${echo()}`,
  ]) {
    const bytes = new TextEncoder().encode(url).length;
    assert.ok(bytes <= MAX_BYTES, `${url}: ${bytes} bytes > ${MAX_BYTES}`);
    const m = qrModules(url);
    assert.ok(Array.isArray(m) && m.length >= 21 && m.every((row) => row.length === m.length));
  }
  // Every code is fixed-length, so the worst case is the only case.
  assert.equal(postcard().length, 28);
  assert.equal(echo().length, 29);
});
