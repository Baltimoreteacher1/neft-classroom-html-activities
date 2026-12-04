// Supporting your student with AI (/access-guide/families/ai-help/): prompt builder, content and page contracts.
//   node tools/lp-ai-support.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const doc = JSON.parse(read("tools/lp/data/ai-support.json"));
// lib.js registers a pagehide listener when it loads; the pure builders under test never touch the DOM.
globalThis.addEventListener ||= () => {};
const { buildPrompt, buildAgreement } = await import(
  pathToFileURL(path.join(ROOT, "lp/assets/ai-support.js"))
);

const b = doc.builder;
const data = {
  grades: b.grades,
  subjects: b.subjects,
  needs: b.needs,
  replies: b.replies,
  topicLine: b.topicLine,
  template: b.template,
  agreement: {
    heading: doc.agreement.heading,
    closing: doc.agreement.closing,
    items: doc.agreement.items,
  },
};
const base = { grade: "any", subject: "ela", need: "hint", reply: "en", topic: "" };

// Every combination builds a complete prompt: nothing left unfilled, always the no-final-answer rule, never empty phrases.
let combos = 0;
for (const grade of b.grades)
  for (const subject of b.subjects)
    for (const need of b.needs)
      for (const reply of b.replies)
        for (const topic of ["", "  the   water cycle "]) {
          const p = buildPrompt(data, {
            grade: grade.value,
            subject: subject.value,
            need: need.value,
            reply: reply.value,
            topic,
          });
          combos++;
          assert.ok(!/[{}]/.test(p), `unfilled placeholder: ${p}`);
          assert.ok(/\n{3,}/.test(p) === false, "no blank-line runs");
          assert.ok(
            reply.value === "es"
              ? /No des la respuesta final/.test(p)
              : /Do not give the final answer/.test(p),
            "keeps the no-answer rule",
          );
          assert.ok(
            topic ? /water cycle|ciclo|water cycle\./.test(p) && !/the {2,}water/.test(p) : true,
            "topic is trimmed and collapsed",
          );
        }
assert.ok(combos > 1000, `swept ${combos} combinations`);

// Reply language: English, both, Spanish.
assert.match(buildPrompt(data, { ...base, reply: "en" }), /Reply in English\./);
assert.match(buildPrompt(data, { ...base, reply: "both" }), /English first, then in Spanish/);
assert.match(buildPrompt(data, { ...base, reply: "es" }), /Responde en español\./);
assert.match(
  buildPrompt(data, { ...base, reply: "es", subject: "math" }),
  /La materia es matemáticas/,
);

// Unknown values fall back to the first option instead of throwing or printing "undefined".
assert.ok(
  !/undefined/.test(
    buildPrompt(data, { grade: "zzz", subject: "zzz", need: "zzz", reply: "zzz", topic: "" }),
  ),
);

// Agreement text: one language or both, only the checked items, always the closing line.
const one = buildAgreement(data, [0, 2], "en");
assert.match(one, /^Our family AI agreement\n- We use AI/);
assert.equal(one.split("\n").length, 4);
assert.match(buildAgreement(data, [1], "bilingual"), /Nuestro acuerdo familiar sobre la IA/);

// Content is bilingual and subject-neutral.
const walk = (v, f) => {
  if (v && typeof v === "object") {
    if ("en" in v && "es" in v && typeof v.en === "string") f(v);
    for (const x of Object.values(v)) walk(x, f);
  }
};
let pairs = 0;
walk(doc, (o) => {
  pairs++;
  assert.ok(typeof o.es === "string", "Spanish present");
});
assert.ok(pairs > 100, `checked ${pairs} bilingual strings`);
const text = JSON.stringify(doc);
assert.ok(
  !/unit \d|reveal math|grade 6 math|calculator|decimals|fractions/i.test(text),
  "no math- or curriculum-specific text",
);
assert.ok(!/gemini\.google\.com\/app\?|api[_-]?key/i.test(text), "no key or tracking in links");

// The built page: Gemini link opens safely in a new tab, no inline script or style, no request leaves the site.
const page = read("lp/access-guide/families/ai-help/index.html");
assert.match(
  page,
  /href="https:\/\/gemini\.google\.com\/app" target="_blank" rel="noopener" data-ai-open/,
);
assert.ok(
  !/<script(?![^>]*(src=|type="application\/json"|type="application\/ld\+json"))[^>]*>/.test(page),
  "no inline script",
);
assert.ok(!/\sstyle="/.test(page.replace(/<svg[\s\S]*?<\/svg>/g, "")), "no inline style");
assert.match(page, /Supporting your student/);
for (const href of ["/access-guide/families/resources/", "/access-guide/families/"]) {
  assert.ok(
    read(`lp${href}index.html`).includes("/access-guide/families/ai-help/"),
    `${href} links to the AI guide`,
  );
}
const routes = JSON.parse(read("lp/routes.json")).routes.map((r) => r.path);
assert.ok(routes.includes("/access-guide/families/ai-help/"), "route registered");

console.log(`PASS lp-ai-support: ${combos} prompts, ${pairs} bilingual strings`);
