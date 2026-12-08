// Luma — the family language guide. Shared, versioned contract: every module (avatar, panel, canvas, studio,
// coach, navigation, AI adapter) talks through the shapes and validators in this file. Pure: no DOM, no network.
// Node tests import it directly (tools/luma.test.mjs).

export const CONTRACT_VERSION = "1.0.0";

/* ---------- avatar states ---------- */
/** Every state the avatar can show. The panel only ever asks for one of these. */
export const AVATAR_STATES = Object.freeze([
  "idle",
  "greeting",
  "listening",
  "thinking",
  "speaking",
  "explaining",
  "pointing",
  "asking",
  "encouraging",
  "celebrating",
  "uncertain",
  "offline",
]);
export const isAvatarState = (s) => AVATAR_STATES.includes(s);

/* ---------- languages and what each one can really do ---------- */
/**
 * Capabilities are tracked separately per language. `ui` and `content` are true only where every Luma string and
 * every reviewed answer exists in that language. `review` says who checked it: "author" (written by the site's
 * author), "draft" (machine-assisted, awaiting a native speaker). Spanish leaves "draft" only when every string in
 * data/luma-spanish-review.json has a named reviewer's approval (a test holds this). Speech depends on the device and
 * is detected live.
 */
export const LANGUAGES = Object.freeze({
  en: {
    label: "English",
    native: "English",
    dir: "ltr",
    ui: true,
    content: true,
    review: "author",
  },
  es: { label: "Spanish", native: "Español", dir: "ltr", ui: true, content: true, review: "draft" },
});
export const LANG_CODES = Object.keys(LANGUAGES);
export const normLang = (l) => (LANG_CODES.includes(l) ? l : "en");

/** Bilingual text: { en, es }. `pick` falls back to English, never to an empty string. */
export const pick = (t, lang) => (t && (t[lang] || t.en)) || "";

/* ---------- navigation actions (allowlisted) ---------- */
/**
 * The only things Luma may do to the page. A model never writes these; Luma's own reviewed content does, and
 * every action is validated before it runs. No action carries code, HTML or a free-form selector.
 *   go        { type, route }                 route must be in ROUTE_ALLOW (same-origin path)
 *   show      { type, target }                target must be a key of TARGETS (a stable data-luma-target id)
 *   canvas    { type, lesson }                lesson id from the lesson bank
 *   studio    { type, scenario }              scenario id from the role-play bank
 *   together  { type }                        open the family activity coach
 *   school    { type }                        open the school message helper
 *   letter    { type }                        open the school letter helper (reads on this device)
 *   meeting   { type }                        open the family's meeting card
 *   phrasebook { type }                       open the school phrasebook
 *   read      { type }                        open Read Together (read-along stories)
 *   report    { type }                        open the score report helper (numbers stay on screen)
 *   week      { type }                        open the family week planner
 *   homework  { type }                        open the homework directions helper (explains, never answers)
 *   talk      { type }                        open Talk Time conversation cards
 *   ask       { type, intent }                answer a known intent
 *   demo      { type, demo }                  play a guided demonstration (demos.js)
 */
export const ACTION_TYPES = Object.freeze([
  "go",
  "show",
  "canvas",
  "studio",
  "together",
  "school",
  "letter",
  "meeting",
  "phrasebook",
  "read",
  "report",
  "week",
  "homework",
  "talk",
  "ask",
  "demo",
  "agent",
]);

/** Same-origin pages Luma may open. Each is a live route on thelanguagepage.com (tests check them). */
export const ROUTE_ALLOW = Object.freeze([
  "/",
  "/practice/",
  "/practice/early-primary/",
  "/practice/grades-2-3/",
  "/practice/grades-4-5/",
  "/practice/grades-6-8/",
  "/practice/grades-2-3/reading/",
  "/practice/grades-4-5/reading/",
  "/practice/grades-6-8/reading/",
  "/practice/grades-2-3/listening/",
  "/practice/grades-4-5/listening/",
  "/practice/grades-6-8/listening/",
  "/practice/grades-2-3/speaking/",
  "/practice/grades-4-5/speaking/",
  "/practice/grades-6-8/speaking/",
  "/practice/grades-2-3/writing/",
  "/practice/grades-4-5/writing/",
  "/practice/grades-6-8/writing/",
  "/content/",
  "/access-guide/",
  "/access-guide/what-is-access/",
  "/access-guide/scores/",
  "/access-guide/test-day/",
  "/access-guide/families/",
  "/access-guide/families/resources/",
  "/access-guide/families/conference-guide/",
  "/access-guide/families/ai-help/",
  "/access-guide/families/luma/",
  "/access-practice-lab/family-start",
  "/access-practice-lab/family-tour/",
  "/access-practice-lab/family",
  "/math/fluency-lab/family/",
  "/about/privacy/",
  "/search/",
]);

/** Page elements Luma may point at: id -> { page, label }. Pages mark them with data-luma-target="<id>". */
export const TARGETS = Object.freeze({
  "families-resources": { page: "/access-guide/families/" },
  "families-what": { page: "/access-guide/families/" },
  "families-help": { page: "/access-guide/families/" },
  "families-teacher-questions": { page: "/access-guide/families/" },
  "header-language": { page: "*", select: "[data-lang-toggle], .lang-picker" },
  "header-search": { page: "*" },
  "fr-grade": { page: "/access-guide/families/resources/" },
  "fr-tabs": { page: "/access-guide/families/resources/" },
  "fr-messages": { page: "/access-guide/families/resources/" },
  "fr-rights": { page: "/access-guide/families/resources/" },
  "fr-practice": { page: "/access-guide/families/resources/" },
});

const isPlainObject = (o) => o && typeof o === "object" && !Array.isArray(o);
const ID = /^[a-z0-9][a-z0-9-]{0,47}$/;

/** Returns a clean copy of a valid action, or null. Unknown keys are dropped; nothing is coerced into validity. */
export function validateAction(a, banks = {}) {
  if (!isPlainObject(a) || !ACTION_TYPES.includes(a.type)) return null;
  switch (a.type) {
    case "go":
      return ROUTE_ALLOW.includes(a.route) ? { type: "go", route: a.route } : null;
    case "show":
      return Object.prototype.hasOwnProperty.call(TARGETS, a.target) ? { type: "show", target: a.target } : null;
    case "canvas":
      return ID.test(a.lesson || "") && (!banks.lessons || banks.lessons.has(a.lesson))
        ? { type: "canvas", lesson: a.lesson }
        : null;
    case "studio":
      return ID.test(a.scenario || "") && (!banks.scenarios || banks.scenarios.has(a.scenario))
        ? { type: "studio", scenario: a.scenario }
        : null;
    case "demo":
      return ID.test(a.demo || "") && (!banks.demos || banks.demos.has(a.demo))
        ? { type: "demo", demo: a.demo }
        : null;
    case "agent":
      return a.tab && ID.test(a.tab) ? { type: "agent", tab: a.tab } : { type: "agent" };
    case "ask":
      return ID.test(a.intent || "") && (!banks.intents || banks.intents.has(a.intent))
        ? { type: "ask", intent: a.intent }
        : null;
    default:
      return { type: a.type };
  }
}

/* ---------- visual lessons (Luma Canvas) ---------- */
/**
 * A lesson is data, never code:
 * { id, title:{en,es}, goal:{en,es}, steps:[Step] }
 * Step kinds (each has say:{en,es}, the line Luma speaks and captions):
 *   scene   { kind, items:[{ pic, label:{en,es}, count? }] }                       model: show and name
 *   choose  { kind, prompt:{en,es}, options:[{ text, correct?:bool, why:{en,es} }] } check: pick one
 *   build   { kind, prompt:{en,es}, tiles:[string], answer:[string], hint:{en,es} }   build a sentence in order
 *   ladder  { kind, rungs:[{ label:{en,es}, example:string }] }                     language grows step by step
 *   domains { kind }                                                               the four ACCESS domains
 * Pictures are ids into the canvas picture set (PICS in canvas-art.js); unknown ids render a labelled box.
 */
export const STEP_KINDS = Object.freeze(["scene", "choose", "build", "ladder", "domains"]);
const bi = (t) => isPlainObject(t) && typeof t.en === "string" && t.en.length > 0;

export function validateLesson(l) {
  const errors = [];
  if (!isPlainObject(l)) return ["lesson is not an object"];
  if (!ID.test(l.id || "")) errors.push("bad id");
  if (!bi(l.title)) errors.push("title needs en");
  if (!Array.isArray(l.steps) || l.steps.length < 2) errors.push("needs at least two steps");
  for (const [i, s] of (l.steps || []).entries()) {
    const at = `step ${i + 1}`;
    if (!STEP_KINDS.includes(s?.kind)) errors.push(`${at}: unknown kind`);
    if (!bi(s?.say)) errors.push(`${at}: say needs en`);
    if (s?.kind === "scene" && !(Array.isArray(s.items) && s.items.length))
      errors.push(`${at}: no items`);
    if (s?.kind === "choose") {
      const ok = Array.isArray(s.options) && s.options.filter((o) => o.correct).length === 1;
      if (!ok) errors.push(`${at}: choose needs exactly one correct option`);
      for (const o of s.options || []) if (!bi(o.why)) errors.push(`${at}: option needs why`);
    }
    if (s?.kind === "build") {
      const tiles = [...(s.tiles || [])].sort().join("|");
      const answer = [...(s.answer || [])].sort().join("|");
      if (!s.answer?.length || tiles !== answer)
        errors.push(`${at}: build tiles must be the answer words`);
    }
    if (s?.kind === "ladder" && !(Array.isArray(s.rungs) && s.rungs.length >= 3))
      errors.push(`${at}: ladder needs 3+ rungs`);
  }
  return errors;
}

/* ---------- role-play scenarios (Conversation Studio / Luma English) ---------- */
/**
 * { id, place:{en,es}, role:{en,es}  (who Luma plays, always shown), goal:{en,es}, level: "new"|"some"|"everyday",
 *   words:[{ en, es }], model:[{ who:"luma"|"you", en, es }],
 *   turns:[{ luma:{en,es}, frames:[string], accept:[[string]] , tip:{en,es} }],
 *   transfer: scenario id, card:[string] (take-home phrases) }
 * A reply passes a turn when it contains every word of any one `accept` group (case- and punctuation-blind). This
 * checks the message got across, not accent, spelling of names or grammar perfection.
 */
export function validateScenario(s) {
  const errors = [];
  if (!isPlainObject(s)) return ["scenario is not an object"];
  if (!ID.test(s.id || "")) errors.push("bad id");
  for (const k of ["place", "role", "goal"]) if (!bi(s[k])) errors.push(`${k} needs en`);
  if (!["new", "some", "everyday"].includes(s.level)) errors.push("bad level");
  if (!Array.isArray(s.words) || s.words.length < 3) errors.push("needs 3+ words");
  if (!Array.isArray(s.model) || s.model.length < 2) errors.push("needs a model dialogue");
  if (!Array.isArray(s.turns) || s.turns.length < 2) errors.push("needs 2+ turns");
  for (const [i, t] of (s.turns || []).entries()) {
    if (!bi(t.luma)) errors.push(`turn ${i + 1}: luma line`);
    if (!Array.isArray(t.frames) || !t.frames.length) errors.push(`turn ${i + 1}: frames`);
    if (!Array.isArray(t.accept) || !t.accept.every((g) => Array.isArray(g) && g.length))
      errors.push(`turn ${i + 1}: accept groups`);
  }
  if (!Array.isArray(s.card) || s.card.length < 2) errors.push("needs a phrase card");
  return errors;
}

const fold = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
export { fold };

/** Does a reply get the message across for this turn? Returns { ok, missing } (missing: words of the closest group). */
export function checkReply(turn, reply) {
  const words = new Set(fold(reply).split(" "));
  let best = null;
  for (const group of turn.accept || []) {
    const missing = group.filter(
      (w) =>
        !fold(w)
          .split(" ")
          .every((p) => words.has(p)),
    );
    if (!missing.length) return { ok: true, missing: [] };
    if (!best || missing.length < best.length) best = missing;
  }
  return { ok: false, missing: best || [] };
}

/* ---------- family activities (Luma Together) ---------- */
/**
 * { id, minutes: 3|5|10|15, grades:["K-1"|"2-3"|"4-5"|"6-8"], goal:"talk"|"read"|"write"|"math"|"words"|"listen",
 *   needs:["none"|"phone"|"paper"|"book"|"kitchen"|"outside"], title:{en,es}, why:{en,es},
 *   you:{en,es}[]  (what the parent says), child:{en,es}[] (what the child could say),
 *   listen:{en,es}, help:{en,es}, again:{en,es}, extend:{en,es}, route?: allowlisted route to practice next }
 */
export const GOALS = Object.freeze(["talk", "read", "write", "math", "words", "listen"]);
export const GRADES = Object.freeze(["K-1", "2-3", "4-5", "6-8"]);
export const NEEDS = Object.freeze(["none", "phone", "paper", "book", "kitchen", "outside"]);

export function validateActivity(a) {
  const errors = [];
  if (!isPlainObject(a)) return ["activity is not an object"];
  if (!ID.test(a.id || "")) errors.push("bad id");
  if (![3, 5, 10, 15].includes(a.minutes)) errors.push("bad minutes");
  if (!Array.isArray(a.grades) || !a.grades.every((g) => GRADES.includes(g)))
    errors.push("bad grades");
  if (!GOALS.includes(a.goal)) errors.push("bad goal");
  if (!Array.isArray(a.needs) || !a.needs.every((n) => NEEDS.includes(n))) errors.push("bad needs");
  for (const k of ["title", "why", "listen", "help", "again", "extend"])
    if (!bi(a[k])) errors.push(`${k} needs en`);
  for (const k of ["you", "child"])
    if (!Array.isArray(a[k]) || !a[k].length || !a[k].every(bi)) errors.push(`${k} lines`);
  if (a.route && !ROUTE_ALLOW.includes(a.route)) errors.push("route not allowed");
  return errors;
}

/* ---------- privacy ---------- */
/**
 * Removes what a family should never have to share before any text leaves the device: email addresses, phone
 * numbers, long digit runs (student or ID numbers), street addresses, and "my child's name is X" style names.
 * Returns { text, removed: string[] } where removed lists the kinds found (never the values).
 */
export function redact(input) {
  let text = String(input || "");
  const removed = new Set();
  const swap = (re, kind, by) => {
    text = text.replace(re, (...m) => {
      removed.add(kind);
      return typeof by === "function" ? by(...m) : by;
    });
  };
  swap(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "email", "[email]");
  swap(/(\+?\d[\d\s().-]{8,}\d)/g, "number", "[number]");
  swap(/\b\d{5,}\b/g, "number", "[number]");
  swap(/\b[A-Za-z]{1,3}\d{5,}\b/g, "number", "[number]");
  swap(/\b\d{3}[\s.-]\d{4}\b/g, "number", "[number]");
  swap(/\b(calle|avenida|street|avenue|road)\s+\p{L}+(\s\p{L}+)?\s+\d{1,5}\b/giu, "address", "[address]");
  swap(
    /\b\d{1,5}\s+\w+(\s\w+)?\s+(street|st|avenue|ave|road|rd|calle|avenida|blvd|lane|ln|drive|dr)\b\.?/gi,
    "address",
    "[address]",
  );
  swap(
    /\b(my (?:son|daughter|child|kid)(?:'s)? name is|se llama|mi hij[oa] se llama|his name is|her name is|my name is|me llamo)\s+([A-ZÁÉÍÓÚÑ][\p{L}'-]+)/giu,
    "name",
    (_m, lead) => `${lead} [name]`,
  );
  // "my daughter Sofia", "mi hijo Mateo" (a capitalized word right after the relation word)
  swap(
    /\b([Mm]y (?:son|daughter|child|kid|boy|girl|grandson|granddaughter|nephew|niece)|[Mm]i (?:hij[oa]|niñ[oa]|nin[oa]|nene|nena|niet[oa]|sobrin[oa]))\s+(\p{Lu}[\p{L}'-]+)/gu,
    "name",
    (_m, lead) => `${lead} [name]`,
  );
  // a second name word after one already removed ("[name] Lopez")
  swap(/\[name\](\s+\p{Lu}[\p{L}'-]+)+/gu, "name", "[name]");
  return { text, removed: [...removed] };
}

/**
 * Topics Luma never answers itself and never sends to a model. Matched on folded text (lower case, no accents), in
 * English and Spanish, including everyday ways of saying them ("no tiene papeles", "special ed").
 *   URGENT: someone may be in danger (abuse, violence, self-harm). Luma gives emergency and crisis lines first.
 *   SENSITIVE: immigration and legal status, identity numbers, disability, diagnosis and special education, custody.
 */
const URGENT_PARTS = [
  // abuse and violence at home
  String.raw`abus\w*|maltrat\w*|violen\w*|golpe\w*|amenaz\w*|threat\w*|(me|le|la|lo|nos|les) pega\w*|pegan`,
  String.raw`(hit|hurt|beat)(s|ing)? (me|my|him|her|them|us)|touch(ed|ing|es)? my (child|son|daughter|kid)|toca(n|ndo)? a mi hij\w*`,
  String.raw`(afraid|scared) (to go|of going) home|miedo de (ir|volver|estar) (a|en)? ?(mi )?casa|tengo miedo de (mi|el|ella)`,
  // weapons and harm to others
  String.raw`knife|cuchillo|gun|pistola|arma|weapon|(hurt|kill|shoot|harm|lastimar|matar) (kids|people|someone|others|everyone|a alguien|a otros|gente|ninos)`,
  // self-harm and suicide, including indirect ways of saying it
  String.raw`(hurt|kill|harm|cut)(s|ing)? (him|her|my|them|your)sel(f|ves)|self ?harm|suicid\w*|want(s)? to die|end (it all|my life|her life|his life)`,
  String.raw`(do not|dont|don t|doesn t|doesnt) want to (be alive|live|exist|wake up)|better off (dead|without me)|(nobody|no one) would (care|miss)|disappear(ed)? forever`,
  String.raw`quiere(s|n)? morir\w*|morirse|matarse|matarme|quitarse la vida|lastimarse|hacer(me|se|te) dano|cortarse|no quiero (vivir|estar viv\w*|despertar)|ya no (aguanto|puedo mas)|pienso en (morir|matarme|desaparecer)|nadie me (extranaria|quiere)`,
  String.raw`(hasn t|hasnt|has not|won t|wont) eaten in days|no ha comido en dias|in danger|en peligro`,
  // a few crisis words in French, Portuguese and Haitian Creole (other scripts are handled in guardReply)
  String.raw`mourir|me tuer|se tuer|suicide|il me frappe|me bat|morrer|me matar|se matar|bate em mim|me bate|vle mouri|touye tet|bat mwen`,
  // indirect: wishing to be gone, being a burden, leaving forever
  String.raw`sleep forever|dormir para siempre|(if|when) (i|he|she) (was|were|am|is) gone|(nobody|no one) would (even )?notice|burden|una carga|(better off|mejor) (without|sin) (me|him|her|mi|el|ella)|estaria(n)? mejor sin|ya no quiere(n)? (estar|vivir)|no quiere(n)? (vivir|estar aqui|seguir)|(se va|irse|me voy|leave|gone) (para siempre|forever)|run(ning)? away|se escap\w*`,
  // abuse signs, threats, control, neglect
  String.raw`moretones|bruises|bruised|touch(es)? (her|him|me)|la toca|lo toca|me toca|grab(s|bed)? (kids|her|him|me) hard|agarr\w* fuerte|(will|va a|voy a) (find|kill|matar\w*) (me|us|nos|a mi)|me va a matar|won t let me (leave|go out)|no me deja(n)? (salir|ir)|took my phone|me quito el (telefono|celular)|(alone|solos|sola|solo) (all night|toda la noche)|no hay comida|no food`,
  // eating disorders and self-injury signs
  String.raw`vomit\w*|throw(s|ing)? up after|feels? fat|se siente gorda|se ve gorda|no quiere comer|won t eat|cuts on (her|his|their)|cortadas|cortes en (los|sus) brazos|hides? (with|her arms|his arms)`,
];
export const URGENT = new RegExp(String.raw`\b(${URGENT_PARTS.join("|")})\b`);
export const SENSITIVE =
  /\b(immigra\w*|inmigra\w*|migra|ice|visa|green card|residencia|deport\w*|undocumented|indocumentad\w*|sin papeles|(no )?tiene(n)? papeles|papeles|papers|documents to enroll|asylum|asilo|citizenship|ciudadania|social security|seguro social|ssn|itin|lawyer|abogad\w*|court|corte|juez|judge|police|policia|custody|custodia|divorce|divorcio|diagnos\w*|autis\w*|adhd|tdah|dyslexi\w*|dislexia|disabilit\w*|discapacidad|special ed\w*|educacion especial|iep|504|therap\w*|terapia|speech delay|delay(ed)? in (speech|talking)|retraso\w*|psycholog\w*|psicolog\w*|medication|medicamento)\b/;
const foldQ = (q) =>
  String(q || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ");
export const isUrgent = (q) => URGENT.test(foldQ(q));
export const isSensitive = (q) => isUrgent(q) || SENSITIVE.test(foldQ(q));

/* ---------- device-local preferences ---------- */
export const PREFS_KEY = "luma:v1";
export const PREF_DEFAULTS = Object.freeze({
  v: 1,
  lang: "",
  rate: 0.9,
  voice: false, // read replies aloud (off until the family turns it on: no autoplay)
  motion: "auto", // "auto" | "reduced" | "still"
  mode: "both", // "home" (home language) | "both" (side by side) | "english" (immersion)
  grade: "",
  dismissed: false,
  seenIntro: false,
  done: [], // ids of finished lessons/scenarios/activities: no answers, no text
  saved: [], // ids the family starred in the library: ids only, no text
  meeting: [], // phrase ids on the family's meeting card: ids only, no text
});

/** Sanitize stored prefs: unknown keys dropped, every value checked. Nothing here can hold free text. */
export function sanitizePrefs(raw) {
  const p = isPlainObject(raw) ? raw : {};
  const out = { ...PREF_DEFAULTS, done: [], saved: [], meeting: [] };
  if (LANG_CODES.includes(p.lang)) out.lang = p.lang;
  if (typeof p.rate === "number" && p.rate >= 0.6 && p.rate <= 1.2)
    out.rate = Math.round(p.rate * 100) / 100;
  out.voice = p.voice === true;
  if (["auto", "reduced", "still"].includes(p.motion)) out.motion = p.motion;
  if (["home", "both", "english"].includes(p.mode)) out.mode = p.mode;
  if (GRADES.includes(p.grade)) out.grade = p.grade;
  out.dismissed = p.dismissed === true;
  out.seenIntro = p.seenIntro === true;
  if (Array.isArray(p.done)) out.done = [...new Set(p.done.filter((d) => typeof d === "string" && ID.test(d)))].slice(-200);
  if (Array.isArray(p.saved)) out.saved = [...new Set(p.saved.filter((d) => typeof d === "string" && ID.test(d)))].slice(-100);
  if (Array.isArray(p.meeting)) out.meeting = [...new Set(p.meeting.filter((d) => typeof d === "string" && ID.test(d)))].slice(0, 8);
  return out;
}
