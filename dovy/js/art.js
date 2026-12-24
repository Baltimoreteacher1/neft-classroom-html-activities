// Original characters drawn as SVG. Each is built around (0,0) = between the feet, about 190 units tall.

const INK = "#1b2140";
const line = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

const MOUTHS = {
  happy: `<path d="M-13 -119 Q0 -104 13 -119" fill="#fff" ${line}/>`,
  wow: `<ellipse cx="0" cy="-113" rx="7" ry="9" fill="#7a2436" ${line}/>`,
  think: `<path d="M-9 -112 Q0 -117 11 -114" fill="none" ${line}/>`,
  calm: `<path d="M-10 -115 Q0 -108 10 -115" fill="none" ${line}/>`,
  brave: `<path d="M-12 -117 Q2 -108 13 -119" fill="none" ${line}/>`,
  sad: `<path d="M-11 -109 Q0 -119 11 -109" fill="none" ${line}/>`,
};

const BROWS = { happy: [0, 0], wow: [-5, -5], think: [-4, 1], calm: [0, 0], brave: [3, -3], sad: [-4, 3] };

function brows(mood, y) {
  const [inner, outer] = BROWS[mood] || BROWS.happy;
  return `<path d="M-22 ${y - 14 + outer} L-6 ${y - 14 + inner} M6 ${y - 14 + inner} L22 ${y - 14 + outer}" fill="none" ${line}/>`;
}

function eyes(mood, y = -134) {
  if (mood === "calm")
    return `${brows(mood, y)}<path d="M-19 ${y} q6 6 12 0 M7 ${y} q6 6 12 0" fill="none" ${line}/>`;
  const up = mood === "think" ? -3 : 0;
  return `${brows(mood, y)}<g fill="#fff" ${line}><circle cx="-13" cy="${y}" r="8"/><circle cx="13" cy="${y}" r="8"/></g>
    <g fill="${INK}"><circle cx="-12" cy="${y + up}" r="4"/><circle cx="14" cy="${y + up}" r="4"/></g>`;
}

const ARMS = {
  stand: ["M-28 -82 L-44 -48", "M28 -82 L44 -48"],
  hero: ["M-28 -82 L-52 -62 L-30 -48", "M28 -82 L52 -62 L30 -48"],
  cheer: ["M-28 -82 L-52 -112 L-56 -148", "M28 -82 L52 -112 L56 -148"],
  point: ["M-28 -82 L-44 -48", "M28 -82 L60 -96 L84 -108"],
  hold: ["M-28 -82 L-38 -58 L-10 -56", "M28 -82 L38 -58 L10 -56"],
  wave: ["M-28 -82 L-44 -48", "M28 -82 L54 -96 L50 -130"],
  fly: ["M-28 -82 L-44 -48", "M28 -86 L46 -128 L44 -170"],
  run: ["M-28 -82 L-52 -94 L-56 -122", "M28 -82 L50 -66 L70 -74"],
  build: ["M-28 -82 L-36 -58 L-6 -62", "M28 -82 L54 -100 L44 -128"],
};

function arms(pose, sleeve, skin) {
  return (ARMS[pose] || ARMS.stand)
    .map((d) => {
      const [x, y] = d.split("L").pop().trim().split(" ");
      return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="${sleeve}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="${x}" cy="${y}" r="10" fill="${skin}" ${line}/>`;
    })
    .join("");
}

const LEGS = {
  stand: ["M-13 -46 V-10", "M13 -46 V-10"],
  run: ["M-12 -46 L-30 -28 L-52 -26", "M12 -46 L32 -34 L28 -8"],
};

function dovyLegs(pose) {
  return (LEGS[pose] || LEGS.stand)
    .map((d) => {
      const [x, y] = d.split(/[LV]/).length > 1 && d.includes("V")
        ? [d.slice(1).split(" ")[0], "-10"]
        : d.split("L").pop().trim().split(" ");
      return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="#2653c9" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="${Number(x) + 3}" cy="${Number(y) + 4}" rx="16" ry="9" fill="#ffc531" ${line}/>`;
    })
    .join("");
}

function dovy(pose, mood) {
  const skin = "#f2bd92";
  return `
    <path d="M-26 -92 C-58 -60 -66 -28 -58 -6 L-30 -18 L0 -4 L30 -18 L58 -6 C66 -28 58 -60 26 -92 Z" fill="#d8323c" ${line}/>
    ${dovyLegs(pose)}
    <path d="M-30 -90 Q0 -100 30 -90 L24 -44 H-24 Z" fill="#2f66e8" ${line}/>
    <path d="M-24 -52 H24 V-42 H-24 Z" fill="#ffc531" ${line}/>
    <g ${line}><rect x="-15" y="-80" width="30" height="20" rx="2" fill="#ffc531"/>
      <rect x="-11" y="-86" width="9" height="6" fill="#ffc531"/><rect x="2" y="-86" width="9" height="6" fill="#ffc531"/></g>
    ${arms(pose, "#2f66e8", skin)}
    <circle cx="0" cy="-128" r="37" fill="${skin}" ${line}/>
    <path d="M-37 -132 C-42 -176 40 -180 37 -132 C28 -150 16 -154 4 -148 C-8 -160 -28 -152 -37 -132 Z" fill="#5a3620" ${line}/>
    <path d="M-21 -163 Q0 -177 21 -163 Q0 -159 -21 -163 Z" fill="#1d3f9e" ${line}/>
    ${eyes(mood)}${MOUTHS[mood] || MOUTHS.happy}
    <g fill="#f08a8a" opacity=".55"><circle cx="-24" cy="-119" r="5"/><circle cx="24" cy="-119" r="5"/></g>`;
}

/** Chip, a small robot made of bricks. */
function chip(pose, mood) {
  const up = pose === "cheer";
  const mouth =
    mood === "sad" ? "M-10 -62 Q0 -70 10 -62" : mood === "wow" ? "M-6 -66 h12 v8 h-12 z" : "M-12 -68 Q0 -56 12 -68";
  return `
    <g fill="#6c7896" ${line}><rect x="-24" y="-16" width="18" height="16"/><rect x="6" y="-16" width="18" height="16"/></g>
    <rect x="-30" y="-52" width="60" height="38" rx="4" fill="#2fb56b" ${line}/>
    <g fill="#ffc531" ${line}><circle cx="-14" cy="-33" r="6"/><circle cx="14" cy="-33" r="6"/></g>
    <g fill="none" stroke="${INK}" stroke-width="10" stroke-linecap="round">
      <path d="M-30 -44 L-44 ${up ? -70 : -28}"/><path d="M30 -44 L44 ${up ? -70 : -28}"/></g>
    <rect x="-34" y="-108" width="68" height="56" rx="8" fill="#e9edf7" ${line}/>
    <g fill="#e9edf7" ${line}><rect x="-24" y="-118" width="16" height="10" rx="3"/><rect x="8" y="-118" width="16" height="10" rx="3"/></g>
    <path d="M0 -108 V-132" ${line}/><circle cx="0" cy="-136" r="7" fill="#d8323c" ${line}/>
    <g fill="${INK}"><rect x="-21" y="-92" width="13" height="13" rx="3"/><rect x="8" y="-92" width="13" height="13" rx="3"/></g>
    <path d="${mouth}" fill="none" ${line}/>`;
}

/** A grown-up or child, varied by colour and hair. */
function person(o, pose, mood) {
  const skin = o.skin;
  return `
    <g fill="${o.legs}" ${line}><path d="M-19 -46 h15 v40 h-15 z"/><path d="M4 -46 h15 v40 h-15 z"/></g>
    <g fill="${INK}"><ellipse cx="-13" cy="-4" rx="14" ry="6"/><ellipse cx="13" cy="-4" rx="14" ry="6"/></g>
    ${o.under || ""}
    <path d="M-28 -90 Q0 -100 28 -90 L${o.dress ? "38 -20 H-38" : "24 -44 H-24"} Z" fill="${o.shirt}" ${line}/>
    ${arms(pose, o.shirt, skin)}
    ${o.backHair || ""}
    <circle cx="0" cy="-128" r="35" fill="${skin}" ${line}/>
    ${o.hair}
    ${eyes(mood)}${MOUTHS[mood] || MOUTHS.happy}
    ${o.extra || ""}`;
}

const PEOPLE = {
  ora: {
    skin: "#c98d63", shirt: "#0f8b8d", legs: "#3b3f66", dress: true,
    backHair: `<circle cx="0" cy="-170" r="17" fill="#3a2a2a" ${line}/>`,
    hair: `<path d="M-35 -130 C-38 -172 38 -172 35 -130 C22 -152 -10 -154 -35 -130 Z" fill="#3a2a2a" ${line}/>`,
    extra: `<g fill="none" stroke="#7a1f5c" stroke-width="3"><circle cx="-13" cy="-134" r="11"/><circle cx="13" cy="-134" r="11"/><path d="M-2 -134 h4"/></g>`,
  },
  gold: {
    skin: "#efc4a4", shirt: "#7a5c3a", legs: "#4a4f5e",
    hair: `<path d="M-30 -150 Q0 -180 30 -150 Q0 -160 -30 -150 Z" fill="#23294a" ${line}/>`,
    extra: `<path d="M-33 -122 C-36 -82 -14 -74 0 -74 C14 -74 36 -82 33 -122 C20 -100 10 -104 0 -104 C-10 -104 -20 -100 -33 -122 Z" fill="#e8e8ee" ${line}/>`,
  },
  noa: {
    skin: "#e0a87e", shirt: "#f07a2b", legs: "#5b3f8c",
    backHair: `<g fill="#27160f" ${line}><circle cx="-34" cy="-122" r="17"/><circle cx="34" cy="-122" r="17"/></g>`,
    hair: `<path d="M-35 -132 C-36 -176 36 -176 35 -132 C20 -148 -18 -148 -35 -132 Z" fill="#27160f" ${line}/>`,
  },
  esther: {
    skin: "#d9a071", shirt: "#7b3fa0", legs: "#4d2a66", dress: true,
    backHair: `<path d="M-40 -130 C-44 -180 44 -180 40 -130 L44 -86 H-44 Z" fill="#2b1a12" ${line}/>`,
    hair: `<path d="M-35 -134 C-30 -168 30 -168 35 -134 C18 -154 -18 -154 -35 -134 Z" fill="#2b1a12" ${line}/>
      <path d="M-22 -163 l4 -22 10 12 8 -18 8 18 10 -12 4 22 Z" fill="#ffc531" ${line}/>`,
  },
  mordechai: {
    skin: "#c99068", shirt: "#27627d", legs: "#333a55", dress: true,
    hair: `<path d="M-35 -138 C-36 -180 36 -180 35 -138 Z" fill="#e9e2d0" ${line}/>`,
    extra: `<path d="M-31 -122 C-32 -86 -12 -80 0 -80 C12 -80 32 -86 31 -122 C18 -102 10 -105 0 -105 C-10 -105 -18 -102 -31 -122 Z" fill="#4a3426" ${line}/>`,
  },
};

/** The Muddler, a lonely swirl cloud who mixes things up. */
function muddler(_pose, mood) {
  const color = mood === "calm" ? "#a9d8f0" : "#a795c9";
  return `
    <path d="M-52 -40 C-86 -44 -84 -98 -48 -100 C-54 -140 2 -156 18 -122 C50 -144 88 -108 62 -82 C92 -58 62 -20 36 -36 C22 -8 -20 -10 -26 -34 C-34 -26 -50 -28 -52 -40 Z" fill="${color}" ${line}/>
    <path d="M-48 -68 q10 -14 22 -2 q-12 10 -14 -2 M36 -56 q10 -14 20 -3 q-11 10 -12 -1" fill="none" ${line}/>
    <g transform="translate(0 50)">${eyes(mood === "calm" ? "calm" : "happy", -128)}
      ${mood === "sad" || mood === "think" ? MOUTHS.sad : MOUTHS.happy}</g>`;
}

function turtle(_pose, mood) {
  return `
    <g fill="#7ec46b" ${line}><ellipse cx="-30" cy="-6" rx="17" ry="9"/><ellipse cx="24" cy="-6" rx="17" ry="9"/>
      <circle cx="46" cy="-32" r="19"/></g>
    <path d="M-44 -10 C-42 -62 34 -62 36 -10 Z" fill="#3f8a4f" ${line}/>
    <path d="M-22 -40 l18 -8 18 8 -6 20 h-24 z" fill="#69a85d" ${line}/>
    <circle cx="51" cy="-36" r="4" fill="${INK}"/>
    <path d="M46 -24 q8 ${mood === "sad" ? -6 : 6} 14 0" fill="none" ${line}/>`;
}

export const CHARACTERS = {
  dovy, chip, muddler, turtle,
  ...Object.fromEntries(Object.entries(PEOPLE).map(([k, o]) => [k, (p, m) => person(o, p, m)])),
};

export const NAMES = {
  dovy: "Dovy", chip: "Chip", muddler: "The Muddler", ora: "Ora", gold: "Mr. Gold",
  noa: "Noa", esther: "Queen Esther", mordechai: "Mordechai", turtle: "Shelly",
};

export { INK, line };
