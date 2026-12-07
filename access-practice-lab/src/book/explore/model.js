// Story Explorer: the interactive-illustration layer for Book Studio books (/book-studio/explore).
// Pure and Node-testable. A book is data (src/book/explore/books.js): pages of text over a scene of actors (built-in
// Book Studio art or registered props), plus a few interactions at key moments. This module owns the contract
// (`validateExploreBook`), the checks every interaction uses, the hint ladder and the shadow model. The view
// (src/book/explore/view.js) only renders this state. Docs: access-practice-lab/BOOK-STUDIO.md, "Story Explorer".

export const BANDS = Object.freeze(["k-2", "3-5", "6-8"]);

/** Interaction kinds. `page` kinds sit on a page; `after` kinds are activities after reading. */
export const KINDS = Object.freeze({
  vocab: { where: "page", produce: false },
  action: { where: "page", produce: false },
  explore: { where: "page", produce: false },
  setting: { where: "page", produce: true },
  motivation: { where: "after", produce: true },
  cause: { where: "after", produce: false },
  sequence: { where: "after", produce: false },
  process: { where: "after", produce: false },
  concept: { where: "after", produce: true },
});

/** Picture motions a vocabulary word or a character action can play (CSS classes `bkx-m-<motion>`). */
export const MOTIONS = Object.freeze([
  "run",
  "sit",
  "hop",
  "wave",
  "nod",
  "glow",
  "move-left",
  "move-right",
  "shake",
  "grow",
]);

/** Most interactions one page may carry: key moments only, never every sentence. */
export const MAX_PER_PAGE = 2;

const isText = (t) =>
  !!t && typeof t.en === "string" && t.en.trim() && typeof t.es === "string" && t.es.trim();
const words = (s) =>
  String(s ?? "")
    .toLowerCase()
    .replace(/[“”"'’.,!?;:()]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

/** Every problem with an explorer book, as readable strings. An empty list means the book can be shown. */
export function validateExploreBook(book, { artKeys = null, propKeys = null } = {}) {
  const errs = [];
  const at = (where, msg) => errs.push(`${book?.id || "?"} ${where}: ${msg}`);
  if (!book || typeof book !== "object") return ["book: missing"];
  if (!/^[a-z0-9-]+$/.test(book.id || "")) at("id", "lowercase letters, digits and dashes");
  if (!BANDS.includes(book.band)) at("band", `one of ${BANDS.join(", ")}`);
  if (!isText(book.title)) at("title", "needs en and es");
  if (!book.source?.file || !book.source?.id)
    at("source", "name the in-repo text it reads (file and id)");
  const actors = book.actors || {};
  for (const [id, a] of Object.entries(actors)) {
    if (!isText(a.label)) at(`actor ${id}`, "label needs en and es");
    if (!!a.art === !!a.prop) at(`actor ${id}`, "exactly one of art or prop");
    if (a.art && artKeys && !artKeys.has(a.art)) at(`actor ${id}`, `unknown art "${a.art}"`);
    if (a.prop && propKeys && !propKeys.has(a.prop)) at(`actor ${id}`, `unknown prop "${a.prop}"`);
  }
  const pages = book.pages || [];
  if (pages.length < 4) at("pages", "at least 4 pages");
  const pageIds = new Set();
  let interactive = 0;
  pages.forEach((p, i) => {
    const where = `page ${p.id || i + 1}`;
    if (!p.id || pageIds.has(p.id)) at(where, "needs a unique id");
    pageIds.add(p.id);
    if (!isText(p.text)) at(where, "text needs en and es");
    if (p.scene?.bg && artKeys && !artKeys.has(p.scene.bg))
      at(where, `unknown background "${p.scene.bg}"`);
    for (const id of p.scene?.actors || [])
      if (!actors[id]) at(where, `scene uses unknown actor "${id}"`);
    const list = p.interactions || [];
    if (list.length > MAX_PER_PAGE)
      at(where, `at most ${MAX_PER_PAGE} interactions (key moments only)`);
    if (list.length) interactive++;
    for (const it of list) checkInteraction(it, { where, book, page: p, at, onPage: true });
  });
  if (pages.length && interactive >= pages.length)
    at("pages", "leave some pages without interactions");
  for (const it of book.activities || [])
    checkInteraction(it, { where: `activity ${it.id || it.kind}`, book, at, pageIds });
  const ids = [...pages.flatMap((p) => p.interactions || []), ...(book.activities || [])].map(
    (x) => x.id,
  );
  if (new Set(ids).size !== ids.length) at("interactions", "ids must be unique");
  return errs;
}

function checkInteraction(it, { where, book, page, at, onPage, pageIds }) {
  const spec = KINDS[it?.kind];
  const w = `${where} ${it?.id || it?.kind}`;
  if (!spec) return at(w, `unknown kind "${it?.kind}"`);
  if (!it.id) at(w, "needs an id");
  if ((spec.where === "page") !== !!onPage)
    at(w, `${it.kind} belongs ${spec.where === "page" ? "on a page" : "after reading"}`);
  const actorOk = (id) => !!book.actors?.[id] && (!page || (page.scene?.actors || []).includes(id));
  const hints = () => {
    if (!Array.isArray(it.hints) || it.hints.length < 2 || !it.hints.every(isText))
      at(w, "2 or more hints in en and es");
  };
  if (spec.produce && book.band !== "k-2" && !isText(it.frame))
    at(w, "a sentence frame (en and es) for grades 3-8");
  switch (it.kind) {
    case "vocab": {
      if (!it.word || !words(page?.text?.en).includes(String(it.word).toLowerCase()))
        at(w, `word "${it.word}" is not in the page text`);
      if (!actorOk(it.actor)) at(w, "acts on an actor in this scene");
      if (!MOTIONS.includes(it.motion)) at(w, `motion one of ${MOTIONS.join(", ")}`);
      if (!isText(it.say)) at(w, "say needs en and es");
      break;
    }
    case "action": {
      if (!actorOk(it.actor)) at(w, "acts on an actor in this scene");
      if (!MOTIONS.includes(it.motion)) at(w, "unknown motion");
      if (!isText(it.label) || !isText(it.say)) at(w, "label and say need en and es");
      break;
    }
    case "explore":
    case "setting": {
      const spots = it.spots || [];
      if (spots.length < 2) at(w, "2 or more spots");
      for (const s of spots) {
        if (!actorOk(s.actor)) at(w, `spot on unknown actor "${s.actor}"`);
        if (!isText(s.say)) at(w, "each spot needs say in en and es");
        if (it.kind === "setting" && !isText(s.word))
          at(w, "each setting spot names a describing word");
      }
      if (!isText(it.prompt)) at(w, "prompt needs en and es");
      break;
    }
    case "motivation": {
      if (!isText(it.question)) at(w, "question needs en and es");
      const ev = it.evidence || [];
      if (!ev.length || !ev.every((id) => pageIds?.has(id)))
        at(w, "evidence names pages of this book");
      if (ev.length >= (book.pages || []).length) at(w, "evidence cannot be every page");
      hints();
      break;
    }
    case "cause": {
      const pairs = it.pairs || [];
      if (pairs.length < 2) at(w, "2 or more cause → effect pairs");
      for (const p of pairs)
        if (!p.id || !isText(p.cause) || !isText(p.effect))
          at(w, "each pair needs id, cause, effect");
      hints();
      break;
    }
    case "sequence":
    case "process": {
      const items = it.items || [];
      if (items.length < 3) at(w, "3 or more items");
      if (new Set(items.map((x) => x.id)).size !== items.length) at(w, "item ids must be unique");
      for (const x of items) {
        if (!isText(x.text)) at(w, "each item needs text in en and es");
        if (x.page && !pageIds?.has(x.page)) at(w, `item points at unknown page "${x.page}"`);
      }
      if (!isText(it.prompt)) at(w, "prompt needs en and es");
      hints();
      break;
    }
    case "concept": {
      if (it.model !== "shadow") at(w, 'model must be "shadow" (the one concept model so far)');
      if (!isText(it.prompt)) at(w, "prompt needs en and es");
      const qs = it.questions || [];
      if (!qs.length) at(w, "1 or more questions");
      for (const q of qs) {
        if (typeof q.light !== "number" || q.light < 0 || q.light > 100)
          at(w, "question light 0-100");
        if (!["left", "right", "under"].includes(shadowFor(q.light ?? 50).side)) at(w, "bad light");
        if (!isText(q.ask)) at(w, "question ask needs en and es");
      }
      hints();
      break;
    }
  }
}

/** Order check for sequence and process: how many items sit in their place, and whether it is solved. */
export function checkOrder(correct, attempt) {
  if (!Array.isArray(correct) || !Array.isArray(attempt) || correct.length !== attempt.length)
    throw new Error("checkOrder: same-length id lists");
  const placed = attempt.map((id, i) => id === correct[i]);
  const inPlace = placed.filter(Boolean).length;
  return {
    solved: inPlace === correct.length,
    inPlace,
    total: correct.length,
    firstWrong: placed.indexOf(false),
  };
}

/** Cause → effect: `answer` maps a cause pair id to the effect pair id the learner linked. */
export function checkLinks(pairs, answer) {
  const linked = pairs.filter((p) => answer?.[p.id]);
  const right = linked.filter((p) => answer[p.id] === p.id).length;
  return { solved: right === pairs.length, right, linked: linked.length, total: pairs.length };
}

/** Evidence from the text: is the chosen page one that shows why? */
export const checkEvidence = (interaction, pageId) => (interaction.evidence || []).includes(pageId);

/** The hint for the nth miss (1-based). It stays on the last hint; it never prints the answer. */
export function hintFor(interaction, misses) {
  const list = interaction?.hints || [];
  if (!list.length || misses < 1) return null;
  return list[Math.min(misses, list.length) - 1];
}

const CONNECTIVES = [
  "because",
  "so",
  "since",
  "when",
  "then",
  "which",
  "porque",
  "entonces",
  "cuando",
  "así que",
  "ya que",
];

/**
 * Feedback on language a learner produced with a frame. Describes what is there (never a score or a level):
 * `empty`, `short` (under `min` words), `no-reason` (no because/so/when… where a reason is asked), `no-text-word`
 * (none of the `textWords` from the story), or `ok`.
 */
export function checkFrame(text, { min = 5, reason = true, textWords = [] } = {}) {
  const t = String(text ?? "").trim();
  if (!t) return { code: "empty" };
  const list = words(t);
  if (list.length < min) return { code: "short", count: list.length };
  const lower = ` ${t.toLowerCase()} `;
  if (reason && !CONNECTIVES.some((c) => lower.includes(` ${c} `))) return { code: "no-reason" };
  if (textWords.length && !textWords.some((w) => list.includes(String(w).toLowerCase())))
    return { code: "no-text-word" };
  return { code: "ok", count: list.length };
}

/** Deterministic shuffle that never returns the solved order (for 2+ items). */
export function shuffleIds(ids, seed = 1) {
  const out = [...ids];
  let s = seed >>> 0 || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  for (let tries = 0; tries < 20; tries++) {
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    if (out.length < 2 || out.some((id, i) => id !== ids[i])) return out;
  }
  return [...ids.slice(1), ids[0]];
}

/** Move one item up (-1) or down (+1); the keyboard and tap path for drag ordering. */
export function moveItem(order, id, delta) {
  const i = order.indexOf(id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const out = [...order];
  [out[i], out[j]] = [out[j], out[i]];
  return out;
}

// Shadow model. A lamp at height LAMP_H moves along x (0-100) above a table; a cup of height CUP_H stands at CUP_X.
// Light travels in straight lines, so the shadow of the cup's top falls where the line from the lamp through it
// meets the table (similar triangles): tip = lamp + (cup - lamp) * LAMP_H / (LAMP_H - CUP_H).
export const SHADOW = Object.freeze({ LAMP_H: 60, CUP_H: 20, CUP_X: 50, UNDER: 4 });

export function shadowFor(lightX) {
  const lx = Math.max(0, Math.min(100, Number(lightX) || 0));
  const { LAMP_H, CUP_H, CUP_X, UNDER } = SHADOW;
  const tip = lx + ((CUP_X - lx) * LAMP_H) / (LAMP_H - CUP_H);
  const length = Math.abs(tip - CUP_X);
  const side = length < UNDER ? "under" : tip < CUP_X ? "left" : "right";
  return { light: lx, tip: Math.round(tip * 10) / 10, length: Math.round(length * 10) / 10, side };
}

/** Where the learner said the shadow is, checked against the model. */
export const checkShadow = (lightX, side) => shadowFor(lightX).side === side;
