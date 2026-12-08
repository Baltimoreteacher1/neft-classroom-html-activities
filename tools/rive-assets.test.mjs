// Unit test for the Rive asset contract checker (scripts/rive/build-rive.mjs) and the adapter's static promises.
// The checker must catch each broken contract BEFORE it is trusted on the real projects.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { contractProblems, projects, sourceHash } from "../scripts/rive/build-rive.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const RML = `<Artboard name="Demo"><StateMachine name="Demo"/></Artboard>
<DataEnumCustom><DataEnumValue key="a"/><DataEnumValue key="b"/></DataEnumCustom>
<ViewModel name="Demo"><ViewModelPropertyEnumCustom name="mood"/><ViewModelPropertyNumber name="level"/></ViewModel>`;
const good = {
  id: "demo",
  artboard: "Demo",
  stateMachine: "Demo",
  purpose: "p",
  fallback: "f",
  usedBy: ["assets/rive/rive-stage.js"],
  viewModel: {
    properties: { mood: { type: "enum", values: ["a", "b"] }, level: { type: "number" } },
  },
};

assert.deepEqual(contractProblems("demo", good, RML), [], "a sound contract passes");
const broken = [
  [{ ...good, id: "other" }, /does not match its folder/],
  [{ ...good, fallback: "" }, /fallback is required/],
  [{ ...good, usedBy: [] }, /usedBy/],
  [{ ...good, usedBy: ["no/such/file.js"] }, /does not exist/],
  [{ ...good, artboard: "Nope" }, /artboard "Nope" not in the RML/],
  [{ ...good, stateMachine: "Nope" }, /state machine "Nope"/],
  [{ ...good, viewModel: { properties: {} } }, /driven by host state/],
  [{ ...good, viewModel: { properties: { missing: { type: "number" } } } }, /missing not declared/],
  [
    { ...good, viewModel: { properties: { mood: { type: "enum", values: ["a", "zzz"] } } } },
    /value "zzz" not in the RML/,
  ],
  [{ ...good, viewModel: { properties: { mood: { type: "weird" } } } }, /unknown type/],
];
for (const [c, re] of broken) {
  const p = contractProblems("demo", c, RML);
  assert.ok(
    p.some((x) => re.test(x)),
    `expected ${re} in ${JSON.stringify(p)}`,
  );
}

// The real projects: every one has a manifest entry whose properties match its contract and a fresh source hash.
const manifest = JSON.parse(readFileSync(`${ROOT}assets/rive/manifest.json`, "utf8"));
const ids = projects();
assert.ok(ids.length >= 3, "at least the three shipped Rive projects exist");
for (const id of ids) {
  const contract = JSON.parse(readFileSync(`${ROOT}rive/${id}/contract.json`, "utf8"));
  const entry = manifest.assets[id];
  assert.ok(entry, `${id} has a manifest entry`);
  assert.equal(
    entry.sourceHash,
    sourceHash(`${ROOT}rive/${id}`),
    `${id}.riv is built from the current source`,
  );
  assert.deepEqual(
    entry.properties,
    contract.viewModel.properties,
    `${id} manifest properties equal its contract`,
  );
}

// The adapter keeps its promises: no CDN, reduced motion honoured, the licensing gate present, canvas hidden from AT.
const stage = readFileSync(`${ROOT}assets/rive/rive-stage.js`, "utf8");
assert.match(
  stage,
  /setWasmFallbackUrl\?\.\(RIVE_RUNTIME\.fallbackWasm\)/,
  "fallback wasm is self-hosted",
);
assert.match(stage, /setWasmThreadsUrl\?\.\(null\)/, "threaded CDN build is disabled");
assert.doesNotMatch(
  stage,
  /https?:\/\/(unpkg|cdn\.jsdelivr|cdn\.rive)/,
  "no CDN URL in the adapter",
);
assert.match(stage, /prefers-reduced-motion: reduce/, "reduced motion keeps the static version");
assert.match(
  stage,
  /asset\.watermarked && !previewWatermarked\(\)/,
  "watermarked assets are gated",
);
assert.match(
  stage,
  /setAttribute\("aria-hidden", "true"\)/,
  "the canvas is hidden from assistive tech",
);
const rt = readFileSync(`${ROOT}assets/vendor/rive-canvas-lite-2.57.1/rive.js`, "utf8");
assert.ok(rt.length > 400000, "vendored runtime is the full file, not a stub");

console.log(
  `rive-assets.test: ${broken.length} broken contracts caught, ${ids.length} real projects consistent`,
);

// WIDA Data Studio contracts: list item view models and fields are checked, and the shared budget can fail.
{
  const { studioBudgetProblems, STUDIO_FAIL_BYTES } = await import(
    "../scripts/rive/build-rive.mjs"
  );
  const rml = `<Artboard name="A"/><StateMachine name="Main"/><ViewModel name="Row"/><ViewModelPropertyList name="rows"/><ViewModelPropertyNumber name="x"/>`;
  const list = (item, fields) => ({
    id: "s",
    artboard: "A",
    stateMachine: "Main",
    purpose: "p",
    fallback: "f",
    usedBy: ["package.json"],
    viewModel: { properties: { rows: { type: "list", item, fields } } },
  });
  assert.deepEqual(
    contractProblems("s", list("Row", { x: { type: "number" } }), rml),
    [],
    "a sound list contract passes",
  );
  assert.equal(
    contractProblems("s", list("Nope", { x: { type: "number" } }), rml).length,
    1,
    "a missing item view model fails",
  );
  assert.equal(
    contractProblems("s", list("Row", { y: { type: "number" } }), rml).length,
    1,
    "a missing field fails",
  );
  assert.equal(
    studioBudgetProblems({ a: { studio: true, bytes: STUDIO_FAIL_BYTES + 1 } }).length,
    1,
    "an over-budget studio fails",
  );
  assert.equal(
    studioBudgetProblems({ a: { bytes: STUDIO_FAIL_BYTES + 1 } }).length,
    0,
    "other assets are not counted",
  );
  console.log("rive-assets.test: studio list and budget rules proven");
}
