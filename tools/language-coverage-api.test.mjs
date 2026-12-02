// GET /api/language-coverage: teacher-key gated, counts only, review states read from review_state and never assumed.
//   node --test tools/language-coverage-api.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { onRequest } from "../functions/api/language-coverage.js";
import { call, newEnv } from "./review-test-kit.mjs";

const insert = (sqlite, blockId, lang, state, dimension = "translation") =>
  sqlite
    .prepare(
      "INSERT INTO review_state (block_id, dimension, lang, state, reviewed_hash, reviewer_name, reviewer_role, reviewer_date, event_seq, updated_at) VALUES (?, ?, ?, ?, NULL, 'T', 'language', '2026-12-02', 1, 1)",
    )
    .run(blockId, dimension, lang, state);

test("needs the teacher key and a database", async () => {
  const { env } = newEnv();
  const path = "/api/language-coverage";
  assert.equal((await call(onRequest, env, { path, key: "" })).status, 401);
  assert.equal((await call(onRequest, env, { path, key: "wrong" })).status, 401);
  assert.equal((await call(onRequest, { TEACHER_KEY: "k" }, { path, key: "k" })).status, 503);
});

test("with no review records every language shows zero reviewed", async () => {
  const { env } = newEnv();
  const { status, json } = await call(onRequest, env, { path: "/api/language-coverage" });
  assert.equal(status, 200);
  assert.equal(json.reviewAvailable, true);
  const es = json.languages.find((l) => l.code === "es");
  assert.equal(es.status, "live");
  assert.equal(es.corpora.ui.translated, es.corpora.ui.total);
  assert.deepEqual(es.review, {
    draft: 0,
    in_review: 0,
    reviewed: 0,
    needs_changes: 0,
    retired: 0,
  });
  assert.equal(es.corpora.directions.states["draft-unreviewed"], es.corpora.directions.total);
});

test("translation review states are counted per language; other dimensions are not", async () => {
  const { env, sqlite } = newEnv();
  insert(sqlite, "g6-math-u1-l01", "es", "reviewed");
  insert(sqlite, "g6-math-u1-l02", "es", "in_review");
  insert(sqlite, "g6-math-u1-l03", "es", "in_review");
  insert(sqlite, "g6-math-u1-l01", "", "reviewed", "pedagogy");
  const { json } = await call(onRequest, env, { path: "/api/language-coverage" });
  const es = json.languages.find((l) => l.code === "es");
  assert.equal(es.review.reviewed, 1);
  assert.equal(es.review.in_review, 2);
});

test("a database without the review tables answers with review unavailable, not an error", async () => {
  const { env, sqlite } = newEnv();
  sqlite.exec("DROP TABLE review_state");
  const { status, json } = await call(onRequest, env, { path: "/api/language-coverage" });
  assert.equal(status, 200);
  assert.equal(json.reviewAvailable, false);
});
