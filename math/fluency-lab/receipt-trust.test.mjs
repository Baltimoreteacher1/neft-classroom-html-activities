import assert from "node:assert/strict";
import {
  aggregateClassHeatmap,
  decodeMasteryReceipt,
  decodeReceiptBatch,
  makeMasteryReceipt,
  MAX_BATCH_RECEIPTS,
  MIN_RECEIPTS_FOR_SUGGESTION,
} from "./mastery-receipts.js";
import { ALL_SKILLS } from "./problem-bank.js";

// A hand-built code with a valid checksum, as a hostile or corrupted input would arrive.
const forge = (payload) => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < payload.length; index += 1) {
    hash ^= payload.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  const body = btoa(payload).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  return `EWL-${body}-${(hash >>> 0).toString(36).toUpperCase()}`;
};

const base = { skillKeys: ["6:percent"], accuracy: 50, medianLatency: 0, version: 2 };

// Markup in any field is refused, both when a code is made and when a forged one is read.
assert.throws(() => makeMasteryReceipt({ ...base, errorTaxonomy: ["<img src=x onerror=alert(1)>"] }), /mistake tag/i);
assert.throws(() => decodeMasteryReceipt(forge("2|6:percent|50||0|<img src=x onerror=alert(1)>|0")), /invalid/i);
assert.throws(() => decodeMasteryReceipt(forge("2|6:percent|50||1e999|off_by_one_counting|0")), /invalid/i);
assert.throws(() => decodeMasteryReceipt(forge("2|6:percent|50||-4||0")), /invalid/i);
assert.throws(() => decodeMasteryReceipt(`EWL-${"A".repeat(5000)}-1`), /format/i);

// The same code twice counts once. Two sessions with identical results stay two, because their ids differ.
const first = makeMasteryReceipt({ ...base, receiptId: "aaaa1111" });
const second = makeMasteryReceipt({ ...base, receiptId: "bbbb2222" });
const batch = decodeReceiptBatch(`${first}\n${first}, ${second}\nnot-a-code`);
assert.equal(batch.receipts.length, 2);
assert.equal(batch.repeated, 1);
assert.equal(batch.invalid, 1);
assert.equal(decodeReceiptBatch(Array(MAX_BATCH_RECEIPTS + 3).fill(first).join("\n")).skipped, 3);
assert.deepEqual(decodeReceiptBatch(""), { receipts: [], invalid: 0, repeated: 0, skipped: 0 });

// Codes made before receipt ids still decode, and no strategy is invented for them.
assert.deepEqual(decodeMasteryReceipt(makeMasteryReceipt(base)).strategyTags, []);

// Zero receipts: no suggestion. Too few: labelled insufficient. Enough: a suggestion with its counts.
const empty = aggregateClassHeatmap([]);
assert.deepEqual([empty.suggestions, empty.insufficient], [[], []]);
const one = decodeMasteryReceipt(first);
const few = aggregateClassHeatmap(Array(MIN_RECEIPTS_FOR_SUGGESTION - 1).fill(one));
assert.equal(few.suggestions.length, 0);
assert.deepEqual(few.insufficient, [{ skillId: "6:percent", count: 2, accuracy: 50 }]);
const enough = aggregateClassHeatmap(Array(MIN_RECEIPTS_FOR_SUGGESTION).fill(one));
assert.deepEqual(enough.suggestions, [{ kind: "small-group", skillId: "6:percent", count: 3, accuracy: 50 }]);

console.log("receipt-trust: ok");

// One code naming a skill three times is still one receipt.
{
  const key = `1:${ALL_SKILLS.find((skill) => skill.grade === "1" || skill.grade === 1).id}`;
  const forged = forge(`2|${key},${key},${key}|10||0||0`);
  const { receipts, invalid } = decodeReceiptBatch(forged);
  assert.equal(invalid, 0);
  assert.deepEqual(receipts[0].skillKeys, [key]);
  assert.equal(aggregateClassHeatmap(receipts).suggestions.length, 0);
}
