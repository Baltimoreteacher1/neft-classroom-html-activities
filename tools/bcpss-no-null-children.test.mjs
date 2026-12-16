// The DOM's own append/prepend/replaceChildren turn a null or false argument into the visible word "null" or "false".
// The h() helpers skip empty children, so `cond ? node : null` is safe inside h(...) and a bug in these three calls.
// On 2026-12-16 that word was on screen in 13 places across the BCPSS tools. Filter the list first:
//   host.replaceChildren(...[title, hint ? hintEl : null].filter(Boolean))
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseAst } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const NATIVE = new Set(["append", "prepend", "replaceChildren"]);

const canBeEmpty = (n) =>
  Boolean(n) &&
  ((n.type === "Literal" && n.value === null) ||
    (n.type === "ConditionalExpression" && (canBeEmpty(n.consequent) || canBeEmpty(n.alternate))) ||
    (n.type === "LogicalExpression" && n.operator === "&&"));

function visit(node, fn) {
  if (!node || typeof node.type !== "string") return;
  fn(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) visit(child, fn);
    else if (value && typeof value === "object") visit(value, fn);
  }
}

/** Line numbers where a native insert call may be handed null or false. */
function emptyChildren(source) {
  const lines = [];
  visit(parseAst(source), (n) => {
    if (n.type !== "CallExpression" || n.callee.type !== "MemberExpression") return;
    if (!NATIVE.has(n.callee.property.name)) return;
    for (const arg of n.arguments)
      if (canBeEmpty(arg)) lines.push(source.slice(0, arg.start).split("\n").length);
  });
  return lines;
}

test("the detector finds the bug and accepts the fix", () => {
  assert.deepEqual(emptyChildren("el.replaceChildren(a, b ? c : null);"), [1]);
  assert.deepEqual(emptyChildren("el.append(a,\n b && c);"), [2]);
  assert.deepEqual(emptyChildren("el.append(...[a, b ? c : null].filter(Boolean));"), []);
  assert.deepEqual(emptyChildren('el.append(h("p", null, b ? c : null));'), []);
});

test("no BCPSS page can print the word null", () => {
  const files = execFileSync(
    "git",
    ["ls-files", "bcpss-teachers", "shared/bcpss", "family/bcpss"],
    {
      cwd: ROOT,
      encoding: "utf8",
    },
  )
    .split("\n")
    .filter((f) => /\.m?js$/.test(f));
  assert.ok(files.length > 150, `only ${files.length} files found`);
  const bad = files.flatMap((f) =>
    emptyChildren(readFileSync(`${ROOT}${f}`, "utf8")).map((line) => `${f}:${line}`),
  );
  assert.deepEqual(bad, []);
});
