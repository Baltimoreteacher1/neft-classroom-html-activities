// Every term in the shared BCPSS term bank needs a picture (emoji + alt text) in shared/bcpss/term-pictures.json,
// and the JSON must match what tools/build-bcpss-term-pictures.mjs builds from its authored source.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TERMS } from "../db/seeds/bcpss/v2/terms.mjs";
import { buildTermPictures, OUT_PATH, SRC_PATH } from "./build-bcpss-term-pictures.mjs";

const shipped = JSON.parse(readFileSync(OUT_PATH, "utf8"));

test("every term has a picture and no picture is orphaned", () => {
  const missing = TERMS.filter((t) => !shipped[t.id]).map((t) => t.id);
  assert.deepEqual(missing, [], `terms without a picture: ${missing.slice(0, 20).join(", ")}`);
  const ids = new Set(TERMS.map((t) => t.id));
  assert.deepEqual(
    Object.keys(shipped).filter((id) => !ids.has(id)),
    [],
  );
});

test("every picture has an emoji and short alt text", () => {
  for (const [id, p] of Object.entries(shipped)) {
    assert.ok(p.emoji && /\P{ASCII}/u.test(p.emoji), `${id}: emoji`);
    assert.ok(p.alt?.trim() && p.alt.length <= 80, `${id}: alt`);
  }
});

test("the shipped JSON is exactly what the build tool produces from its source", () => {
  const { pictures, problems } = buildTermPictures(JSON.parse(readFileSync(SRC_PATH, "utf8")));
  assert.deepEqual(problems, []);
  assert.deepEqual(shipped, pictures);
});

test("the validator rejects a missing, empty, or overlong picture", () => {
  const terms = [{ id: "a" }, { id: "b" }];
  assert.ok(
    buildTermPictures({ a: ["🍎", "An apple"] }, terms).problems.some((p) => p.startsWith("b:")),
  );
  assert.ok(
    buildTermPictures({ a: ["x", "An apple"], b: ["🍎", "ok"] }, terms).problems.some((p) =>
      p.startsWith("a:"),
    ),
  );
  assert.ok(
    buildTermPictures({ a: ["🍎", "x".repeat(81)], b: ["🍎", "ok"] }, terms).problems.length > 0,
  );
  assert.ok(
    buildTermPictures({ a: ["🍎", "ok"], b: ["🍎", "ok"], c: ["🍎", "ok"] }, terms).problems.some(
      (p) => p.startsWith("c:"),
    ),
  );
});
