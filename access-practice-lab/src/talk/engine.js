// Talking Characters: the pure scene walker. No DOM, no network, no model.
//
// The promise this file keeps: the character never judges, scores or labels what a student says. A scene moves only
// by (a) the authored option the student picked, (b) the scene's neutral `open` node when they typed or recorded an
// answer (the same node whatever they typed or said), or (c) the "say it another way" and Hint controls, which leave
// the scene where it is. A typed reply is cleaned and shown back as the student's own bubble; it is never read for
// meaning, never put in a character line and never used as a bank slot.
import { defaultBank, pickUtterance } from "../level/utterances.js";

export const MAX_REPLY_CHARS = 200;
export const BANDS = Object.freeze(["3-5", "6-8"]);

// The bank has a few lines that claim the character heard, understood or graded something. With no speech recognition
// those claims would be false, so the scene never uses them: the picker is told to avoid every line that matches.
export const CLAIMS_TO_AVOID =
  /\bhear|\bheard|catch that|understand|did you say|doing well|good thinking|nice work|\bwell\b|great|almost|close\b|not yet|correct|right\b|wrong|welcome back/i;

const avoidFor = (fn, level) => defaultBank.variants(fn, level).filter((u) => CLAIMS_TO_AVOID.test(u.text)).map((u) => u.id);

/** One safe bank line as { en, es, id }. `rng` is injectable so tests are deterministic. */
export function bankLine(fn, level, { rng = Math.random, avoid = [] } = {}) {
  const u = pickUtterance({ fn, level, lang: "es", rng, avoid: [...avoidFor(fn, level), ...avoid] });
  return { id: u.id, en: u.text, es: u.bridge ?? u.text };
}

// Control, bidi-override and zero-width characters: they can hide text or reorder it on screen.
const isInvisible = (n) =>
  n < 32 || (n >= 127 && n <= 159) || (n >= 0x200b && n <= 0x200f) || (n >= 0x2028 && n <= 0x202e) || (n >= 0x2066 && n <= 0x2069) || n === 0xfeff;

/** Control characters out, markup out, spaces folded, capped. Returns { ok, text }. Never throws on any input. */
export function cleanReply(value) {
  if (typeof value !== "string") return { ok: false, text: "", reason: "not-text" };
  const text = [...value.normalize("NFC")]
    .map((c) => (isInvisible(c.codePointAt(0)) ? " " : c))
    .join("")
    .replace(/<[^>]*>?/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_REPLY_CHARS)
    .trim();
  return text ? { ok: true, text } : { ok: false, text: "", reason: "empty" };
}

const node = (scene, id) => scene.nodes[id];
const sayEntry = (scene, id) => ({ role: "character", source: "script", node: id, en: node(scene, id).say.en, es: node(scene, id).say.es });

/** A new run of a scene: the bank greeting, then the first scripted line. */
export function startScene(scene, { rng = Math.random } = {}) {
  const hello = bankLine("greet", scene.level, { rng });
  return {
    sceneId: scene.id,
    node: scene.start,
    ended: Boolean(node(scene, scene.start).end),
    tries: 0,
    hinted: false,
    log: [{ role: "character", source: "bank", fn: "greet", ...hello }, sayEntry(scene, scene.start)],
    path: [scene.start],
  };
}

const withLog = (state, entries, patch = {}) => ({ ...state, ...patch, log: [...state.log, ...entries] });
const arrive = (scene, state, next, entries) => {
  const target = node(scene, next);
  const log = [...entries, sayEntry(scene, next)];
  return { ...state, node: next, ended: Boolean(target.end), tries: 0, hinted: false, log: [...state.log, ...log], path: [...state.path, next] };
};

/** The student picked one authored sentence frame. An unknown option id is refused and changes nothing. */
export function choose(scene, state, optionId) {
  const here = node(scene, state.node);
  const picked = here?.options?.find((o) => o.id === optionId);
  if (state.ended || !picked) return { ...state, error: "unknown-option" };
  return arrive(scene, state, picked.next, [{ role: "student", mode: "frame", en: picked.en, es: picked.es }]);
}

/** The student typed or recorded an answer. Where it goes never depends on what it was. */
export function reply(scene, state, mode, text = "") {
  const here = node(scene, state.node);
  if (state.ended || !here?.open) return { ...state, error: "no-open-node" };
  if (mode === "typed") {
    const clean = cleanReply(text);
    if (!clean.ok) return { ...state, error: clean.reason };
    return arrive(scene, state, here.open, [{ role: "student", mode: "typed", text: clean.text }]);
  }
  if (mode === "voice") return arrive(scene, state, here.open, [{ role: "student", mode: "voice" }]);
  return { ...state, error: "unknown-mode" };
}

/**
 * "Say it another way" / "try again": the character asks for another try with a line that claims nothing, and the scene
 * stays on the same node. From the second try on it adds an effort-only encouragement.
 */
export function again(scene, state, { rng = Math.random } = {}) {
  if (state.ended) return { ...state, error: "ended" };
  const entries = [{ role: "character", source: "bank", fn: "clarify", ...bankLine("clarify", scene.level, { rng }) }];
  if (state.tries >= 1) entries.push({ role: "character", source: "bank", fn: "encourage", ...bankLine("encourage", scene.level, { rng }) });
  return withLog(state, entries, { tries: state.tries + 1 });
}

/** The node's authored hint. A node without one has no Hint button, so this only refuses. */
export function hint(scene, state) {
  const h = node(scene, state.node)?.hint;
  if (state.ended || !h) return { ...state, error: "no-hint" };
  return withLog(state, [{ role: "character", source: "script", fn: "hint", en: h.en, es: h.es }], { hinted: true });
}

/** The closing bank line shown with the end-of-scene buttons. */
export const closingLine = (scene, opts) => ({ fn: "move_on", ...bankLine("move_on", scene.level, opts) });

// ---- the checker: used by tools/talk-characters.test.mjs and shipped so a broken scene can be refused at load ------

const same = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();

/** Every problem in one scene, as strings. An empty list means the graph and the text are sound. */
export function sceneProblems(scene, characters) {
  const out = [];
  const at = (id, msg) => out.push(`${scene.id}/${id}: ${msg}`);
  if (!characters[scene.character]) out.push(`${scene.id}: unknown character ${scene.character}`);
  if (!BANDS.includes(scene.band)) out.push(`${scene.id}: band ${scene.band}`);
  if (!Number.isInteger(scene.level) || scene.level < 1 || scene.level > 6) out.push(`${scene.id}: level ${scene.level}`);
  for (const k of ["title", "setting"]) if (!scene[k]?.en || !scene[k]?.es || same(scene[k].en, scene[k].es)) out.push(`${scene.id}: ${k} needs English and a different Spanish`);
  const nodes = scene.nodes ?? {};
  if (!nodes[scene.start]) out.push(`${scene.id}: start node ${scene.start} is missing`);
  const pair = (id, label, p) => {
    if (!p || typeof p.en !== "string" || typeof p.es !== "string" || !p.en.trim() || !p.es.trim()) at(id, `${label} needs English and Spanish`);
    else if (same(p.en, p.es) && /[a-z]{4}/i.test(p.en)) at(id, `${label} Spanish is a copy of the English`);
  };
  const edges = {};
  for (const [id, n] of Object.entries(nodes)) {
    pair(id, "say", n.say);
    if (n.hint) pair(id, "hint", n.hint);
    const next = [];
    if (n.end) {
      if (n.options || n.open) at(id, "an end node has no options or open node");
    } else {
      const opts = n.options ?? [];
      if (opts.length < 1 || opts.length > 3) at(id, `needs 1 to 3 options, has ${opts.length}`);
      const seen = new Set();
      for (const o of opts) {
        if (!o.id || seen.has(o.id)) at(id, `option id ${o.id} is missing or repeated`);
        seen.add(o.id);
        pair(id, `option ${o.id}`, o);
        if (!nodes[o.next]) at(id, `option ${o.id} goes to missing node ${o.next}`);
        else next.push(o.next);
      }
      if (n.open !== undefined) {
        if (!nodes[n.open]) at(id, `open goes to missing node ${n.open}`);
        else next.push(n.open);
      }
    }
    edges[id] = next;
  }
  // Reachable from start, and an end node reachable from every node.
  const reach = new Set();
  const walk = [scene.start];
  while (walk.length) {
    const id = walk.pop();
    if (reach.has(id) || !nodes[id]) continue;
    reach.add(id);
    walk.push(...(edges[id] ?? []));
  }
  for (const id of Object.keys(nodes)) if (!reach.has(id)) at(id, "unreachable from the start");
  const canEnd = new Set(Object.keys(nodes).filter((id) => nodes[id].end));
  for (let grew = true; grew; ) {
    grew = false;
    for (const [id, outs] of Object.entries(edges)) if (!canEnd.has(id) && outs.some((n) => canEnd.has(n))) (canEnd.add(id), (grew = true));
  }
  for (const id of Object.keys(nodes)) if (!canEnd.has(id)) at(id, "no way to reach an ending from here");
  if (!Object.values(nodes).some((n) => n.end)) out.push(`${scene.id}: no ending`);
  return out;
}

export const scenesProblems = (scenes, characters) => {
  const ids = new Set();
  const out = scenes.flatMap((s) => (ids.has(s.id) ? [`${s.id}: duplicate scene id`] : (ids.add(s.id), sceneProblems(s, characters))));
  return out;
};

// ---- progress: only which scenes were finished, and the day. No names, no replies, no recordings -------------------

export const PROGRESS_FIELD = "talkScenes";

/** { sceneId: "YYYY-MM-DD" } for known scenes only, whatever was in storage. */
export function cleanProgress(raw, knownIds) {
  const out = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const id of knownIds) {
    const day = raw[id];
    if (typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day)) out[id] = day;
  }
  return out;
}
