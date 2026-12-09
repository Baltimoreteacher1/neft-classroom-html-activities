// Art terms for the Art Museum Tour: a simple definition (short words, one idea) and a picture for every art word a
// learner meets in a question, frame, museum card or style name. Pure data and pure functions, no DOM.
// The picture is real art whenever possible: a zoomed crop of a tour painting where that detail sits (hotspots.js),
// or the tour painting made in that style. A few ideas with no spot get a small drawing here.
// Spanish is a draft for native-speaker review.
import { artSVG } from "./art.js";
import { HOTSPOTS } from "./hotspots.js";

const T = (en, es, def, defEs, extra = {}) => ({ en, es, def, defEs, ...extra });

/** Each entry: the term, its Spanish, a simple definition in both languages, and optional `forms` the text may use. */
export const TERMS = Object.freeze({
  foreground: T(
    "foreground",
    "primer plano",
    "The part of a picture that looks closest to you.",
    "La parte de una imagen que se ve más cerca de ti.",
    { draw: "depth-front" },
  ),
  background: T(
    "background",
    "fondo",
    "The part of a picture that looks far away.",
    "La parte de una imagen que se ve lejos.",
    { draw: "depth-back" },
  ),
  brushstroke: T(
    "brushstroke",
    "pincelada",
    "One mark that a paintbrush makes.",
    "Una marca que hace un pincel.",
    { forms: ["brushstrokes", "strokes"] },
  ),
  reflection: T(
    "reflection",
    "reflejo",
    "A mirror picture you see in water or glass.",
    "Una imagen como de espejo en el agua o el vidrio.",
    { forms: ["reflects", "reflections"] },
  ),
  diagonal: T(
    "diagonal",
    "diagonal",
    "A slanted line, not straight up or straight across.",
    "Una línea inclinada, ni vertical ni horizontal.",
    { forms: ["diagonals"] },
  ),
  repeat: T(
    "repeat",
    "repetir",
    "To show the same thing again and again.",
    "Mostrar lo mismo una y otra vez.",
    { forms: ["repeats", "repeated", "repeating"] },
  ),
  motion: T(
    "motion",
    "movimiento",
    "Moving, or looking like something is moving.",
    "Moverse, o parecer que algo se mueve.",
  ),
  streak: T(
    "streak",
    "estela",
    "A long, thin line of color.",
    "Una línea de color larga y delgada.",
    { forms: ["streaks"] },
  ),
  symmetry: T(
    "symmetry",
    "simetría",
    "Both sides match, like in a mirror.",
    "Los dos lados son iguales, como en un espejo.",
    { forms: ["symmetrical"] },
  ),
  asymmetry: T(
    "asymmetry",
    "asimetría",
    "The two sides do not match.",
    "Los dos lados no son iguales.",
    { forms: ["asymmetrical"] },
  ),
  balance: T(
    "balance",
    "equilibrio",
    "No part of the picture feels too heavy.",
    "Ninguna parte de la imagen se siente demasiado pesada.",
  ),
  "primary colors": T(
    "primary colors",
    "colores primarios",
    "Red, yellow and blue. You mix them to make other colors.",
    "Rojo, amarillo y azul. Se mezclan para hacer otros colores.",
    { forms: ["primary color"] },
  ),
  grid: T(
    "grid",
    "cuadrícula",
    "Lines that cross to make boxes.",
    "Líneas que se cruzan y forman cuadros.",
  ),
  composition: T(
    "composition",
    "composición",
    "How the artist arranges everything in the picture.",
    "Cómo el artista acomoda todo en la imagen.",
    { draw: "composition" },
  ),
  contrast: T(
    "contrast",
    "contraste",
    "A big difference, like dark next to light.",
    "Una gran diferencia, como oscuro junto a claro.",
    { draw: "contrast" },
  ),
  mood: T(
    "mood",
    "estado de ánimo",
    "The feeling a picture gives you.",
    "El sentimiento que te da una imagen.",
  ),
  tension: T(
    "tension",
    "tensión",
    "A tight, worried feeling, like something will happen.",
    "Un sentimiento tenso, como si algo fuera a pasar.",
  ),
  exaggerate: T(
    "exaggerate",
    "exagerar",
    "To make something bigger or stronger than it really is.",
    "Hacer algo más grande o fuerte de lo que es.",
    { forms: ["exaggerated", "exaggerates"] },
  ),
  symbol: T(
    "symbol",
    "símbolo",
    "A picture that stands for an idea.",
    "Una imagen que representa una idea.",
    { forms: ["symbols"] },
  ),
  shadow: T(
    "shadow",
    "sombra",
    "A dark shape where light is blocked.",
    "Una forma oscura donde se tapa la luz.",
    { forms: ["shadows"] },
  ),
  register: T(
    "register",
    "franja",
    "A band, or row, of pictures across a wall.",
    "Una franja o fila de imágenes en una pared.",
    { forms: ["registers"] },
  ),
  profile: T(
    "profile",
    "perfil",
    "A side view of a face or body.",
    "Una vista de lado de una cara o un cuerpo.",
  ),
  overlap: T(
    "overlap",
    "superponer",
    "When one shape covers part of another.",
    "Cuando una forma tapa parte de otra.",
    { forms: ["overlaps", "overlapping"] },
  ),
  border: T("border", "borde", "A strip around the edge.", "Una franja alrededor de la orilla."),
  tile: T(
    "tile",
    "azulejo",
    "A small, flat piece that covers a surface.",
    "Una pieza pequeña y plana que cubre una superficie.",
    { forms: ["tiles"] },
  ),
  pattern: T(
    "pattern",
    "patrón",
    "Shapes or colors that repeat in order.",
    "Formas o colores que se repiten en orden.",
    { forms: ["patterns"] },
  ),
  rays: T(
    "rays",
    "rayos",
    "Lines that shine out from one point.",
    "Líneas que salen brillando desde un punto.",
  ),
  swirling: T(
    "swirling",
    "arremolinado",
    "Turning around and around in curves.",
    "Que da vueltas y vueltas en curvas.",
    { forms: ["swirl", "swirls"] },
  ),
  dreamlike: T(
    "dreamlike",
    "onírico",
    "Strange and magical, like a dream.",
    "Extraño y mágico, como un sueño.",
  ),
  angle: T(
    "angle",
    "ángulo",
    "The corner where two lines meet.",
    "La esquina donde se juntan dos líneas.",
    { forms: ["angles"] },
  ),
  detail: T(
    "detail",
    "detalle",
    "A small part you notice when you look closely.",
    "Una parte pequeña que notas al mirar de cerca.",
    { forms: ["details"], draw: "detail" },
  ),
  shape: T(
    "shape",
    "forma",
    "The outline of a thing, like a circle or a square.",
    "El contorno de algo, como un círculo o un cuadrado.",
    { forms: ["shapes"], draw: "shapes" },
  ),
  // Art styles: the picture is the tour painting made in that style.
  impressionism: T(
    "Impressionism",
    "Impresionismo",
    "A style with quick strokes that catch the light.",
    "Un estilo con pinceladas rápidas que captan la luz.",
    { forms: ["Impressionist"], style: "Impressionism" },
  ),
  pointillism: T(
    "Pointillism",
    "Puntillismo",
    "A style that paints with many tiny dots.",
    "Un estilo que pinta con muchos puntos pequeños.",
    { style: "Pointillism" },
  ),
  cubism: T(
    "Cubism",
    "Cubismo",
    "A style that shows things as blocks and angles.",
    "Un estilo que muestra las cosas como bloques y ángulos.",
    { forms: ["Cubist"], style: "Cubism" },
  ),
  futurism: T(
    "Futurism",
    "Futurismo",
    "A style that shows speed and machines.",
    "Un estilo que muestra velocidad y máquinas.",
    { forms: ["Futurist"], style: "Futurism" },
  ),
  surrealism: T(
    "Surrealism",
    "Surrealismo",
    "A style that paints dreams and impossible things.",
    "Un estilo que pinta sueños y cosas imposibles.",
    { forms: ["Surrealist"], style: "Surrealism" },
  ),
  expressionism: T(
    "Expressionism",
    "Expresionismo",
    "A style that shows strong feelings with bold color.",
    "Un estilo que muestra sentimientos fuertes con colores intensos.",
    { forms: ["Expressionist"], style: "Expressionism" },
  ),
  folk: T(
    "Folk art",
    "Arte popular",
    "Art about everyday life by people who learned by doing.",
    "Arte sobre la vida diaria, hecho por gente que aprendió practicando.",
    { forms: ["Folk artists"], style: "Folk art" },
  ),
  cave: T(
    "Cave painting",
    "Pintura rupestre",
    "Very old pictures painted on cave walls.",
    "Imágenes muy antiguas pintadas en paredes de cuevas.",
    { forms: ["cave painters"], style: "Cave painting" },
  ),
  mosaic: T(
    "mosaic",
    "mosaico",
    "A picture made from many small tiles.",
    "Una imagen hecha con muchos azulejos pequeños.",
    { forms: ["Mosaic"], style: "Mosaic" },
  ),
  collage: T(
    "collage",
    "collage",
    "A picture made by gluing pieces of paper.",
    "Una imagen hecha pegando pedazos de papel.",
    { forms: ["Cut-paper collage"], style: "Cut-paper collage" },
  ),
  quilt: T(
    "quilt",
    "colcha",
    "A blanket sewn from cloth pieces in a pattern.",
    "Una manta cosida con pedazos de tela en un patrón.",
    { forms: ["Quilt making", "quilts"], style: "Quilt making" },
  ),
  mural: T(
    "mural",
    "mural",
    "A very large painting on a wall.",
    "Una pintura muy grande en una pared.",
    { forms: ["murals", "Mural painting", "muralism"], style: "Mural painting" },
  ),
  deco: T(
    "Art Deco",
    "Art Déco",
    "A style of bold shapes and shiny city designs.",
    "Un estilo de formas atrevidas y diseños brillantes de ciudad.",
    { style: "Art Deco poster style" },
  ),
  stijl: T(
    "De Stijl",
    "De Stijl",
    "A style of straight lines and primary colors.",
    "Un estilo de líneas rectas y colores primarios.",
    { style: "De Stijl (Neoplasticism)" },
  ),
  woodblock: T(
    "woodblock print",
    "grabado en madera",
    "A picture printed from a carved block of wood.",
    "Una imagen impresa con un bloque de madera tallado.",
    { forms: ["woodblock"], style: "Japanese woodblock print style" },
  ),
  manuscript: T(
    "manuscript",
    "manuscrito",
    "An old handwritten book with painted pictures.",
    "Un libro antiguo escrito a mano con dibujos pintados.",
    { style: "Medieval manuscript painting" },
  ),
});

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Every spelling a text may use for a term, longest first so "primary colors" wins over a shorter overlap. */
export const TERM_FORMS = Object.freeze(
  Object.entries(TERMS)
    .flatMap(([key, t]) => [t.en, ...(t.forms || [])].map((form) => ({ key, form })))
    .sort((a, b) => b.form.length - a.form.length),
);
const FORM_RE = new RegExp(
  `(?<![A-Za-z])(${TERM_FORMS.map((f) => esc(f.form)).join("|")})(?![A-Za-z])`,
  "gi",
);

/** Find term mentions in a piece of English text: [{ key, start, end }], each term at most once (its first use). */
export function findTerms(text, seen = new Set()) {
  const out = [];
  const src = String(text || "");
  for (const m of src.matchAll(FORM_RE)) {
    const hit = TERM_FORMS.find((f) => f.form.toLowerCase() === m[1].toLowerCase());
    if (!hit || seen.has(hit.key)) continue;
    seen.add(hit.key);
    out.push({ key: hit.key, start: m.index, end: m.index + m[1].length });
  }
  return out;
}

const SMALL = {
  "depth-front": `<rect width="120" height="90" fill="#cfe6f5"/><path d="M0 52 Q60 38 120 50 V90 H0Z" fill="#9cc98a"/><circle cx="96" cy="44" r="7" fill="#5f8f55"/><rect x="95" y="44" width="2" height="8" fill="#6b4a2a"/><circle cx="34" cy="58" r="20" fill="#2f7d3a" stroke="#ffd36b" stroke-width="3"/><rect x="31" y="70" width="6" height="18" fill="#6b4a2a"/>`,
  "depth-back": `<rect width="120" height="90" fill="#cfe6f5"/><path d="M20 52 L50 20 L80 52Z" fill="#8a9bb0" stroke="#ffd36b" stroke-width="3"/><path d="M0 52 Q60 40 120 50 V90 H0Z" fill="#9cc98a"/><circle cx="30" cy="66" r="14" fill="#2f7d3a"/><rect x="28" y="74" width="5" height="14" fill="#6b4a2a"/>`,
  composition: `<rect width="120" height="90" fill="#fff8ec"/><rect x="10" y="10" width="44" height="34" fill="#e85d4a"/><circle cx="86" cy="30" r="16" fill="#f2b632"/><rect x="30" y="56" width="70" height="22" fill="#1d5fa8"/><path d="M60 0 V90 M0 45 H120" stroke="#1f2430" stroke-width="1" stroke-dasharray="3 3"/>`,
  contrast: `<rect width="60" height="90" fill="#111"/><rect x="60" width="60" height="90" fill="#fff6e0"/><circle cx="30" cy="45" r="16" fill="#fff6e0"/><circle cx="90" cy="45" r="16" fill="#111"/>`,
  detail: `<rect width="120" height="90" fill="#e8f2e0"/><circle cx="48" cy="44" r="26" fill="none" stroke="#1f2430" stroke-width="4"/><path d="M66 62 L92 84" stroke="#1f2430" stroke-width="7" stroke-linecap="round"/><circle cx="48" cy="44" r="6" fill="#e85d4a"/><circle cx="40" cy="36" r="3" fill="#1d5fa8"/>`,
  shapes: `<rect width="120" height="90" fill="#fff8ec"/><circle cx="26" cy="45" r="16" fill="#e85d4a"/><rect x="48" y="29" width="30" height="30" fill="#1d5fa8"/><path d="M90 60 L104 30 L118 60Z" fill="#f2b632"/>`,
};

/** Where a term's word sits in a tour painting: the current band's paintings first, then any band. */
function spotFor(key, preferIds = []) {
  const word = TERMS[key]?.en.toLowerCase();
  if (!word) return null;
  const order = [...preferIds, ...Object.keys(HOTSPOTS).filter((id) => !preferIds.includes(id))];
  for (const id of order) {
    const spot = (HOTSPOTS[id] || []).find(([, , w]) => w.toLowerCase() === word);
    if (spot) return { artId: id, x: spot[0], y: spot[1] };
  }
  return null;
}

/** A zoomed window on a painting, centred on one spot and ringed so the eye goes to it. */
export function cropSVG(artId, x, y, w = 150, h = 112.5) {
  const vx = Math.max(0, Math.min(400 - w, x - w / 2));
  const vy = Math.max(0, Math.min(300 - h, y - h / 2));
  const svg = artSVG(artId);
  if (!svg) return "";
  return svg
    .replace('viewBox="0 0 400 300"', `viewBox="${vx} ${vy} ${w} ${h}"`)
    .replace(
      "</svg>",
      `<circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#ffd36b" stroke-width="4"/><circle cx="${x}" cy="${y}" r="22" fill="none" stroke="#1d2233" stroke-width="1.5"/></svg>`,
    );
}

/**
 * The picture for a term, as an SVG string, with where it came from:
 * { svg, source: "crop" | "style" | "drawing", artId? }. `artIds` lists the paintings the learner is looking at
 * and `styleArt` maps a style name to a tour painting made in that style.
 */
export function termImage(key, { artIds = [], styleArt = {} } = {}) {
  const t = TERMS[key];
  if (!t) return null;
  if (t.style && styleArt[t.style])
    return { svg: artSVG(styleArt[t.style]), source: "style", artId: styleArt[t.style] };
  if (!t.draw) {
    const spot = spotFor(key, artIds);
    if (spot)
      return { svg: cropSVG(spot.artId, spot.x, spot.y), source: "crop", artId: spot.artId };
  }
  if (t.draw && SMALL[t.draw])
    return {
      svg: `<svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${SMALL[t.draw]}</svg>`,
      source: "drawing",
    };
  return null;
}
