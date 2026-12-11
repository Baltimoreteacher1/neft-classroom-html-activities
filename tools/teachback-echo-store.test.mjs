/* Home Echo teacher panel: the pure intake, dedupe, storage-shape and aggregation module
 * (bcpss-teachers/home-echo/aggregate.js), plus the static facts the panel and the Beta Usage note depend on. */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  emptyStore,
  ingest,
  markReported,
  nextSteps,
  OPT_IN_ID,
  PATTERN_MIN,
  parseStore,
  REASON_TEXT,
  STORE_KEY,
  serializeStore,
  splitInput,
  summarize,
  titleOf,
  unreportedThisWeek,
  WARM_UPS_HREF,
} from "../bcpss-teachers/home-echo/aggregate.js";
import {
  activityKey,
  ECHO_FIELDS,
  ECHO_PANEL_PATH,
  echoUrl,
  encodeEcho,
} from "../lp/assets/teachback/codec.js";
import { K_THRESHOLD, OPT_IN_IDS } from "../shared/signals/vocab.js";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const WEEK = "2650";
const KEY_A = activityKey("lp:grades-6-8-reading-1");
const KEY_B = activityKey("lp:grades-2-3-reading-1");
const KEY_UNKNOWN = activityKey("lp:not-in-the-catalog");

/** Catalog fixture in the contract shape (docs/teach-back-echo-contracts.md §2); the real one may still be empty. */
const CATALOG = {
  v: 1,
  entries: {
    [KEY_A]: {
      id: "lp:grades-6-8-reading-1",
      title: { en: "Which fundraiser makes more sense?" },
      words: [
        { en: "profit", es: "ganancia", cognate: false },
        { en: "cost", es: "costo", cognate: true },
        { en: "price", es: "precio", cognate: false },
        { en: "budget", es: "presupuesto", cognate: false },
        { en: "sale", es: "venta", cognate: false },
      ],
    },
    [KEY_B]: { id: "lp:grades-2-3-reading-1", title: { en: "How seeds travel" }, words: [] },
  },
};

let n = 0;
const nonce = () => {
  const A = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const i = n++;
  return `${A[(i >> 15) & 31]}${A[(i >> 10) & 31]}${A[(i >> 5) & 31]}${A[i & 31]}`;
};
const code = (over = {}) =>
  encodeEcho({
    key: KEY_A,
    week: WEEK,
    completed: true,
    lang: "both",
    reflection: "taught",
    grade: "6-8",
    nonce: nonce(),
    ...over,
  });
const corrupt = (c) => `${c.slice(0, -1)}${c.endsWith("0") ? "1" : "0"}`;

test("intake: many codes in one paste, any separator, case-insensitive, dashes optional, full URLs", () => {
  const [a, b, c, d] = [code(), code(), code(), code()];
  const text = `${a.toLowerCase()}\n${b.replaceAll("-", "")}, ${echoUrl("https://thelanguagepage.com", c)} ; ${d}`;
  const { store, results } = ingest(emptyStore(), text, { week: WEEK });
  assert.deepEqual(
    results.map((r) => r.status),
    ["added", "added", "added", "added"],
  );
  assert.deepEqual(Object.keys(store.echoes).sort(), [a, b, c, d].sort());
  // Several codes on one line separated only by spaces, and one code copied with spaces between its parts.
  const e = code();
  const f = code();
  assert.deepEqual(splitInput(`${e} ${f}`), [e, f]);
  assert.deepEqual(splitInput(e.replaceAll("-", " ")), [e.replaceAll("-", " ")]);
  assert.equal(ingest(emptyStore(), e.replaceAll("-", " ")).results[0].status, "added");
});

test("dedupe: the canonical code counts once, within one paste and across pastes", () => {
  const a = code();
  const first = ingest(emptyStore(), `${a}\n${a.toLowerCase()}`, { week: WEEK });
  assert.deepEqual(
    first.results.map((r) => r.status),
    ["added", "duplicate"],
  );
  assert.equal(first.results[1].message, "Already counted.");
  const again = ingest(first.store, a.replaceAll("-", ""), { week: WEEK });
  assert.equal(again.results[0].status, "duplicate");
  assert.equal(Object.keys(again.store.echoes).length, 1);
  // Same answers, different nonce: two families, two Echoes.
  const twin = code();
  assert.equal(ingest(again.store, twin).results[0].status, "added");
});

test("invalid codes get a friendly reason each and never change the store", () => {
  const good = code();
  const { store, results } = ingest(emptyStore(), `${corrupt(good)}\nhello\nE2-${good.slice(3)}`, {
    week: WEEK,
  });
  assert.deepEqual(
    results.map((r) => [r.status, r.reason]),
    [
      ["invalid", "checksum"],
      ["invalid", "format"],
      ["invalid", "version"],
    ],
  );
  for (const r of results) assert.equal(r.message, REASON_TEXT[r.reason]);
  assert.deepEqual(store.echoes, {});
  assert.deepEqual(ingest(emptyStore(), "  \n , ").results, [], "blank input does nothing");
});

test("storage shape: lp.homeEcho.v1 = { v:1, echoes: { code: Echo fields + addedWeek + reported } }", () => {
  assert.equal(STORE_KEY, "lp.homeEcho.v1");
  const a = code();
  const { store } = ingest(emptyStore(), a, { week: "2651" });
  const saved = JSON.parse(serializeStore(store));
  assert.deepEqual(Object.keys(saved), ["v", "echoes"]);
  assert.equal(saved.v, 1);
  assert.deepEqual(Object.keys(saved.echoes[a]), [...ECHO_FIELDS, "addedWeek", "reported"]);
  assert.equal(saved.echoes[a].addedWeek, "2651");
  assert.equal(saved.echoes[a].reported, false);
  assert.deepEqual(parseStore(serializeStore(store)), store, "round trip");
});

test("storage: corrupt, foreign or tampered records are dropped, never thrown on", () => {
  const a = code();
  for (const raw of ["", "not json", "null", "[]", '{"v":2,"echoes":{}}', '{"v":1}'])
    assert.deepEqual(parseStore(raw), emptyStore(), raw);
  const tampered = {
    v: 1,
    echoes: {
      [a]: { key: "XXXXXX", reflection: "taught", addedWeek: "2650", reported: "yes", name: "Ana" },
      [corrupt(a)]: { week: "2650" },
      [a.toLowerCase()]: { week: "2650" },
    },
  };
  const parsed = parseStore(JSON.stringify(tampered));
  assert.deepEqual(
    Object.keys(parsed.echoes),
    [a],
    "only the code that still decodes to itself survives",
  );
  assert.equal(parsed.echoes[a].key, KEY_A, "fields come from the code, not from the stored copy");
  assert.equal(parsed.echoes[a].reported, false, "reported must be exactly true");
  assert.equal("name" in parsed.echoes[a], false);
});

test("aggregate: this week vs all time, languages, reflections, completed share, top activities", () => {
  const codes = [
    code({ lang: "es", reflection: "more-help" }),
    code({ lang: "es", reflection: "home-language" }),
    code({ lang: "other", reflection: "cognate", completed: false, grade: null }),
    code({ key: KEY_B, week: "2649", lang: "en" }),
    code({ key: KEY_UNKNOWN, week: "2650", lang: "both", reflection: "more-help" }),
  ];
  const { store } = ingest(emptyStore(), codes.join("\n"), { week: WEEK });
  const s = summarize(store, { week: WEEK, catalog: CATALOG });
  assert.equal(s.total, 5);
  assert.equal(s.thisWeek, 5, "an Echo counts in the week the teacher entered it");
  assert.equal(s.completed, 4);
  assert.deepEqual(s.langs, { en: 1, es: 2, both: 1, other: 1 });
  assert.deepEqual(s.reflections, { taught: 1, cognate: 1, "home-language": 1, "more-help": 2 });
  assert.equal(s.grades["not given"], 1);
  assert.equal(s.grades["6-8"], 4);
  assert.deepEqual(
    s.activities.map((a) => [a.title, a.count, a.moreHelp]),
    [
      ["Which fundraiser makes more sense?", 3, 1],
      ["How seeds travel", 1, 0],
      [KEY_UNKNOWN, 1, 1],
    ],
  );
  assert.equal(titleOf({ v: 1, entries: {} }, KEY_A), KEY_A, "an empty catalog shows the key");
  assert.equal(titleOf(null, KEY_A), KEY_A);
});

test("next steps: deterministic rules from the counts", () => {
  const few = summarize(ingest(emptyStore(), code({ reflection: "more-help" })).store, {
    week: WEEK,
    catalog: CATALOG,
  });
  const fewSteps = nextSteps(few, CATALOG);
  assert.deepEqual(
    fewSteps.map((s) => s.id),
    ["more-help", "few"],
  );
  assert.match(fewSteps[0].text, /^1 family asked for more help\. Try a warm-up/);
  assert.match(fewSteps[0].text, /Which fundraiser makes more sense\?/);
  assert.equal(fewSteps[0].href, WARM_UPS_HREF);
  assert.deepEqual(fewSteps[0].words, ["profit", "cost", "price", "budget"]);
  assert.match(fewSteps[1].text, /^Not enough Echoes yet to see a pattern/);

  const many = [
    ...Array.from({ length: 3 }, () => code({ reflection: "home-language" })),
    ...Array.from({ length: 3 }, () => code({ key: KEY_B, reflection: "more-help" })),
  ];
  const s = summarize(ingest(emptyStore(), many.join("\n")).store, {
    week: WEEK,
    catalog: CATALOG,
  });
  assert.ok(s.total >= PATTERN_MIN);
  const steps = nextSteps(s, CATALOG);
  assert.deepEqual(
    steps.map((x) => x.id),
    ["more-help", "home-language"],
  );
  assert.match(
    steps[0].text,
    /^3 families asked for more help\. Try a warm-up on “How seeds travel”/,
  );
  assert.match(steps[1].text, /^3 of 6 families talked about the idea in their home language/);

  const quiet = summarize(
    ingest(emptyStore(), Array.from({ length: 5 }, () => code()).join("\n")).store,
    { week: WEEK },
  );
  assert.deepEqual(
    nextSteps(quiet),
    [],
    "five Echoes, no help asked, little home-language talk: no suggestion",
  );
  assert.deepEqual(
    nextSteps(summarize(emptyStore(), { week: WEEK })).map((x) => x.id),
    ["few"],
  );
});

test("opt-in bookkeeping: only this week's unreported codes, capped, and each one once", () => {
  const thisWeek = Array.from({ length: 25 }, () => code());
  const lastWeek = code({ week: "2649" });
  // Entered last week (whatever its postcard week): not offered this week.
  let { store } = ingest(emptyStore(), lastWeek, { week: "2649" });
  ({ store } = ingest(store, thisWeek.join("\n"), { week: WEEK }));
  const batch = unreportedThisWeek(store, { week: WEEK, cap: 20 });
  assert.equal(batch.length, 20);
  assert.ok(!batch.includes(lastWeek));
  store = markReported(store, batch);
  assert.equal(unreportedThisWeek(store, { week: WEEK }).length, 5);
  store = markReported(store, unreportedThisWeek(store, { week: WEEK }));
  assert.deepEqual(unreportedThisWeek(store, { week: WEEK }), []);
  assert.equal(JSON.parse(serializeStore(store)).echoes[batch[0]].reported, true);
  assert.equal(store.echoes[lastWeek].reported, false);
});

test("a Friday postcard whose Echo is entered on Monday counts this week and can join the opt-in total", () => {
  const friday = code({ week: "2650" });
  const { store } = ingest(emptyStore(), friday, { week: "2651" });
  assert.equal(summarize(store, { week: "2651" }).thisWeek, 1);
  assert.deepEqual(unreportedThisWeek(store, { week: "2651" }), [friday]);
  assert.equal(summarize(store, { week: "2650" }).thisWeek, 0);
});

test("wiring: panel path, opt-in id, and the Beta Usage note match the shared constants", () => {
  assert.equal(OPT_IN_ID, "lp:home-echo");
  assert.equal(OPT_IN_IDS[OPT_IN_ID], ECHO_PANEL_PATH);
  const note = read("bcpss-teachers/insights/index.html");
  assert.match(note, /Home Echo \(opt-in\)/);
  assert.match(note, /lp:home-echo/);
  assert.match(
    note,
    new RegExp(`fewer than ${K_THRESHOLD} events`),
    "the note states the real k-threshold",
  );
  const panel = read("bcpss-teachers/home-echo/index.html");
  assert.doesNotMatch(panel, /<script(?![^>]*\bsrc=)[^>]*>/, "no inline scripts on the panel");
  assert.doesNotMatch(panel, /\son[a-z]+=|\sstyle=/i, "no inline handlers or styles on the panel");
  assert.match(
    panel,
    /<main[^>]*\bdata-nsr-ignore\b/,
    "Save/Resume must not autosave pasted codes: the aggregate lives in lp.homeEcho.v1 only",
  );
  const brief = read("bcpss-teachers/home-echo/home-echo.js");
  for (const phrase of [
    "pilot, not district-wide evidence",
    "self-report",
    "no names",
    "did not return a code are invisible",
    "not learning outcomes",
  ])
    assert.ok(brief.toLowerCase().includes(phrase.toLowerCase()), `Impact Brief says: ${phrase}`);
  assert.doesNotMatch(brief, /window\.confirm|\bconfirm\(/, "reset uses an inline two-step button");
  assert.match(read("bcpss-teachers/index.html"), /href="\/bcpss-teachers\/home-echo\/"/);
});
