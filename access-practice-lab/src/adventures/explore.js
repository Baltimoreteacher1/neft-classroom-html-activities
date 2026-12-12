// Adventure Worlds — explorable clue scenes. A clue scene becomes a place: the world's own environment with every
// clue standing in it as an object the student inspects. Inspecting opens a lens card with the clue text and the same
// "Add to my board" action as the written list; the guide reacts to each decision; kept clues get pinned with a thread
// to the evidence lamp, set-aside clues dim, and the place changes when the board is complete.
//
// Pure markup (no DOM, no state). The engine and src/views/adventures.js own every decision and save:
//   data-adv-inspect="<clueId>"  opens the lens (answer.lens, answer.seen)
//   data-adv-clue="<clueId>"     the engine's existing add-to-board action
// The written clue list under the scene stays the complete text alternative, so nothing depends on the picture.

import { artSrc } from "../views/adventures-scenes.js";
import { esc, html, icon as iconRaw, raw, rawText } from "../util.js";

const icon = (name) => rawText(iconRaw(name));
import * as K from "./checks.js";

const W = 800;
const H = 380;

// ── object glyphs, chosen from the clue's own words ──────────────────────────────────────────────────────────────
const GLYPHS = [
  [
    /lock|key|case/,
    `<rect x="14" y="26" width="36" height="28" rx="5" fill="#f2c15b" stroke="#17324d" stroke-width="3"/><path d="M22 26v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#17324d" stroke-width="3.5"/>`,
  ],
  [
    /glass|window|crack/,
    `<rect x="12" y="10" width="40" height="44" rx="4" fill="#cfe7f2" stroke="#17324d" stroke-width="3"/><path d="M32 10v44M12 32h40" stroke="#17324d" stroke-width="2.5"/><path d="M18 16l8 8" stroke="#fff" stroke-width="3"/>`,
  ],
  [
    /foot|shoe|print|mud|track/,
    `<ellipse cx="24" cy="38" rx="8" ry="13" fill="#8a6a43"/><ellipse cx="42" cy="26" rx="7" ry="11" fill="#8a6a43"/><circle cx="20" cy="22" r="3" fill="#8a6a43"/><circle cx="38" cy="10" r="3" fill="#8a6a43"/>`,
  ],
  [
    /sensor|screen|alert|monitor|reading|meter|thermometer|temperature/,
    `<rect x="10" y="14" width="44" height="32" rx="5" fill="#17324d"/><path d="M16 34l8-8 6 6 10-12 8 6" fill="none" stroke="#5ee0c2" stroke-width="3"/><rect x="26" y="48" width="12" height="6" fill="#17324d"/>`,
  ],
  [
    /wrapper|trash|candy|cup|bottle|plastic/,
    `<path d="M18 18h28l-4 36H22z" fill="#f2765a" stroke="#17324d" stroke-width="3"/><rect x="14" y="12" width="36" height="7" rx="3" fill="#17324d"/>`,
  ],
  [
    /plant|leaf|tree|seed|flower|garden|algae|kelp/,
    `<path d="M32 56V26" stroke="#2f6b3a" stroke-width="4"/><path d="M32 30c-16-2-20-14-18-20 10 0 18 6 18 20zM32 26c12-4 18-14 16-20-10 2-16 8-16 20z" fill="#3fa36b"/>`,
  ],
  [
    /anemone|crab|animal|fish|bird|shell|snail|starfish|creature/,
    `<circle cx="32" cy="34" r="14" fill="#f2765a" stroke="#17324d" stroke-width="3"/><path d="M20 24l-6-10M28 20l-2-12M36 20l2-12M44 24l6-10" stroke="#f2765a" stroke-width="4" stroke-linecap="round"/>`,
  ],
  [
    /water|pool|tide|rain|wet|flood|ocean|river|humid|drop/,
    `<path d="M32 8c10 14 16 22 16 30a16 16 0 0 1-32 0c0-8 6-16 16-30z" fill="#3b9bd1" stroke="#17324d" stroke-width="3"/><path d="M24 40a8 8 0 0 0 8 8" stroke="#fff" stroke-width="3" fill="none"/>`,
  ],
  [
    /phone|call|radio|message|text|email|voicemail/,
    `<rect x="20" y="8" width="24" height="48" rx="6" fill="#17324d"/><rect x="24" y="14" width="16" height="30" rx="2" fill="#cfe7f2"/><circle cx="32" cy="50" r="2.5" fill="#fff"/>`,
  ],
  [
    /map|route|street|path|bus|stop|survey|sign/,
    `<path d="M8 16l16-6 16 6 16-6v38l-16 6-16-6-16 6z" fill="#f7f4ec" stroke="#17324d" stroke-width="3"/><path d="M24 10v38M40 16v38" stroke="#17324d" stroke-width="2"/><circle cx="46" cy="26" r="4" fill="#f2765a"/>`,
  ],
  [
    /book|page|story|letter|diary|journal|poem|chapter/,
    `<path d="M8 14c8-4 16-4 24 2 8-6 16-6 24-2v38c-8-4-16-4-24 2-8-6-16-6-24-2z" fill="#fff" stroke="#17324d" stroke-width="3"/><path d="M32 16v38" stroke="#17324d" stroke-width="2.5"/>`,
  ],
  [
    /number|percent|data|chart|graph|count|vote|%|\d/,
    `<rect x="10" y="10" width="44" height="44" rx="5" fill="#fff" stroke="#17324d" stroke-width="3"/><rect x="18" y="34" width="7" height="14" fill="#1fa6a2"/><rect x="29" y="24" width="7" height="24" fill="#f2c15b"/><rect x="40" y="16" width="7" height="32" fill="#17324d"/>`,
  ],
  [
    /photo|camera|picture|video/,
    `<rect x="8" y="18" width="48" height="34" rx="6" fill="#17324d"/><circle cx="32" cy="35" r="10" fill="#cfe7f2" stroke="#fff" stroke-width="3"/><rect x="20" y="12" width="14" height="8" rx="2" fill="#17324d"/>`,
  ],
  [
    /stone|carving|ruin|statue|wall|brick|tile|pottery|bowl/,
    `<path d="M10 54l6-34 16-10 18 10 4 34z" fill="#b9a68a" stroke="#17324d" stroke-width="3"/><path d="M22 32h20M24 42h16" stroke="#17324d" stroke-width="2.5"/>`,
  ],
  [
    /note|paper|label|log|record|list|form|card|ticket|receipt|sheet|notice/,
    `<path d="M14 8h26l10 10v38H14z" fill="#fff" stroke="#17324d" stroke-width="3"/><path d="M20 26h24M20 34h24M20 42h16" stroke="#9fb3c2" stroke-width="3"/>`,
  ],
];
const FALLBACK = `<rect x="12" y="18" width="40" height="34" rx="6" fill="#e3f2ee" stroke="#17324d" stroke-width="3"/><path d="M12 28h40" stroke="#17324d" stroke-width="3"/><rect x="27" y="24" width="10" height="9" rx="2" fill="#f2c15b"/>`;

/** The glyph for a clue, chosen from its keys and its English text. */
export function glyphFor(clue) {
  const words = `${(clue.keys || []).join(" ")} ${clue.text?.en || ""}`.toLowerCase();
  const hit = GLYPHS.find(([re]) => re.test(words));
  return hit ? hit[1] : FALLBACK;
}

// ── world environments (800 × 380) ──────────────────────────────────────────────────────────────────────────────
// Each place has its own light and silhouette; the two worlds with photographed rooms keep their photographs.
const PHOTO = {
  "mystery-museum": "/access-practice-lab/pictures/premium/museum-gallery",
  "newsroom-studio": "/access-practice-lab/pictures/premium/newsroom-editorial",
};
const ENV = {
  "science-island": `<rect width="800" height="380" fill="#bfe3ef"/><circle cx="660" cy="70" r="40" fill="#f2c15b"/><path d="M0 170 Q200 150 400 170 T800 165 V380 H0z" fill="#3b9bd1"/><path d="M0 230 Q140 205 300 236 T620 228 T800 240 V380 H0z" fill="#8a7b67"/><ellipse cx="220" cy="300" rx="120" ry="30" fill="#2c7fb0" opacity=".85"/><ellipse cx="560" cy="318" rx="140" ry="34" fill="#2c7fb0" opacity=".7"/><g class="adv-x-amb"><path d="M0 178 q40 -8 80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0 t80 0" stroke="#e3f2ee" stroke-width="3" fill="none" opacity=".7"/></g>`,
  "city-of-conversations": `<rect width="800" height="380" fill="#f6e6c8"/><g fill="#5d7387">${[
    [20, 60, 120, 230],
    [160, 100, 110, 190],
    [300, 40, 130, 250],
    [460, 90, 100, 200],
    [580, 50, 200, 240],
  ]
    .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/>`)
    .join(
      "",
    )}</g><g fill="#f2c15b" opacity=".85">${Array.from({ length: 18 }, (_, i) => `<rect x="${40 + (i % 9) * 82}" y="${110 + Math.floor(i / 9) * 60}" width="18" height="22" rx="2"/>`).join("")}</g><rect x="0" y="290" width="800" height="90" fill="#3b4650"/><path d="M0 334h800" stroke="#f7f4ec" stroke-width="5" stroke-dasharray="40 30"/><rect x="330" y="230" width="140" height="60" rx="6" fill="#f2765a"/><path d="M320 230h160l-14-22H334z" fill="#17324d"/>`,
  "community-design-lab": `<rect width="800" height="380" fill="#e7f2e6"/><rect x="60" y="70" width="680" height="260" rx="14" fill="#2c5f86"/><g stroke="#cfe7f2" stroke-width="1.5" opacity=".5">${Array.from({ length: 16 }, (_, i) => `<path d="M${60 + i * 45} 70v260"/>`).join("")}${Array.from({ length: 6 }, (_, i) => `<path d="M60 ${70 + i * 45}h680"/>`).join("")}</g><path d="M120 280 Q260 150 420 220 T700 140" stroke="#f2c15b" stroke-width="6" fill="none" stroke-dasharray="14 10"/><circle cx="240" cy="150" r="34" fill="#3fa36b" opacity=".85"/><rect x="520" y="230" width="120" height="60" rx="8" fill="#f7f4ec" opacity=".85"/>`,
  storyverse: `<rect width="800" height="380" fill="#24323f"/><g>${Array.from({ length: 5 }, (_, r) => `<rect x="0" y="${40 + r * 66}" width="800" height="10" fill="#6b4f2a"/>${Array.from({ length: 22 }, (_, c) => `<rect x="${8 + c * 36}" y="${4 + r * 66 + (c % 3) * 4}" width="${24 + (c % 4) * 3}" height="${36 - (c % 3) * 4}" fill="${["#1fa6a2", "#f2c15b", "#f2765a", "#cfe7f2"][(c + r) % 4]}" opacity=".85"/>`).join("")}`).join("")}</g><g class="adv-x-amb"><circle cx="400" cy="190" r="70" fill="#f2c15b" opacity=".18"/></g>`,
  "lost-city": `<rect width="800" height="380" fill="#cfe2c4"/><path d="M0 120 Q120 60 240 110 T520 90 T800 120 V0 H0z" fill="#2f6b3a"/><g fill="#a89478" stroke="#6b5a45" stroke-width="3"><path d="M300 290 l40 -150 h120 l40 150z"/><rect x="340" y="120" width="120" height="24"/><rect x="80" y="200" width="120" height="90"/><rect x="600" y="180" width="140" height="110"/></g><rect x="0" y="290" width="800" height="90" fill="#8a7b5a"/><g fill="#3fa36b">${[
    [60, 190],
    [210, 170],
    [560, 160],
    [770, 170],
  ]
    .map(([x, y]) => `<path d="M${x} ${y} q-30 20 0 40 q30 -20 0 -40z"/>`)
    .join("")}</g>`,
};
const DEFAULT_ENV = `<rect width="800" height="380" fill="#e3f2ee"/><rect x="0" y="290" width="800" height="90" fill="#cfd8dc"/>`;

// Where objects stand, in viewBox units; worlds share a pleasant spread unless they set their own.
const SLOTS = {
  default: [
    [120, 250],
    [300, 300],
    [470, 240],
    [640, 290],
    [210, 170],
    [560, 160],
    [380, 175],
    [720, 200],
  ],
  "science-island": [
    [200, 290],
    [560, 310],
    [380, 250],
    [680, 250],
    [110, 230],
    [460, 330],
    [300, 210],
    [740, 320],
  ],
  "city-of-conversations": [
    [400, 262],
    [120, 320],
    [640, 320],
    [260, 250],
    [540, 250],
    [90, 200],
    [720, 210],
    [400, 340],
  ],
};

function backdropHTML(worldId) {
  const photo = PHOTO[worldId];
  if (photo)
    return `<img class="adv-x-photo" src="${photo}.jpg" srcset="${photo}-640.jpg 640w, ${photo}.jpg 1440w" sizes="(max-width: 700px) 100vw, 1000px" alt="" width="1440" height="810" loading="lazy" decoding="async">`;
  return `<svg class="adv-x-env" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${ENV[worldId] || DEFAULT_ENV}</svg>`;
}

// ── guide reactions (scripted, not a live tutor) ────────────────────────────────────────────────────────────────
function guideLine(I, world, scene, a, st) {
  const last = scene.clues.find((c) => c.id === a.last);
  if (st.done)
    return I.S(
      "That's the full board. Look at the threads: what story do these clues tell together?",
      "El tablero está completo. Mira los hilos: ¿qué historia cuentan estas pistas juntas?",
    );
  if (last && last.relevant)
    return I.S(
      "That one fits. Keep looking: what else is out of place?",
      "Esa encaja. Sigue buscando: ¿qué más está fuera de lugar?",
    );
  if (last && !last.relevant)
    return I.S(
      `Hmm, I'm not sure that one helps. ${last.why.en}`,
      `Mmm, no estoy seguro de que esa ayude. ${last.why.es}`,
    );
  if (a.lens)
    return I.S(
      "Read it closely. Does it help answer the question?",
      "Léela con cuidado. ¿Ayuda a responder la pregunta?",
    );
  return I.S(
    "Look around. Tap anything that seems important, then decide if it belongs on the board.",
    "Mira a tu alrededor. Toca lo que parezca importante y decide si va en el tablero.",
  );
}

/**
 * The explorable scene for one clue scene.
 *   a   the scene's saved answer: { picked[], aside[], last, lens, seen[] }
 */
export function exploreSceneHTML(I, world, scene, a = {}) {
  const clues = scene.clues || [];
  if (!clues.length) return "";
  const picked = a.picked || [];
  const aside = a.aside || [];
  const seen = a.seen || [];
  const st = K.boardStatus(scene, picked);
  const slots = SLOTS[world.id] || SLOTS.default;
  const lamp = Math.round((100 * st.kept) / Math.max(1, st.need));
  const lens = clues.find((c) => c.id === a.lens);
  const lensIdx = lens ? clues.indexOf(lens) : -1;
  const guideArt = world.guide?.art ? artSrc(world.guide.art) : "";

  const threads = clues
    .map((c, k) => (picked.includes(c.id) ? slots[k % slots.length] : null))
    .filter(Boolean)
    .map(
      ([x, y]) =>
        `<path class="adv-x-thread" d="M${x} ${y - 20} Q${(x + 40) / 2} ${Math.min(y, 40) - 10} 40 40"/>`,
    )
    .join("");

  const objects = clues.map((c, k) => {
    const [x, y] = slots[k % slots.length];
    const state = picked.includes(c.id)
      ? "kept"
      : aside.includes(c.id)
        ? "aside"
        : seen.includes(c.id)
          ? "seen"
          : "new";
    const stateText = {
      kept: I.S("on your board", "en tu tablero"),
      aside: I.S("set aside", "descartada"),
      seen: I.S("inspected", "inspeccionada"),
      new: I.S("not inspected yet", "sin inspeccionar"),
    }[state];
    return `<button type="button" class="adv-x-obj is-${state}${a.lens === c.id ? " is-open" : ""}" style="left:${((x / W) * 100).toFixed(2)}%;top:${((y / H) * 100).toFixed(2)}%;--k:${k}" data-adv-inspect="${esc(c.id)}" aria-pressed="${a.lens === c.id}" aria-label="${esc(I.S(`Object ${k + 1}, ${stateText}`, `Objeto ${k + 1}, ${stateText}`))}"><svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true" focusable="false">${glyphFor(c)}</svg><span class="adv-x-num" aria-hidden="true">${k + 1}</span></button>`;
  });

  const lensHTML = lens
    ? `<div class="adv-x-lens" role="group" aria-labelledby="advLensH">
        <p id="advLensH" class="adv-x-lens-h" tabindex="-1">${icon("search")} ${esc(I.S(`Object ${lensIdx + 1}`, `Objeto ${lensIdx + 1}`))}</p>
        <p class="adv-x-lens-text" lang="en">${esc(lens.text.en)}</p>
        ${
          picked.includes(lens.id)
            ? `<p class="adv-x-lens-state is-kept">${icon("check")} ${esc(I.S("On your board", "En tu tablero"))}</p>`
            : aside.includes(lens.id)
              ? `<p class="adv-x-lens-state is-aside">${icon("x")} ${esc(I.S("Set aside", "Descartada"))}: ${esc(I.S(lens.why.en, lens.why.es))}</p>`
              : st.done
                ? ""
                : `<button type="button" class="btn small btn-primary" data-adv-clue="${esc(lens.id)}">${icon("pin")} ${esc(I.S("Add to my board", "Agregar a mi tablero"))}</button>`
        }
      </div>`
    : "";

  return html`<section
    class="adv-x ${st.done ? "is-solved" : ""}"
    data-world="${world.id}"
    aria-label="${I.S("Explore the scene", "Explora la escena")}"
  >
    <div class="adv-x-place">
      ${raw(backdropHTML(world.id))}
      <svg
        class="adv-x-threads"
        viewBox="0 0 ${W} ${H}"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        ${raw(threads)}
      </svg>
      <div class="adv-x-lamp" style="--lamp:${lamp}%" aria-hidden="true"><span></span></div>
      ${raw(objects.join(""))}
    </div>
    ${raw(lensHTML)}
    <div class="adv-x-guide" role="status">
      ${guideArt ? html`<img class="adv-x-guide-art" src="${guideArt}" alt="" width="64" height="64" />` : ""}
      <p><strong>${world.guide?.name || ""}</strong> ${guideLine(I, world, scene, a, st)}</p>
    </div>
    <p class="adv-x-help fine">
      ${I.T(`Inspected ${seen.length} of ${clues.length} objects. Every object is also written out in the list below.`, `Inspeccionaste ${seen.length} de ${clues.length} objetos. Cada objeto también está escrito en la lista de abajo.`)}
    </p>
  </section>`;
}
