// The Artwork You Can't See: pure rules (no DOM, no storage). Tested in tools/art-museum-curator.test.mjs.
//
// The learner describes a detail to a visitor who is blind and makes raised-line drawings. Structured choices (which
// detail, where, beside what, how big, what shape) decide the drawing. Typed words are only a faster way to fill in
// those choices: heardFrom() proposes, the learner confirms, and the drawing reads nothing but the choices. Several
// accurate descriptions are accepted; length, accent, spelling and keywords never open or close anything.
// WIDA Key Language Uses: Inform (describe), Explain (say how you can tell), Argue (grades 6-8 interpretation).
import { CURATOR_WORKS, SECONDS } from "./curator-data.js";
import { SLOTS } from "./curator-state.js";
import { editDistance } from "./games-model.js";

const p = (en, es) => ({ en, es });
export const workOf = (id) => CURATOR_WORKS[id] || null;
export const detailOf = (work, id) => work.details.find((d) => d.id === id) || null;

export const RELS = Object.freeze({
  above: { ...p("above", "arriba de"), inverse: "below", ask: p("Which one is higher in the picture?", "¿Cuál está más alto en la imagen?") },
  below: { ...p("below", "debajo de"), inverse: "above", ask: p("Which one is lower in the picture?", "¿Cuál está más bajo en la imagen?") },
  beside: { ...p("beside", "al lado de"), inverse: "beside", ask: p("Is there space between them, or does one cover part of the other?", "¿Hay espacio entre las dos cosas o una cubre parte de la otra?") },
  behind: { ...p("behind", "detrás de"), inverse: "front", ask: p("Which one is closer to us?", "¿Cuál está más cerca de nosotros?") },
  front: { ...p("in front of", "delante de"), inverse: "behind", ask: p("Which one is closer to us?", "¿Cuál está más cerca de nosotros?") },
});
export const SIZES = Object.freeze({
  smaller: p("smaller than", "más pequeño que"),
  same: p("about the same size as", "del mismo tamaño que"),
  bigger: p("bigger than", "más grande que"),
});
export const PLACES = Object.freeze({
  left: p("on the left side", "en el lado izquierdo"),
  middle: p("near the middle", "cerca del centro"),
  right: p("on the right side", "en el lado derecho"),
});

/**
 * What each grade band is asked for. The thinking goal is the same at every support tier inside a band: tiers change
 * frames, pictures and Spanish, never the choices or the goal.
 */
export const BAND_PLAN = Object.freeze({
  K: { rels: ["above", "below", "beside"], first: ["a", "rel", "b"], more: ["size", "look"], early: true, label: "both" },
  1: { rels: ["above", "below", "beside", "front", "behind"], first: ["a", "rel", "b"], more: ["size", "look"], early: true, label: "both" },
  "2-3": { rels: ["above", "below", "beside", "front", "behind"], first: ["a", "rel", "b", "size"], more: ["because", "look", "at"], label: "link" },
  "3-5": { rels: ["above", "below", "beside", "front", "behind"], first: ["a", "rel", "b", "size", "vs"], more: ["because", "look", "at"], label: "compare" },
  "6-8": { rels: ["above", "below", "beside", "front", "behind"], first: ["a", "rel", "b", "size", "vs"], more: ["because", "look", "at"], label: "claims" },
});
export const planFor = (band) => BAND_PLAN[band] || BAND_PLAN["6-8"];

// ── evidence ────────────────────────────────────────────────────────────────────────────────────────────────────────
/** How well "x is REL y" fits the artwork: "clear", "open" (the listener could picture it two ways) or "no". */
export function relFit(work, x, rel, y) {
  const direct = work.pairs[`${x}|${y}`];
  if (direct) return direct[rel];
  const other = work.pairs[`${y}|${x}`];
  return other ? other[RELS[rel].inverse] : "no";
}
export const overlaps = (work, x, y) => Boolean((work.pairs[`${x}|${y}`] || work.pairs[`${y}|${x}`])?.overlap);

/** Sizes as they look on the picture, not in life. Close sizes accept every answer: people see them differently. */
export function sizeFit(work, x, size, y) {
  const ratio = detailOf(work, x).mass / detailOf(work, y).mass;
  if (ratio > 0.66 && ratio < 1.5) return "clear";
  return (ratio >= 1.5 ? "bigger" : "smaller") === size ? "clear" : "no";
}

const they = (d) => (d.np.pl ? p("They", "") : p("It", ""));
const be = (d) => (d.np.pl ? p("are", "están") : p("is", "está"));
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/** Spanish "de el" contracts to "del". */
const joinEs = (s) => s.replace(/\bde el\b/g, "del").replace(/\ba el\b/g, "al");
export const sizeEs = (size, d) =>
  size === "same" ? "del mismo tamaño que" : `${size === "smaller" ? `más pequeñ${d.np.f ? "a" : "o"}` : "más grande"}${d.np.pl ? "s" : ""} que`;

/** The reasons a learner can give, built from the two details they chose. */
export function reasonsFor(work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b) return [];
  const covers = s.rel === "behind" ? [b, a] : [a, b];
  return [
    { id: "cover", ...p(`${covers[0].np.en} ${covers[0].np.pl ? "cover" : "covers"} part of ${covers[1].np.en}`, joinEs(`${covers[0].np.es} ${covers[0].np.pl ? "cubren" : "cubre"} parte de ${covers[1].np.es}`)) },
    { id: "size", ...p(`${a.np.en} ${a.np.pl ? "look" : "looks"} ${a.mass < b.mass ? "small" : "big"} next to ${b.np.en}`, joinEs(`${a.np.es} ${a.np.pl ? "se ven" : "se ve"} ${a.mass < b.mass ? `pequeñ${a.np.f ? "a" : "o"}` : "grande"}${a.np.pl ? "s" : ""} al lado de ${b.np.es}`)) },
    { id: "height", ...p(`one is higher in the picture than the other`, "una cosa está más alta en la imagen que la otra") },
    { id: "space", ...p(`there is space between ${a.np.en} and ${b.np.en}`, `hay espacio entre ${a.np.es} y ${b.np.es}`) },
  ];
}
/** Does this reason help a listener believe this relationship? More than one can. */
export function reasonFit(work, s) {
  if (!s.because || !s.rel) return "";
  const depth = s.rel === "behind" || s.rel === "front";
  if (s.because === "cover") return depth && overlaps(work, s.a, s.b) ? "clear" : "no";
  if (s.because === "size") return depth ? "clear" : "no";
  if (s.because === "height") return depth || s.rel === "above" || s.rel === "below" ? "clear" : "no";
  return s.rel === "beside" && !overlaps(work, s.a, s.b) ? "clear" : "no";
}

/** Keep only choices that exist in this artwork and this band, so an old link or an edited store cannot break a drawing. */
export function cleanSlots(work, band, raw) {
  const s = Object.fromEntries(SLOTS.map((k) => [k, raw?.[k] || ""]));
  for (const k of ["a", "b", "vs"]) if (!detailOf(work, s[k])) s[k] = "";
  if (s.a && s.a === s.b) s.b = "";
  if (s.a && s.a === s.vs) s.vs = "";
  if (!planFor(band).rels.includes(s.rel)) s.rel = "";
  if (!SIZES[s.size]) s.size = "";
  if (!PLACES[s.at]) s.at = "";
  if (!["cover", "size", "height", "space"].includes(s.because)) s.because = "";
  s.look = s.look === "yes" ? "yes" : "";
  return s;
}
/** The size is compared with `vs`, or with the second detail when the learner did not choose another. */
export const sizeTarget = (s) => s.vs || s.b;

/** What is still needed before the visitor can draw. */
export const missingFirst = (band, s) =>
  planFor(band).first.filter((k) => k !== "vs" && !s[k]);

// ── sentences ───────────────────────────────────────────────────────────────────────────────────────────────────────
/** The description as sentences, English with a Spanish draft. Unfinished parts print as a blank. */
export function sentences(work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  const t = detailOf(work, sizeTarget(s));
  const gap = p("___", "___");
  const A = a?.np || gap;
  const out = [];
  const rel = s.rel ? RELS[s.rel] : gap;
  let en = `${cap(A.en)} ${a ? be(a).en : "is"} ${rel.en} ${b ? b.np.en : "___"}`;
  let es = joinEs(`${cap(A.es)} ${a ? be(a).es : "está"} ${rel.es} ${b ? b.np.es : "___"}`);
  if (a && s.size && t) {
    en += ` and ${a.np.pl ? "look" : "looks"} ${SIZES[s.size].en} ${t.np.en}`;
    es += joinEs(` y ${a.np.pl ? "se ven" : "se ve"} ${sizeEs(s.size, a)} ${t.np.es}`);
  }
  out.push(p(`${en}.`, `${es}.`));
  if (a && s.look) out.push(a.look);
  if (a && s.at) out.push(p(`${they(a).en} ${be(a).en} ${PLACES[s.at].en} of the picture.`, `${cap(be(a).es)} ${PLACES[s.at].es} de la imagen.`));
  const why = s.because && reasonsFor(work, s).find((r) => r.id === s.because);
  if (why) out.push(p(`I can tell because ${why.en}.`, `Lo sé porque ${why.es}.`));
  return out;
}
export const describe = (work, s) =>
  sentences(work, s).reduce((o, x) => p(`${o.en} ${x.en}`.trim(), `${o.es} ${x.es}`.trim()), p("", ""));

// ── the visitor ─────────────────────────────────────────────────────────────────────────────────────────────────────
/** How each choice compares with the artwork. Never a score: it decides what the visitor asks next. */
export function verdicts(work, s) {
  const t = sizeTarget(s);
  return {
    rel: s.a && s.rel && s.b ? relFit(work, s.a, s.rel, s.b) : "",
    size: s.a && s.size && t ? sizeFit(work, s.a, s.size, t) : "",
    at: s.a && s.at ? (detailOf(work, s.a).at.includes(s.at) ? "clear" : "no") : "",
    because: s.because ? reasonFit(work, s) : "",
  };
}

/**
 * The one question the visitor asks about this drawing. It depends on the learner's own choices, names the slot it is
 * about, and is never "wrong": it says what was drawn and what to check.
 */
export function followUp(work, band, s) {
  const plan = planFor(band);
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b || !s.rel) return null;
  const v = verdicts(work, s);
  const A = a.np;
  const B = b.np;
  const beA = be(a);
  const here = (r) => p(`${RELS[r].en} ${B.en}`, joinEs(`${RELS[r].es} ${B.es}`));
  const isAre = (en, es) => p(`${cap(beA.en)} ${A.en} ${en}?`, `¿${cap(beA.es)} ${A.es} ${es}?`);
  if (v.rel === "no") {
    const ask = RELS[s.rel].ask;
    return { slot: "rel", why: "differs", q: p(`I drew ${A.en} ${here(s.rel).en}. ${ask.en} Check the evidence list and tell me again.`, joinEs(`Dibujé ${A.es} ${here(s.rel).es}. ${ask.es} Revisa la lista de evidencia y dímelo otra vez.`)) };
  }
  if (v.size === "no") {
    const t = detailOf(work, sizeTarget(s)).np;
    return { slot: "size", why: "differs", q: p(`I drew ${A.en} ${SIZES[s.size].en} ${t.en}. How much of the picture does each one fill?`, joinEs(`Dibujé ${A.es} ${sizeEs(s.size, a)} ${t.es}. ¿Cuánto espacio ocupa cada cosa en la imagen?`)) };
  }
  if (v.at === "no")
    return { slot: "at", why: "differs", q: p(`I put ${A.en} ${PLACES[s.at].en}. Which edge of the picture is ${A.pl ? "closest to them" : "closest to it"}?`, joinEs(`Puse ${A.es} ${PLACES[s.at].es}. ¿Qué borde de la imagen está más cerca?`)) };
  if (v.rel === "open") {
    const alt = plan.rels.find((r) => r !== s.rel && relFit(work, s.a, r, s.b) === "clear");
    if (alt)
      return { slot: "rel", why: "open", alt, q: (() => {
        const x = isAre(`${here(alt).en} or ${RELS[s.rel].en} ${B.pl ? "them" : "it"}`, `${here(alt).es} o ${RELS[s.rel].es.replace(/ de$/, "")}`);
        return p(`${x.en} I could draw it both ways.`, `${x.es} Podría dibujarlo de las dos maneras.`);
      })() };
  }
  if (v.because === "no")
    return { slot: "because", why: "differs", q: p(`You told me ${A.en} ${beA.en} ${here(s.rel).en}. Which clue in the picture shows that best?`, joinEs(`Me dijiste que ${A.es} ${beA.es} ${here(s.rel).es}. ¿Qué pista de la imagen lo muestra mejor?`)) };
  const ASK = {
    size: () => p(`How big should I draw ${A.en}? Tell me next to ${B.en}.`, joinEs(`¿De qué tamaño dibujo ${A.es}? Compáralo con ${B.es}.`)),
    look: () => p(`I only have a plain shape for ${A.en}. What ${A.pl ? "do they" : "does it"} look like?`, joinEs(`Solo tengo una forma simple para ${A.es}. ¿Cómo ${A.pl ? "son" : "es"}?`)),
    at: () => p(`Where in the picture should I put ${A.en}: left, middle or right?`, `¿Dónde pongo ${A.es} en la imagen: a la izquierda, en el centro o a la derecha?`),
    because: () => p(`How can you tell that ${A.en} ${beA.en} ${here(s.rel).en}? What in the picture shows it?`, joinEs(`¿Cómo sabes que ${A.es} ${beA.es} ${here(s.rel).es}? ¿Qué lo muestra en la imagen?`)),
  };
  const next = [...plan.first, ...plan.more].find((k) => ASK[k] && !s[k]);
  if (next) return { slot: next, why: "more", q: ASK[next]() };
  return { slot: "", why: "ready", q: p(`I can picture where ${A.en} ${beA.en}, how big ${A.pl ? "they are" : "it is"} and what ${A.pl ? "they look" : "it looks"} like. This is ready for a label.`, joinEs(`Puedo imaginar dónde ${beA.es} ${A.es}, qué tamaño tiene${A.pl ? "n" : ""} y cómo ${A.pl ? "son" : "es"}. Ya está listo para una etiqueta.`)) };
}

/** What the visitor drew, in words. Carries everything the drawing shows, for anyone who does not use the picture. */
export function readBack(work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b || !s.rel) return [];
  const [A, B] = [a.np, b.np];
  const t = detailOf(work, sizeTarget(s));
  const lines = {
    behind: p(`${cap(B.en)} ${B.pl ? "are" : "is"} in front. Part of ${A.en} is hidden.`, joinEs(`Adelante ${B.pl ? "están" : "está"} ${B.es}. No se ve una parte de ${A.es}.`)),
    front: p(`${cap(A.en)} ${A.pl ? "are" : "is"} in front. Part of ${B.en} is hidden.`, joinEs(`Adelante ${A.pl ? "están" : "está"} ${A.es}. No se ve una parte de ${B.es}.`)),
    beside: p(`${cap(A.en)} and ${B.en} are side by side, with a space between them.`, `${cap(A.es)} y ${B.es} están lado a lado, con un espacio en medio.`),
    above: p(`${cap(A.en)} ${A.pl ? "are" : "is"} up high. ${cap(B.en)} ${B.pl ? "are" : "is"} under ${A.pl ? "them" : "it"}.`, `${cap(A.es)} ${A.pl ? "están" : "está"} arriba. ${cap(B.es)} ${B.pl ? "están" : "está"} abajo.`),
    below: p(`${cap(A.en)} ${A.pl ? "are" : "is"} down low. ${cap(B.en)} ${B.pl ? "are" : "is"} over ${A.pl ? "them" : "it"}.`, `${cap(A.es)} ${A.pl ? "están" : "está"} abajo. ${cap(B.es)} ${B.pl ? "están" : "está"} arriba.`),
  };
  const out = [lines[s.rel]];
  if (s.size && t) out.push(p(`${cap(A.en)} ${A.pl ? "are" : "is"} drawn ${SIZES[s.size].en} ${t.np.en}.`, joinEs(`${cap(A.es)} ${A.pl ? "se dibujaron" : "se dibujó"} ${sizeEs(s.size, a)} ${t.np.es}.`)));
  if (s.look) out.push(a.look);
  else out.push(p(`${cap(A.en)} ${A.pl ? "are plain shapes" : "is a plain shape"} for now.`, `Por ahora, ${A.es} ${A.pl ? "son formas simples" : "es una forma simple"}.`));
  if (s.at) out.push(p(`${cap(A.en)} ${A.pl ? "are" : "is"} ${PLACES[s.at].en}.`, `${cap(A.es)} ${A.pl ? "están" : "está"} ${PLACES[s.at].es}.`));
  return out;
}

const SLOT_NAME = Object.freeze({
  a: p("the detail", "el detalle"), rel: p("the position", "la posición"), b: p("the second detail", "el segundo detalle"),
  size: p("the size", "el tamaño"), vs: p("the size", "el tamaño"), at: p("the place in the picture", "el lugar en la imagen"),
  look: p("the shape", "la forma"), because: p("the reason", "la razón"),
});
/** Which choices changed between two descriptions, as plain words ("the position", "the shape"). */
export function changed(before, after) {
  if (!before || !after) return [];
  const names = SLOTS.filter((k) => (k === "vs" ? sizeTarget(before) !== sizeTarget(after) && after.size : before[k] !== after[k])).map((k) => SLOT_NAME[k]);
  return names.filter((n, i) => names.findIndex((m) => m.en === n.en) === i);
}

/** The visitor's last word: what this label let them know, and what they will do with it. */
export function visitorTakes(work, s) {
  const a = detailOf(work, s.a);
  const b = detailOf(work, s.b);
  if (!a || !b || !s.rel) return null;
  const v = verdicts(work, s);
  if (v.rel === "no" || v.size === "no" || v.at === "no")
    return p("I will wait to print this one. One part of the description does not match the evidence yet.", "Voy a esperar para imprimir esta. Una parte de la descripción todavía no coincide con la evidencia.");
  return p(`Now I know where ${a.np.en} ${a.np.pl ? "are" : "is"}, so I can make the raised drawing for the museum. I will put your label beside it.`, joinEs(`Ahora sé dónde ${a.np.pl ? "están" : "está"} ${a.np.es}, así que puedo hacer el dibujo en relieve para el museo. Pondré tu etiqueta al lado.`));
}

// ── typed words ─────────────────────────────────────────────────────────────────────────────────────────────────────
const plain = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();
const REL_WORDS = [
  ["front", /\b(in front of|in front|delante|enfrente|frente a)\b/g],
  ["behind", /\b(behind|in back of|detras|atras)\b/g],
  ["beside", /\b(beside|next to|by the side of|al lado|junto)\b/g],
  ["above", /\b(above|over|on top of|higher than|arriba|encima|sobre)\b/g],
  ["below", /\b(below|under|underneath|beneath|lower than|abajo|debajo|bajo)\b/g],
];
const SIZE_WORDS = [
  ["smaller", /\b(smaller|small|tiny|little|pequen[oa]s?|chic[oa]s?|menor)\b/g],
  ["bigger", /\b(bigger|larger|big|huge|large|taller|grandes?|enormes?|mayor)\b/g],
  ["same", /\b(same size|mismo tamano|iguales)\b/g],
];
const PLACE_WORDS = [["left", /\b(left|izquierd[oa])\b/g], ["right", /\b(right|derech[oa])\b/g], ["middle", /\b(middle|center|centre|centro|medio)\b/g]];
const hits = (list, text) => list.flatMap(([id, re]) => [...text.matchAll(re)].map((m) => ({ id, at: m.index }))).sort((x, y) => x.at - y.at);

/**
 * Read a typed (or dictated) description into choices. It only proposes: `unsure` names every slot the learner should
 * check, and nothing is drawn until they say so. Spanish words are read too. Spelling slips of one letter are fine.
 */
export function heardFrom(work, band, text) {
  const clean = plain(text);
  const plan = planFor(band);
  const slots = {};
  const unsure = new Set();
  const found = [];
  let at = 0;
  for (const token of clean.split(" ")) {
    const d = work.details.find((x) => x.words.split("|").map(plain).some((w) => w === token || (w.length >= 5 && token.length >= 4 && editDistance(w, token) <= 1)));
    if (d) found.push({ id: d.id, at });
    at += token.length + 1;
  }
  const uniq = found.filter((f, i) => found.findIndex((g) => g.id === f.id) === i);
  const rels = hits(REL_WORDS, clean).filter((r) => plan.rels.includes(r.id));
  const rel = rels[0];
  if (rel) {
    slots.rel = rel.id;
    const before = found.filter((f) => f.at < rel.at).pop();
    const after = found.find((f) => f.at > rel.at && f.id !== before?.id);
    if (before && after) {
      // "The mountain is behind the boats": the detail before the position word is the one being described.
      slots.a = before.id;
      slots.b = after.id;
    } else if (!before && uniq.length >= 2) {
      // "Behind the boats there is a mountain": the order is turned around, so ask.
      slots.b = uniq[0].id;
      slots.a = uniq[1].id;
      unsure.add("a").add("b");
    } else if (uniq[0]) {
      slots.a = uniq[0].id;
    }
    if (new Set(rels.map((r) => r.id)).size > 1 || /\b(not|isn t|no esta|never)\b/.test(clean)) unsure.add("rel");
  } else {
    if (uniq[0]) slots.a = uniq[0].id;
    if (uniq[1]) slots.b = uniq[1].id;
    unsure.add("a").add("b");
  }
  const size = hits(SIZE_WORDS, clean);
  if (size[0]) {
    slots.size = size[0].id;
    const target = found.find((f) => f.at > size[0].at && f.id !== slots.a);
    if (target && plan.first.includes("vs")) slots.vs = target.id;
    // "A small mountain" names a size but not what it is compared with.
    if (!target || new Set(size.map((x) => x.id)).size > 1) unsure.add("size");
  }
  const where = hits(PLACE_WORDS, clean);
  if (where[0]) {
    slots.at = where[0].id;
    if (new Set(where.map((x) => x.id)).size > 1) unsure.add("at");
  }
  const order = ["a", "rel", "b", "size"].filter((k) => plan.first.includes(k));
  for (const k of order) if (!slots[k]) unsure.add(k);
  return { slots, unsure: [...unsure], heard: Object.keys(slots).length };
}

// ── label ───────────────────────────────────────────────────────────────────────────────────────────────────────────
export const secondsFor = (work) => work.seconds.filter((id) => SECONDS[id]);
/** The writing boxes a band fills in for its two-work label. K and Grade 1 tap a shared thing instead of writing. */
export const labelFields = (band, paired = true) => {
  const kind = planFor(band).label;
  if (!paired) return kind === "claims" ? ["observe", "interpret"] : kind === "both" ? [] : ["link"];
  return { both: [], link: ["link"], compare: ["same", "different"], claims: ["observe", "interpret", "link"] }[kind];
};
/** What is still missing before the label can be saved as finished. Any words count; none are checked for keywords. */
export function labelMissing(band, label, paired = true) {
  const out = [];
  if (paired && !label.pair) out.push("pair");
  if (paired && planFor(band).early && !label.both) out.push("both");
  for (const f of labelFields(band, paired)) if (!label[f].trim()) out.push(f);
  return out;
}

const HEAD = Object.freeze({
  looks: p("What it looks like", "Cómo es"),
  observe: p("What anyone can check", "Lo que cualquiera puede comprobar"),
  interpret: p("What I think it means", "Lo que creo que significa"),
  same: p("What is the same", "En qué se parecen"),
  different: p("What is different", "En qué se diferencian"),
  link: p("Why they belong together", "Por qué van juntas"),
});
/** The finished label in order: [{ id, head, text }]. English is the learner's; nothing is corrected or scored. */
export function labelParts(work, band, entry) {
  const l = entry.label;
  const paired = secondsFor(work).length > 0;
  const fields = labelFields(band, paired);
  const out = [];
  if (!fields.includes("observe")) out.push({ id: "looks", head: HEAD.looks, text: describe(work, cleanSlots(work, band, entry.drawn || entry.now)).en });
  for (const f of fields) if (l[f].trim()) out.push({ id: f, head: HEAD[f], text: l[f].trim() });
  const both = paired && planFor(band).early && SECONDS[l.pair]?.both?.find((b) => b.id === l.both);
  if (both) out.push({ id: "both", head: HEAD.same, text: `Both pictures have ${both.en}.` });
  return out;
}

// ── checking authored artworks ──────────────────────────────────────────────────────────────────────────────────────
/** Structural check for an artwork record, so a new or teacher-supplied one cannot ship with a hole in its evidence. */
export function validateCuratorWork(work) {
  const errors = [];
  const bi = (o, where) => {
    if (!o?.en?.trim() || !o?.es?.trim()) errors.push(`${where}: needs en and es`);
  };
  if (!work?.details || work.details.length < 3) return ["needs at least 3 details"];
  bi(work.frame, "frame");
  work.questions.forEach((x, i) => bi(x, `question ${i}`));
  for (const d of work.details) {
    for (const k of ["np", "say", "look", "lookShort"]) bi(d[k], `${d.id}.${k}`);
    if (!d.at?.length || d.at.some((x) => !PLACES[x])) errors.push(`${d.id}: needs a place`);
    if (!(d.mass > 0)) errors.push(`${d.id}: needs a size`);
    if ([...d.pos, ...d.box].some((n) => !(n >= 0 && n <= 100))) errors.push(`${d.id}: position outside the picture`);
  }
  work.details.forEach((x, i) => {
    for (const y of work.details.slice(i + 1)) {
      const pair = work.pairs[`${x.id}|${y.id}`] || work.pairs[`${y.id}|${x.id}`];
      if (!pair) errors.push(`${x.id}|${y.id}: no relationship evidence`);
      else if (!Object.values(pair).includes("clear")) errors.push(`${x.id}|${y.id}: no clear way to describe it`);
    }
  });
  for (const k of ["known", "ideas", "unknown"]) {
    if (!work.facts?.[k]?.length) errors.push(`facts.${k}: missing`);
    else for (const f of work.facts[k]) bi(f, `facts.${k}`);
  }
  return errors;
}
