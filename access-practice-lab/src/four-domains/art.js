// Four-Domain Quest art: domain motifs, the CSS 3D world map and the listening scene backdrops. Decorative (aria-hidden).
// Drawn by src/views/four-domains.js; rules live in model.js.
import * as M from "../four-domains/model.js";
import { speak } from "../speech.js";
import { html, icon, raw } from "../util.js";
import { stageName } from "./shared.js";

// ── art: domain motifs, the 3D world, listening scenes ─────────────────────────
export const MOTIF = {
  listen: `<circle cx="32" cy="32" r="6" fill="#1FA6A2"/><g fill="none" stroke="#1FA6A2" stroke-width="3"><circle class="fd-ring" cx="32" cy="32" r="14"/><circle class="fd-ring r2" cx="32" cy="32" r="22" opacity=".6"/><circle class="fd-ring r3" cx="32" cy="32" r="29" opacity=".35"/></g>`,
  speak: `<path d="M6 12h32a6 6 0 0 1 6 6v12a6 6 0 0 1-6 6H20l-8 8v-8H6a6 6 0 0 1-6-6V18a6 6 0 0 1 6-6z" transform="translate(4 2)" fill="#C8553D"/><path d="M30 30h24a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5h-3v7l-7-7H30a5 5 0 0 1-5-5V35a5 5 0 0 1 5-5z" fill="#F2C15B" stroke="#9a4a26" stroke-width="2"/>`,
  read: `<rect x="14" y="8" width="30" height="40" rx="3" fill="#DCE6EF" stroke="#2F5D8A" stroke-width="2" transform="rotate(-10 29 28)"/><rect x="20" y="14" width="30" height="40" rx="3" fill="#F7F4EC" stroke="#17324D" stroke-width="2.5"/><path d="M26 24h18M26 31h18M26 38h12" stroke="#2F5D8A" stroke-width="2.5" stroke-linecap="round"/>`,
  write: `<path class="fd-ink" d="M6 50c10-14 18 4 28-8s14-6 24-16" fill="none" stroke="#B9862A" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="70" /><path d="M44 8l12 12-22 22-14 3 3-14z" fill="#F2C15B" stroke="#17324D" stroke-width="2.5" stroke-linejoin="round"/>`,
};
export const motif = (s, cls = "") =>
  raw(
    `<svg class="fd-motif ${cls}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${MOTIF[s]}</svg>`,
  );

/** Decorative CSS-3D map: four studios standing on a tilted island, joined by a path. The list beside it carries the meaning. */
export function worldHTML(I, state, { current = null, compact = false } = {}) {
  return html`<div
    class="fd-world ${compact ? "is-compact" : ""}"
    data-fd-parallax
    aria-hidden="true"
  >
    <div class="fd-plane">
      <i class="fd-island"></i><i class="fd-road"></i>
      ${M.STAGES.map((s, i) => {
        const done = state && M.stageDone(state, s);
        const open = state ? M.stageUnlocked(state, s) : i === 0;
        return html`<div
          class="fd-studio fd-s-${s} ${done ? "is-done" : ""} ${s === current ? "is-current" : ""} ${open ? "" : "is-locked"}"
          style="--i:${i}"
        >
          <i class="fd-shadow"></i>
          <div class="fd-bldg">
            <span class="fd-num">${i + 1}</span
            >${motif(s)}<b>${stageName(I, s)}</b>${done ? html`<span class="fd-lit">✓</span>` : ""}
          </div>
        </div>`;
      })}
    </div>
  </div>`;
}

export const P = {
  navy: "#17324D",
  teal: "#1FA6A2",
  paper: "#F7F4EC",
  amber: "#F2C15B",
  ink: "#24323F",
  coral: "#C8553D",
  blue: "#2F5D8A",
};
export const person = (x, y, s, shirt) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-24 64C-22 32-11 26 0 26s22 6 24 38z" fill="${shirt}"/><circle cx="0" cy="8" r="16" fill="#D9A77C"/><path d="M-16 5c0-15 32-15 32 0-9-6-23-6-32 0z" fill="${P.ink}"/></g>`;
export const BACKDROPS = {
  garden: `<rect width="640" height="300" fill="#E7F1EF"/><rect x="40" y="30" width="190" height="150" rx="6" fill="#CFE9F2" stroke="${P.paper}" stroke-width="8"/><circle cx="190" cy="70" r="22" fill="${P.amber}"/><rect x="430" y="40" width="150" height="190" rx="4" fill="#3B4C5C"/><rect x="440" y="50" width="130" height="170" fill="#2A3A49"/><rect y="230" width="640" height="70" fill="#D7C3A0"/><rect x="40" y="188" width="190" height="10" fill="${P.navy}"/>
<g><rect x="70" y="160" width="34" height="28" fill="#B66A45"/><path d="M87 160V112" stroke="#2E7D4F" stroke-width="5"/><ellipse cx="75" cy="122" rx="14" ry="7" fill="#3E9B5E"/><ellipse cx="100" cy="132" rx="14" ry="7" fill="#3E9B5E"/></g>
<g><rect x="150" y="160" width="34" height="28" fill="#B66A45"/><path d="M167 160c0-20-18-18-24-8" fill="none" stroke="#7E8F4F" stroke-width="5"/><ellipse cx="140" cy="152" rx="10" ry="5" fill="#9AA866"/></g>
<g><rect x="488" y="190" width="34" height="28" fill="#B66A45"/><path d="M505 190V120" stroke="#C9C27A" stroke-width="4"/><ellipse cx="494" cy="130" rx="12" ry="6" fill="#E8DB8C"/><ellipse cx="516" cy="142" rx="12" ry="6" fill="#E8DB8C"/></g>`,
  library: `<rect width="640" height="300" fill="#F3EBDD"/>${[30, 470]
    .map(
      (x) =>
        `<rect x="${x}" y="30" width="140" height="200" fill="#8A5A3B"/>${[50, 100, 150]
          .map(
            (y) =>
              `<rect x="${x + 8}" y="${y}" width="124" height="40" fill="#6E4630"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect x="${x + 12 + k * 17}" y="${y + 6}" width="13" height="34" fill="${[P.teal, P.amber, P.blue, P.coral, P.navy, P.paper, P.teal][k]}"/>`).join("")}`,
          )
          .join("")}`,
    )
    .join(
      "",
    )}<rect y="230" width="640" height="70" fill="#C9B48F"/><ellipse cx="320" cy="262" rx="200" ry="26" fill="${P.teal}" opacity=".55"/>`,
  council: `<rect width="640" height="300" fill="#E6ECF2"/><rect x="230" y="26" width="180" height="96" rx="6" fill="#CFE0EC" stroke="${P.paper}" stroke-width="6"/><path d="M240 122v-40h20v-20h20v30h22v-46h24v76h18v-34h26v34h20" fill="#9FB7C9"/><circle cx="560" cy="74" r="34" fill="${P.amber}" stroke="${P.navy}" stroke-width="4"/><path d="M560 52l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="${P.navy}"/><rect y="222" width="640" height="78" fill="#BFC9D3"/><rect x="60" y="196" width="520" height="14" rx="4" fill="#9FB7C9"/>`,
  cafeteria: `<rect width="640" height="300" fill="#F4EEE2"/>${[60, 250, 440]
    .map(
      (x, k) =>
        `<rect x="${x}" y="70" width="150" height="100" rx="8" fill="${[P.teal, P.amber, P.coral][k]}" opacity=".85"/><rect x="${x + 10}" y="80" width="130" height="18" rx="4" fill="${P.paper}"/><ellipse cx="${x + 45}" cy="140" rx="24" ry="10" fill="${P.paper}"/><ellipse cx="${x + 105}" cy="140" rx="24" ry="10" fill="${P.paper}"/>`,
    )
    .join("")}<rect y="228" width="640" height="72" fill="#D8CCB5"/>`,
};
// Drawn in front of the speaker: a podium, a seated audience, a reading rug, trays.
export const heads = (xs, y, shirts) =>
  xs.map((x, k) => `<g transform="translate(${x} ${y})"><path d="M-22 40c0-20 10-26 22-26s22 6 22 26z" fill="${shirts[k % shirts.length]}"/><circle cy="0" r="14" fill="#C99572"/><path d="M-14-3c0-13 28-13 28 0-8-5-20-5-28 0z" fill="${P.ink}"/></g>`).join("");
export const FOREGROUND = {
  council: `<rect x="272" y="206" width="96" height="94" rx="6" fill="${P.navy}"/><circle cx="320" cy="240" r="15" fill="${P.amber}"/><path d="M320 229l4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="${P.navy}"/>${heads([80, 150, 490, 560], 268, [P.teal, P.coral, P.blue, P.amber])}`,
  library: heads([200, 260, 380, 440], 262, [P.coral, P.teal, P.amber, P.blue]),
  garden: heads([250, 400], 270, [P.amber, P.coral]),
  cafeteria: `<rect x="260" y="236" width="120" height="16" rx="4" fill="${P.blue}"/>${heads([110, 530], 266, [P.teal, P.coral])}`,
};
export function sceneSVG(I, quest) {
  const [who] = quest.listen.speaker;
  return raw(`<svg class="fd-scene" viewBox="0 0 640 300" role="img" aria-label="${I.S(`Scene: ${who}`, `Escena: ${quest.listen.speaker[1]}`).replace(/"/g, "&quot;")}">
${BACKDROPS[quest.scene] || BACKDROPS.garden}
<g transform="translate(320 150)"><g class="fd-scene-rings" fill="none" stroke="${P.teal}" stroke-width="4"><circle r="40"/><circle r="70" opacity=".6"/><circle r="100" opacity=".3"/></g></g>
${person(320, 140, 1.6, P.navy)}${FOREGROUND[quest.scene] || ""}</svg>`);
}

// ── shared chrome ──────────────────────────────────────────────────────────────
export function supportBarHTML(I, state) {
  const tier = M.tierOf(state.support);
  const level = state.support.level;
  return html`<div class="fd-support" role="group" aria-label="${I.S("Supports", "Apoyos")}">
    <p>
      <span class="fd-tier is-${tier}">${I.T(...M.TIER_LABELS[tier])}</span>
      <span class="fine"
        >${I.T("You get less help as you answer on your own. You can bring the help back any time.", "Recibes menos ayuda cuando respondes por tu cuenta. Puedes recuperar la ayuda cuando quieras.")}</span
      >
    </p>
    <div class="fd-support-btns">
      <button type="button" class="btn small" data-fd-support="restore">
        ${icon("bulb")} ${I.T("Bring back my help", "Recuperar mi ayuda")}
      </button>
      ${level > 0 ? html`<button type="button" class="btn small btn-secondary" data-fd-support="lower">${I.T("Try with less help", "Probar con menos ayuda")}</button>` : ""}
    </div>
  </div>`;
}
