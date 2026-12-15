// B5: bundled exports. The builders are the same module the account page loads; the Word file is made by the same
// makeDocx the shared export bundle is built from, and read back here.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { inflateRawSync } from "node:zlib";
import { mergeLetter } from "../../../lp/assets/strategies/engine.js";
import { makeDocx } from "../strategies/client-export.mjs";
import { conferenceSetData, OUTPUT, serialize } from "./build-bundle-data.mjs";
import {
  bundlesVisible,
  conferenceSet,
  docHtml,
  letterSet,
  weekPacket,
} from "./client/pages/acct-bundle-model.js";
import { STAFF_SECRET, world } from "./world.mjs";

const ROOT = new URL("../../../", import.meta.url).pathname;
const T = (key, params = {}) => `${key}${Object.keys(params).length ? JSON.stringify(params) : ""}`;
const KNOWN = new Set(["h", "p", "list", "checklist"]);
const blocks = (doc) => doc.sections.flatMap((s) => s.blocks || []);
const reference = JSON.parse(readFileSync(`${ROOT}lp/assets/strategies/reference.json`, "utf8"));
const conference = JSON.parse(readFileSync(OUTPUT, "utf8"));

/** The text of word/document.xml in a .docx, read with nothing but zlib. */
async function docxText(blob) {
  const zip = Buffer.from(await blob.arrayBuffer());
  for (let at = 0; at < zip.length - 30; at++) {
    if (zip.readUInt32LE(at) !== 0x04034b50) continue;
    const method = zip.readUInt16LE(at + 8);
    const size = zip.readUInt32LE(at + 18);
    const nameLen = zip.readUInt16LE(at + 26);
    const extra = zip.readUInt16LE(at + 28);
    const name = zip.toString("utf8", at + 30, at + 30 + nameLen);
    if (name !== "word/document.xml") continue;
    const data = zip.subarray(at + 30 + nameLen + extra, at + 30 + nameLen + extra + size);
    return (method === 8 ? inflateRawSync(data) : data).toString("utf8");
  }
  throw new Error("no word/document.xml");
}

const week = {
  name: "Week of December 14",
  weekOf: "2026-12-14",
  note: "Focus on <b>sequencing</b>",
  days: [
    {
      label: "Monday",
      items: [
        { title: "Story map", support: "With pictures", minutes: 15, href: "https://x.test/a" },
      ],
    },
    { label: "Tuesday", items: [] },
    { label: "Wednesday", items: [{ title: "Sort it", note: "Pairs" }] },
    { label: "Thursday", items: [] },
    { label: "Friday", items: [] },
  ],
};

test("visible only to a signed-in account that reports bundle_exports", () => {
  assert.equal(bundlesVisible(null), false);
  assert.equal(bundlesVisible({ ok: true, signedIn: false }), false);
  assert.equal(bundlesVisible({ ok: true, signedIn: true, capabilities: ["ai_drafting"] }), false);
  assert.equal(
    bundlesVisible({ ok: false, signedIn: true, capabilities: ["bundle_exports"] }),
    false,
  );
  assert.equal(
    bundlesVisible({ ok: true, signedIn: true, capabilities: ["bundle_exports"] }),
    true,
  );
});

test("the server reports bundle_exports only where a bundle may be shown", async () => {
  const w = await world();
  const teacher = await w.person("teacher");
  // Entitlements on, no grant: no bundles, and the page has nothing to show.
  assert.equal(bundlesVisible({ ok: true, ...(await w.access(teacher)) }), false);
  await w.call("staff/grant", {
    headers: { "X-Workspace-Staff": STAFF_SECRET },
    body: { teacherId: teacher.id, plan: "teacher", days: 30, reason: "pilot" },
  });
  assert.equal(bundlesVisible({ ok: true, ...(await w.access(teacher)) }), true);
  // Free beta (entitlements off): everything, with nothing about money.
  const beta = await world({ WORKSPACE_ENTITLEMENTS: undefined });
  const b = await beta.access(await beta.person("teacher"));
  assert.equal(bundlesVisible({ ok: true, ...b }), true);
  assert.equal(b.billing?.testMode, true); // billing is its own switch; bundles never read it
  // Production, or accounts off: no account part at all, so the card cannot exist.
  for (const env of [{ WORKSPACE_ENV: "production", WORKSPACE_ENABLED: undefined }, {}]) {
    const off = await world({ WORKSPACE_ENABLED: undefined, ...env });
    const config = await off.call("config");
    assert.equal(config.data.account, false);
    assert.equal((await off.call("me")).status, 404);
  }
});

test("week packet: an overview, then one page per school day with every item", () => {
  const doc = weekPacket(week, T);
  assert.equal(doc.filename, "week-packet-2026-12-14");
  assert.equal(doc.sections.length, 6);
  assert.equal(doc.sections[0].heading, week.name);
  assert.deepEqual(
    doc.sections.slice(1).map((s) => [s.heading, s.pageBreakBefore]),
    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].map((d) => [d, true]),
  );
  const monday = doc.sections[1].blocks.map((b) => b.text);
  assert.deepEqual(monday, [
    "Story map",
    'With pictures · ss.acct.bun.week.min{"n":15}',
    "https://x.test/a",
  ]);
  assert.deepEqual(doc.sections[2].blocks, [{ k: "p", text: "ss.acct.bun.week.free" }]);
  assert.equal(doc.sections[3].blocks.at(-1).text, "Pairs");
  assert.ok(blocks(doc).every((b) => KNOWN.has(b.k)));
});

test("letter set: every informational letter in one language, student names never filled", () => {
  const values = { teacherName: "Ms. Rivera", schoolName: "Lakeside", studentName: "Ana Lopez" };
  for (const lang of ["en", "es", "fr"]) {
    const doc = letterSet(
      { templates: reference.letters.templates, lang, values, merge: mergeLetter },
      T,
    );
    const informational = reference.letters.templates.filter((x) => x.kind === "informational");
    assert.equal(doc.sections.length, informational.length);
    assert.ok(doc.sections.length >= 6);
    assert.deepEqual(
      doc.sections.map((s) => s.heading),
      informational.map((x) => x.title[lang]),
    );
    assert.deepEqual(
      doc.sections.map((s) => Boolean(s.pageBreakBefore)),
      informational.map((_, n) => n > 0),
    );
    const words = blocks(doc).map((b) => b.text);
    assert.ok(words.every((p) => !p.includes("{{")));
    assert.ok(!words.join(" ").includes("Ana"));
    assert.ok(words.join(" ").includes("Ms. Rivera"));
    assert.ok(blocks(doc).every((b) => b.lang === lang && KNOWN.has(b.k)));
  }
  assert.throws(() => letterSet({ templates: [], lang: "de", merge: mergeLetter }, T));
});

test("conference-kit set: the chosen grade bands, English with Spanish, each on its own page", () => {
  const all = conferenceSet(conference, [], T);
  assert.equal(all.sections.length, 4);
  const two = conferenceSet(conference, ["2-3", "6-8"], T);
  assert.equal(two.filename, "conference-kit-2-3_6-8");
  assert.deepEqual(
    two.sections.map((s) => s.pageBreakBefore),
    [false, true],
  );
  const band = conference.bands.find((b) => b.id === "2-3");
  const text = blocks(two).map((b) => b.text);
  for (const q of band.subjects.flatMap((s) => s.questions))
    assert.ok(
      blocks(two).some((b) => b.k === "checklist" && b.items.includes(`${q.en} / ${q.es}`)),
    );
  assert.ok(text.includes(band.flow[0].text.es));
  assert.ok(blocks(two).filter((b) => b.lang === "es").length > 4);
  assert.throws(() => conferenceSet(conference, ["nope"], T));
});

test("conference-set.json is generated from the guides' own model and is fresh", () => {
  assert.equal(readFileSync(OUTPUT, "utf8"), serialize(conferenceSetData()));
});

test("the print sheet has the same words as the Word file, and escapes everything", async () => {
  const doc = weekPacket(week, T);
  const html = docHtml(doc);
  assert.ok(html.includes("Focus on &lt;b&gt;sequencing&lt;/b&gt;"));
  assert.ok(!html.includes("<b>"));
  assert.equal((html.match(/acct-sheet-break/g) || []).length, 5);
  const xml = await docxText(await makeDocx(doc));
  for (const s of doc.sections) assert.ok(xml.includes(s.heading), s.heading);
  assert.ok(xml.includes("Focus on &lt;b&gt;sequencing&lt;/b&gt;"));
  assert.equal((xml.match(/<w:pageBreakBefore\/>/g) || []).length, 5);
});

test("the letter and conference Word files open as documents with every section", async () => {
  for (const doc of [
    letterSet(
      { templates: reference.letters.templates, lang: "es", values: {}, merge: mergeLetter },
      T,
    ),
    conferenceSet(conference, [], T),
  ]) {
    const xml = await docxText(await makeDocx(doc));
    for (const s of doc.sections) assert.ok(xml.includes(s.heading.replace(/&/g, "&amp;")));
  }
});

test("single-item exports stay as they were: no production page loads a bundle", () => {
  // Bundles live only in tools/lp/workspace/client (served by the preview server); nothing under lp/ or functions/
  // may name them, so every existing download, print and Word button is untouched.
  const hits = execFileSync(
    "git",
    [
      "grep",
      "-l",
      "-E",
      "acct-bundle|conference-set\\.json|bundle_exports",
      "--",
      "lp",
      "functions",
    ],
    { cwd: ROOT, encoding: "utf8" },
  )
    .split("\n")
    .filter(Boolean);
  assert.deepEqual(hits, ["functions/_lib/workspace/benefits.js"]);
});
