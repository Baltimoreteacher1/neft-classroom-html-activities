// Builds the LP review registry: which Spanish (and which lesson-level checks) a human has to read, as stable
// blocks with a content hash. Node only; `read(relPath)` and `list(relDir)` are injected so tests can feed fixtures.
// The same shape comes out of the committed files, so the gate can rebuild in memory and compare.

import { canonicalJson, contentHash } from "../../shared/content-schema/v2.mjs";
import { bucketOf, collectPairs, countSpanishSlots } from "../../shared/lp-review/pairs.mjs";
import { lessonTargets, SPANISH_TARGETS } from "../../shared/lp-review/targets.mjs";
import { isPublished } from "../lp/packs/schema.mjs";

export const CONTENT = "access-practice-lab/content";
export const PACK_DIR = "access-teacher/review/packs";
export const REGISTRY_FILE = "shared/lp-review/registry.generated.js";
export const ES_STRINGS_BUCKETS = 16;
export const ES_GUIDE_BUCKETS = 8;

const FOOTER = ["access-practice-lab/src/nav.js"];
const CYCLE_UI = [
  "access-practice-lab/src/cycle/ui/common.js",
  "access-practice-lab/src/cycle/ui/family.js",
];

const SPANISH = SPANISH_TARGETS;

const slug = (id) => id.slice(3).replace(/:/g, "__");
export const packPath = (id) => `${PACK_DIR}/${slug(id)}.json`;

const withoutReview = (json) => {
  const { review: _review, ...rest } = json;
  return rest;
};

// Instructional packs (tools/lp/data/packs). The review files are served as they are, so a pack's block lists only the student side;
// the teacher side (sample responses, answer key) is in the block's digest, so changing it still makes a review stale.
const LESSON_PACKS = "tools/lp/data/packs";
const PACK_DISCIPLINE = { "social-studies": "social studies" };
async function lessonPackBlock(read, name) {
  const file = `${LESSON_PACKS}/${name}`;
  // Approval records are about the text, not part of it.
  const {
    status: _status,
    reviews: _reviews,
    release: _release,
    ...content
  } = JSON.parse(read(file));
  const { teacher: _teacher, ...open } = content;
  const pairs = collectPairs(open);
  if (pairs.length !== countSpanishSlots(open))
    throw new Error(
      `${file}: ${pairs.length} items found for ${countSpanishSlots(open)} Spanish strings`,
    );
  return {
    id: `lp:packs:${content.id}`,
    group: "packs",
    title: `Lesson pack: ${content.title.en}`,
    subject: PACK_DISCIPLINE[content.subject] ?? content.subject,
    targets: lessonTargets(content.subject),
    surfaces: ["tools/lp/site/packs.mjs"],
    sources: [{ file, digest: await contentHash(content) }],
    pairs,
  };
}

async function fileDigest(read, file, whole) {
  return whole ? contentHash(withoutReview(JSON.parse(read(file)))) : null;
}

/** One block from one or more JSON files: pairs from each, plus (for whole-file blocks) a digest of the rest. */
async function fromFiles({
  read,
  id,
  group,
  title,
  subject,
  files,
  targets,
  surfaces,
  whole = true,
}) {
  const pairs = [];
  const sources = [];
  for (const file of files) {
    const json = JSON.parse(read(file));
    const found = collectPairs(json);
    if (found.length !== countSpanishSlots(json))
      throw new Error(
        `${file}: ${found.length} items found for ${countSpanishSlots(json)} Spanish strings`,
      );
    const prefix = files.length > 1 ? `${file.split("/").pop()}#` : "";
    for (const it of found) pairs.push({ ...it, p: prefix + it.p });
    sources.push({ file, digest: await fileDigest(read, file, whole) });
  }
  return { id, group, title, subject, targets, surfaces, sources, pairs };
}

/** The English counterpart of every es-guide entry: skill and directions from the grade-band activity files. */
function englishGuide(read, list) {
  const found = new Map();
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    if (typeof node.id === "string" && ("skill" in node || "directions" in node))
      found.set(node.id, { skill: node.skill ?? "", directions: node.directions ?? "" });
    for (const v of Object.values(node)) walk(v);
  };
  for (const dir of list(CONTENT).filter((d) => /^g(K|\d(-\d)?)$/.test(d)))
    for (const f of list(`${CONTENT}/${dir}`).filter((n) => n.endsWith(".json")))
      walk(JSON.parse(read(`${CONTENT}/${dir}/${f}`)));
  return found;
}

async function bucketed({ read, list }) {
  const blocks = [];
  const strings = JSON.parse(read(`${CONTENT}/es-strings.json`)).strings;
  const sBuckets = Array.from({ length: ES_STRINGS_BUCKETS }, () => []);
  for (const [en, es] of Object.entries(strings))
    if (typeof es === "string" && es.trim())
      sBuckets[bucketOf(en, ES_STRINGS_BUCKETS)].push({ p: en, en, es });
  sBuckets.forEach((pairs, i) =>
    blocks.push({
      id: `lp:es-strings:${i.toString(16)}`,
      group: "es-strings",
      title: `Activity feedback in Spanish, set ${i + 1} of ${ES_STRINGS_BUCKETS}`,
      subject: "lp",
      targets: SPANISH,
      surfaces: FOOTER,
      sources: [{ file: `${CONTENT}/es-strings.json`, digest: null }],
      pairs: pairs.sort((a, b) => (a.p < b.p ? -1 : 1)),
    }),
  );
  const guide = JSON.parse(read(`${CONTENT}/es-guide.json`)).activities;
  const english = englishGuide(read, list);
  const gBuckets = Array.from({ length: ES_GUIDE_BUCKETS }, () => []);
  for (const [id, entry] of Object.entries(guide)) {
    const en = english.get(id) ?? { skill: "", directions: "" };
    for (const field of ["skill", "directions"])
      if (typeof entry[field] === "string" && entry[field].trim())
        gBuckets[bucketOf(id, ES_GUIDE_BUCKETS)].push({
          p: `${id}/${field}`,
          en: en[field],
          es: entry[field],
        });
  }
  gBuckets.forEach((pairs, i) =>
    blocks.push({
      id: `lp:es-guide:${i}`,
      group: "es-guide",
      title: `Activity directions in Spanish, set ${i + 1} of ${ES_GUIDE_BUCKETS}`,
      subject: "lp",
      targets: SPANISH,
      surfaces: FOOTER,
      sources: [{ file: `${CONTENT}/es-guide.json`, digest: null }],
      pairs: pairs.sort((a, b) => (a.p < b.p ? -1 : 1)),
    }),
  );
  return blocks;
}

const jsonIn = (list, dir) =>
  list(dir)
    .filter((n) => n.endsWith(".json"))
    .sort();

/** Every block, with its pairs. Order is stable. */
export async function collectBlocks({ read, list }) {
  const blocks = [];
  const one = (spec) =>
    fromFiles({ read, ...spec }).then((b) => (b.pairs.length ? blocks.push(b) : null));

  for (const name of jsonIn(list, `${CONTENT}/cycle`)) {
    const file = `${CONTENT}/cycle/${name}`;
    const json = JSON.parse(read(file));
    if (json.schema === "lp.cycle.lesson/1") {
      const subject = json.discipline === "social-studies" ? "social studies" : json.discipline;
      await one({
        id: `lp:cycle:${json.id}`,
        group: "cycle",
        title: json.title.en,
        subject,
        files: [file, `${CONTENT}/cycle/teacher/${name}`],
        targets: lessonTargets(json.discipline),
        surfaces: CYCLE_UI,
      });
    } else if (name === "demo-journey.json") {
      await one({
        id: "lp:cycle:demo-journey",
        group: "cycle",
        title: "Learning Cycle demonstration (made-up learner data)",
        subject: "lp",
        files: [file],
        targets: SPANISH,
        surfaces: CYCLE_UI,
      });
    }
  }
  await one({
    id: "lp:lab:family-coach",
    group: "lab",
    title: "Family coach lines",
    subject: "lp",
    files: [`${CONTENT}/family-coach.json`],
    targets: SPANISH,
    surfaces: FOOTER,
  });
  for (const name of jsonIn(list, `${CONTENT}/mls/skills`))
    await one({
      id: `lp:mls:${name.replace(".json", "")}`,
      group: "mls",
      title: `Math Literacy Studio skills, ${name.replace(".json", "").toUpperCase()}`,
      subject: "lp",
      files: [`${CONTENT}/mls/skills/${name}`],
      targets: SPANISH,
      surfaces: FOOTER,
    });
  for (const name of jsonIn(list, `${CONTENT}/quest`).filter((n) => n !== "index.json"))
    await one({
      id: `lp:quest:${name.replace(".json", "")}`,
      group: "quest",
      title: `Language Quest: ${name.replace(".json", "")}`,
      subject: "lp",
      files: [`${CONTENT}/quest/${name}`],
      targets: SPANISH,
      surfaces: FOOTER,
    });
  for (const name of jsonIn(list, `${CONTENT}/quest/missions`))
    await one({
      id: `lp:quest:mission-${name.replace(".json", "")}`,
      group: "quest",
      title: `Language Quest mission: ${name.replace(".json", "")}`,
      subject: "lp",
      files: [`${CONTENT}/quest/missions/${name}`],
      targets: SPANISH,
      surfaces: FOOTER,
    });
  await one({
    id: "lp:talk:characters",
    group: "talk",
    title: "Talk with a character: scenes, hints and sentence frames",
    subject: "lp",
    files: [`${CONTENT}/talk/scenes.json`],
    targets: SPANISH,
    surfaces: ["access-practice-lab/src/views/talk-characters.js"],
  });
  await one({
    id: "lp:scaffold:pilot",
    group: "scaffold",
    title: "Scaffold Studio pilot glosses and strings",
    subject: "lp",
    files: [`${CONTENT}/scaffold/pilot.json`],
    targets: SPANISH,
    surfaces: FOOTER,
  });
  // Published packs are listed, so their Spanish and facts can be reviewed. Drafts stay off the public queue;
  // LP_PREVIEW=1 lists them too for a local review.
  for (const name of jsonIn(list, LESSON_PACKS).filter((n) => !n.startsWith("_")))
    if (process.env.LP_PREVIEW || isPublished(JSON.parse(read(`${LESSON_PACKS}/${name}`))))
      blocks.push(await lessonPackBlock(read, name));
  blocks.push(...(await bucketed({ read, list })));
  return blocks;
}

/** A block plus its digest and hash: the descriptor is what the server recomputes the hash from. */
export async function sealBlock(block) {
  const digest = await contentHash({ pairs: block.pairs, sources: block.sources });
  const descriptor = {
    kind: "lp-review-block/1",
    id: block.id,
    title: block.title,
    count: block.pairs.length,
    digest,
  };
  return { ...block, digest, descriptor, hash: await contentHash(descriptor) };
}

/** { registry (entries without pairs), packs: Map(path -> text) } for the whole universe. */
export async function buildAll(io) {
  const sealed = [];
  for (const b of await collectBlocks(io)) sealed.push(await sealBlock(b));
  const ids = new Set();
  for (const b of sealed) {
    if (ids.has(b.id)) throw new Error(`duplicate block id ${b.id}`);
    ids.add(b.id);
  }
  const registry = sealed.map((b) => ({
    id: b.id,
    group: b.group,
    subject: b.subject,
    title: b.title,
    pack: `/${packPath(b.id)}`,
    count: b.pairs.length,
    digest: b.digest,
    hash: b.hash,
    targets: b.targets,
    surfaces: b.surfaces,
  }));
  const packs = new Map(
    sealed.map((b) => [
      packPath(b.id),
      `${canonicalJson({ schema: "lp.review.pack/1", id: b.id, title: b.title, hash: b.hash, digest: b.digest, count: b.pairs.length, pairs: b.pairs })}\n`,
    ]),
  );
  return { registry, packs };
}

export function registryModule(registry) {
  return `// GENERATED by tools/generate-lp-review-registry.mjs. Do not edit: run \`npm run generate:lp-review\`.
// Every block a human can review on the LP lab: its content hash and the reviews it asks for. The Pages Function
// and the browser read this one module (Pages Functions cannot read data files at run time).
export const LP_REVIEW_BLOCKS = ${JSON.stringify(registry, null, 1)};
`;
}
