// LP lab review: the public status read, the reviewer queue, and the write path (one decision or an imported batch).
// Everything reuses decide() and the hash-chained log; this file only maps LP blocks and their targets onto them.

import { EVENT_DIMENSIONS, LANG_RE } from "../../../shared/content-schema/review-rules.js";
import { effectiveState } from "../../../shared/content-schema/v2.mjs";
import { applyOverlay, DecisionError, decide } from "./decide.js";
import { allowFields } from "./endpoint.js";
import { loadLpBlock, lpEntries, lpEntry } from "./lp-blocks.js";
import { checkComment, todayOf, withRetry } from "./service-decide.js";
import { appendEvents, stateRows } from "./store.js";

export const LP_IMPORT_MAX = 100;
const WRITE_STATES = ["reviewed", "needs_changes"];
const targetKey = (b, t) => `${b}|${t.dimension}|${t.lang || ""}`;

/** One target's state against the block's current hash. A reviewed record for other content reads as in_review + stale. */
export function targetState(entry, _target, row) {
  if (!row) return { state: "draft", stale: false, reviewedHash: null };
  if (row.state === "reviewed" && row.reviewed_hash !== entry.hash)
    return { state: "in_review", stale: true, reviewedHash: row.reviewed_hash };
  return {
    state: row.state,
    stale: false,
    reviewedHash: row.state === "reviewed" ? row.reviewed_hash : null,
  };
}

function rowsByTarget(rows) {
  const map = new Map();
  for (const r of rows) map.set(`${r.block_id}|${r.dimension}|${r.lang || ""}`, r);
  return map;
}

/** Public: for every block its hash and per-target state, reviewer ROLE and date (no names, no comments). */
export async function lpStatus({ db }) {
  const by = rowsByTarget(await stateRows(db, { prefix: "lp:" }));
  const blocks = {};
  const counts = { targets: 0, reviewed: 0, pending: 0 };
  for (const e of lpEntries()) {
    blocks[e.id] = {
      hash: e.hash,
      targets: e.targets.map((t) => {
        const row = by.get(targetKey(e.id, t));
        const s = targetState(e, t, row);
        counts.targets += 1;
        s.state === "reviewed" ? (counts.reviewed += 1) : (counts.pending += 1);
        return {
          dimension: t.dimension,
          lang: t.lang || "",
          state: s.state,
          stale: s.stale,
          reviewedHash: s.reviewedHash,
          role: s.state === "reviewed" ? row.reviewer_role : "",
          date: s.state === "reviewed" ? row.reviewer_date : "",
        };
      }),
    };
  }
  return { ok: true, blocks, counts };
}

/** Counts over every target of every block, whatever the filters say. */
function overallCounts(by) {
  const counts = { targets: 0, reviewed: 0, pending: 0 };
  for (const e of lpEntries())
    for (const t of e.targets) {
      counts.targets += 1;
      targetState(e, t, by.get(targetKey(e.id, t))).state === "reviewed"
        ? (counts.reviewed += 1)
        : (counts.pending += 1);
    }
  return counts;
}

const STATE_FILTERS = ["pending", "reviewed", "all"];

/** Teacher-gated queue: blocks with each target's state, reviewer and age. Filters: group, dimension, lang, state. */
export async function lpQueue({ db, params, now }) {
  const get = (k) => (params.get(k) || "").trim();
  const state = get("state") || "pending";
  const dimension = get("dimension");
  const lang = get("lang");
  const group = get("group");
  const id = get("id");
  if (!STATE_FILTERS.includes(state))
    throw new DecisionError("bad-filter", "invalid filter: state", 400);
  if (dimension && !EVENT_DIMENSIONS.includes(dimension))
    throw new DecisionError("bad-filter", "invalid filter: dimension", 400);
  if (lang && !LANG_RE.test(lang))
    throw new DecisionError("bad-filter", "invalid filter: lang", 400);
  const limit = Math.min(200, Math.max(1, Number(get("limit")) || 50));
  const offset = Math.max(0, Number(get("offset")) || 0);
  const by = rowsByTarget(await stateRows(db, { prefix: "lp:" }));
  const items = [];
  for (const e of lpEntries()) {
    if ((group && e.group !== group) || (id && e.id !== id)) continue;
    const targets = e.targets
      .filter((t) => (!dimension || t.dimension === dimension) && (!lang || t.lang === lang))
      .map((t) => {
        const row = by.get(targetKey(e.id, t));
        const s = targetState(e, t, row);
        return {
          dimension: t.dimension,
          lang: t.lang || "",
          state: s.state,
          stale: s.stale,
          reviewer: row
            ? { name: row.reviewer_name, role: row.reviewer_role, date: row.reviewer_date }
            : null,
          ageDays: row ? Math.floor((now - Number(row.updated_at)) / 86_400_000) : null,
        };
      });
    if (!targets.length) continue;
    const open = targets.some((t) => t.state !== "reviewed");
    if (state === "pending" && !open) continue;
    if (state === "reviewed" && open) continue;
    items.push({
      id: e.id,
      group: e.group,
      title: e.title,
      subject: e.subject,
      count: e.count,
      hash: e.hash,
      pack: e.pack,
      targets,
    });
  }
  return {
    ok: true,
    total: items.length,
    items: items.slice(offset, offset + limit),
    limit,
    offset,
    counts: overallCounts(by),
  };
}

const bad = (code, msg, status = 400) => new DecisionError(code, msg, status);

function checkDecision(d, at) {
  if (!d || typeof d !== "object") throw bad("item-invalid", `${at}: decision must be an object`);
  allowFields(d, ["blockId", "dimension", "lang", "state", "comment", "contentHash", "reviewer"]);
  if (typeof d.blockId !== "string" || !EVENT_DIMENSIONS.includes(d.dimension))
    throw bad("item-invalid", `${at}: blockId and a known dimension are required`);
  if (!WRITE_STATES.includes(d.state))
    throw bad("unknown-state", `${at}: state must be reviewed or needs_changes`);
  if (typeof d.contentHash !== "string")
    throw bad("hash-required", `${at}: contentHash is required (the hash of the text you read)`);
  if (d.lang && !LANG_RE.test(d.lang)) throw bad("item-invalid", `${at}: lang is invalid`);
  const entry = lpEntry(d.blockId);
  if (!entry) throw new DecisionError("block-not-found", `${at}: no block ${d.blockId}`, 404);
  return entry;
}

/** The events one decision produces: a start-review step when the target is not yet in review, then the decision itself. */
async function eventsFor({ db, d, entry, today }) {
  const found = loadLpBlock(entry.id);
  let block = applyOverlay(found.block, await stateRows(db, { blockId: entry.id }));
  const lang = d.lang || null;
  const from = effectiveState(block, lang ? null : d.dimension, lang);
  if (from === d.state && d.state === "reviewed") return [];
  const steps = from === "in_review" ? [d.state] : ["in_review", d.state];
  const events = [];
  for (const state of steps) {
    const out = await decide({
      block,
      dimension: d.dimension,
      lang,
      state,
      reviewer: d.reviewer,
      comment: state === d.state ? (d.comment ?? "") : "",
      subject: found.unit.subject,
      today,
    });
    events.push(out.event);
    block = out.block;
  }
  return events;
}

/**
 * Apply human decisions (one from the queue page, or a batch from an imported CSV). Atomic: every decision is
 * checked first and the events land in one batch, or none do. `contentHash` must equal the registry's hash for
 * the block: a reviewer who read older text is refused (409) and reloads.
 */
export async function lpApply({ db, decisions, now, kind = "decide" }) {
  if (!Array.isArray(decisions) || !decisions.length)
    throw bad("items-required", "decisions must be a non-empty array");
  if (decisions.length > LP_IMPORT_MAX)
    throw bad("too-many-items", `at most ${LP_IMPORT_MAX} decisions per request`);
  const seen = new Set();
  const planned = decisions.map((d, n) => {
    const entry = checkDecision(d, `decisions[${n}]`);
    const key = `${d.blockId}|${d.dimension}|${d.lang || ""}`;
    if (seen.has(key)) throw bad("items-duplicate", `decisions[${n}]: ${key} appears twice`);
    seen.add(key);
    if (
      !entry.targets.some((t) => t.dimension === d.dimension && (t.lang || "") === (d.lang || ""))
    )
      throw new DecisionError(
        "not-applicable",
        `decisions[${n}]: ${entry.id} is not reviewed for ${d.dimension}`,
        422,
      );
    if (d.contentHash !== entry.hash)
      throw new DecisionError(
        "stale-content",
        `decisions[${n}]: ${entry.id} changed since you read it; reload and review again`,
        409,
      );
    const pii = checkComment(d.comment);
    if (pii)
      throw new DecisionError(
        "comment-pii",
        `decisions[${n}]: the comment appears to contain personal information; remove names and contact details`,
        422,
      );
    return { d, entry };
  });
  const today = todayOf(now);
  return withRetry(async () => {
    const events = [];
    let skipped = 0;
    for (const [n, { d, entry }] of planned.entries()) {
      try {
        const evs = await eventsFor({ db, d, entry, today });
        evs.length ? events.push(...evs) : (skipped += 1);
      } catch (err) {
        if (err instanceof DecisionError)
          throw new DecisionError(
            err.code,
            `decisions[${n}] ${entry.id}: ${err.message}`,
            err.status,
          );
        throw err;
      }
    }
    if (!events.length) return { ok: true, count: 0, skipped };
    const bulkId = kind === "bulk" ? crypto.randomUUID() : null;
    const rows = await appendEvents(db, events, { now, kind, bulkId });
    return { ok: true, count: rows.length, skipped, bulkId };
  });
}
