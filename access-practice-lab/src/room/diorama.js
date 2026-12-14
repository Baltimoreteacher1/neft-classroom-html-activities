// Studio dioramas for the four skill rooms (src/views/room.js): three inline SVG planes (back wall, the domain's
// motif, a foreground) set at different depths in a CSS 3D stage (room.css .studio-diorama). Decorative only:
// the wrapper is aria-hidden and every meaning on the page is carried by text. Palette only (navy, teal,
// off-white, amber, body text; coral steps mark Speaking). Markup is static strings with no learner data.
//
// Motifs (FOUR-DOMAINS.md): Listening = sound rings rippling from a speaker; Reading = pages floating up toward a
// window of light; Speaking = two people taking turns in speech bubbles; Writing = an ink trail laying
// sentences that stack into a paragraph. The still pose (reduced motion) shows every part at once.

const VIEW = 'viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice" focusable="false"';
const plane = (layer, body) => `<svg class="dio-plane dio-${layer}" ${VIEW}>${body}</svg>`;

/** Acoustic panels on the Listening wall. */
const panels = () => {
  let out = "";
  for (let row = 0; row < 3; row += 1)
    for (let col = 0; col < 8; col += 1) {
      const bright = (row + col) % 5 === 1;
      out += `<rect x="${24 + col * 78}" y="${22 + row * 64}" width="62" height="50" rx="12" fill="${bright ? "#1FA6A2" : "#0d7a80"}" opacity="${bright ? 0.26 : 0.14}"/>`;
    }
  return out;
};

/** Right-facing arcs of a ripple centred on (cx, cy). */
const arc = (cx, cy, r, i) => {
  const a = (55 * Math.PI) / 180;
  const x = (cx + r * Math.cos(a)).toFixed(1);
  const y1 = (cy - r * Math.sin(a)).toFixed(1);
  const y2 = (cy + r * Math.sin(a)).toFixed(1);
  return `<path class="dio-ring r${i}" d="M${x} ${y1}A${r} ${r} 0 0 1 ${x} ${y2}"/>`;
};

/** A small word card: a pill with two text strokes (no real words, so it reads the same in any language). */
const chip = (x, y, i, ink = "#0d7a80") =>
  `<g transform="translate(${x} ${y})"><g class="dio-bob b${i}"><rect x="-38" y="-15" width="76" height="30" rx="15" fill="#F7F4EC"/><rect x="-26" y="-4" width="28" height="8" rx="4" fill="${ink}"/><rect x="7" y="-4" width="18" height="8" rx="4" fill="#F2C15B"/></g></g>`;

const sparkle = (x, y, s, i, fill = "#F2C15B") =>
  `<path class="dio-twinkle t${i}" transform="translate(${x} ${y}) scale(${s})" d="M0-10L2.6-2.6 10 0 2.6 2.6 0 10-2.6 2.6-10 0-2.6-2.6Z" fill="${fill}"/>`;

const LISTENING = [
  plane(
    "back",
    `<defs><linearGradient id="dioL-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c5f68"/><stop offset="1" stop-color="#073f46"/></linearGradient><radialGradient id="dioL-glow" cx=".3" cy=".6" r=".55"><stop offset="0" stop-color="#7fd6d2" stop-opacity=".45"/><stop offset="1" stop-color="#7fd6d2" stop-opacity="0"/></radialGradient></defs>
    <rect width="640" height="360" fill="url(#dioL-wall)"/>${panels()}<rect width="640" height="360" fill="url(#dioL-glow)"/>
    <path d="M0 292L640 274V360H0Z" fill="#062f35"/><path d="M0 292L640 274" stroke="#1FA6A2" stroke-width="3" opacity=".55"/>
    <ellipse cx="170" cy="306" rx="92" ry="12" fill="#04252a" opacity=".7"/><ellipse cx="520" cy="304" rx="70" ry="10" fill="#04252a" opacity=".7"/>`,
  ),
  plane(
    "mid",
    `<g><rect x="126" y="148" width="92" height="146" rx="18" fill="#17324D" stroke="#1FA6A2" stroke-width="3"/>
    <circle cx="172" cy="184" r="13" fill="#0d7a80"/><circle cx="172" cy="184" r="5" fill="#F7F4EC"/>
    <circle cx="172" cy="246" r="32" fill="#0d7a80"/><circle cx="172" cy="246" r="20" fill="#073f46"/><circle cx="172" cy="246" r="7" fill="#F7F4EC"/>
    <rect x="140" y="292" width="12" height="10" rx="3" fill="#17324D"/><rect x="192" y="292" width="12" height="10" rx="3" fill="#17324D"/></g>
    <g class="dio-rings" fill="none" stroke="#7fd6d2" stroke-width="6" stroke-linecap="round">${[46, 92, 138, 184].map((r, i) => arc(214, 222, r, i + 1)).join("")}</g>
    <g><path d="M468 304Q468 254 520 254Q572 254 572 304Z" fill="#1FA6A2"/><rect x="510" y="236" width="20" height="22" rx="8" fill="#9c6a3f"/>
    <circle cx="520" cy="216" r="30" fill="#b07a45"/><path d="M490 214Q490 180 520 180Q552 180 551 212Q540 196 520 197Q500 198 490 214Z" fill="#17324D"/>
    <path d="M486 220Q486 174 520 174Q554 174 554 220" fill="none" stroke="#F2C15B" stroke-width="7" stroke-linecap="round"/>
    <rect x="478" y="208" width="16" height="28" rx="7" fill="#F2C15B"/><rect x="546" y="208" width="16" height="28" rx="7" fill="#F2C15B"/>
    <circle cx="510" cy="220" r="3" fill="#24323F"/><circle cx="528" cy="220" r="3" fill="#24323F"/><path d="M512 232Q519 237 526 232" fill="none" stroke="#24323F" stroke-width="2.5" stroke-linecap="round"/></g>`,
  ),
  plane(
    "front",
    `${chip(318, 118, 1)}${chip(404, 266, 2)}${chip(440, 150, 3, "#17324D")}${sparkle(96, 70, 1, 1)}${sparkle(600, 92, 0.8, 2, "#F7F4EC")}${sparkle(286, 312, 0.7, 3)}`,
  ),
];

/** A loose page: a sheet with three text strokes, floating inside its own group so CSS can drift it. */
const page = (x, y, rot, s, i) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g class="dio-page p${i}"><rect x="-26" y="-33" width="52" height="66" rx="5" fill="#F7F4EC"/><path d="M-26-33h52v10h-52z" fill="#e1ecf8"/><rect x="-17" y="-12" width="34" height="5" rx="2.5" fill="#4c8fd6"/><rect x="-17" y="0" width="28" height="5" rx="2.5" fill="#4c8fd6" opacity=".7"/><rect x="-17" y="12" width="31" height="5" rx="2.5" fill="#4c8fd6" opacity=".7"/></g></g>`;

const READING = [
  plane(
    "back",
    `<defs><linearGradient id="dioR-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f4a7d"/><stop offset="1" stop-color="#14305a"/></linearGradient><linearGradient id="dioR-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFBEF"/><stop offset=".55" stop-color="#F7E3A8"/><stop offset="1" stop-color="#F2C15B"/></linearGradient><radialGradient id="dioR-halo" cx=".75" cy=".35" r=".5"><stop offset="0" stop-color="#F7F4EC" stop-opacity=".4"/><stop offset="1" stop-color="#F7F4EC" stop-opacity="0"/></radialGradient></defs>
    <rect width="640" height="360" fill="url(#dioR-wall)"/><rect width="640" height="360" fill="url(#dioR-halo)"/>
    <path d="M404 252V116a78 78 0 0 1 156 0V252Z" fill="url(#dioR-light)"/>
    <path d="M482 40V252M404 150H560" stroke="#1f4a7d" stroke-width="7"/><path d="M404 252V116a78 78 0 0 1 156 0V252Z" fill="none" stroke="#F7F4EC" stroke-width="5" opacity=".7"/>
    <rect x="392" y="250" width="180" height="12" rx="4" fill="#F7F4EC" opacity=".85"/>
    <path d="M410 260L556 260L360 360H70Z" fill="#F7F4EC" opacity=".12"/>
    <rect x="40" y="96" width="168" height="9" rx="3" fill="#0f2647"/>
    <g><rect x="52" y="52" width="14" height="44" rx="2" fill="#1FA6A2"/><rect x="69" y="60" width="12" height="36" rx="2" fill="#F2C15B"/><rect x="84" y="48" width="16" height="48" rx="2" fill="#F7F4EC"/><rect x="103" y="58" width="12" height="38" rx="2" fill="#4c8fd6"/><rect x="118" y="64" width="22" height="32" rx="2" fill="#0d7a80" transform="rotate(-14 129 96)"/></g>
    <path d="M0 300L640 286V360H0Z" fill="#102849"/>`,
  ),
  plane(
    "mid",
    `<g><path d="M118 300Q168 280 214 296L214 318Q168 304 118 322Z" fill="#2b5f9e"/><path d="M310 300Q260 280 214 296L214 318Q260 304 310 322Z" fill="#2b5f9e"/>
    <path d="M124 292Q168 272 214 288V310Q168 296 124 314Z" fill="#F7F4EC"/><path d="M304 292Q260 272 214 288V310Q260 296 304 314Z" fill="#FFFDF6"/>
    <path d="M140 292q30-10 60-2M140 300q30-10 60-2M228 290q30-8 60 2M228 298q30-8 60 2" stroke="#4c8fd6" stroke-width="3" fill="none" opacity=".6" stroke-linecap="round"/></g>
    ${page(250, 226, -12, 1, 1)}${page(318, 178, 9, 0.88, 2)}${page(380, 136, -7, 0.76, 3)}${page(436, 102, 12, 0.62, 4)}`,
  ),
  plane(
    "front",
    `<g fill="#F2C15B">${[
      [236, 268, 3],
      [290, 214, 2.5],
      [350, 166, 2.5],
      [408, 128, 2],
      [460, 90, 2],
    ]
      .map(
        ([x, y, r], i) =>
          `<circle class="dio-twinkle t${(i % 3) + 1}" cx="${x}" cy="${y}" r="${r}"/>`,
      )
      .join(
        "",
      )}</g>${sparkle(584, 60, 0.9, 2, "#F7F4EC")}${sparkle(70, 210, 0.7, 3)}${sparkle(372, 300, 0.6, 1, "#F7F4EC")}`,
  ),
];

/** A speech bubble with a tail toward its speaker and three message strokes. */
const bubble = (side) =>
  side === "left"
    ? `<g class="dio-bubble b-left"><rect x="126" y="54" width="164" height="78" rx="26" fill="#C0452A"/><path d="M178 128L170 156L204 128Z" fill="#C0452A"/><rect x="150" y="76" width="96" height="9" rx="4.5" fill="#F7F4EC"/><rect x="150" y="94" width="116" height="9" rx="4.5" fill="#F7F4EC" opacity=".8"/><rect x="150" y="112" width="60" height="9" rx="4.5" fill="#F2C15B"/></g>`
    : `<g class="dio-bubble b-right"><rect x="352" y="70" width="164" height="78" rx="26" fill="#F7F4EC" stroke="#C0452A" stroke-width="4"/><path d="M460 146L470 172L436 146Z" fill="#F7F4EC" stroke="#C0452A" stroke-width="4" stroke-linejoin="round"/><rect x="434" y="144" width="30" height="6" fill="#F7F4EC"/><rect x="376" y="92" width="104" height="9" rx="4.5" fill="#17324D"/><rect x="376" y="110" width="80" height="9" rx="4.5" fill="#17324D" opacity=".7"/><rect x="376" y="128" width="48" height="9" rx="4.5" fill="#1FA6A2"/></g>`;

const SPEAKING = [
  plane(
    "back",
    `<defs><linearGradient id="dioS-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdeee8"/><stop offset="1" stop-color="#f8d6c8"/></linearGradient></defs>
    <rect width="640" height="360" fill="url(#dioS-wall)"/>
    <path d="M40 300V120a70 70 0 0 1 140 0V300Z" fill="#fbe2d8"/><path d="M460 300V120a70 70 0 0 1 140 0V300Z" fill="#fbe2d8"/>
    <circle cx="200" cy="230" r="96" fill="#17324D" opacity=".06"/><circle cx="440" cy="230" r="96" fill="#1FA6A2" opacity=".1"/>
    <path d="M0 296L640 284V360H0Z" fill="#eec0ad"/><ellipse cx="320" cy="322" rx="230" ry="22" fill="#e3a58e" opacity=".55"/>`,
  ),
  plane(
    "mid",
    `<g><path d="M132 336Q132 254 200 254Q268 254 268 336Z" fill="#17324D"/><rect x="189" y="234" width="22" height="24" rx="8" fill="#7a4e2e"/>
    <circle cx="200" cy="208" r="34" fill="#8d5a3b"/><path d="M166 206Q164 168 200 168Q236 168 236 200Q222 184 200 186Q180 188 166 206Z" fill="#14202e"/>
    <circle cx="212" cy="210" r="3.4" fill="#14202e"/><circle cx="228" cy="210" r="3.4" fill="#14202e"/><path d="M212 224Q220 230 228 223" fill="none" stroke="#14202e" stroke-width="2.6" stroke-linecap="round"/></g>
    <g><path d="M372 336Q372 254 440 254Q508 254 508 336Z" fill="#0d7a80"/><rect x="429" y="234" width="22" height="24" rx="8" fill="#a4724a"/>
    <circle cx="440" cy="208" r="34" fill="#c58b5c"/><path d="M404 212Q400 168 440 168Q478 168 476 212Q468 186 440 186Q414 188 404 212Z" fill="#24323F"/><circle cx="464" cy="172" r="14" fill="#24323F"/>
    <circle cx="414" cy="210" r="3.4" fill="#14202e"/><circle cx="430" cy="210" r="3.4" fill="#14202e"/><path d="M413 224Q421 230 429 223" fill="none" stroke="#14202e" stroke-width="2.6" stroke-linecap="round"/></g>
    ${bubble("left")}${bubble("right")}`,
  ),
  plane(
    "front",
    `<path class="dio-turn" d="M232 46Q322 -6 420 62" fill="none" stroke="#F2C15B" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 13"/><path d="M406 50L424 66L402 70Z" fill="#F2C15B"/>
    ${sparkle(92, 76, 0.9, 1, "#C0452A")}${sparkle(570, 64, 0.8, 2)}${sparkle(318, 196, 0.6, 3, "#1FA6A2")}`,
  ),
];

const LINES = [
  [230, 132, 196],
  [212, 158, 230],
  [212, 184, 214],
  [212, 210, 226],
  [212, 236, 176],
  [212, 262, 112],
];

const WRITING = [
  plane(
    "back",
    `<defs><linearGradient id="dioW-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3550"/><stop offset="1" stop-color="#24323F"/></linearGradient><radialGradient id="dioW-lamp" cx=".38" cy=".3" r=".6"><stop offset="0" stop-color="#F2C15B" stop-opacity=".5"/><stop offset="1" stop-color="#F2C15B" stop-opacity="0"/></radialGradient></defs>
    <rect width="640" height="360" fill="url(#dioW-wall)"/><rect width="640" height="360" fill="url(#dioW-lamp)"/>
    <path d="M30 0L110 46L196 30" fill="none" stroke="#a5670a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M168 18Q196 10 226 30L214 58Q190 46 160 52Z" fill="#F2C15B"/><path d="M190 56L130 300H470L222 50Z" fill="#F2C15B" opacity=".1"/>
    <path d="M0 252L640 232V360H0Z" fill="#4a3200"/><path d="M0 252L640 232" stroke="#a5670a" stroke-width="4"/>
    <g opacity=".5"><rect x="520" y="70" width="80" height="104" rx="6" fill="#17324D"/><rect x="532" y="84" width="56" height="8" rx="4" fill="#F2C15B"/><rect x="532" y="102" width="44" height="6" rx="3" fill="#F7F4EC"/><rect x="532" y="116" width="50" height="6" rx="3" fill="#F7F4EC"/></g>`,
  ),
  plane(
    "mid",
    `<g transform="rotate(-4 330 210)"><rect x="198" y="102" width="276" height="196" rx="6" fill="#0d1a28" opacity=".35" transform="translate(8 10)"/><rect x="194" y="96" width="276" height="196" rx="6" fill="#F7F4EC"/>
    <rect x="212" y="110" width="118" height="10" rx="5" fill="#a5670a"/>
    ${LINES.map(([x, y, w], i) => `<rect class="dio-line l${i + 1}" x="${x}" y="${y}" width="${w}" height="9" rx="4.5" fill="#24323F" opacity=".78"/>`).join("")}
    <rect x="230" y="132" width="24" height="9" rx="4.5" fill="#F2C15B"/></g>
    <path class="dio-ink" d="M512 300C468 336 404 330 378 302S334 266 326 268" fill="none" stroke="#F2C15B" stroke-width="5" stroke-linecap="round" pathLength="100"/>`,
  ),
  plane(
    "front",
    `<g transform="translate(528 292) rotate(-36)"><g class="dio-pen"><rect x="-10" y="-124" width="20" height="104" rx="10" fill="#17324D" stroke="#F2C15B" stroke-width="3"/><rect x="-10" y="-44" width="20" height="10" fill="#F2C15B"/><path d="M-9-22H9L0 6Z" fill="#F2C15B"/><path d="M0-14V2" stroke="#4a3200" stroke-width="2"/></g></g>
    <circle class="dio-twinkle t1" cx="548" cy="318" r="4" fill="#F2C15B"/><circle class="dio-twinkle t2" cx="566" cy="308" r="2.6" fill="#F2C15B"/>${sparkle(110, 210, 0.8, 3, "#F7F4EC")}${sparkle(600, 220, 0.7, 1)}`,
  ),
];

const SCENES = { Listening: LISTENING, Reading: READING, Speaking: SPEAKING, Writing: WRITING };

/** Diorama markup for a studio, or "" for rooms without one (Model-Test keeps its picture). */
export function dioramaMarkup(domain) {
  const planes = SCENES[domain];
  if (!planes) return "";
  return `<div class="studio-diorama dio-${domain.toLowerCase()}" aria-hidden="true"><div class="dio-sway"><div class="dio-stage">${planes.join("")}</div></div></div>`;
}
