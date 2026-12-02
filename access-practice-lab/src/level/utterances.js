// Authored utterance banks: what a talking character, caption helper or prompt may say, by WIDA level (1-6) and
// function. A model never writes these lines at run time; the picker only chooses among authored text, fills named
// slots with text it has checked, and returns the home-language bridge when one exists.
// Data: content/utterances/en.json and <lang>.json (content-schema v2 blocks, reviewed through the review pipeline).
// Machine-assisted Spanish stays "draft-unreviewed"; a model can never approve (shared/content-schema/review-rules.js).
import { BANKS } from "./utterances.generated.js";

export const FUNCTIONS = Object.freeze(["greet", "ask", "clarify", "encourage", "hint", "correct_gently", "move_on"]);
/** `correct` is the name used in docs/build-plan.md section 10; it means correct_gently. */
export const FUNCTION_ALIASES = Object.freeze({ correct: "correct_gently" });
export const SLOT_MAX_CHARS = 40;
export const SLOT_MAX_WORDS = 4;
// Letters and numbers from any script, with inner spaces, apostrophes and hyphens. No markup, punctuation runs,
// braces, slashes, or control characters: a slot is one short word or phrase, never a sentence or HTML.
const SAFE_SLOT = /^[\p{L}\p{N}](?:[\p{L}\p{N}'’ -]*[\p{L}\p{N}])?$/u;
const SLOT_TOKEN = /\{(\w+)\}/g;

/** The cleaned slot text, or null when it is not safe to speak or show. */
export function safeSlot(value) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).normalize("NFC").replace(/\s+/g, " ").trim();
  if (!text || text.length > SLOT_MAX_CHARS || text.split(" ").length > SLOT_MAX_WORDS) return null;
  return SAFE_SLOT.test(text) && !/(?:--|''|’’)/.test(text) ? text : null;
}

/** Small deterministic generator for tests and replayable sessions: seededRng(7)() -> number in [0, 1). */
export function seededRng(seed) {
  let a = Number(seed) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fill = (template, values) => template.replace(SLOT_TOKEN, (_, k) => values[k]);
const bridgeStatus = (blockStatus, item) =>
  blockStatus === "reviewed" ? "reviewed" : blockStatus === "draft" ? (item?.reviewStatus ?? "draft-unreviewed") : blockStatus;

/** A bank over any list of generated blocks (tests pass their own). */
export function createUtteranceBank(blocks) {
  const english = blocks.find((b) => b.lang === "en");
  if (!english?.content?.utterances) throw new Error("utterance bank needs an English block");
  const cells = new Map();
  for (const u of english.content.utterances) {
    const key = `${u.fn}:${u.level}`;
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(u);
  }
  const bridges = new Map(
    blocks
      .filter((b) => b.lang !== "en" && b.content?.bridges)
      .map((b) => [b.lang, { status: b.status, byId: new Map(b.content.bridges.map((x) => [x.id, x])) }]),
  );

  const variants = (fn, level) => cells.get(`${FUNCTION_ALIASES[fn] ?? fn}:${level}`) ?? [];

  /**
   * pick({ fn, level, slots, lang, rng, avoid }) -> { id, fn, level, text, bridge, bridgeLang, reviewStatus, fellBack, rejectedSlots }
   * `lang` is the home language for the bridge ("en" or a language with no bridge bank returns no bridge). Slots
   * are filled only with text that passes safeSlot(); an unsafe or missing slot makes the picker choose a line
   * that needs no such slot. `avoid` is a list of ids to skip while another line is available.
   */
  const pick = ({ fn, level, slots = {}, lang = "en", rng = Math.random, avoid = [] } = {}) => {
    const name = FUNCTION_ALIASES[fn] ?? fn;
    if (!FUNCTIONS.includes(name)) throw new TypeError(`unknown utterance function "${String(fn)}"`);
    if (!Number.isInteger(level) || level < 1 || level > 6) throw new RangeError(`level must be an integer from 1 to 6, got ${String(level)}`);
    if (typeof rng !== "function") throw new TypeError("rng must be a function returning a number in [0, 1)");
    const clean = {};
    const rejectedSlots = [];
    for (const [k, v] of Object.entries(slots ?? {})) {
      const ok = safeSlot(v);
      if (ok === null) rejectedSlots.push(k);
      else clean[k] = ok;
    }
    const usable = variants(name, level).filter((u) => u.slots.every((k) => k in clean));
    if (!usable.length) throw new Error(`no utterance for ${name} at level ${level} can be filled`);
    const fresh = usable.filter((u) => !avoid.includes(u.id));
    const pool = fresh.length ? fresh : usable;
    const r = Number(rng());
    const chosen = pool[Math.min(pool.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * pool.length)))];
    const home = bridges.get(lang);
    const item = home?.byId.get(chosen.id);
    return {
      id: chosen.id,
      fn: name,
      level,
      text: fill(chosen.text, clean),
      bridge: item ? fill(item.text, clean) : undefined,
      bridgeLang: item ? lang : undefined,
      reviewStatus: item ? bridgeStatus(home.status, item) : english.status,
      fellBack: rejectedSlots.length > 0,
      rejectedSlots,
    };
  };

  return Object.freeze({
    pick,
    variants,
    cellCount: () => cells.size,
    all: () => english.content.utterances,
    slotSamples: english.content.slotSamples,
    bridgeLangs: () => [...bridges.keys()],
    bridgeFor: (lang, id) => bridges.get(lang)?.byId.get(id) ?? null,
  });
}

export const defaultBank = createUtteranceBank(BANKS);
export const pickUtterance = (opts) => defaultBank.pick(opts);
