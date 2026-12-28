/** Small drawings for the ratio stories, in the same order as the stories in text.js. Decorative: the words say the same. */
const svg = (body) => `<svg viewBox="0 0 32 32" aria-hidden="true">${body}</svg>`;
const N = 'stroke="#17324d" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
const cup = (fill, top = "") => svg(`<path d="M6 7h20l-2.6 20H8.6z" fill="#fff" ${N}/><path d="M7.1 13h17.8l-1.9 13H9z" fill="${fill}"/>${top}<path d="M6 7h20l-2.6 20H8.6z" fill="none" ${N}/>`);
const bits = (fill) => [[11, 17], [16, 16], [21, 17.5], [13, 22], [19, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.3" fill="${fill}"/>`).join("");
const drop = (fill) => svg(`<path d="M16 3C21 11 25 15 25 20a9 9 0 0 1-18 0C7 15 11 11 16 3z" fill="${fill}" ${N}/><path d="M11.5 19a5 5 0 0 0 3 5" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`);
const bead = (fill) => svg(`<circle cx="16" cy="16" r="11" fill="${fill}" ${N}/><circle cx="16" cy="16" r="3.4" fill="#fffefa" ${N}/><path d="M9.5 13a7 7 0 0 1 4-4.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`);

const block = svg(`<path d="M3 27V13h9v14zM12 27V6h9v21zM21 27V16h8v11z" fill="#a9dedb" ${N}/><path d="M6 17h3M6 21h3M15 10h3M15 14h3M15 18h3M24 20h2" ${N}/>`);
const clock = svg(`<circle cx="16" cy="16" r="12" fill="#fdf4dd" ${N}/><path d="M16 9v7l5 3" fill="none" ${N}/>`);
const ball = svg(`<circle cx="16" cy="16" r="12" fill="#fff" ${N}/><path d="M16 11l5 3.6-1.9 5.9h-6.2L11 14.6z" fill="#17324d"/><path d="M16 11V4.4M21 14.6l6-2.2M19.1 20.5l3.6 5M12.9 20.5l-3.6 5M11 14.6l-6-2.2" ${N}/>`);
const player = svg(`<circle cx="16" cy="8.5" r="5" fill="#d9a77c" ${N}/><path d="M6 28c0-8 4-12 10-12s10 4 10 12z" fill="#f2c15b" ${N}/>`);
const mango = svg(`<path d="M9 9c6-5 17-1 18 8 .8 7-6 11-12 10C7 26 3 16 9 9z" fill="#f59f3a" ${N}/><path d="M14 8c0-3 3-5 7-4-1 3-4 4.6-7 4z" fill="#4c9a5b" ${N}/><path d="M9.5 14c-1 3 0 6 2 8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`);
const dollar = svg(`<rect x="2.5" y="8" width="27" height="16" rx="2.5" fill="#bfe3c4" ${N}/><circle cx="16" cy="16" r="5.5" fill="#fffefa" ${N}/><path d="M18 14.200c-1-1-3.8-.9-3.8.5 0 1.6 3.7 1 3.7 2.6 0 1.5-2.9 1.5-3.9.4M16 12.200v7.6" fill="none" stroke="#17324d" stroke-width="1.3" stroke-linecap="round"/>`);

export const ART = [
  [cup("#ffe066"), cup("#a5d8ff")],
  [cup("#e9dccb", bits("#6b3fa0")), cup("#f1e3c6", bits("#a8682a"))],
  [drop("#3b82c4"), drop("#f7cf3d")],
  [block, clock],
  [bead("#3b82c4"), bead("#e9ecef")],
  [cup("#a5d8ff"), cup("#f8f4e6", bits("#cfc4a0"))],
  [ball, player],
  [mango, dollar],
];
const many = (art, n) => `<div class="art">${art.repeat(n)}</div>`;
/** One batch of a story, drawn k times. */
export const batches = (story, [x, y], k) =>
  `<div class="groups" aria-hidden="true">${Array.from({ length: k }, () => `<div class="group">${many(ART[story][0], x)}${many(ART[story][1], y)}</div>`).join("")}</div>`;
