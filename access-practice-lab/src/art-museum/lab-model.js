// Pure logic for the Gallery Lab: Remix Studio, badges, support fading and curator nudges. No DOM, no storage.
// Spanish is a draft for native-speaker review.
import { labelsDone } from "./curator-state.js";
import { BAND_DEMAND, bandContent, countWords, isDone, REMIX_KEYS, roomProgress } from "./model.js";

// ── Remix Studio ─────────────────────────────────────────────────────────────────────────────────────────────────
export const REMIX = Object.freeze({
  warm: { en: ["cooler", "warmer"], es: ["más fría", "más cálida"], words: ["warm", "warmer", "cool", "cooler", "hot", "cold", "colder", "sunny"] },
  light: { en: ["darker", "brighter"], es: ["más oscura", "más brillante"], words: ["bright", "brighter", "dark", "darker", "light", "lighter", "dim"] },
  focus: { en: ["softer", "sharper"], es: ["más suave", "más nítida"], words: ["soft", "softer", "sharp", "sharper", "blurry", "blur", "clear", "clearer", "fuzzy"] },
  color: { en: ["grayer", "more colorful"], es: ["más gris", "más colorida"], words: ["color", "colors", "colorful", "gray", "grey", "grayer", "greyer", "bold", "dull"] },
});
const num = (v) => Math.max(-100, Math.min(100, Math.round(Number(v) || 0)));
export const neutralRemix = () => Object.fromEntries(REMIX_KEYS.map((k) => [k, 0]));
export const remixChanged = (s) => REMIX_KEYS.filter((k) => num(s?.[k]) !== 0);

/** Numbers for one SVG filter (no hue-rotate: warm/cool shifts red and blue only, so no purple is ever made). */
export function remixParams(s) {
  const w = num(s?.warm) / 100;
  const l = num(s?.light) / 100;
  const f = num(s?.focus) / 100;
  const c = num(s?.color) / 100;
  const gain = 1 + l * 0.35;
  const off = w * 0.1;
  return {
    saturate: Math.max(0, 1 + c),
    matrix: [gain, 0, 0, 0, off, 0, gain, 0, 0, 0, 0, 0, gain, 0, -off, 0, 0, 0, 1, 0].map((n) => Math.round(n * 1000) / 1000 + 0),
    blur: f < 0 ? Math.round(-f * 3 * 10) / 10 : 0,
    contrast: f > 0 ? 1 + f * 0.4 : 1,
  };
}
export function remixFilterSVG(id, s) {
  const p = remixParams(s);
  return `<svg class="am-filter-defs" width="0" height="0" aria-hidden="true" focusable="false"><filter id="${id}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${p.blur}"/><feColorMatrix type="saturate" values="${p.saturate}"/><feColorMatrix type="matrix" values="${p.matrix.join(" ")}"/><feComponentTransfer><feFuncR type="linear" slope="${p.contrast}" intercept="${((1 - p.contrast) / 2).toFixed(3)}"/><feFuncG type="linear" slope="${p.contrast}" intercept="${((1 - p.contrast) / 2).toFixed(3)}"/><feFuncB type="linear" slope="${p.contrast}" intercept="${((1 - p.contrast) / 2).toFixed(3)}"/></feComponentTransfer></filter></svg>`;
}

/** The note must name something that changed, in a comparing word, and give a reason ("because"). Same at every tier. */
export function reviewRemix(band, sliders, text) {
  const demand = BAND_DEMAND[band] || BAND_DEMAND["6-8"];
  const words = countWords(text);
  const lower = ` ${String(text || "").toLowerCase().replace(/[^a-z' ]+/g, " ")} `;
  const changed = remixChanged(sliders);
  const named = changed.some((k) => REMIX[k].words.some((w) => lower.includes(` ${w} `)));
  const reason = /\b(because|so|since)\b/.test(lower);
  const missing = [];
  if (!changed.length) missing.push("change");
  else if (!named) missing.push("name");
  if (!reason) missing.push("reason");
  if (words < Math.max(3, demand.minWords - 2)) missing.push("words");
  return { ok: missing.length === 0, missing, changed, words };
}
export function modelRemixNote(band, sliders) {
  const k = remixChanged(sliders)[0];
  if (!k) return "";
  const dir = num(sliders[k]) > 0 ? 1 : 0;
  return `It looks ${REMIX[k].en[dir]} because I moved the ${REMIX[k].words[0]} slider, and that changes how the whole picture feels to me, so it is a different artwork now.`;
}

// ── Badges ───────────────────────────────────────────────────────────────────────────────────────────────────────
const B = (id, en, es, note) => ({ id, en, es, note });
export const BADGE_DEFS = Object.freeze([
  B("first-step", "First step", "Primer paso", ["Finish one task.", "Termina una tarea."]),
  B("two-ways", "Two ways", "De dos maneras", ["Speak and write the same task.", "Habla y escribe la misma tarea."]),
  B("gallery", "Gallery complete", "Galería completa", ["Finish every task in one gallery.", "Termina todas las tareas de una galería."]),
  B("closer-look", "Closer look", "Mirada de cerca", ["Find every hotspot in one artwork.", "Encuentra todos los puntos de una obra."]),
  B("detective", "Art detective", "Detective de arte", ["Solve 2 mystery artworks.", "Resuelve 2 obras misteriosas."]),
  B("describer", "Clear describer", "Descriptor claro", ["Get a Describe-to-Draw scene exactly right.", "Logra que una escena de Describe-to-Draw salga exacta."]),
  B("remixer", "Remixer", "Remixer", ["Write a remix note that gets a check.", "Escribe una nota de remix que pase la revisión."]),
  B("memory", "Memory match", "Memoria", ["Finish a Word Match round.", "Termina una ronda de Word Match."]),
  B("treasure", "Treasure hunter", "Cazador de tesoros", ["Find every word in one artwork.", "Encuentra todas las palabras de una obra."]),
  B("curator", "Curator", "Curador", ["Curate an exhibit and explain it.", "Arma una exposición y explícala."]),
  B("talker", "Gallery talker", "Conversador", ["Finish a chat with the curator.", "Termina una conversación con la curadora."]),
  B("streak", "Three days in a row", "Tres días seguidos", ["Visit the museum on three days in a row.", "Visita el museo tres días seguidos."]),
  B("climber", "Less help, same goal", "Menos ayuda, misma meta", ["Finish a task at a lower support tier than before.", "Termina una tarea con un nivel de apoyo más bajo."]),
  B("four-ways", "All four", "Los cuatro", ["Listen, read, speak and write on one task.", "Escucha, lee, habla y escribe en una tarea."]),
  B("four-gallery", "Four-domain gallery", "Galería de cuatro dominios", ["Use all four on every task in one gallery.", "Usa los cuatro en todas las tareas de una galería."]),
]);
const fourOn = (progress, id) => {
  const warm = progress.lab.warm?.[id] || [];
  const t = progress.tasks[id];
  return warm.includes("listen") && warm.includes("read") && Boolean(t?.spoke) && Boolean(t?.wrote);
};
/** Longest run of consecutive visit days (a badge is for ever having done it, so it does not need today's date). */
function streakRun(days) {
  const nums = [...new Set(days.map((d) => Math.floor(Date.parse(`${d}T00:00:00Z`) / 86400000)))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  nums.forEach((n, i) => { run = i > 0 && n === nums[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run); });
  return best;
}
export function badgesFor(band, progress) {
  const lab = progress.lab;
  const tasks = Object.values(progress.tasks);
  const rooms = bandContent(band).rooms;
  const done = (id) => {
    switch (id) {
      case "first-step": return tasks.some(isDone);
      case "two-ways": return tasks.some((t) => t.spoke && t.wrote);
      case "gallery": return rooms.some((r) => { const p = roomProgress(band, r.id, progress); return p.total > 0 && p.done === p.total; });
      case "closer-look": return lab.looked.length > 0;
      case "detective": return lab.mystery.solved.length >= 2;
      case "describer": return lab.barrier.done.length > 0;
      case "remixer": return Object.values(lab.remix).some((r) => r.wrote);
      case "memory": return lab.match.done.length > 0;
      case "treasure": return lab.hunt.done.length > 0;
      case "curator": return Object.keys(lab.exhibit.done).length > 0 || labelsDone(progress) > 0;
      case "talker": return lab.chat.done.length > 0;
      case "streak": return streakRun(lab.days) >= 3;
      case "climber": return lab.maxTier > 1 && tasks.some((t) => isDone(t) && t.tier < lab.maxTier);
      case "four-ways": return Object.keys(progress.tasks).some((id) => fourOn(progress, id));
      case "four-gallery": return rooms.some((r) => r.tasks.length > 0 && r.tasks.every((t) => fourOn(progress, t.id)));
      default: return false;
    }
  };
  return BADGE_DEFS.map((b) => ({ ...b, earned: done(b.id) }));
}

// ── Support fading ───────────────────────────────────────────────────────────────────────────────────────────────
export const FADE_AFTER = 3;
/** After about 3 finished tasks at one tier, suggest one tier lower. The learner can always decline. Returns a tier or null. */
export function suggestTier(progress) {
  if (progress.lab.faded || progress.tier <= 1) return null;
  const n = Object.values(progress.tasks).filter((t) => isDone(t) && t.tier === progress.tier).length;
  return n >= FADE_AFTER ? progress.tier - 1 : null;
}

// ── Curator nudge ────────────────────────────────────────────────────────────────────────────────────────────────
const NUDGES = [
  { id: "reason", test: /\b(because|so|since)\b/, en: "The curator asks: why? Add a reason with “because.”", es: "La curadora pregunta: ¿por qué? Agrega una razón con «because»." },
  { id: "compare", test: /\b(but|like|different|same|more|than|both)\b/, en: "The curator asks: how is it like or different from something else?", es: "La curadora pregunta: ¿en qué se parece o se diferencia de otra cosa?" },
  { id: "feel", test: /\b(feel|feels|felt|happy|sad|calm|quiet|busy|excited|strong|peaceful|scary)\b/, en: "The curator asks: how does it make you feel?", es: "La curadora pregunta: ¿cómo te hace sentir?" },
];
/** After a good answer, one optional next step for a move the answer left out. Returns null when nothing is missing. */
export function curatorNudge(_band, _task, text) {
  const lower = ` ${String(text || "").toLowerCase().replace(/[^a-z' ]+/g, " ")} `;
  const n = NUDGES.find((x) => !x.test.test(lower));
  return n ? { id: n.id, en: n.en, es: n.es } : null;
}

// ── Visitor's Journal (plain text export) ────────────────────────────────────────────────────────────────────────
export function journalText(band, progress, lang = "en") {
  const L = (en, es) => (lang === "es" ? es : en);
  const out = [L("My Art Museum Journal", "Mi diario del museo de arte"), ""];
  for (const room of bandContent(band).rooms) {
    out.push(`== ${room.title[lang] || room.title.en} ==`);
    for (const t of room.tasks) {
      const e = progress.tasks[t.id];
      if (!e?.text) continue;
      out.push(`${t.question[lang] || t.question.en}`, `  ${e.text}`);
    }
    out.push("");
  }
  const remix = Object.entries(progress.lab.remix).filter(([, r]) => r.text);
  if (remix.length) out.push(L("== Remix notes ==", "== Notas de remix =="), ...remix.map(([id, r]) => `${id}: ${r.text}`), "");
  const labels = Object.values(progress.lab.curator?.works || {}).filter((e) => e.label.done);
  if (labels.length) out.push(L("== My museum labels ==", "== Mis etiquetas del museo =="), ...labels.flatMap((e) => [e.label.card, ""]));
  out.push(L("Badges: ", "Insignias: ") + badgesFor(band, progress).filter((b) => b.earned).map((b) => b[lang] || b.en).join(", "));
  return out.join("\n");
}
