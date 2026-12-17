// Talk to Bridge City: the scene contract. Used by tools/talk-city.test.mjs over every scene file and safe to call in
// the page. A scene that fails is never played.
import { ENGINE_COPY } from "./engine.js";

export const BANDS = ["K-1", "2-3", "3-5", "6-8"];
export const KLUS = [
  "ask-for-help",
  "give-directions",
  "explain-process",
  "opinion-reason",
  "retell",
  "compare",
];
export const DOMAINS = ["school", "community", "science", "social-studies", "everyday"];
export const FRAME_LEVELS = ["starting", "growing", "expanding"];

// Character lines must never ask a child for personal information.
export const PERSONAL_INFO =
  /\b(?:last name|full name|surname|(?:your|ur) (?:address|phone|number|email|birthday|password|school(?:'s)? name)|where do you live|what(?:'s| is) your name|what school|which school do you go|phone number|home address)\b|(?:apellido|tu direcci[oó]n|tu tel[eé]fono|d[oó]nde vives|c[oó]mo te llamas|cu[aá]l es tu nombre|tu correo|nombre de tu escuela|a qu[eé] escuela vas)/i;
// No scores, percentages or "wrong" in anything a character says.
export const SCORE_WORDS =
  /\bscores?\b|%|\bwrong\b|\bincorrect\b|\berrors?\b|\bpuntaje\b|\bpuntuaci[oó]n\b|\bincorrect[oa]s?\b|\berror(?:es)?\b|\bcalificaci[oó]n\b/i;

const isPair = (p) =>
  p && typeof p.en === "string" && p.en.trim() && typeof p.es === "string" && p.es.trim();

/** Every character line of a scene, as [{ where, text }], English and Spanish. */
export function characterCopy(scene) {
  const out = [];
  const push = (where, pair) => {
    if (!pair) return;
    if (pair.en) out.push({ where: `${where}.en`, text: pair.en });
    if (pair.es) out.push({ where: `${where}.es`, text: pair.es });
  };
  push("closing", scene.closing);
  for (const [name, slot] of Object.entries(scene.slots || {})) push(`slots.${name}.ask`, slot.ask);
  for (const [id, node] of Object.entries(scene.nodes || {})) {
    for (const key of ["say", "simpler", "steer"]) push(`${id}.${key}`, node[key]);
    for (const intent of node.intents || []) push(`${id}.${intent.id}.reply`, intent.reply);
  }
  return out;
}

/** The engine's own character lines, for the same copy checks. */
export const engineCopy = () =>
  Object.entries(ENGINE_COPY).flatMap(([k, p]) => [
    { where: `engine.${k}.en`, text: p.en },
    { where: `engine.${k}.es`, text: p.es },
  ]);

/** Validate one scene against the cast ids. Returns { ok, errors }. */
export function validateScene(scene, castIds = []) {
  const errors = [];
  const e = (msg) => errors.push(msg);
  if (!scene || typeof scene !== "object") return { ok: false, errors: ["not an object"] };
  if (!/^[a-z0-9-]+$/.test(scene.id || "")) e("id must be kebab-case");
  if (!BANDS.includes(scene.band)) e(`band ${scene.band} not in ${BANDS.join(", ")}`);
  if (castIds.length && !castIds.includes(scene.cast)) e(`cast ${scene.cast} is not a character`);
  if (!KLUS.includes(scene.klu)) e(`klu ${scene.klu} unknown`);
  if (!DOMAINS.includes(scene.domain)) e(`domain ${scene.domain} unknown`);
  for (const key of ["title", "goal", "closing"])
    if (!isPair(scene[key])) e(`${key} needs en and es`);
  const slots = scene.slots || {};
  if (!Object.keys(slots).length) e("no slots");
  for (const [name, slot] of Object.entries(slots)) {
    if (!isPair(slot.ask)) e(`slot ${name}: ask needs en and es`);
    if (!isPair(slot.default)) e(`slot ${name}: default needs en and es`);
    if (slot.type === "number" || slot.type === "event") continue;
    const values = Object.entries(slot.values || {});
    if (values.length < 2) e(`slot ${name}: at least two values`);
    for (const [v, def] of values)
      if (!Array.isArray(def.es) || !def.es.length) e(`slot ${name}.${v}: Spanish words missing`);
  }
  const nodes = scene.nodes || {};
  if (!nodes[scene.start]) e(`start ${scene.start} is not a node`);
  for (const [id, node] of Object.entries(nodes)) {
    for (const key of ["say", "simpler", "steer", "model"])
      if (!isPair(node[key])) e(`${id}.${key} needs en and es`);
    for (const level of FRAME_LEVELS)
      if (
        !Array.isArray(node.frames?.[level]) ||
        !node.frames[level].length ||
        node.frames[level].some((f) => !String(f).trim())
      )
        e(`${id}.frames.${level} missing`);
    if (!Array.isArray(node.intents) || !node.intents.length) e(`${id} has no intents (dead end)`);
    for (const intent of node.intents || []) {
      const where = `${id}.${intent.id}`;
      if (!intent.id) e(`${id}: intent without id`);
      if (!Array.isArray(intent.requires) || !intent.requires.length)
        e(`${where}: requires at least one slot`);
      for (const r of intent.requires || []) if (!slots[r]) e(`${where}: unknown slot ${r}`);
      for (const r of intent.slots || []) if (!slots[r]) e(`${where}: unknown slot ${r}`);
      for (const [r, v] of Object.entries(intent.equals || {}))
        if (!slots[r]?.values?.[v]) e(`${where}: equals ${r}=${v} is not a value of that slot`);
      if (!Array.isArray(intent.examples) || intent.examples.length < 3)
        e(`${where}: at least three examples`);
      if (!isPair(intent.reply)) e(`${where}.reply needs en and es`);
      if (intent.next !== "end" && !nodes[intent.next])
        e(`${where}: next ${intent.next} is not a node`);
    }
  }
  // Placeholders name real slots.
  const texts = [
    ...characterCopy(scene),
    ...Object.entries(nodes).flatMap(([id, n]) => [
      ...FRAME_LEVELS.flatMap((l) =>
        (n.frames?.[l] || []).map((f) => ({ where: `${id}.frames.${l}`, text: f })),
      ),
      { where: `${id}.model.en`, text: n.model?.en || "" },
      { where: `${id}.model.es`, text: n.model?.es || "" },
    ]),
  ];
  for (const { where, text } of texts)
    for (const m of String(text).matchAll(/\{(\w+)\}/g))
      if (!slots[m[1]]) e(`${where}: {${m[1]}} is not a slot`);
  // Every node is reachable from the start, and every node can reach the end.
  const reach = new Set();
  const stack = [scene.start];
  while (stack.length) {
    const id = stack.pop();
    if (!nodes[id] || reach.has(id)) continue;
    reach.add(id);
    for (const i of nodes[id].intents || []) if (i.next !== "end") stack.push(i.next);
  }
  for (const id of Object.keys(nodes)) if (!reach.has(id)) e(`${id} is unreachable`);
  const ends = new Set();
  let grew = true;
  while (grew) {
    grew = false;
    for (const [id, n] of Object.entries(nodes))
      if (!ends.has(id) && (n.intents || []).some((i) => i.next === "end" || ends.has(i.next))) {
        ends.add(id);
        grew = true;
      }
  }
  for (const id of Object.keys(nodes)) if (!ends.has(id)) e(`${id} cannot reach the end`);
  for (const { where, text } of characterCopy(scene)) {
    if (PERSONAL_INFO.test(text)) e(`${where}: asks for personal information`);
    if (SCORE_WORDS.test(text)) e(`${where}: score or "wrong" wording`);
  }
  return { ok: !errors.length, errors };
}
