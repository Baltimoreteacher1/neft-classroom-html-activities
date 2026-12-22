// Future Language Lab — eight illustrated character archetypes (shared foundation, Wave 0).
//
// One source of truth for how every mission character and Council stakeholder looks: illustrations.js (the classic
// portrait), encounter-stage.js, council-stage.js and the Rive partner (rive/partner, `archetype` view-model enum)
// all read archetypeFor(). The mapping is deterministic: a role word in the name or role picks the archetype; any
// other person gets one by a stable hash of the name, so the same character always looks the same.
// Portraits are decorative (aria-hidden): the name and role are always printed beside them in HTML.

import { raw } from "../util.js";

/** The archetype ids, in the order of the Rive partner's `archetype` enum (rive/partner/contract.json). */
export const ARCHETYPE_IDS = Object.freeze([
  "scientist",
  "engineer",
  "commander",
  "elder",
  "caretaker",
  "civic",
  "explorer",
  "guide",
]);

const SKIN = ["#f5d8b8", "#e8b98f", "#c98d63", "#a66b45", "#7d4b30", "#f2c9a0"];
const HAIR = ["#233647", "#3b2a20", "#6b4730", "#14202b", "#8a5a2b", "#b7b1a8"];

/** Visual recipe per archetype: hair style, accessory, clothing and prop. Palette stays inside the editorial set. */
export const ARCHETYPES = Object.freeze({
  scientist: {
    hair: "bun",
    accessory: "goggles",
    wear: "labcoat",
    prop: "flask",
    en: "Scientist",
    es: "Científica/o",
  },
  engineer: {
    hair: "short",
    accessory: "hardhat",
    wear: "vest",
    prop: "wrench",
    en: "Engineer",
    es: "Ingeniera/o",
  },
  commander: {
    hair: "crop",
    accessory: "headset",
    wear: "uniform",
    prop: "badge",
    en: "Mission lead",
    es: "Líder de misión",
  },
  elder: {
    hair: "silver",
    accessory: "glasses",
    wear: "cardigan",
    prop: "cane",
    en: "Elder",
    es: "Persona mayor",
  },
  caretaker: {
    hair: "wrap",
    accessory: "none",
    wear: "apron",
    prop: "leaf",
    en: "Helper",
    es: "Ayudante",
  },
  civic: {
    hair: "side",
    accessory: "none",
    wear: "blazer",
    prop: "lanyard",
    en: "Community leader",
    es: "Líder comunitario",
  },
  explorer: {
    hair: "curls",
    accessory: "none",
    wear: "hoodie",
    prop: "backpack",
    en: "Student",
    es: "Estudiante",
  },
  guide: { hair: "cap", accessory: "cap", wear: "vest", prop: "map", en: "Guide", es: "Guía" },
});

const RULES = [
  // School and town roles that carry another role's word ("Class Teacher", "Museum Archivist") or none at all.
  [/\b(teacher|librarian|principal|treasurer|archivist|board member|judge|parent)\b|\bms\. (kim|chen)\b/i, "civic"],
  [/\b(classmate|fan|friend|cousin|podcast|audience)\b/i, "explorer"],
  [/\b(grower|gardener)\b/i, "caretaker"],
  [/\b(fisher|visitor|class of|walk leader)\b/i, "guide"],
  [
    /\b(dr\.?|doctor|scientist|biologist|chemist|chemistry|science|lab|curator|researcher)\b/i,
    "scientist",
  ],
  [/\b(engineer|architect|builder|chief|technician|mechanic)\b/i, "engineer"],
  [/\b(commander|officer|director|captain|pilot|safety|systems|robot)\b/i, "commander"],
  [/\b(grandpa|grandma|elder|abuela|abuelo)\b/i, "elder"],
  [/\b(chef|nurse|cook|helper|garden helper|baker|farmer|bear)\b/i, "caretaker"],
  [/\b(mayor|council|councilor|councilmember|commissioner|president|planner)\b/i, "civic"],
  [/\b(club|coalition|student|commuter|kid|class)\b/i, "explorer"],
  [/\b(coach|guide|ranger|teacher|ms\.|mr\.)\b/i, "guide"],
];

function hash(str) {
  let h = 2166136261;
  for (const ch of String(str || "")) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return h;
}

/**
 * The archetype for a character: `character` is a mission character ({ name, roleEn, accent }), a stakeholder
 * ({ name }), or a plain name. Returns { id, skin, hairColor, accent, hair (style), accessory, wear, prop, en, es }.
 */
export function archetypeFor(character) {
  const c = typeof character === "string" ? { name: character } : character || {};
  const text = `${c.name || ""} ${c.roleEn || ""}`;
  const h = hash(c.name || text);
  const id = RULES.find(([re]) => re.test(text))?.[1] || ARCHETYPE_IDS[h % ARCHETYPE_IDS.length];
  const recipe = ARCHETYPES[id];
  const hairColor = id === "elder" ? HAIR[5] : HAIR[(h >>> 3) % 5];
  return { ...recipe, id, skin: SKIN[(h >>> 7) % SKIN.length], hairColor, accent: c.accent || "#0d7a74" };
}

const INK = "#15324a";

function hairBack(a) {
  if (a.hair === "bun") return `<circle cx="60" cy="24" r="11" fill="${a.hairColor}"/>`;
  if (a.hair === "curls")
    return `<circle cx="38" cy="38" r="12" fill="${a.hairColor}"/><circle cx="82" cy="38" r="12" fill="${a.hairColor}"/><circle cx="60" cy="27" r="16" fill="${a.hairColor}"/>`;
  if (a.hair === "wrap")
    return `<path d="M30 50 C28 24 46 16 60 16 C76 16 92 24 90 50 C86 40 76 34 60 34 C44 34 34 40 30 50 Z" fill="#c85a38"/><circle cx="86" cy="30" r="7" fill="#c85a38" stroke="${INK}" stroke-width="1.5"/>`;
  return "";
}

function hairFront(a) {
  const f = a.hairColor;
  switch (a.hair) {
    case "short":
    case "crop":
      return `<path d="M32 48 C32 28 46 22 60 22 C74 22 88 28 88 48 C82 38 72 33 60 33 C48 33 38 38 32 48 Z" fill="${f}"/>`;
    case "silver":
      return `<path d="M31 52 C29 30 44 22 60 22 C76 22 91 30 89 52 C86 42 80 38 74 37 C66 31 50 31 42 38 C37 40 33 45 31 52 Z" fill="${f}"/>`;
    case "side":
      return `<path d="M31 50 C30 28 46 20 62 21 C78 22 90 30 89 50 C84 36 72 30 52 34 C44 36 36 42 31 50 Z" fill="${f}"/>`;
    case "curls":
      return `<path d="M33 46 C36 30 48 26 60 26 C72 26 84 30 87 46 C80 38 70 36 60 36 C50 36 40 38 33 46 Z" fill="${f}"/>`;
    case "cap":
      return `<path d="M32 46 C32 28 46 20 60 20 C76 20 88 28 88 46 Z" fill="${a.accent}" stroke="${INK}" stroke-width="2"/><path d="M60 42 L98 46 C98 50 92 51 86 50 L60 48 Z" fill="${a.accent}" stroke="${INK}" stroke-width="2"/>`;
    case "wrap":
      return "";
    default:
      return `<path d="M32 48 C32 26 46 20 60 20 C74 20 88 28 88 48 C80 38 70 34 58 34 C46 34 38 40 32 48 Z" fill="${f}"/>`;
  }
}

function headgear(a) {
  if (a.accessory === "hardhat")
    return `<path d="M30 42 C30 22 44 14 60 14 C76 14 90 22 90 42 Z" fill="#f0b443" stroke="${INK}" stroke-width="2.2"/><rect x="26" y="40" width="68" height="7" rx="3.5" fill="#f0b443" stroke="${INK}" stroke-width="2"/><rect x="56" y="16" width="8" height="24" rx="3" fill="#fde18c"/>`;
  if (a.accessory === "goggles")
    return `<rect x="38" y="30" width="44" height="6" rx="3" fill="${INK}"/><circle cx="49" cy="33" r="7" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/><circle cx="71" cy="33" r="7" fill="#e3f2ee" stroke="${INK}" stroke-width="2"/>`;
  if (a.accessory === "headset")
    return `<path d="M33 54 C33 30 46 22 60 22 C74 22 87 30 87 54" fill="none" stroke="${INK}" stroke-width="3"/><rect x="28" y="50" width="9" height="15" rx="4" fill="${a.accent}" stroke="${INK}" stroke-width="2"/><path d="M33 64 C36 74 44 76 50 75" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="51" cy="75" r="2.6" fill="${INK}"/>`;
  return "";
}

function glasses(a) {
  if (a.accessory !== "glasses") return "";
  return `<circle cx="48" cy="56" r="8" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="72" cy="56" r="8" fill="none" stroke="${INK}" stroke-width="2"/><path d="M56 56 L64 56" stroke="${INK}" stroke-width="2"/>`;
}

function clothing(a) {
  const acc = a.accent;
  const base = `<path d="M18 120 C20 94 38 86 60 86 C82 86 100 94 102 120 Z" fill="${acc}" stroke="${INK}" stroke-width="2"/>`;
  switch (a.wear) {
    case "labcoat":
      return `${base}<path d="M24 120 C26 98 40 90 52 88 L60 120 Z M96 120 C94 98 80 90 68 88 L60 120 Z" fill="#fafcff" stroke="${INK}" stroke-width="2"/>`;
    case "vest":
      return `${base}<path d="M34 120 L40 94 L52 90 L56 120 Z M86 120 L80 94 L68 90 L64 120 Z" fill="#f0b443" stroke="${INK}" stroke-width="1.8"/><rect x="38" y="104" width="16" height="3" fill="#fafcff"/><rect x="66" y="104" width="16" height="3" fill="#fafcff"/>`;
    case "uniform":
      return `${base}<path d="M52 88 L60 100 L68 88" fill="none" stroke="#fafcff" stroke-width="2.5"/><circle cx="78" cy="102" r="4.5" fill="#f0b443" stroke="${INK}" stroke-width="1.5"/>`;
    case "cardigan":
      return `${base}<path d="M60 90 L60 120" stroke="${INK}" stroke-width="2"/><circle cx="60" cy="102" r="1.8" fill="${INK}"/><circle cx="60" cy="112" r="1.8" fill="${INK}"/>`;
    case "apron":
      return `${base}<path d="M44 96 L76 96 L80 120 L40 120 Z" fill="#fafcff" stroke="${INK}" stroke-width="2"/><path d="M48 96 L52 86 M72 96 L68 86" stroke="${INK}" stroke-width="2"/>`;
    case "blazer":
      return `${base}<path d="M48 88 L60 108 L72 88" fill="#fafcff" stroke="${INK}" stroke-width="1.8"/><path d="M60 96 L57 108 L60 114 L63 108 Z" fill="#c85a38"/>`;
    case "hoodie":
      return `${base}<path d="M42 90 C46 98 74 98 78 90" fill="none" stroke="${INK}" stroke-width="2"/><path d="M24 120 L30 96 M96 120 L90 96" stroke="#c85a38" stroke-width="5" stroke-linecap="round"/>`;
    default:
      return base;
  }
}

function face(a, mood) {
  const brows = {
    curious: `<path d="M41 45 Q48 41 54 44" ${STROKE}/><path d="M66 43 Q72 40 79 44" ${STROKE}/>`,
    thinking: `<path d="M41 44 L54 45" ${STROKE}/><path d="M66 42 Q72 39 79 41" ${STROKE}/>`,
    clarifying: `<path d="M41 45 Q48 44 54 45" ${STROKE}/><path d="M66 42 Q72 37 79 41" ${STROKE}/>`,
    encouraging: `<path d="M41 44 Q48 40 54 43" ${STROKE}/><path d="M66 43 Q72 40 79 44" ${STROKE}/>`,
    celebrating: `<path d="M41 42 Q48 37 54 41" ${STROKE}/><path d="M66 41 Q72 37 79 42" ${STROKE}/>`,
  };
  const mouth = {
    curious: `<ellipse cx="60" cy="71" rx="4" ry="3.4" fill="${INK}"/>`,
    thinking: `<path d="M53 71 Q60 69 67 72" ${STROKE}/>`,
    clarifying: `<path d="M52 72 Q60 68 68 72" ${STROKE}/>`,
    encouraging: `<path d="M50 68 Q60 77 70 68" ${STROKE}/>`,
    celebrating: `<path d="M49 67 Q60 81 71 67 Z" fill="${INK}"/><path d="M53 70 Q60 75 67 70" fill="#e89a7e"/>`,
  };
  const eyes =
    mood === "celebrating"
      ? `<path d="M44 56 Q48 52 52 56" ${STROKE}/><path d="M68 56 Q72 52 76 56" ${STROKE}/>`
      : `<circle cx="48" cy="56" r="3.4" fill="${INK}"/><circle cx="72" cy="56" r="3.4" fill="${INK}"/><circle cx="49.2" cy="54.8" r="1" fill="#fff"/><circle cx="73.2" cy="54.8" r="1" fill="#fff"/>`;
  return `${brows[mood] || brows.curious}${eyes}<circle cx="42" cy="64" r="4" fill="#e89a7e" opacity=".45"/><circle cx="78" cy="64" r="4" fill="#e89a7e" opacity=".45"/>${mouth[mood] || mouth.curious}`;
}
const STROKE = `fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"`;

function prop(a, mood) {
  // A raised hand when celebrating or encouraging; otherwise the archetype's shoulder prop.
  if (mood === "celebrating" || mood === "encouraging")
    return `<g class="fl-arch-hand"><path d="M98 118 L104 90" stroke="${a.accent}" stroke-width="9" stroke-linecap="round"/><circle cx="105" cy="86" r="6.5" fill="${a.skin}" stroke="${INK}" stroke-width="2"/></g>`;
  switch (a.prop) {
    case "flask":
      return `<path d="M96 104 L96 96 L102 96 L102 104 L108 116 L90 116 Z" fill="#e3f2ee" stroke="${INK}" stroke-width="1.8"/><path d="M93 111 L105 111 L108 116 L90 116 Z" fill="#1fa6a2"/>`;
    case "wrench":
      return `<path d="M92 116 L106 100" stroke="#7c9199" stroke-width="5" stroke-linecap="round"/><circle cx="107" cy="98" r="5" fill="none" stroke="#7c9199" stroke-width="3"/>`;
    case "badge":
      return `<path d="M30 100 L36 96 L42 100 L40 108 L32 108 Z" fill="#f0b443" stroke="${INK}" stroke-width="1.5"/>`;
    case "cane":
      return `<path d="M104 120 L104 96 Q104 90 98 90" fill="none" stroke="#6b4730" stroke-width="3.5" stroke-linecap="round"/>`;
    case "leaf":
      return `<path d="M94 112 C94 100 104 96 110 96 C110 106 104 112 94 112 Z" fill="#2fa36c" stroke="${INK}" stroke-width="1.5"/>`;
    case "lanyard":
      return `<path d="M50 88 L58 104 M70 88 L62 104" stroke="#0d7a74" stroke-width="2"/><rect x="55" y="104" width="10" height="12" rx="2" fill="#fafcff" stroke="${INK}" stroke-width="1.5"/>`;
    case "backpack":
      return "";
    case "map":
      return `<path d="M90 100 L98 96 L106 100 L114 96 L114 112 L106 116 L98 112 L90 116 Z" fill="#fde18c" stroke="${INK}" stroke-width="1.5"/>`;
    default:
      return "";
  }
}

/** Eyes for an animal or plant: round and open, or two happy arcs. */
const petEyes = (happy, y, dx = 12, r = 4) =>
  happy
    ? `<path d="M${60 - dx - 5} ${y + 1} q5 -6 10 0 M${60 + dx - 5} ${y + 1} q5 -6 10 0" ${STROKE}/>`
    : `<circle cx="${60 - dx}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${60 + dx}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${61.4 - dx}" cy="${y - 1.4}" r="1.3" fill="#fff"/><circle cx="${61.4 + dx}" cy="${y - 1.4}" r="1.3" fill="#fff"/>`;

/** True for a companion that is not a person (it has no Rive rig, so its still portrait is the portrait). */
export const isCreature = (character) =>
  /\b(bear|frog|owl|sprout)\b/i.test(String(character?.name || character || ""));

/** Robot, animal and plant companions (Pip the guide robot, Bear, Frog, Little Owl, Sprout) keep their own portraits. */
function companionSVG(character, mood, size) {
  const name = String(character?.name || character || "");
  const accent = character?.accent || "#0d7a74";
  const happy = mood === "celebrating" || mood === "encouraging";
  if (/\bpip\b|\bguide robot\b/i.test(`${name} ${character?.roleEn || ""}`))
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="fl-char-svg fl-arch-svg" aria-hidden="true" focusable="false"><rect width="120" height="120" rx="24" fill="${accent}" opacity=".14"/><path d="M60 16 L60 26" stroke="${INK}" stroke-width="3"/><circle cx="60" cy="14" r="5" fill="#f0b443" stroke="${INK}" stroke-width="2"/><rect x="30" y="26" width="60" height="50" rx="16" fill="#e3f2ee" stroke="${INK}" stroke-width="2.5"/><rect x="38" y="38" width="44" height="24" rx="10" fill="${INK}"/><circle cx="50" cy="50" r="5" fill="#1fa6a2"/><circle cx="70" cy="50" r="5" fill="#1fa6a2"/>${happy ? `<path d="M50 68 Q60 74 70 68" ${STROKE}/>` : `<path d="M52 69 L68 69" ${STROKE}/>`}<rect x="34" y="82" width="52" height="34" rx="12" fill="${accent}" stroke="${INK}" stroke-width="2.5"/><circle cx="60" cy="99" r="6" fill="#fde18c" stroke="${INK}" stroke-width="1.5"/></svg>`;
  const frame = (body) =>
    `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="fl-char-svg fl-arch-svg" aria-hidden="true" focusable="false"><rect width="120" height="120" rx="24" fill="${accent}" opacity=".14"/>${body}</svg>`;
  if (/\bfrog\b/i.test(name))
    return frame(
      `<path d="M22 120 C22 96 40 88 60 88 C80 88 98 96 98 120 Z" fill="#2a7f56" stroke="${INK}" stroke-width="2.4"/><path d="M40 120 C40 104 48 98 60 98 C72 98 80 104 80 120 Z" fill="#dff1d9"/><circle cx="40" cy="36" r="15" fill="#3f9b63" stroke="${INK}" stroke-width="2.4"/><circle cx="80" cy="36" r="15" fill="#3f9b63" stroke="${INK}" stroke-width="2.4"/><ellipse cx="60" cy="62" rx="38" ry="28" fill="#3f9b63" stroke="${INK}" stroke-width="2.4"/><path d="M28 50 Q60 34 92 50 Q60 44 28 50" fill="#3f9b63"/><circle cx="40" cy="35" r="9" fill="#fff"/><circle cx="80" cy="35" r="9" fill="#fff"/>${petEyes(happy, 35, 20, 5)}<circle cx="55" cy="56" r="1.4" fill="${INK}"/><circle cx="65" cy="56" r="1.4" fill="${INK}"/><circle cx="32" cy="66" r="5" fill="#e89a7e" opacity=".55"/><circle cx="88" cy="66" r="5" fill="#e89a7e" opacity=".55"/>${happy ? `<path d="M36 66 Q60 90 84 66 Z" fill="${INK}"/><path d="M48 77 Q60 72 72 77 Q60 86 48 77" fill="#e89a7e"/>` : `<path d="M36 68 Q60 80 84 68" ${STROKE}/>`}`,
    );
  if (/\bowl\b/i.test(name))
    return frame(
      `<path d="M26 118 C20 60 34 30 60 30 C86 30 100 60 94 118 Z" fill="#8a5a2b" stroke="${INK}" stroke-width="2.4"/><path d="M32 42 L30 20 L50 32 Z M88 42 L90 20 L70 32 Z" fill="#8a5a2b" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><path d="M42 118 C40 92 48 82 60 82 C72 82 80 92 78 118 Z" fill="#f2dcb8"/><path d="M50 94 q5 5 10 0 q5 5 10 0 M50 106 q5 5 10 0 q5 5 10 0" fill="none" stroke="#8a5a2b" stroke-width="2"/><circle cx="46" cy="58" r="16" fill="#fff6dc" stroke="${INK}" stroke-width="2.4"/><circle cx="74" cy="58" r="16" fill="#fff6dc" stroke="${INK}" stroke-width="2.4"/>${petEyes(happy, 58, 14, 6)}<path d="M54 68 L66 68 L60 79 Z" fill="#f0b443" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>${happy ? `<path d="M26 92 Q10 78 14 60 M94 92 Q110 78 106 60" fill="none" stroke="#6b4730" stroke-width="9" stroke-linecap="round"/>` : `<path d="M28 78 Q22 98 34 112 M92 78 Q98 98 86 112" fill="none" stroke="#6b4730" stroke-width="7" stroke-linecap="round"/>`}`,
    );
  if (/\bsprout\b/i.test(name))
    return frame(
      `<path d="M60 74 C60 52 59 44 60 34" fill="none" stroke="#2a7f56" stroke-width="6" stroke-linecap="round"/><path d="M60 40 C40 44 24 34 ${happy ? "18 12" : "20 24"} C44 ${happy ? "8" : "16"} 58 22 60 40 Z" fill="#3f9b63" stroke="${INK}" stroke-width="2.2"/><path d="M60 36 C80 40 96 30 ${happy ? "102 8" : "100 20"} C76 ${happy ? "4" : "12"} 62 18 60 36 Z" fill="#57b57c" stroke="${INK}" stroke-width="2.2"/><path d="M30 78 L90 78 L82 118 L38 118 Z" fill="#c85a38" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><rect x="25" y="68" width="70" height="13" rx="4" fill="#d9744f" stroke="${INK}" stroke-width="2.4"/>${petEyes(happy, 92, 10, 3.6)}<circle cx="43" cy="99" r="3.6" fill="#f2c9a0" opacity=".7"/><circle cx="77" cy="99" r="3.6" fill="#f2c9a0" opacity=".7"/>${happy ? `<path d="M52 99 Q60 110 68 99 Z" fill="${INK}"/>` : `<ellipse cx="60" cy="102" rx="3" ry="2.6" fill="${INK}"/>`}`,
    );
  if (/\bbear\b/i.test(name))
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="fl-char-svg fl-arch-svg" aria-hidden="true" focusable="false"><rect width="120" height="120" rx="24" fill="${accent}" opacity=".14"/><circle cx="34" cy="32" r="12" fill="#8a5a2b" stroke="${INK}" stroke-width="2"/><circle cx="86" cy="32" r="12" fill="#8a5a2b" stroke="${INK}" stroke-width="2"/><circle cx="60" cy="58" r="32" fill="#a66b45" stroke="${INK}" stroke-width="2.5"/><ellipse cx="60" cy="70" rx="14" ry="11" fill="#f2c9a0"/><circle cx="48" cy="52" r="3.4" fill="${INK}"/><circle cx="72" cy="52" r="3.4" fill="${INK}"/><ellipse cx="60" cy="64" rx="5" ry="3.5" fill="${INK}"/>${happy ? `<path d="M52 72 Q60 79 68 72" ${STROKE}/>` : `<path d="M55 73 Q60 75 65 73" ${STROKE}/>`}<path d="M24 120 C26 98 40 92 60 92 C80 92 94 98 96 120 Z" fill="${accent}" stroke="${INK}" stroke-width="2"/></svg>`;
  return "";
}

/**
 * Portrait SVG for a character. `mood` is the engine's characterMood (curious, thinking, clarifying, encouraging,
 * celebrating). `size` is the rendered width in px. Returns a raw string wrapped in the Rive partner host
 * (<span data-fl-char data-mood data-accent data-archetype>), so partner-rive.js animates it when allowed.
 * `{ host: false }` returns the bare SVG (for small council seats and thumbnails, which are not Rive hosts).
 */
export function renderArchetypePortraitSVG(
  character,
  mood = "curious",
  size = 112,
  { host = true } = {},
) {
  const a = archetypeFor(character);
  const companion = companionSVG(character, mood, size);
  const svg =
    companion ||
    `<svg viewBox="0 0 120 120" width="${size}" height="${size}" class="fl-char-svg fl-arch-svg fl-arch--${a.id}" aria-hidden="true" focusable="false">
    <rect width="120" height="120" rx="24" fill="${a.accent}" opacity=".14"/>
    ${a.prop === "backpack" ? `<rect x="22" y="88" width="20" height="30" rx="6" fill="#c85a38" stroke="${INK}" stroke-width="2"/>` : ""}
    ${hairBack(a)}
    ${clothing(a)}
    <rect x="52" y="78" width="16" height="12" fill="${a.skin}"/>
    <ellipse cx="60" cy="56" rx="27" ry="29" fill="${a.skin}" stroke="${INK}" stroke-width="2.4"/>
    ${hairFront(a)}
    ${headgear(a)}
    ${glasses(a)}
    <g class="fl-arch-face">${face(a, mood)}</g>
    ${prop(a, mood)}
  </svg>`;
  if (!host || isCreature(character)) return raw(svg);
  const name = typeof character === "string" ? character : character?.name || "";
  return raw(
    `<span class="fl-char fl-char--arch" data-fl-char data-mood="${mood}" data-accent="${a.accent}" data-archetype="${companion ? "guide" : a.id}" data-name="${String(name).replace(/"/g, "&quot;")}" aria-hidden="true">${svg}</span>`,
  );
}
