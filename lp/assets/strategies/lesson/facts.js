// Finds what a lesson can be built on in a teacher's own source: a ratio, ordered steps, usable sentences, the goals and
// the mistake it warns about. Plain pattern rules over text that has already been read; every find keeps the part it came
// from. Nothing found is reported as nothing: no rule here fills a gap with a guess.

const UNIT = "cups?|liters?|litres?|quarts?|gallons?|ounces?|tablespoons?|teaspoons?|grams?|pounds?|bags?|boxes|scoops?|parts?|tazas?|litros?|cucharadas?|cucharaditas?|gramos?|partes?|bolsas?|cajas?";
const NAME = "[\\p{L}][\\p{L}'-]*(?: [\\p{L}][\\p{L}'-]*)?";
const QTY = `(\\d+(?:\\.\\d+)?)(?: (${UNIT}))?(?: (?:of|de))? (${NAME})`;
const JOIN = "(?: are used| is used| are mixed| goes| go)?,? (?:for every|for each|to every|with every|per|por cada|para cada) ";
const PAIR = new RegExp(`${QTY}${JOIN}${QTY}`, "iu");
const FLIPPED = new RegExp(`(?:for every|for each|por cada) ${QTY},? (?:there (?:are|is)|use|you need|add|we need|hay|se usan|usa) ${QTY}`, "iu");
const BARE = /\b(\d{1,3}) ?(?::|to|a) ?(\d{1,3})\b/i;

const ES = { concentrate: "concentrado", water: "agua", sugar: "azúcar", flour: "harina", juice: "jugo", milk: "leche", rice: "arroz", butter: "mantequilla", salt: "sal", apples: "manzanas", oranges: "naranjas", boys: "niños", girls: "niñas", students: "estudiantes", teachers: "docentes", dogs: "perros", cats: "gatos", cups: "tazas", cup: "taza", liters: "litros", grams: "gramos", tablespoons: "cucharadas", teaspoons: "cucharaditas", parts: "partes", pounds: "libras", ounces: "onzas", miles: "millas", hours: "horas", "red paint": "pintura roja", "blue paint": "pintura azul", "yellow paint": "pintura amarilla", "white paint": "pintura blanca" };
const named = (s) => {
  const en = String(s || "").toLowerCase().trim();
  return ES[en] ? { en, es: ES[en] } : { en };
};
const TRAIL = /\s(?:for|and|in|to|with|the|that|is|are|y|en|con|para|will|as)\b.*$/iu;
const LIQUID = /cup|liter|litre|quart|gallon|ounce|spoon|taza|litro|cuchar/i;

function worldFrom([, n1, u1, name1, n2, u2, name2]) {
  const a = { name: named(name1.replace(TRAIL, "")), unit: named(u1) };
  const b = { name: named(name2.replace(TRAIL, "")), unit: named(u2) };
  const paint = /paint|pintura/i.test(`${name1} ${name2}`);
  const drink = !paint && LIQUID.test(`${u1 || ""} ${u2 || ""}`);
  const look = paint ? "paint" : drink ? "drink" : "counts";
  const sense = { paint: { en: "color", es: "color" }, drink: { en: "taste", es: "sabor" }, counts: { en: "ratio", es: "razón" } }[look];
  return { kind: "ratio", look, a, b, base: [Number(n1), Number(n2)], whole: { en: "mix", es: "mezcla" }, sense };
}

export const pointer = (part, quote) => ({ part: part.n, label: part.label, quote: String(quote || part.title || "").slice(0, 240) });

/** Every line of a part a student could have seen: title, text and a teacher's own note about a skipped item. Not notes. */
const seen = (p) => [p.title, ...(p.lines || []), p.given].filter(Boolean);

/** {world, source, named} or null. `named: false` means numbers were found but not what they count. */
export function findRatio(parts) {
  for (const re of [PAIR, FLIPPED])
    for (const p of parts)
      for (const line of seen(p)) {
        const m = re.exec(line);
        if (m && Number(m[1]) > 0 && Number(m[4]) > 0) return { world: worldFrom(m), source: pointer(p, line), named: true };
      }
  for (const p of parts)
    for (const t of p.tables || []) {
      const [r1, r2] = t;
      if (t.length !== 2 || !r1?.[0] || /^\d/.test(r1[0]) || !/^\d+(\.\d+)?$/.test(r1[1] || "") || !/^\d+(\.\d+)?$/.test(r2?.[1] || "")) continue;
      const cut = (s) => new RegExp(`^(?:(${UNIT}) (?:of|de) )?(.+)$`, "iu").exec(s.trim());
      const [a, b] = [cut(r1[0]), cut(r2[0] || "")];
      if (a && b) return { world: worldFrom([0, r1[1], a[1], a[2], r2[1], b[1], b[2]]), source: pointer(p, `${r1[0]} ${r1[1]}, ${r2[0]} ${r2[1]}`), named: true };
    }
  if (!/\bratio|raz[oó]n|equivalent|proportion/i.test(parts.flatMap(seen).join(" "))) return null;
  for (const p of parts)
    for (const line of seen(p)) {
      const m = BARE.exec(line);
      if (m && Number(m[1]) > 0 && Number(m[2]) > 0 && m[1] !== m[2])
        return { world: { kind: "ratio", look: "counts", a: { name: { en: "first amount", es: "primera cantidad" } }, b: { name: { en: "second amount", es: "segunda cantidad" } }, base: [Number(m[1]), Number(m[2])], whole: { en: "mix", es: "mezcla" }, sense: { en: "ratio", es: "razón" } }, source: pointer(p, line), named: false };
    }
  return null;
}
export const isRatioTopic = (parts) => /\b(equivalent ratios?|ratio tables?|ratios?|razones equivalentes|tablas? de razones)\b/i.test(parts.flatMap(seen).join(" "));

/** The source's own closing problem on the same recipe: "uses 8 cups of concentrate. How many cups of water …" */
export function findExit(parts, world) {
  for (const p of [...parts].reverse()) {
    if (!/exit|check|try|ticket|problem|salida|practice|your turn/i.test(p.title || "")) continue;
    const full = (p.lines || []).join(" ");
    if (!/how many|how much|cu[aá]nt/i.test(full)) continue;
    const nums = [...full.matchAll(new RegExp(QTY, "giu"))];
    const hit = nums.map((m) => [Number(m[1]), m[3].toLowerCase()]).find(([, name]) => [world.a, world.b].some((w) => name.startsWith(w.name.en.toLowerCase())));
    if (!hit) continue;
    const isA = hit[1].startsWith(world.a.name.en.toLowerCase());
    return { exit: world, exitGive: String(hit[0]), exitAsk: isA ? "b" : "a", exitPrompt: { en: full }, exitSource: pointer(p, full) };
  }
  return {};
}

const GOAL = /^(?:content |learning |lesson |today'?s )?(?:objective|goal|target|objetivo(?: de contenido)?|meta)s?\s*[:\-–]\s*(.+)/i;
const LANG = /language (?:objective|goal|target)|objetivo (?:de|del) (?:lenguaje|idioma|lengua)/i;
export function findGoals(parts) {
  const out = {};
  for (const p of parts) {
    const lines = seen(p);
    for (const line of lines) {
      if (LANG.test(line) && !out.language) {
        const own = line.replace(/^[^:]*:\s*/, "");
        const said = own !== line && own.length > 12 ? own : lines[lines.indexOf(line) + 1];
        if (said) out.language = { text: said, source: pointer(p, said) };
        continue;
      }
      const m = GOAL.exec(line);
      if (m && !out.goal) out.goal = { text: m[1], source: pointer(p, line) };
    }
  }
  if (!out.goal)
    for (const p of parts) {
      const line = seen(p).find((l) => /^(?:I can|Students will|We will|Yo puedo|Puedo)\b/i.test(l) && l !== out.language?.text);
      if (line) { out.goal = { text: line, source: pointer(p, line) }; break; }
    }
  return out;
}
export const findGrade = (parts, name = "") => {
  const m = /\b(?:grade|grado)\s+(\d{1,2}|K)\b|\b(\d{1,2})(?:st|nd|rd|th)[ -]grade\b/i.exec([name, ...parts.flatMap(seen)].join(" \n "));
  if (!m) return null;
  const g = (m[1] || m[2]).toUpperCase();
  return g === "K" ? 0 : Number(g) <= 12 ? Number(g) : null;
};
export function findSubject(parts) {
  const s = parts.flatMap(seen).join(" ").toLowerCase();
  const count = (re) => (s.match(re) || []).length;
  const score = { math: count(/\b(math\w*|ratio|equation|fraction|graph|multiply|divide|number line|sum)\b/g), science: count(/\b(science|experiment|observ\w*|energy|plant|animal|water cycle|evaporat\w*|force|cell|weather)\b/g), "social-studies": count(/\b(history|government|map|community|economy|citizens?|geograph\w*|culture)\b/g), ela: count(/\b(story|character|author|paragraph|poem|narrat\w*|theme|text|essay)\b/g) };
  const [top, second] = Object.entries(score).sort((x, y) => y[1] - x[1]);
  return top[1] > 0 && top[1] > second[1] ? top[0] : "";
}
/** The slide that names a likely mistake, in the source's words. */
export function findMistake(parts) {
  for (const p of parts)
    for (const line of seen(p))
      if (/\b(mistake|incorrect|common error|misconception|error com[uú]n)\b|add(?:ing|s)? the same|sum\w* lo mismo/i.test(line) && line !== p.title) return { text: line, source: pointer(p, line) };
  const p = parts.find((x) => /mistake|error|misconception/i.test(x.title || ""));
  return p?.lines?.[0] ? { text: p.lines[0], source: pointer(p, p.lines[0]) } : null;
}
export const findPart = (parts, re) => {
  const p = parts.find((x) => re.test(x.title || ""));
  return p ? pointer(p, p.lines?.[0]) : null;
};

const STEP = /^(?:step\s*\d+\s*[:.)-]?|\d+[.)]|paso\s*\d+\s*[:.)-]?|(?:first|next|then|after that|finally|last|primero|luego|después|por último)[,:]?)\s+(.{6,})/i;
/** Three to six steps the source itself puts in order. */
export function findSteps(parts) {
  for (const p of parts) {
    const steps = (p.lines || []).map((l) => STEP.exec(l)?.[1]).filter(Boolean);
    if (steps.length >= 3) return { steps: steps.slice(0, 6).map((t) => ({ text: { en: t[0].toUpperCase() + t.slice(1) } })), source: pointer(p, p.title) };
  }
  return null;
}
const NOT_FACT = /\?|___|^(?:objective|goal|i can|students will|directions|today|turn and talk|grade \d)/i;
/** Statements a student could weigh as evidence. */
export function findFacts(parts) {
  const out = [];
  for (const p of parts)
    for (const line of p.lines || [])
      for (const s of line.split(/(?<=[.!])\s+(?=[A-ZÁÉÍÓÚÑ])/))
        if (s.split(/\s+/).length >= 5 && s.length <= 240 && !NOT_FACT.test(s) && !out.some((o) => o.text.en === s)) out.push({ text: { en: s.trim() }, source: pointer(p, s) });
  return out.slice(0, 6);
}
export function findQuestion(parts) {
  for (const p of parts) for (const l of p.lines || []) {
    const q = l.split(/(?<=[.?!])\s+/).find((s) => /\?$/.test(s) && s.split(/\s+/).length >= 5 && s.length < 240);
    if (q) return { text: q, source: pointer(p, q) };
  }
  return null;
}
