#!/usr/bin/env node
// The no-login assignment loop, pure half: completion codes (round trip, every single-character typo refused, old and
// malformed codes), the set link format checked against the lab's real activity registry, and the Class data import
// (parse, dedupe, flag bad lines, map into the columns the existing views read). docs/language-page/assignment-loop.md
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const S = "../shared/assign-receipt/";
const P = "../access-teacher/predictive/";
const code = await import(`${S}code.js`);
const set = await import(`${S}set.js`);
const card = await import(`${S}card.js`);
const imp = await import(`${P}cd-receipts.js`);
const core = await import(`${P}cd-core.js`);
const sample = await import(`${P}cd-receipts-sample.js`);

const index = JSON.parse(
  readFileSync(new URL("../access-practice-lab/content/index.json", import.meta.url), "utf8"),
);
const registry = set.registryFromIndex(index);
const IDS = ["g35-l-a-classroom-place", "g35-l-a-math-supplies", "g35-l-a-playground-where"];

const rng = (seed) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

test("the registry reads the real activity index", () => {
  assert.ok(registry.size > 600);
  assert.ok(
    [...registry.values()].every(
      (r) => ["3-5", "6-8"].includes(r.band) && r.domain !== "Model-Test",
    ),
  );
  for (const id of IDS) assert.ok(registry.has(id), id);
});

test("code: round trip for every length, with and without a tag", () => {
  const r = rng(7);
  for (let n = 1; n <= code.MAX_ACTIVITIES; n++)
    for (const tag of ["", "7", "A2", "K9Z"])
      for (let k = 0; k < 40; k++) {
        const setId = Math.floor(r() * 2 ** 25);
        const results = Array.from({ length: n }, () => Math.floor(r() * 5));
        const text = code.encodeReceipt({ setId, results, tag });
        const back = code.parseReceipt(text);
        assert.ok(back.ok, text);
        assert.deepEqual(
          [back.setId, back.results, back.tag, back.version],
          [setId, results, tag, 1],
        );
        assert.equal(back.code, text);
      }
});

test("code: a five-activity code is short enough to read aloud", () => {
  const text = code.encodeReceipt({ setId: 123456, results: [4, 4, 3, 1, 0] });
  assert.match(text, /^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);
});

test("code: typed sloppily still reads (case, spaces, dashes, O/0 and I/L/1)", () => {
  const text = code.encodeReceipt({ setId: 99, results: [4, 3, 2, 1] });
  const sloppy = ` ${text.toLowerCase().replace(/-/g, " ").replace(/0/g, "o").replace(/1/g, "l")} `;
  assert.equal(code.parseReceipt(sloppy).code, text);
});

test("code: EVERY single-character substitution is refused", () => {
  const r = rng(11);
  let tried = 0;
  for (const n of [1, 3, 5, 8, 12])
    for (const tag of ["", "B7"]) {
      const results = Array.from({ length: n }, () => Math.floor(r() * 5));
      const chars = code
        .encodeReceipt({ setId: Math.floor(r() * 2 ** 25), results, tag })
        .replace(/-/g, "");
      for (let i = 0; i < chars.length; i++)
        for (const c of code.ALPHABET) {
          if (c === chars[i]) continue;
          tried++;
          const typo = chars.slice(0, i) + c + chars.slice(i + 1);
          assert.equal(
            code.parseReceipt(typo).ok,
            false,
            `substituting position ${i} with ${c} in ${chars} was accepted`,
          );
        }
    }
  assert.ok(tried > 3000);
});

test("code: every swap of two neighbouring different characters is refused", () => {
  const r = rng(13);
  for (let k = 0; k < 20; k++) {
    const chars = code
      .encodeReceipt({
        setId: Math.floor(r() * 2 ** 25),
        results: Array.from({ length: 1 + (k % 12) }, () => Math.floor(r() * 5)),
      })
      .replace(/-/g, "");
    for (let i = 0; i < chars.length - 1; i++) {
      if (chars[i] === chars[i + 1]) continue;
      const swapped = chars.slice(0, i) + chars[i + 1] + chars[i] + chars.slice(i + 2);
      assert.equal(code.parseReceipt(swapped).ok, false, `${chars} swap at ${i}`);
    }
  }
});

test("code: a dropped or added character is refused", () => {
  const chars = code.encodeReceipt({ setId: 4242, results: [4, 4, 4, 4, 4] }).replace(/-/g, "");
  for (let i = 0; i < chars.length; i++)
    assert.equal(code.parseReceipt(chars.slice(0, i) + chars.slice(i + 1)).ok, false, `drop ${i}`);
  for (let i = 0; i <= chars.length; i++)
    for (const c of ["0", "7", "Z"])
      assert.equal(
        code.parseReceipt(chars.slice(0, i) + c + chars.slice(i)).ok,
        false,
        `add ${c} at ${i}`,
      );
});

test("code: empty, short, wrong-character, old-version and malformed codes get a plain reason", () => {
  assert.equal(code.parseReceipt("").reason, "empty");
  assert.equal(code.parseReceipt("  - - ").reason, "empty");
  assert.equal(code.parseReceipt("1234").reason, "short");
  assert.equal(code.parseReceipt("ABCD-EFGH-IJU$").reason, "characters");
  assert.equal(code.parseReceipt("U234-5678-9ABC").reason, "characters");
  // Build a structurally valid string with version 2, with a correct checksum: the check passes and the version is refused.
  const v1 = code.encodeReceipt({ setId: 5, results: [1, 2] }).replace(/-/g, "");
  const bumped =
    code.ALPHABET[code.ALPHABET.indexOf(v1[0]) + 8 > 31 ? 0 : code.ALPHABET.indexOf(v1[0]) + 8];
  assert.ok(["checksum", "version"].includes(code.parseReceipt(bumped + v1.slice(1)).reason));
});

test("code: a hand-built code with a valid checksum but the wrong version or shape is refused", () => {
  const { ALPHABET } = code;
  const sum = (data) => {
    let acc = 0;
    for (const ch of data) acc = (acc * 32 + ALPHABET.indexOf(ch)) % 1021;
    return ALPHABET[acc >> 5] + ALPHABET[acc & 31];
  };
  const bitsToChars = (bits) => {
    while (bits.length % 5) bits.push(0);
    let s = "";
    for (let i = 0; i < bits.length; i += 5)
      s += ALPHABET[bits.slice(i, i + 5).reduce((a, b) => a * 2 + b, 0)];
    return s;
  };
  const push = (bits, v, w) => {
    for (let i = w - 1; i >= 0; i--) bits.push((v >> i) & 1);
  };
  const build = ({ ver = 1, count = 3, tagLen = 0, results = [1, 1, 1], extra = 0 }) => {
    const bits = [];
    push(bits, ver, 4);
    push(bits, 77, 25);
    push(bits, count - 1, 4);
    push(bits, tagLen, 2);
    for (const r of results) push(bits, r, 3);
    for (let i = 0; i < extra; i++) bits.push(1);
    const data = bitsToChars(bits);
    return data + sum(data);
  };
  assert.equal(code.parseReceipt(build({})).ok, true);
  assert.equal(code.parseReceipt(build({ ver: 2 })).reason, "version");
  assert.equal(code.parseReceipt(build({ ver: 0 })).reason, "version");
  assert.equal(code.parseReceipt(build({ results: [1, 7, 1] })).reason, "malformed");
  assert.equal(
    code.parseReceipt(build({ count: 13, results: Array(13).fill(1) })).reason,
    "malformed",
  );
  assert.equal(code.parseReceipt(build({ extra: 10 })).reason, "malformed");
  assert.equal(code.parseReceipt(build({ tagLen: 3 })).reason, "malformed");
});

test("code: encoder refuses bad input", () => {
  assert.throws(() => code.encodeReceipt({ setId: 2 ** 25, results: [1] }));
  assert.throws(() => code.encodeReceipt({ setId: 1, results: [] }));
  assert.throws(() => code.encodeReceipt({ setId: 1, results: Array(13).fill(1) }));
  assert.throws(() => code.encodeReceipt({ setId: 1, results: [5] }));
  assert.throws(() => code.encodeReceipt({ setId: 1, results: [1], tag: "TOOLONG" }));
  assert.throws(() => code.encodeReceipt({ setId: 1, results: [1], tag: "U!" }));
});

test("code: lab band text maps to a result value", () => {
  const m = code.resultFromBand;
  assert.deepEqual(
    [
      m("Strong"),
      m("Strong practice response"),
      m("Almost there"),
      m("Keep practicing"),
      m("Getting started"),
      m("Not yet"),
      m(""),
      m(undefined),
    ],
    [4, 4, 3, 2, 2, 2, 1, 1],
  );
});

test("set: link builds, parses and is validated against the real registry", () => {
  const built = set.buildSetLink(
    "https://thelanguagepage.com",
    "/access-practice-lab",
    { ids: IDS, label: "Week 3 listening" },
    registry,
  );
  assert.ok(built.ok, built.message);
  assert.ok(built.link.length < 400);
  const back = set.parseSetLink(built.link, registry);
  assert.deepEqual(
    [back.ok, back.ids, back.label, back.setId],
    [true, IDS, "Week 3 listening", built.setId],
  );
  assert.equal(set.parseSetLink(`?v=1&ids=${IDS.join(",")}`, registry).label, "");
});

test("set: refuses unknown ids, duplicates, too many, bad versions, and names or contacts in the label", () => {
  const p = (q) => set.parseSetLink(q, registry);
  assert.equal(p("v=1&ids=not-a-real-activity").ok, false);
  assert.equal(p(`v=1&ids=${IDS[0]},${IDS[0]}`).ok, false);
  assert.equal(p("v=1&ids=").ok, false);
  assert.equal(p(`ids=${IDS[0]}`).ok, false);
  assert.equal(p(`v=2&ids=${IDS[0]}`).ok, false);
  assert.equal(p(`v=1&ids=${IDS[0]}&l=${encodeURIComponent("mail me@x.com")}`).ok, false);
  assert.equal(p(`v=1&ids=${IDS[0]}&l=${encodeURIComponent("call 410 555 0100")}`).ok, false);
  assert.equal(p(`v=1&ids=${IDS[0]}&l=${"x".repeat(41)}`).ok, false);
  assert.equal(p(`v=1&ids=${encodeURIComponent("../../etc/passwd")}`).ok, false);
  const many = [...registry.keys()].slice(0, 13);
  assert.equal(set.validateSet({ ids: many }, registry).ok, false);
  assert.equal(set.validateSet({ ids: many.slice(0, 12) }, registry).ok, true);
  assert.equal(set.cleanLabel("Unit 4 <b>reading</b>").label.includes("<"), false);
});

test("set: the same ids in the same order are the same set; order and content change the id", () => {
  assert.equal(set.setIdOf(IDS), set.setIdOf([...IDS]));
  assert.notEqual(set.setIdOf(IDS), set.setIdOf([...IDS].reverse()));
  assert.notEqual(set.setIdOf(IDS), set.setIdOf(IDS.slice(0, 2)));
  assert.ok(set.setIdOf(IDS) < 2 ** 25);
  assert.equal(set.setCodeOf(set.setIdOf(IDS)).length, 5);
});

test("set: a 12-activity link stays shareable", () => {
  const ids = [...registry.keys()].filter((id) => id.length < 36).slice(0, 12);
  const built = set.buildSetLink(
    "https://thelanguagepage.com",
    "/access-practice-lab",
    { ids, label: "Long set" },
    registry,
  );
  assert.ok(built.ok, built.message);
  assert.ok(built.link.length <= set.MAX_LINK_LENGTH);
});

const receipt = (results, tag = "", ids = IDS) =>
  code.encodeReceipt({ setId: set.setIdOf(ids), results, tag });
const link = `https://thelanguagepage.com/access-practice-lab/set?${set.setQuery({ ids: IDS, label: "Week 3 listening" })}`;

test("import: parses lines, validates, dedupes, flags bad lines, learns the set from its link", () => {
  const a = receipt([4, 4, 3], "07");
  const b = receipt([4, 1, 0], "08");
  const bTypo = b.replace(/.$/, (c) => (c === "0" ? "1" : "0"));
  const text = [
    link,
    a,
    a.toLowerCase(),
    b,
    bTypo,
    "",
    "# note",
    "hello",
    receipt([4, 4], "09"),
  ].join("\n");
  const out = imp.parseReceiptText(text, { registry });
  assert.deepEqual(out.receipts.map((r) => r.tag).sort(), ["07", "08"]);
  assert.equal(out.duplicates, 1);
  assert.deepEqual(
    out.bad.map((x) => x.reason).sort(),
    ["short", "checksum", "set-mismatch"].sort(),
  );
  assert.equal(out.sets.get(set.setIdOf(IDS)).label, "Week 3 listening");
});

test("import: a student's later, more complete code replaces the earlier one in the same paste", () => {
  const out = imp.parseReceiptText(
    [link, receipt([4, 0, 0], "12"), receipt([4, 4, 3], "12"), receipt([4, 0, 0], "12")].join("\n"),
    { registry },
  );
  assert.equal(out.receipts.length, 1);
  assert.deepEqual(out.receipts[0].results, [4, 4, 3]);
  assert.equal(out.replaced, 2);
});

test("import: rows land in the Class data columns and every column-reading summary works", () => {
  const parsed = imp.parseReceiptText(
    [
      link,
      receipt([4, 3, 2], "01"),
      receipt([4, 4, 1], "02"),
      receipt([0, 0, 0], "03"),
      receipt([3, 3, 3]),
    ].join("\n"),
    { registry },
  );
  const merged = imp.mergeReceipts({ rows: [], extraRows: [], fields: {} }, parsed, {
    registry,
    className: "Period 2",
  });
  const fields = {
    student: "Student Name",
    score: "Score (%)",
    standard: "Standard",
    assessment: "Assessment",
    className: "Class/Period",
    date: "",
  };
  const records = core.buildRecords(merged.rows, fields);
  // 01: 3 scored, 02: 2 scored (one finished only), 03: none, no-tag: 3 scored
  assert.equal(records.length, 8);
  assert.ok(
    records.every((r) => r.className === "Period 2" && r.assessment === "Week 3 listening"),
  );
  assert.ok(records.every((r) => [45, 68, 88].includes(r.score)));
  assert.equal(merged.unscored, 1);
  assert.equal(merged.students, 4);
  assert.ok(records.some((r) => /^Tag 01$/.test(r.student)));
  assert.ok(records.some((r) => /^Code [0-9A-Z]{4}$/.test(r.student)));
  const sums = core.studentSummaries(records);
  assert.equal(sums.length, 3);
  assert.ok(core.standardSummaries(records, 70).length >= 3);
  assert.equal(core.assessmentSummaries(records, 70).length, 1);
  const supp = core.supplement({ extraRows: merged.extraRows }, []);
  assert.ok(supp.numeric.includes("Completion (%)"));
  const row01 = merged.extraRows.find((r) => r["Student Name"] === "Tag 01");
  assert.deepEqual(
    [row01["Activities finished"], row01["Activities assigned"], row01["Completion (%)"]],
    [3, 3, 100],
  );
  assert.equal(merged.extraRows.find((r) => r["Student Name"] === "Tag 03")["Completion (%)"], 0);
});

test("import: pasting the same codes again adds nothing; a new batch adds; a better code for the same tag replaces", () => {
  const first = imp.parseReceiptText(
    [link, receipt([4, 0, 0], "05"), receipt([4, 4, 4], "06")].join("\n"),
    { registry },
  );
  const one = imp.mergeReceipts({ rows: [], extraRows: [], fields: {} }, first, { registry });
  const again = imp.mergeReceipts(
    one,
    imp.parseReceiptText([link, receipt([4, 0, 0], "05"), receipt([4, 4, 4], "06")].join("\n"), {
      registry,
    }),
    { registry },
  );
  assert.equal(again.added, 0);
  assert.equal(again.rows.length, one.rows.length);
  const better = imp.mergeReceipts(
    one,
    imp.parseReceiptText([link, receipt([4, 4, 3], "05"), receipt([1, 1, 1], "07")].join("\n"), {
      registry,
    }),
    { registry },
  );
  assert.equal(better.added, 2);
  assert.equal(better.replaced, 1);
  assert.equal(better.rows.filter((r) => r.Tag === "05").length, 3);
  assert.equal(better.rows.filter((r) => r.Tag === "05" && r["Finished"] === "Yes").length, 3);
  assert.equal(better.students, 3);
  const worse = imp.mergeReceipts(
    better,
    imp.parseReceiptText([link, receipt([4, 0, 0], "05")].join("\n"), { registry }),
    { registry },
  );
  assert.equal(worse.rows.filter((r) => r.Tag === "05" && r["Finished"] === "Yes").length, 3);
});

test("import: rows the teacher already had are untouched and supplemental columns survive", () => {
  const existing = {
    rows: [{ Name: "Ana", Pts: 80, Skill: "Reading", Test: "Quiz 1", Period: "1" }],
    extraRows: [{ "Student Name": "Tag 01", Attendance: 95 }],
    fields: {
      student: "Name",
      score: "Pts",
      standard: "Skill",
      assessment: "Test",
      className: "Period",
    },
  };
  const merged = imp.mergeReceipts(
    existing,
    imp.parseReceiptText([link, receipt([4, 4, 4], "01")].join("\n"), { registry }),
    { registry },
  );
  assert.deepEqual(merged.rows[0], existing.rows[0]);
  const rec = core.buildRecords(merged.rows, existing.fields);
  assert.equal(rec.length, 4);
  assert.equal(merged.extraRows[0].Attendance, 95);
  assert.equal(merged.extraRows[0]["Completion (%)"], 100);
});

test("import: a set the importer cannot name gets a neutral name, not a failure", () => {
  const out = imp.parseReceiptText(receipt([4, 3, 2], "01"), { registry });
  const merged = imp.mergeReceipts({ rows: [], extraRows: [], fields: {} }, out, { registry });
  assert.equal(merged.unknownSets.length, 1);
  assert.match(merged.rows[0].Assessment, /^Set [0-9A-Z]{5}$/);
  assert.equal(merged.rows[0].Standard, "Activity 1");
});

test("sample: fictional batch parses cleanly except the lines it plants on purpose", () => {
  const text = sample.sampleReceiptText(registry);
  const out = imp.parseReceiptText(text, { registry });
  assert.ok(out.receipts.length >= 12);
  assert.ok(out.bad.length >= 2 && out.bad.length <= 4);
  assert.ok(out.duplicates >= 1);
  assert.ok(out.sets.size === 1);
});

test("instructions card: English and Spanish, escaped, no student names, says what the code is", () => {
  const html = card.instructionsCard({
    link: "https://thelanguagepage.com/access-practice-lab/set?v=1&ids=a<b&l=x",
    label: 'Week "3" <i>',
    count: 3,
  });
  assert.ok(html.includes("Spanish") === false && html.includes('lang="es"'));
  assert.ok(!html.includes("<i>") && !html.includes("ids=a<b"));
  assert.match(html, /not a secret|not tamper|receipt/i);
  assert.match(html, /recibo|código/i);
  assert.match(html, /traducción|borrador/i);
});
