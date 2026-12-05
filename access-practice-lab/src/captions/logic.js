// Live captions, pure logic for the teacher and student views. No DOM, no network, no model.
//  - home-language help: ONLY an authored utterance-bank bridge or a glossary entry the teacher typed. Never a guess.
//  - "Say it again simpler": the level engine's authored rewrite rules, one level lower each press.
//  - on-device speech: the teacher's browser must say recognition runs on the device, or speech input stays off.
import { CAPTION_LIMITS } from "../../../shared/live-captions/contract.js";
import { simplify } from "../level/simplify.js";
import { defaultBank, safeSlot } from "../level/utterances.js";
import { supports } from "../level/languages.js";

const norm = (s) =>
  String(s ?? "")
    .normalize("NFC")
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, " ")
    .trim();
const bare = (s) => norm(s).replace(/[.!?]+$/u, "");
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

let templates = null;
function bankTemplates() {
  if (templates) return templates;
  templates = defaultBank.all().map((u) => {
    const slots = [];
    const source = reEsc(bare(u.text)).replace(/\\\{(\w+)\\\}|\{(\w+)\}/g, (_, a, b) => {
      slots.push(a || b);
      return "(.{1,40}?)";
    });
    return { id: u.id, slots, re: new RegExp(`^${source}$`, "u") };
  });
  return templates;
}

/**
 * The authored home-language line for one caption, or null. A line matches only when its English is exactly an
 * authored utterance (a slot may hold one short safe word or phrase). `reviewStatus` is never "reviewed" here
 * unless the bank's own block says so.
 */
export function authoredBridge(text, lang) {
  if (!lang || !supports(lang, "captions")) return null;
  const line = bare(text);
  for (const t of bankTemplates()) {
    const hit = t.re.exec(line);
    if (!hit) continue;
    const bridge = defaultBank.bridgeFor(lang, t.id);
    if (!bridge) continue;
    const slots = {};
    let ok = true;
    t.slots.forEach((k, i) => {
      const safe = safeSlot(hit[i + 1]);
      if (safe === null) ok = false;
      else slots[k] = safe;
    });
    if (!ok) continue;
    return {
      text: bridge.text.replace(/\{(\w+)\}/g, (m, k) => slots[k] ?? m),
      reviewStatus: bridge.reviewStatus || "draft-unreviewed",
    };
  }
  return null;
}

/** Glossary entries whose English term appears as whole words in the line, with the home word when one was supplied. */
export function glossaryHits(text, glossary, lang) {
  const line = ` ${norm(text).replace(/[^\p{L}\p{N}' -]+/gu, " ")} `;
  const hits = [];
  for (const g of Array.isArray(glossary) ? glossary : []) {
    if (!g || typeof g.term !== "string") continue;
    const term = norm(g.term);
    if (term && line.includes(` ${term} `))
      hits.push({ term: g.term, def: g.def || "", home: g.translations?.[lang] || "" });
  }
  return hits;
}

/**
 * What to show under one English caption for a student who chose a home language.
 * { kind: "bank" | "glossary" | "none", text?, terms?, reviewStatus? }. "none" means: say it is not available yet.
 */
export function homeHelp(text, glossary, lang) {
  if (!lang) return null;
  const bank = authoredBridge(text, lang);
  if (bank) return { kind: "bank", text: bank.text, reviewStatus: bank.reviewStatus };
  const terms = glossaryHits(text, glossary, lang).filter((h) => h.home);
  if (terms.length) return { kind: "glossary", terms, reviewStatus: "teacher-entered" };
  return { kind: "none" };
}

/** Targets for "Say it again simpler", one lower per press. */
export const SIMPLER_STEPS = Object.freeze([3, 2, 1]);

/** The rule-based simpler version of a line for press number `step` (0-based), or null when no rule changes it. */
export function simplerLine(text, step = 0) {
  const target = SIMPLER_STEPS[Math.min(Math.max(step, 0), SIMPLER_STEPS.length - 1)];
  try {
    const out = simplify(String(text ?? ""), target, { math: true });
    return out.changes.length && out.text && out.text !== text ? { text: out.text, target } : null;
  } catch {
    return null;
  }
}

/** Read a teacher's glossary box: one term per line, `term | short meaning | español`. Bad lines are reported, never guessed. */
export function parseGlossaryText(raw) {
  const glossary = [];
  const rejected = [];
  for (const row of String(raw ?? "").split(/\r?\n/)) {
    if (!row.trim()) continue;
    const [term = "", def = "", es = ""] = row.split("|").map((p) => p.replace(/\s+/g, " ").trim());
    const bad =
      !term ||
      term.length > CAPTION_LIMITS.maxTermChars ||
      def.length > CAPTION_LIMITS.maxDefChars ||
      es.length > CAPTION_LIMITS.maxTermChars;
    if (bad) {
      rejected.push(row.slice(0, 40));
      continue;
    }
    glossary.push({ term, ...(def ? { def } : {}), ...(es ? { translations: { es } } : {}) });
  }
  const clipped = glossary.slice(0, CAPTION_LIMITS.maxGlossaryTerms);
  if (glossary.length > clipped.length) rejected.push(`+${glossary.length - clipped.length} more`);
  return { glossary: clipped, rejected };
}

/** Marks a recognized phrase for the teacher's "check this" (the closed list in the contract). */
export function flagsFor(text, conf) {
  const flags = [];
  if (typeof conf === "number" && conf < 0.6) flags.push("low-confidence");
  if (String(text).trim().split(/\s+/).length < 2) flags.push("too-short");
  if (/\b(\w+)(?:\s+\1){3,}\b/i.test(text)) flags.push("repeat-loop");
  return flags;
}

/**
 * Cheap check that never touches the speech service: does this browser even expose the on-device controls?
 * Some builds crash the tab when `available()` is called, so the page calls onDeviceSpeech only when the teacher asks.
 * Returns { ok: false, reason } or { ok: true, SR } (controls present, pack not checked yet).
 */
export function speechControls(env = globalThis) {
  const SR = env.SpeechRecognition;
  if (!SR) return { ok: false, reason: "unsupported" };
  if (typeof SR.available !== "function" || !("processLocally" in (SR.prototype || {})))
    return { ok: false, reason: "no-local-mode" };
  return { ok: true, SR };
}

/**
 * Is speech recognition on THIS device? True only when the browser exposes the on-device controls
 * (`SpeechRecognition.available` and a `processLocally` property) AND reports a local English pack as available.
 * A plain webkitSpeechRecognition sends audio to a server, so anything less returns { ok: false } and the page
 * stays typed-only. `env` is injectable for tests. Call it only after the teacher asks (see speechControls).
 */
export async function onDeviceSpeech(env = globalThis, lang = "en-US") {
  const controls = speechControls(env);
  if (!controls.ok) return controls;
  const { SR } = controls;
  let state = "unavailable";
  try {
    state = await SR.available({ langs: [lang], processLocally: true });
  } catch {
    return { ok: false, reason: "no-local-mode" };
  }
  return state === "available"
    ? { ok: true, SR }
    : { ok: false, reason: state === "unavailable" ? "no-local-pack" : "pack-not-installed" };
}

/** Segments from a SpeechRecognition `result` event's new final results. Interim results are never sent. */
export function segmentsFromResults(results, from = 0) {
  const out = [];
  for (let i = from; i < (results?.length ?? 0); i++) {
    const r = results[i];
    if (!r?.isFinal) continue;
    const alt = r[0];
    const text = String(alt?.transcript ?? "").trim();
    if (text)
      out.push({
        text,
        conf: typeof alt.confidence === "number" && alt.confidence > 0 ? alt.confidence : null,
      });
  }
  return out;
}

/** Plain-language text for a failed caption call. `S` is the lab's string picker; `res` is a client result. */
export function captionErrorText(S, res) {
  const code = res?.error || "";
  if (res?.httpStatus === 0 || code === "offline")
    return S("No connection right now. Nothing was sent.", "No hay conexión ahora. No se envió nada.");
  if (res?.httpStatus === 503)
    return S(
      "Live captions need the class service, and it is not turned on for this site yet.",
      "Los subtítulos en vivo necesitan el servicio de clases, que aún no está activado en este sitio.",
    );
  if (res?.httpStatus === 401 || res?.httpStatus === 403)
    return S("The class passcode or sign-in was not accepted.", "No se aceptó el código de acceso ni el ingreso a la clase.");
  const map = {
    "room-not-open": S("The caption room is not open. Start it first.", "La sala de subtítulos no está abierta. Primero inícielo."),
    "room-not-live": S("The room is paused or ended.", "La sala está en pausa o terminó."),
    "too-many-segments": S("Too many lines too fast. Wait a few seconds.", "Demasiadas líneas muy rápido. Espere unos segundos."),
    "text-too-long": S("That line is too long.", "Esa línea es demasiado larga."),
    "empty-text": S("Type a line first.", "Primero escriba una línea."),
    "invalid-glossary": S("Check the word list: each line is term | meaning | español, up to 12 lines.", "Revise la lista de palabras: cada línea es término | significado | español, hasta 12 líneas."),
    "reply-too-soon": S("Wait a moment before sending another note.", "Espere un momento antes de enviar otra nota."),
    "room-busy": S("Your teacher already has many notes. Try again in a minute.", "Su docente ya tiene muchas notas. Intente de nuevo en un minuto."),
    "class-not-found": S("No class has that code.", "Ninguna clase tiene ese código."),
    "invalid-code": S("A class code has 6 letters and numbers.", "Un código de clase tiene 6 letras y números."),
  };
  return map[code] || S("Something went wrong. Nothing was saved.", "Algo salió mal. No se guardó nada.");
}
