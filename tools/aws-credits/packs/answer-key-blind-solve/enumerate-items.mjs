/**
 * Every keyed question in the public curriculum JSON, in one normalized shape.
 *
 * Enumeration mirrors `tools/validate-bank-answers.mjs` (a node with a `stem`/`question`, string
 * `choices` and a key) and widens it to the other shapes the repo uses: lesson configs key by
 * `answer` (an index), the ACCESS ladder uses `q` and `options`, and free-response items carry a
 * numeric `answer` with no choices. `enumerate-items.test.mjs` runs the gate and fails when the
 * correctIndex subset drifts from what the gate counts.
 *
 * Identical questions repeated across group1/group2/catch-up lesson copies are merged and keep every
 * source, so the model is asked once and the report lists all places to fix.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { shortHash } from "../lib/io.mjs";
import { trackedPublicFiles } from "../lib/privacy.mjs";

const SKIP_DIR = /^(node_modules|dist|reports|output|canvas-packages|lumen-harbor|audit)\//; // audit/: raw capture dumps, not authored items
const NUM = /^[-−$]?\d[\d,]*(\.\d+)?(\/\d+)?%?( ?[a-z²³°]+( [a-z]+)?)?$/i;
const norm = (s) => String(s).normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
const stemOf = (n) =>
  [n.stem, n.question, n.q, n.prompt].find((v) => typeof v === "string") ?? null;
const contextOf = (n) => {
  const c = [n.passage, n.context, n.text].find((v) => typeof v === "string" && v.length <= 1500);
  return c ?? null;
};

/** Gate-compatible test: correctIndex is the key (this is exactly validate-bank-answers' isChoiceItem). */
export function isGateChoiceItem(o) {
  const stem = o.stem ?? o.question;
  return (
    typeof stem === "string" &&
    Array.isArray(o.choices) &&
    o.choices.length >= 2 &&
    o.choices.every((c) => typeof c === "string") &&
    o.correctIndex !== undefined
  );
}

/** Normalize one node into an item, or null. `kind` is "choice" or "numeric". */
export function normalizeNode(n) {
  const stem = stemOf(n);
  if (!stem || stem.length < 6) return null;
  const choices = [n.choices, n.options].find(
    (c) => Array.isArray(c) && c.length >= 2 && c.every((x) => typeof x === "string"),
  );
  if (choices) {
    let key = null;
    if (Number.isInteger(n.correctIndex)) key = n.correctIndex;
    else if (Number.isInteger(n.answer)) key = n.answer;
    else if (typeof n.answer === "string") {
      const i = choices.findIndex((c) => norm(c) === norm(n.answer));
      key = i >= 0 ? i : null;
    }
    if (key === null || key < 0 || key >= choices.length) return { unkeyed: true };
    return {
      kind: "choice",
      stem,
      choices,
      keyIndex: key,
      keyText: choices[key],
      context: contextOf(n),
    };
  }
  if (
    (typeof n.answer === "string" || typeof n.answer === "number") &&
    NUM.test(String(n.answer).trim()) &&
    stem.length >= 8
  )
    return { kind: "numeric", stem, keyText: String(n.answer).trim(), context: contextOf(n) };
  return null;
}

export function enumerateItems(root, { files } = {}) {
  const list =
    files ??
    trackedPublicFiles(root, "*.json").filter(
      (f) => !SKIP_DIR.test(f) && !/package(-lock)?\.json$/.test(f),
    );
  const byId = new Map();
  const stats = { files: list.length, gateChoiceNodes: 0, unkeyed: 0, nodes: 0 };
  const visit = (node, file, path) => {
    if (Array.isArray(node)) node.forEach((x, i) => visit(x, file, `${path}[${i}]`));
    else if (node && typeof node === "object") {
      if (isGateChoiceItem(node)) stats.gateChoiceNodes += 1;
      const item = normalizeNode(node);
      if (item?.unkeyed) stats.unkeyed += 1;
      else if (item) {
        stats.nodes += 1;
        const sig = `${item.kind}|${norm(item.stem)}|${(item.choices || []).map(norm).join("¦")}|${norm(item.keyText)}`;
        const id = shortHash(sig);
        const e = byId.get(id) ?? { itemId: id, ...item, sources: [] };
        e.sources.push({ file, path });
        byId.set(id, e);
      }
      for (const [k, v] of Object.entries(node)) visit(v, file, `${path}.${k}`);
    }
  };
  for (const f of list) {
    let data;
    try {
      data = JSON.parse(readFileSync(join(root, f), "utf8"));
    } catch {
      continue;
    }
    visit(data, f, "");
  }
  const items = [...byId.values()].sort((a, b) => (a.itemId < b.itemId ? -1 : 1));
  return { items, stats };
}
