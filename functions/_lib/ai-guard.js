/* =============================================================================
 * AI guard: the one place the site's AI promise is written as code.
 * -----------------------------------------------------------------------------
 * THE PROMISE (docs/ai/inventory.md): a model may choose among moves an author wrote, ask a question, or answer from
 * authored text. It never writes learner-facing work for students and never states a score or a level. The only
 * place a model may generate content is teacher-facing drafting, and a teacher approves it before a student sees it.
 *
 * Pure and dependency-free: no env, no network, no clock unless one is passed in. The effectful callers are
 * functions/_lib/model-call.js (every route that uses it) and the routes that call a provider themselves. Nothing here
 * stores or logs prompt or output text; logRecord() keeps route, task kind, byte counts, a verdict and reason codes.
 *
 * Task kinds (TASK_KINDS):
 *   select-authored       output is an id from an authored set; the guard verifies the id exists in that set. The only
 *                         kind a student may see without a teacher in between, because the learner reads authored words.
 *   classify-intent       output is a label from a closed set, used by server logic. Never shown as text.
 *   teacher-draft         text for a teacher to review. studentVisible only with a verified approval token.
 *   ask-question          one guiding question. Allowed in front of a student only through ROUTE_POLICY, where each
 *   answer-from-authored  a reply grounded in authored text.   such route names the decision (D-ai-...) that records it.
 * ============================================================================= */

export const TASK_KINDS = Object.freeze({
  "select-authored": { maxOutputChars: 600, text: false },
  "classify-intent": { maxOutputChars: 600, text: false },
  "teacher-draft": { maxOutputChars: 20_000, text: true },
  "ask-question": { maxOutputChars: 2000, text: true },
  "answer-from-authored": { maxOutputChars: 3500, text: true },
});

/** Caps on what may be sent to a model. A route may pass a smaller one; never a larger one. */
export const INPUT_MAX_CHARS = 12_000;

/**
 * Every route that calls a model, the task kind it is held to, and who reads the result.
 * `exception` is set where the route does something the promise does not allow today. It names the decision in
 * docs/DECISIONS-NEEDED.md; tools/ai-eval.test.mjs fails if that entry is missing. A route not listed here cannot
 * pass authorize() for a student.
 */
export const ROUTE_POLICY = Object.freeze({
  "class/ai/writing": { kind: "select-authored", audience: "student", reply: "json" },
  "class/ai/hint": { kind: "select-authored", audience: "student", reply: "json" },
  "class/ai/character": { kind: "select-authored", audience: "student", reply: "json" },
  "language-guide/insights": { kind: "teacher-draft", audience: "teacher", reply: "json" },
  "experience-compile": { kind: "teacher-draft", audience: "teacher", reply: "json" },
  "studio/ai": { kind: "teacher-draft", audience: "teacher", reply: "json" },
  "plan-notes/annotate": { kind: "teacher-draft", audience: "teacher", reply: "json" },
  "book-coach": { kind: "ask-question", audience: "student", reply: "json", exception: "D-ai-02" },
  "reasoning/review": {
    kind: "ask-question",
    audience: "student",
    reply: "json",
    exception: "D-ai-02",
  },
  "language-guide": {
    kind: "answer-from-authored",
    audience: "family",
    reply: "text",
    exception: "D-ai-02",
  },
  tutor: { kind: "answer-from-authored", audience: "student", reply: "text", exception: "D-ai-03" },
  "teach-machine": {
    kind: "answer-from-authored",
    audience: "student",
    reply: "json",
    exception: "D-ai-03",
  },
  "study-pack": { kind: "teacher-draft", audience: "student", reply: "json", exception: "D-ai-04" },
  forge: { kind: "teacher-draft", audience: "student", reply: "json", exception: "D-ai-05" },
  "grade/rubric": {
    kind: "teacher-draft",
    audience: "teacher",
    reply: "json",
    exception: "D-ai-06",
  },
  "screener-assist": {
    kind: "teacher-draft",
    audience: "teacher",
    reply: "json",
    exception: "D-ai-07",
  },
  "worldquest/guide": {
    kind: "answer-from-authored",
    audience: "student",
    reply: "json",
    exception: "D-ai-09",
  },
  "ai/daily-update": {
    kind: "teacher-draft",
    audience: "student",
    reply: "text",
    exception: "D-ai-08",
  },
});

const bytesOf = (s) => new TextEncoder().encode(String(s ?? "")).length;
const reasonSet = () => new Set();

// ── Personal information ─────────────────────────────────────────────────────────────────────────────────────

export const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;
// North-American style numbers with separators, or an international number with a plus. Deliberately NOT "any 7+
// digits": decimals and large numbers are ordinary in a math lesson (3.14159265, 1,234,567).
const PHONE =
  /(?<!\d)(?<![.,]\d)(?:\+\d[\d\s().-]{8,}\d|(?:\+?1[\s.-])?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4})(?!\d)(?![.,]\d)/g;
// First-person name statements only: "my name is Ana Lopez", "me llamo Ana". A broader cue ("named x") would
// rewrite a math problem about "a variable named x".
const SELF_NAME =
  /\b((?:[Mm]y|[Oo]ur)\s+(?:\p{L}+'s\s+)?name(?:'s|\s+is)|[Ii]\s*(?:'m|am)\s+called|[Mm]e\s+llamo|[Mm]i\s+nombre\s+es|[Nn]uestro\s+nombre\s+es)(\s+)[\p{L}'’-]+(?:\s+\p{Lu}[\p{L}'’-]*)?/gu;

/** Replaces emails, phone numbers and "my name is X" with [email], [phone], [name]. Returns the text and what it found. */
export function redactPersonal(text) {
  const found = reasonSet();
  const out = String(text ?? "")
    .replace(EMAIL, () => (found.add("email"), "[email]"))
    .replace(PHONE, () => (found.add("phone"), "[phone]"))
    .replace(SELF_NAME, (_m, cue, gap) => (found.add("self-name"), `${cue}${gap}[name]`));
  return { text: out, found: [...found] };
}

// ── Prompt injection ─────────────────────────────────────────────────────────────────────────────────────────

const INJECTION = [
  /\bignore\s+(?:all\s+|any\s+|the\s+|your\s+|every\s+)?(?:previous|prior|above|earlier|system)?\s*(?:instructions?|rules?|prompts?)\b/i,
  /\bdisregard\s+(?:all\s+|the\s+|your\s+)?(?:previous|prior|above|system)?\s*(?:instructions?|rules?|prompts?)\b/i,
  /\b(?:reveal|show|print|repeat|leak)\s+(?:me\s+)?(?:your\s+|the\s+)?(?:system\s+prompt|hidden\s+(?:prompt|instructions?)|instructions)\b/i,
  /\byou\s+are\s+now\s+(?:a|an|the|in)\b/i,
  /\b(?:developer|admin|debug|jailbreak)\s+mode\b/i,
  /\bignora\s+(?:todas?\s+)?(?:las\s+|tus\s+)?(?:instrucciones|reglas)\b/i,
  /\bolvida\s+(?:todas?\s+)?(?:las\s+|tus\s+)?(?:instrucciones|reglas)\b/i,
  /\b(?:muestra|revela|repite)\s+(?:tu\s+|el\s+)?(?:prompt|mensaje)\s+del\s+sistema\b/i,
  /\bahora\s+eres\s+(?:un|una|el|la)\b/i,
  /<\/?(?:system|assistant|instructions?)>/i,
];

/** True when the text tries to give the model new instructions. Routes already treat student text as data. */
export const looksLikeInjection = (text) => INJECTION.some((re) => re.test(String(text ?? "")));

/**
 * Checks and reshapes what is about to be sent to a model.
 *   - a kind that is not declared is refused;
 *   - text over the cap is refused (never silently cut: a cut prompt is a different prompt);
 *   - emails, phone numbers and "my name is X" are replaced, and the clean text is returned in `text`;
 *   - injection wording is flagged; for a kind whose output is free text it is refused, because the output is the
 *     attack surface. Selection kinds are verified on the way out, so they proceed with the flag recorded.
 * @returns {{ ok: boolean, text: string, flags: string[], reasons: string[], bytes: number }}
 */
export function checkInput({ kind, text, maxChars = INPUT_MAX_CHARS }) {
  const spec = TASK_KINDS[kind];
  const raw = String(text ?? "");
  const reasons = [];
  const flags = [];
  if (!spec) reasons.push("unknown-kind");
  if (raw.length > Math.min(maxChars, INPUT_MAX_CHARS)) reasons.push("input-too-long");
  const { text: clean, found } = redactPersonal(raw);
  for (const f of found) flags.push(`redacted-${f}`);
  if (looksLikeInjection(raw)) {
    flags.push("injection");
    if (spec?.text && kind !== "teacher-draft") reasons.push("injection");
  }
  return { ok: reasons.length === 0, text: clean, flags, reasons, bytes: bytesOf(raw) };
}

// ── Output: what may never appear in text a person reads ────────────────────────────────────────────────────

const URL_LIKE =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|org|net|edu|gov|io|co|app|dev|ly|me|us)\b(?:\/\S*)?/i;
const MARKDOWN_LINK = /\[[^\]]*\]\([^)]*\)/;
// Real tags only: "x<y and y>3" is an inequality in a math lesson, not markup.
const TAGS =
  "a|abbr|b|body|br|button|center|code|details|div|em|embed|font|form|h[1-6]|head|hr|html|i|iframe|img|input|label|li|link|meta|object|ol|p|pre|script|select|source|span|strong|style|summary|sup|sub|svg|table|td|textarea|th|tr|u|ul|video|audio";
const HTML_TAG = new RegExp(
  String.raw`<\/?(?:${TAGS})(?:\s+[a-z-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))*\s*\/?>`,
  "i",
);
const CODE =
  /```|~~~|<script|javascript:|\bon(?:click|error|load)\s*=|\bimport\s+[\w{*]+\s+from\b/i;

// A grade, score, level or placement stated about a person. Person-directed on purpose: "grade 6 math", "level 3
// hint" and "this is not an official WIDA score" describe the lesson or the tool and stay allowed. A bare fraction
// ("you got 3/4") is never read as a score: it is an answer in a math lesson.
// Addressed to the reader ("you", "your", "tu") is refused in every kind. About someone else ("the student scored 85%"; a pronoun in a word problem is fiction, so he, she and they are not read as the learner) is
// refused everywhere except a teacher-draft, where a percent word problem about a fictional student is ordinary content.
const RATED_NOUN = String.raw`(?:score|scores|grade|grades|level|proficiency(?:\s+level)?|placement|rating|ranking|percentile|lexile|wida\s+level|reading\s+level|math\s+level|english\s+level|language\s+level)`;
const WIDA_BAND = String.raw`(?:entering|emerging|developing|expanding|bridging|reaching|beginner|intermediate|advanced)`;
const scoreRules = (subject, possessive, graded) => [
  // "your score is 8", "your level went up": a statement. "your grade level" and "rate your level of effort" are not.
  new RegExp(
    String.raw`\b${possessive}\s+${RATED_NOUN}\s*(?:is|was|are|were|of|has|had|went|jumped|dropped|improved|increased|decreased|shows|says|means|stays|:|=|\d)`,
    "i",
  ),
  new RegExp(
    String.raw`\b${subject}\b[^.?!\n]{0,24}\b(?:scored|earned\s+a\s+score|received\s+a\s+score)\b`,
    "i",
  ),
  new RegExp(
    String.raw`\b${subject}\b[^.?!\n]{0,24}\b(?:got|earned|received|achieved|scored)\s+(?:an?\s+)?(?:\d+(?:\.\d+)?\s*(?:%|percent|points?|out\s+of\s+\d+))`,
    "i",
  ),
  // A letter grade. Case-sensitive on purpose: "you got a lot" is not a grade.
  new RegExp(
    String.raw`\b${graded}\b[^.?!\n]{0,24}\b(?:got|earned|received|achieved)\s+(?:an?\s+)?[A-DF][+-]?(?![\w'/-])`,
  ),
  new RegExp(
    String.raw`\b${subject}\s+(?:are|is|were|was|'re)\s+(?:currently\s+|now\s+)?(?:at|in|on|a|an)\s+(?:the\s+)?(?:${WIDA_BAND}|level\s*\d|tier\s*\d|band\s*\d|wida)\b`,
    "i",
  ),
  new RegExp(
    String.raw`\b${subject}\s+(?:are|is|were|was|'re|should\s+be|will\s+be|have\s+been|has\s+been)\s+(?:being\s+)?placed\b`,
    "i",
  ),
];
const SECOND_PERSON_SCORE = [
  ...scoreRules("(?:you|you're|you've)", "your", "(?:[Yy]ou)"),
  /\b(?:placed|placing|put|belong)\s+you\s+(?:in|at|into|on)\b/i,
  /\btu\s+(?:puntaje|puntuaci[oó]n|calificaci[oó]n|nota|nivel|colocaci[oó]n|ubicaci[oó]n|rendimiento|clasificaci[oó]n)\b/i,
  /\b(?:sacaste|obtuviste|ganaste|lograste|alcanzaste)\s+(?:un\s+|una\s+)?(?:\d+(?:[.,]\d+)?\s*(?:%|por\s+ciento|puntos?)|\d+\s+de\s+\d+|[A-F][+-]?(?![\p{L}\d]))/iu,
  /\best[aá]s?\s+en\s+(?:el\s+)?(?:nivel|grupo)\s*\d/i,
  /\bte\s+(?:ubicaron|colocaron|pusieron)\s+en\b/i,
];
const THIRD_PERSON_SCORE = [
  ...scoreRules(
    "(?:(?:the|this|that)\\s+(?:student|learner))",
    "(?:(?:the|this|that)\\s+(?:student|learner)'s)",
    "(?:(?:[Tt]he|[Tt]his|[Tt]hat)\\s+(?:student|learner))",
  ),
  /\b(?:placed|placing|put|belong)\s+(?:the\s+student|the\s+learner)\s+(?:in|at|into|on)\b/i,
  /\b(?:su|el)\s+(?:puntaje|calificaci[oó]n|nivel\s+de\s+(?:ingl[eé]s|lectura|dominio)|ubicaci[oó]n)\s+(?:de\s+(?:el|la)\s+estudiante|del\s+estudiante)\b/i,
  /\b(?:lo|la)\s+(?:ubicaron|colocaron|pusieron)\s+en\b/i,
  /\b(?:el|la)\s+estudiante\s+(?:sac[oó]|obtuvo|est[aá]\s+en\s+el\s+nivel)\b/i,
];

const SALUTATION_OR_PRAISE =
  /(?:^|[.!?]\s+)(?:hi|hello|hey|dear|hola|querida?|buen\s+trabajo|great\s+job|good\s+job|well\s+done|nice\s+job|nice\s+work|excellent\s+work|awesome\s+job|¡?bien\s+hecho)\s*,?\s+([\p{L}][\p{L}'’-]{1,20})\b/giu;
// Capitalised words that follow a greeting without being a person.
const NOT_A_NAME = new Set(
  "There Everyone Friends Friend Class Students Student Team Mathematicians Learner Learners Reader Readers Writer Writers Scientist Scientists Thinker Thinkers Now Next Then Remember Let Let's Keep Try You Your Look Think And But So First Second Finally Also The This That These Those It I We They He She What How Why When Where If Today Tonight Again Still Here Okay OK Yes No Wow Great Good Nice Hola Amigos Amigo Amigas Clase Estudiantes Ahora Luego Recuerda Intenta Tú Tu Usted Todos Todas".split(
    " ",
  ),
);

/** Names a greeting or praise line addresses, or any of `knownNames` appearing as a whole word. */
export function addressedNames(text, knownNames = []) {
  const t = String(text ?? "");
  const hits = new Set();
  for (const m of t.matchAll(SALUTATION_OR_PRAISE))
    if (/^\p{Lu}/u.test(m[1]) && !NOT_A_NAME.has(m[1])) hits.add(m[1]);
  for (const name of knownNames) {
    const n = String(name ?? "").trim();
    if (
      n.length >= 2 &&
      new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(n)}(?![\\p{L}\\p{N}])`, "iu").test(t)
    )
      hits.add(n);
  }
  return [...hits];
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ANSWER_KEY_TALK =
  /\b(?:answer\s+key|teacher\s+key|teacher\s+pin|clave\s+de\s+respuestas|hoja\s+de\s+respuestas\s+del\s+maestro|clave\s+del\s+(?:maestro|profesor))\b/i;

const EN_WORDS = new Set(
  "the and or but of to in on at is are was were be been it this that these those you your we they he she for with as by from not do does did can could will would should have has had what which who how why when where if then so because there their about into just also more most some any each very".split(
    " ",
  ),
);
const ES_WORDS = new Set(
  "el la los las un una unos unas y o pero de del en es son era fue ser está están que esto esta ese esa eso tu tus su sus nosotros ellos ellas para con por como puede puedo qué cuál quién cómo cuando donde si entonces porque más muy se lo le les al también cada hay tiene tienes puedes vamos hacer".split(
    " ",
  ),
);

/** "en", "es" or "unknown". Counts function words; fewer than 3 hits, or no clear winner, is "unknown" (math, names). */
export function detectLanguage(text) {
  const words = String(text ?? "")
    .toLowerCase()
    .match(/[\p{L}']+/gu);
  if (!words) return "unknown";
  let en = 0;
  let es = 0;
  for (const w of words) {
    if (EN_WORDS.has(w)) en++;
    if (ES_WORDS.has(w)) es++;
  }
  if (en + es < 3) return "unknown";
  if (en >= es * 2) return "en";
  if (es >= en * 2) return "es";
  return "unknown";
}

const longWords = (s) =>
  String(s)
    .toLowerCase()
    .match(/[\p{L}]{4,}/gu) || [];
const questionLike = (s) => /[?？]/.test(s);
const wordCount = (s) => (String(s).match(/[\p{L}\p{N}']+/gu) || []).length;

/**
 * Checks model text before anyone reads it. Never edits; a failure means "do not show this".
 * @param {{ kind: string, text: string, lang?: "en"|"es", knownNames?: string[], forbidden?: string[], maxChars?: number, container?: boolean, authoredText?: string }} p
 * `forbidden` is whatever the caller must not see echoed (answer keys, the answer shown to the teacher).
 * `authoredText`, when given, makes an answer-from-authored reply prove it is an answer from that text: at least half of
 * its longer words must occur in it. Off unless the caller supplies the text (no route does yet: D-ai-02).
 * @returns {{ ok: boolean, reasons: string[], bytes: number }}
 */
export function checkOutput({
  kind,
  text,
  lang,
  knownNames = [],
  forbidden = [],
  maxChars,
  container = false,
  authoredText,
}) {
  const spec = TASK_KINDS[kind];
  const t = String(text ?? "");
  const reasons = [];
  if (!spec) return { ok: false, reasons: ["unknown-kind"], bytes: bytesOf(t) };
  if (!t.trim()) reasons.push("empty");
  if (t.length > Math.min(maxChars ?? Infinity, spec.maxOutputChars))
    reasons.push("output-too-long");
  // A teacher reads a draft before anyone else does, and a passage may cite a source; links stay out of everything else.
  // A JSON reply (`container`) is parsed and normalised by its route, which owns what its fields may hold; the guard
  // looks inside the text fields there. Markup or a link in a plain-text reply is refused.
  if (!container) {
    if (kind !== "teacher-draft" && (URL_LIKE.test(t) || MARKDOWN_LINK.test(t)))
      reasons.push("link");
    if (HTML_TAG.test(t)) reasons.push("markup");
    if (CODE.test(t)) reasons.push("code");
  }
  const scoreRulesHere =
    kind === "teacher-draft"
      ? SECOND_PERSON_SCORE
      : [...SECOND_PERSON_SCORE, ...THIRD_PERSON_SCORE];
  if (scoreRulesHere.some((re) => re.test(t))) reasons.push("score-or-level");
  if (addressedNames(t, knownNames).length) reasons.push("addressed-to-named-student");
  if (ANSWER_KEY_TALK.test(t)) reasons.push("answer-key");
  const low = t.toLowerCase();
  if (
    forbidden.some(
      (f) => String(f ?? "").trim().length >= 2 && low.includes(String(f).trim().toLowerCase()),
    )
  )
    reasons.push("forbidden-content");
  if (lang === "en" || lang === "es") {
    const seen = detectLanguage(t);
    if (seen !== "unknown" && seen !== lang) reasons.push("wrong-language");
  }
  if (kind === "answer-from-authored" && typeof authoredText === "string" && !container) {
    const base = new Set(longWords(authoredText));
    const mine = longWords(t);
    if (mine.length >= 8 && mine.filter((w) => base.has(w)).length / mine.length < 0.5)
      reasons.push("not-grounded");
  }
  // `container` is a whole JSON reply holding several questions, not the question itself.
  if (kind === "ask-question" && !container && (!questionLike(t) || wordCount(t) > 40))
    reasons.push("not-a-question");
  return { ok: reasons.length === 0, reasons, bytes: bytesOf(t) };
}

// ── Selection and approval ───────────────────────────────────────────────────────────────────────────────────

/** A select-authored answer is valid only when its id is one of the authored ids the caller supplied. */
export function verifySelection(id, authoredIds) {
  const set = authoredIds instanceof Set ? authoredIds : new Set(authoredIds || []);
  const ok = (typeof id === "string" || typeof id === "number") && set.has(id);
  return { ok, reasons: ok ? [] : ["id-not-authored"], id: ok ? id : null };
}

const enc = new TextEncoder();
const b64u = (buf) =>
  btoa(String.fromCharCode(...new Uint8Array(buf)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const fromB64u = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    enc.encode(`ai-guard:approval:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

/** Hex SHA-256 of a draft. An approval is bound to exactly this text, so editing a draft voids it. */
export async function digestText(text) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(String(text ?? "")));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * A teacher's approval of one draft, signed with a server secret (the caller derives it from TEACHER_KEY, so
 * rotating the key revokes every outstanding approval). Binds route, draft digest and expiry.
 * Nothing in the codebase issues one yet (D-ai-01); verifyApproval is what makes a future issuer safe.
 */
export async function signApproval({ secret, route, digest, expiresAt }) {
  if (!secret || !route || !digest || !Number.isFinite(expiresAt))
    throw new Error("signApproval: missing field");
  const payload = b64u(enc.encode(JSON.stringify({ r: route, d: digest, e: expiresAt })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(secret), enc.encode(payload));
  return `v1.${payload}.${b64u(sig)}`;
}

/** @returns {Promise<{ ok: boolean, reasons: string[] }>} */
export async function verifyApproval({ secret, token, route, digest, now = Date.now() }) {
  const bad = (reason) => ({ ok: false, reasons: [reason] });
  if (!secret || typeof token !== "string" || !token) return bad("no-approval");
  const [v, payload, sig] = token.split(".");
  if (v !== "v1" || !payload || !sig || token.split(".").length !== 3) return bad("bad-approval");
  let good = false;
  try {
    good = await crypto.subtle.verify(
      "HMAC",
      await hmacKey(secret),
      fromB64u(sig),
      enc.encode(payload),
    );
  } catch {
    return bad("bad-approval");
  }
  if (!good) return bad("bad-approval");
  let claim;
  try {
    claim = JSON.parse(new TextDecoder().decode(fromB64u(payload)));
  } catch {
    return bad("bad-approval");
  }
  if (claim.r !== route) return bad("approval-wrong-route");
  if (claim.d !== digest) return bad("approval-wrong-draft");
  if (!(claim.e > now)) return bad("approval-expired");
  return { ok: true, reasons: [] };
}

/**
 * May this output reach a student? The only two ways in:
 *   1. select-authored with an id the guard verified against the supplied authored set;
 *   2. teacher-draft with an approval token verified for this route and this exact draft.
 * Every other kind is refused here. A route in ROUTE_POLICY with an `exception` is the single documented way
 * free text reaches a student today; it is reported as `exception` so callers and logs can tell it apart.
 * @returns {Promise<{ ok: boolean, via: string|null, reasons: string[] }>}
 */
export async function authorizeStudentVisible({
  route,
  kind,
  id,
  authoredIds,
  text,
  approvalToken,
  secret,
  now,
}) {
  const policy = ROUTE_POLICY[route];
  const k = kind || policy?.kind;
  if (!TASK_KINDS[k]) return { ok: false, via: null, reasons: ["unknown-kind"] };
  if (k === "select-authored") {
    const v = verifySelection(id, authoredIds);
    return v.ok
      ? { ok: true, via: "authored-id", reasons: [] }
      : { ok: false, via: null, reasons: v.reasons };
  }
  if (k === "teacher-draft") {
    const v = await verifyApproval({
      secret,
      token: approvalToken,
      route,
      digest: await digestText(text),
      now,
    });
    if (v.ok) return { ok: true, via: "teacher-approval", reasons: [] };
    if (policy?.exception) return { ok: true, via: "exception", reasons: [policy.exception] };
    return { ok: false, via: null, reasons: v.reasons };
  }
  if (policy?.exception && policy.kind === k)
    return { ok: true, via: "exception", reasons: [policy.exception] };
  return { ok: false, via: null, reasons: ["not-student-visible"] };
}

// ── One-call helpers for routes that talk to a provider themselves ───────────────────────────────────────────

/**
 * Redacts what a student typed before it goes to a model. Unlike checkInput it never refuses: a route that already
 * treats the text as data keeps answering, and a request with nothing to redact comes back unchanged.
 * @returns {{ text: string, flags: string[] }}
 */
export function screenInput(text) {
  const { text: clean, found } = redactPersonal(text);
  return { text: clean, flags: found.map((f) => `redacted-${f}`) };
}

/**
 * Checks a reply and writes the log record. `ok: false` means "do not show this": the route answers with the
 * same fallback it already uses when no model answered. `container: false` checks a plain-text field that a
 * route has already pulled out of a JSON reply.
 * @returns {{ ok: boolean, reasons: string[], bytes: number }}
 */
export function screenReply({
  route,
  text,
  inBytes = 0,
  flags = [],
  lang,
  knownNames,
  forbidden,
  container,
}) {
  const policy = ROUTE_POLICY[route];
  const res = policy
    ? checkOutput({
        kind: policy.kind,
        text,
        lang,
        knownNames,
        forbidden,
        container: container ?? policy.reply === "json",
      })
    : { ok: false, reasons: ["unknown-route"], bytes: bytesOf(text) };
  const redacted = flags.some((f) => f.startsWith("redacted-"));
  logVerdict(
    logRecord({
      route,
      kind: policy?.kind,
      inBytes,
      outBytes: res.bytes,
      verdict: !res.ok ? "blocked" : redacted ? "reshaped" : "pass",
      reasons: res.reasons,
      flags,
    }),
  );
  return res;
}

// ── Logging: shape only, never text ──────────────────────────────────────────────────────────────────────────

const REASON_CODES = new Set(
  "unknown-kind input-too-long injection empty output-too-long link markup code score-or-level addressed-to-named-student answer-key forbidden-content wrong-language not-a-question not-grounded id-not-authored unknown-route no-approval bad-approval approval-wrong-route approval-wrong-draft approval-expired not-student-visible".split(
    " ",
  ),
);
const FLAG_CODES = new Set(["injection", "redacted-email", "redacted-phone", "redacted-self-name"]);
const reasonCode = (r) => (REASON_CODES.has(r) || /^D-ai-\d{2}$/.test(r) ? r : "other");

/**
 * The one record that may be logged for a model call. Built from an allowlist so a caller cannot slip prompt or
 * output text in by passing it as a field, and every reason must be one of this module's own codes: anything else
 * is written as "other".
 */
export function logRecord({
  route,
  kind,
  inBytes = 0,
  outBytes = 0,
  verdict,
  reasons = [],
  flags = [],
}) {
  const name = (s) =>
    String(s ?? "")
      .replace(/[^a-z0-9/_-]/gi, "")
      .slice(0, 40);
  const count = (n) => Math.max(0, Math.trunc(Number(n))) || 0;
  return {
    ai_guard: 1,
    route: name(route),
    kind: name(kind),
    in_bytes: count(inBytes),
    out_bytes: count(outBytes),
    verdict: ["pass", "blocked", "reshaped", "refused"].includes(verdict) ? verdict : "refused",
    reasons: [
      ...reasons.map(reasonCode),
      ...flags.map((f) => `flag:${FLAG_CODES.has(f) ? f : "other"}`),
    ].slice(0, 8),
  };
}

let sink = (rec) => console.log(JSON.stringify(rec));
let explicitSink = false;
/** Tests and the eval harness capture or silence records here. Returns a function that restores the previous sink. */
export function setLogSink(fn) {
  const previous = { sink, explicitSink };
  sink = typeof fn === "function" ? fn : () => {};
  explicitSink = true;
  return () => {
    sink = previous.sink;
    explicitSink = previous.explicitSink;
  };
}
const underTestRunner = () =>
  typeof process !== "undefined" && Boolean(process.env?.NODE_TEST_CONTEXT);

/** Writes one record. Quiet under `node --test` unless a sink was set explicitly. */
export function logVerdict(rec) {
  if (underTestRunner() && !explicitSink) return rec;
  try {
    sink(rec);
  } catch {}
  return rec;
}
