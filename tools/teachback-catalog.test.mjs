// Teach-Back Postcard catalog (tools/lp/site/postcards.mjs): every entry is a usable postcard source.
//   node --test tools/teachback-catalog.test.mjs
import assert from "node:assert/strict";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { LP_ROUTES } from "../functions/_lib/lp-routes.js";
import {
  activityKey,
  decodePostcard,
  encodePostcard,
  LEVELS,
  postcardUrl,
} from "../lp/assets/teachback/codec.js";
import { MAX_BYTES } from "../shared/qr/qr-code.mjs";
import { loadData } from "./lp/site/data.mjs";
import { postcardCatalog, postcardPanel } from "./lp/site/postcards.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = loadData(ROOT);
const catalog = postcardCatalog(data);
const entries = Object.entries(catalog.entries);
const routes = new Set(LP_ROUTES);

test("covers every practice set and every Content + Language unit", () => {
  assert.equal(catalog.v, 1);
  assert.equal(entries.length, data.practice.length + data.units.length);
  for (const s of data.practice) assert.ok(catalog.entries[activityKey(`lp:${s.id}`)], s.id);
  for (const u of data.units) assert.ok(catalog.entries[activityKey(`lp:unit-${u.id}`)], u.id);
});

test("keys are the activity key of the id, with no collision", () => {
  const ids = new Set();
  for (const [key, e] of entries) {
    assert.equal(key, activityKey(e.id), e.id);
    assert.ok(!ids.has(e.id), `duplicate id ${e.id}`);
    ids.add(e.id);
  }
});

test("a collision throws at build time", () => {
  const set = data.practice[0];
  assert.throws(() => postcardCatalog({ ...data, practice: [set, set], units: [] }), /collides/);
});

test("each entry has 3-32 words with English and Spanish, and a known cognate flag or null", () => {
  for (const [, e] of entries) {
    assert.ok(e.words.length >= 3 && e.words.length <= 32, `${e.id}: ${e.words.length} words`);
    for (const w of e.words) {
      assert.ok(w.en?.trim() && w.es?.trim(), `${e.id}: word without en/es`);
      assert.ok([true, false, null].includes(w.cognate), `${e.id}: cognate ${w.cognate}`);
    }
    assert.equal(new Set(e.words.map((w) => w.en.toLowerCase())).size, e.words.length, e.id);
  }
});

test("unit cognate flags come from the unit's own vocabulary", () => {
  for (const u of data.units) {
    const e = catalog.entries[activityKey(`lp:unit-${u.id}`)];
    for (const w of e.words) {
      const v = u.vocabulary.find((x) => x.term === w.en);
      assert.equal(w.cognate, typeof v.cognate === "boolean" ? v.cognate : null, `${u.id} ${w.en}`);
    }
  }
});

test("frames for all three levels, a topic and a parent question in English and Spanish", () => {
  for (const [, e] of entries) {
    for (const level of Object.values(LEVELS))
      assert.ok(typeof e.frames[level] === "string" && e.frames[level].trim(), `${e.id} ${level}`);
    assert.ok(e.question.en && e.question.es, `${e.id}: question`);
    assert.ok(e.topic.en && e.topic.es, `${e.id}: topic`);
    assert.ok(["practice", "unit"].includes(e.kind), e.id);
    assert.ok(["K-1", "2-3", "4-5", "6-8"].includes(e.band), `${e.id}: band ${e.band}`);
    assert.ok(e.title.en, e.id);
  }
});

test("every href is a real front-layer route", () => {
  for (const [, e] of entries) assert.ok(routes.has(e.href), `${e.id}: ${e.href}`);
});

test("a postcard for every entry round-trips through the codec and fits the QR encoder", () => {
  for (const [key, e] of entries) {
    const last = e.words.length - 1;
    const fragment = encodePostcard({
      key,
      words: [0, 1, last],
      level: 3,
      week: "2650",
      lang: "both",
    });
    const decoded = decodePostcard(fragment);
    assert.ok(decoded.ok, `${e.id}: ${decoded.reason}`);
    assert.equal(catalog.entries[decoded.postcard.key], e);
    const url = postcardUrl("https://thelanguagepage.com", fragment);
    assert.ok(new TextEncoder().encode(url).length <= MAX_BYTES, `${e.id}: ${url.length} bytes`);
  }
});

test("the builder panel embeds its own entry and loads only same-origin files", () => {
  const [key, e] = entries[0];
  const out = String(postcardPanel(e));
  const block = out.match(/<script type="application\/json" id="tb-source">([^<]*)<\/script>/);
  assert.ok(block, "tb-source block");
  const source = JSON.parse(block[1]);
  assert.equal(source.key, key);
  assert.deepEqual(source.entry, e);
  assert.equal(source.defaultLevel, 2);
  assert.match(out, /<script type="module" src="\/lp\/assets\/teachback\/builder\.js\?v=/);
  assert.match(out, /<link rel="stylesheet" href="\/lp\/assets\/teachback\/builder\.css\?v=/);
  assert.equal((out.match(/name="tb-word"[^>]*checked/g) || []).length, 3);
  assert.doesNotMatch(out, /\son[a-z]+=|style=/i);
});

test("the text message stays short: about 300 characters (bilingual line: 340 with the longest words)", () => {
  const { sms } = data.teachback;
  const url = postcardUrl("https://thelanguagepage.com", "pc1-XXXXXX-012-2-2650-B-XXXX");
  for (const [, e] of entries) {
    // Mirrors smsText() in lp/assets/teachback/builder.js, with the 3 longest words of the entry.
    const longest = [...e.words]
      .sort((a, b) => b.en.length + b.es.length - a.en.length - a.es.length)
      .slice(0, 3);
    for (const [picked, max] of [
      [e.words.slice(0, 3), 300],
      [longest, 300],
    ])
      for (const lang of ["en", "es", "both"]) {
        const words =
          lang === "both"
            ? picked.map((w) => `${w.en}/${w.es}`).join(", ")
            : picked.map((w) => w[lang]).join(", ");
        const text = `${sms[lang].replace("{words}", words)}\n${url}`;
        assert.ok(
          text.length <= (lang === "both" ? 340 : max),
          `${e.id} ${lang}: ${text.length} chars`,
        );
      }
  }
});
