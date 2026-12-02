/**
 * Pack: answer-key-blind-solve. Builds the batch requests.
 *
 * For every keyed multiple-choice or numeric item the model solves the question WITHOUT the key,
 * three times. Samples 2 and 3 show the choices in a different (seeded) order, so a position bias
 * or a "pick the longest one" habit cannot agree with the authored key by accident. The answer key
 * is never placed in any request.
 */
import { createHash } from "node:crypto";
import { enumerateItems } from "./enumerate-items.mjs";

export const PACK = {
  name: "answer-key-blind-solve",
  workload: "W7",
  model: "sonnet-4-6",
  summary:
    "Solve every keyed question without the key, 3 samples; rank disagreements for human review",
};

export const SAMPLES = 3;

export const SYSTEM = `You are an expert US mathematics teacher (grades 3-8, Common Core) checking test questions. You see a question WITHOUT its answer key. Solve it yourself, then reply with ONLY one JSON object:
{"work":"<=25 words","answerable":true|false,"answer_index":<index of your choice as listed, or null>,"correct_indices":[every listed choice that is correct],"answer_text":"final answer","ambiguity":"none"|"stem unclear"|"missing figure or passage"|"more than one correct"|"no correct choice","confidence":1-5}
Set answerable=false when the question needs a picture, graph or passage you were not given. For a question with no choices use answer_index null and put the number in answer_text.`;

/** Seeded permutation of 0..n-1 (sample 0 is the identity). */
export function permutationFor(itemId, sample, n) {
  const idx = [...Array(n).keys()];
  if (sample === 0) return idx;
  let seed = parseInt(
    createHash("sha1").update(`${itemId}:${sample}`).digest("hex").slice(0, 8),
    16,
  );
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [idx[i], idx[j]] = [idx[j], idx[i]];
  }
  // Never hand back the identity for a later sample; swap the first two instead.
  if (n > 1 && idx.every((v, i) => v === i)) [idx[0], idx[1]] = [idx[1], idx[0]];
  return idx;
}

export function promptFor(item, perm) {
  const lines = [];
  if (item.context) lines.push(`Passage/context: ${item.context}`);
  lines.push(`Question: ${item.stem}`);
  if (item.kind === "choice") {
    lines.push("Choices:");
    perm.forEach((orig, shown) => lines.push(`${shown}: ${item.choices[orig]}`));
  } else lines.push("(No choices: give the final answer.)");
  return lines.join("\n");
}

export async function buildRequests({ root, limit, log = () => {} }) {
  const { items, stats } = enumerateItems(root);
  log(
    `answer-key-blind-solve: ${items.length} distinct items (${stats.unkeyed} nodes skipped: no resolvable key)`,
  );
  const picked = limit ? items.slice(0, Math.max(1, Math.ceil(limit / SAMPLES))) : items;
  const requests = [];
  for (const item of picked) {
    for (let s = 0; s < SAMPLES; s++) {
      const perm =
        item.kind === "choice" ? permutationFor(item.itemId, s, item.choices.length) : null;
      requests.push({
        id: `${item.itemId}.${s}`,
        system: SYSTEM,
        user: promptFor(item, perm),
        maxTokens: 300,
        expectedOutputTokens: 110,
        temperature: 0.5,
        meta: { itemId: item.itemId, sample: s, perm, item },
      });
    }
  }
  return limit ? requests.slice(0, limit) : requests;
}
