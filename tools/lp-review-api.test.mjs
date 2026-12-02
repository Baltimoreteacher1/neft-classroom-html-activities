// LP review on the real review API: blocks come from the generated registry, decisions land in the hash-chained log,
// the public status never overstates, and a content edit (a new hash) turns a review back into "pending".
import assert from "node:assert/strict";
import { test } from "node:test";
import { applyOverlay } from "../functions/_lib/review/decide.js";
import {
  descriptorOf,
  loadLpBlock,
  lpEntries,
  lpEntry,
} from "../functions/_lib/review/lp-blocks.js";
import { lpApply, lpStatus, targetState } from "../functions/_lib/review/lp-service.js";
import { onRequest as decideOne } from "../functions/api/review/lp/decide.js";
import { onRequest as importFn } from "../functions/api/review/lp/import.js";
import { onRequest as queueFn } from "../functions/api/review/lp/queue.js";
import { onRequest as statusFn } from "../functions/api/review/lp/status.js";
import { onRequest as verifyFn } from "../functions/api/review/verify.js";
import { contentHash } from "../shared/content-schema/v2.mjs";
import { call, count, human, newEnv } from "./review-test-kit.mjs";

const CYCLE = lpEntries().find((e) => e.group === "cycle" && e.targets.length > 1);
const SET = lpEntries().find((e) => e.group === "es-strings");
const body = (e, over = {}) => ({
  blockId: e.id,
  dimension: "translation",
  lang: "es",
  state: "reviewed",
  contentHash: e.hash,
  reviewer: human("Ana Lopez", "language"),
  ...over,
});
const decide = (env, e, over) =>
  call(decideOne, env, { method: "POST", path: "/api/review/lp/decide", body: body(e, over) });
const status = (env) => call(statusFn, env, { path: "/api/review/lp/status", key: "" });
const spanishOf = (st, e) =>
  st.json.blocks[e.id].targets.find((t) => t.dimension === "translation");

test("registry: every block's hash is the hash of its descriptor, ids are unique, targets are known", async () => {
  assert.ok(lpEntries().length >= 40);
  assert.equal(new Set(lpEntries().map((e) => e.id)).size, lpEntries().length);
  for (const e of lpEntries()) {
    assert.equal(await contentHash(descriptorOf(e)), e.hash, e.id);
    assert.ok(
      e.targets.some((t) => t.dimension === "translation" && t.lang === "es"),
      e.id,
    );
    assert.ok(loadLpBlock(e.id).block.provenance.contentHash === e.hash);
  }
  assert.equal(loadLpBlock("lp:cycle:nope"), null);
});

test("status is public and starts pending; no key is needed and no names are exposed", async () => {
  const { env } = newEnv();
  const st = await status(env);
  assert.equal(st.status, 200);
  assert.equal(st.json.counts.reviewed, 0);
  assert.equal(st.json.counts.pending, st.json.counts.targets);
  assert.match(st.headers.get("Cache-Control"), /max-age=300/);
  assert.equal(JSON.stringify(st.json).includes("reviewer_name"), false);
});

test("decide: teacher key and a human actor are required; a model reviewer is refused", async () => {
  const { env, sqlite } = newEnv();
  assert.equal(
    (
      await call(decideOne, env, {
        method: "POST",
        path: "/api/review/lp/decide",
        key: "",
        body: body(SET),
      })
    ).status,
    401,
  );
  for (const reviewer of [
    { name: "Claude", role: "language", actor: "human" },
    { name: "Ana", role: "language", actor: "model" },
    { name: "Ana", role: "language" },
  ]) {
    const r = await decide(env, SET, { reviewer });
    assert.ok([400, 403].includes(r.status), JSON.stringify(r.json));
  }
  assert.equal(count(sqlite, "review_event"), 0);
});

test("a human approval is logged, the status turns reviewed with role and date, and the chain verifies", async () => {
  const { env, sqlite } = newEnv();
  const r = await decide(env, SET);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.count, 2, "draft -> in_review -> reviewed");
  const st = await status(env);
  const t = spanishOf(st, SET);
  assert.equal(t.state, "reviewed");
  assert.equal(t.role, "language");
  assert.match(t.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(t.reviewedHash, SET.hash);
  assert.equal(JSON.stringify(st.json).includes("Ana Lopez"), false);
  const row = sqlite
    .prepare("SELECT actor, content_hash FROM review_event ORDER BY seq DESC LIMIT 1")
    .get();
  assert.deepEqual({ ...row }, { actor: "human", content_hash: SET.hash });
  assert.equal((await call(verifyFn, env, { path: "/api/review/verify" })).json.ok, true);
  assert.equal(count(sqlite, "review_event"), 2);
  // Approving again at the same hash is a no-op, not a second event.
  const again = await decide(env, SET);
  assert.equal(again.json.count, 0);
  assert.equal(count(sqlite, "review_event"), 2);
});

test("hash invalidation: the same record against changed content reads as pending, never reviewed", async () => {
  const { env } = newEnv();
  await decide(env, SET);
  const row = { state: "reviewed", reviewed_hash: SET.hash };
  assert.equal(targetState(SET, SET.targets[0], row).state, "reviewed");
  const edited = { ...SET, hash: "f".repeat(64) };
  const after = targetState(edited, SET.targets[0], row);
  assert.deepEqual({ state: after.state, stale: after.stale }, { state: "in_review", stale: true });
  // And through the overlay the schema uses elsewhere.
  const block = loadLpBlock(SET.id).block;
  const stored = [
    {
      dimension: "translation",
      lang: "es",
      state: "reviewed",
      reviewed_hash: "a".repeat(64),
      reviewer_name: "A",
      reviewer_role: "language",
      reviewer_date: "2026-12-01",
    },
  ];
  const { effectiveState } = await import("../shared/content-schema/v2.mjs");
  assert.equal(effectiveState(applyOverlay(block, stored), null, "es"), "in_review");
});

test("a reviewer who read older text is refused with 409 and nothing is written", async () => {
  const { env, sqlite } = newEnv();
  const r = await decide(env, SET, { contentHash: "0".repeat(64) });
  assert.equal(r.status, 409);
  assert.equal(r.json.error, "stale-content");
  assert.equal(count(sqlite, "review_event"), 0);
});

test("needs_changes needs a comment; an unrequested dimension is refused; unknown blocks 404", async () => {
  const { env } = newEnv();
  assert.equal((await decide(env, SET, { state: "needs_changes" })).status, 400);
  assert.equal(
    (await decide(env, SET, { state: "needs_changes", comment: "Line 4 uses usted." })).status,
    200,
  );
  assert.equal(
    (await decide(env, SET, { dimension: "pedagogy", lang: undefined })).json.error,
    "not-applicable",
  );
  assert.equal(
    (
      await call(decideOne, env, {
        method: "POST",
        path: "/x",
        body: body({ id: "lp:es-strings:zz", hash: "0".repeat(64) }),
      })
    ).status,
    404,
  );
});

test("lesson targets: language, pedagogy and accuracy decisions are separate records on the same block", async () => {
  const { env } = newEnv();
  for (const dimension of ["language_qa", "pedagogy"]) {
    const r = await decide(env, CYCLE, {
      dimension,
      lang: undefined,
      reviewer: human("Sam Park", "pedagogy"),
    });
    assert.equal(r.status, 200, JSON.stringify(r.json));
  }
  const st = await status(env);
  const states = Object.fromEntries(
    st.json.blocks[CYCLE.id].targets.map((t) => [t.dimension, t.state]),
  );
  assert.equal(states.language_qa, "reviewed");
  assert.equal(states.pedagogy, "reviewed");
  assert.equal(states.translation, "draft", "Spanish is its own review");
});

test("queue: teacher gate, pending first, filters, and a reviewed set leaves the pending list", async () => {
  const { env } = newEnv();
  assert.equal((await call(queueFn, env, { path: "/api/review/lp/queue", key: "" })).status, 401);
  const q = await call(queueFn, env, { path: "/api/review/lp/queue?group=es-strings&limit=200" });
  assert.equal(q.json.total, lpEntries().filter((e) => e.group === "es-strings").length);
  await decide(env, SET);
  const q2 = await call(queueFn, env, { path: "/api/review/lp/queue?group=es-strings&limit=200" });
  assert.equal(q2.json.total, q.json.total - 1);
  const done = await call(queueFn, env, { path: "/api/review/lp/queue?state=reviewed" });
  assert.deepEqual(
    done.json.items.map((i) => i.id),
    [SET.id],
  );
  assert.equal(
    (await call(queueFn, env, { path: "/api/review/lp/queue?state=bogus" })).status,
    400,
  );
});

test("import: a batch is all or none, checked against the current hash, and logged as one bulk", async () => {
  const { env, sqlite } = newEnv();
  const [a, b] = lpEntries().filter((e) => e.group === "es-guide");
  const ok = await call(importFn, env, {
    method: "POST",
    path: "/api/review/lp/import",
    body: { decisions: [body(a), body(b, { state: "needs_changes", comment: "2 lines to fix." })] },
  });
  assert.equal(ok.status, 200, JSON.stringify(ok.json));
  assert.ok(ok.json.bulkId);
  assert.equal(sqlite.prepare("SELECT COUNT(DISTINCT bulk_id) AS n FROM review_event").get().n, 1);
  const before = count(sqlite, "review_event");
  const c = lpEntries().filter((e) => e.group === "es-guide")[2];
  const refused = await call(importFn, env, {
    method: "POST",
    path: "/x",
    body: { decisions: [body(c), body(c, { dimension: "pedagogy", lang: undefined })] },
  });
  assert.equal(refused.status, 422);
  const stale = await call(importFn, env, {
    method: "POST",
    path: "/x",
    body: { decisions: [body(c), body(a, { contentHash: "1".repeat(64) })] },
  });
  assert.equal(stale.status, 409);
  assert.equal(count(sqlite, "review_event"), before, "nothing was written by the refused batches");
  const extra = await call(importFn, env, {
    method: "POST",
    path: "/x",
    body: { decisions: [body(c)], actor: "human" },
  });
  assert.equal(extra.status, 400);
  const dup = await call(importFn, env, {
    method: "POST",
    path: "/x",
    body: { decisions: [body(c), body(c)] },
  });
  assert.equal(dup.json.error, "items-duplicate");
  assert.equal(lpEntry(c.id).id, c.id);
});

test("the DB itself still refuses a non-human actor", async () => {
  const { sqlite } = newEnv();
  assert.throws(() =>
    sqlite
      .prepare(
        "INSERT INTO review_event (id, block_id, kind, dimension, lang, from_state, to_state, reviewer_name, reviewer_role, reviewer_date, actor, content_hash, snapshot_json, created_at, prior_digest, digest) VALUES ('x','lp:a:b','decide','translation','es','draft','in_review','m','language','2026-12-02','model',?, '{}', 1, 'p','d')",
      )
      .run("a".repeat(64)),
  );
  assert.ok(lpStatus);
  assert.ok(lpApply);
});
