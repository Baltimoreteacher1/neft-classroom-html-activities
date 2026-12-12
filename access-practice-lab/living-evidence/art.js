// Illustrated scenes for the Rain Garden Investigation. Pure functions: they return SVG markup only.
// Palette: repo v6 (navy, teal, off-white, amber) plus natural greens, browns and water blues. No purple.
// Text inside the art is passed in (labels) so the language layer stays in one place.
export const VIEW_W = 800;
export const VIEW_H = 480;
// Clue pin centres in viewBox units, per view. Used to place real HTML buttons over the picture.
export const PINS = {
  garden: { pavement: [190, 372], bed: [640, 262], drain: [655, 412], record: [352, 318], gardener: [448, 262], neighbor: [96, 262] },
  side: { pavement: [150, 268], bed: [640, 206], drain: [493, 318], record: [300, 232], gardener: [764, 196], neighbor: [60, 190] },
};
const SKIN = ['#e0ae84', '#8d5a3b', '#c68c63'];

function person({ x, y, s = 1, skin = SKIN[0], shirt = '#1fa6a2', pants = '#24323f', hair = '#3a2a22', hat = '', prop = '' }) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="2" rx="22" ry="5" fill="#000" opacity=".12"/>
<rect x="-11" y="-44" width="9" height="44" rx="4" fill="${pants}"/><rect x="2" y="-44" width="9" height="44" rx="4" fill="${pants}"/>
<rect x="-17" y="-92" width="34" height="52" rx="12" fill="${shirt}"/>
<rect x="-25" y="-88" width="11" height="40" rx="5.5" fill="${shirt}"/><rect x="14" y="-88" width="11" height="40" rx="5.5" fill="${shirt}"/>
<circle cx="-19.5" cy="-46" r="5.5" fill="${skin}"/><circle cx="19.5" cy="-46" r="5.5" fill="${skin}"/>
<circle cx="0" cy="-110" r="17" fill="${skin}"/><path d="M-17 -112 Q-16 -130 0 -130 Q16 -130 17 -112 Q8 -121 -17 -112Z" fill="${hair}"/>${hat}
<circle cx="-6" cy="-109" r="2" fill="#24323f"/><circle cx="6" cy="-109" r="2" fill="#24323f"/><path d="M-5 -102 Q0 -98 5 -102" fill="none" stroke="#24323f" stroke-width="2" stroke-linecap="round"/>${prop}</g>`;
}
const wateringCan = '<g transform="translate(24 -52)"><rect x="0" y="0" width="22" height="16" rx="3" fill="#f2c15b"/><path d="M22 4 L38 -6" stroke="#f2c15b" stroke-width="5" stroke-linecap="round"/><path d="M0 4 Q-9 4 -9 -4" fill="none" stroke="#f2c15b" stroke-width="3.5"/></g>';
const sunHat = '<ellipse cx="0" cy="-124" rx="26" ry="6" fill="#f2c15b"/><path d="M-14 -125 Q0 -144 14 -125Z" fill="#f2c15b"/>';
const rake = '<g transform="translate(26 -4)"><rect x="-2" y="-96" width="4" height="98" fill="#8a6a45"/><path d="M-12 0 H12 M-10 0 V8 M-3 0 V8 M4 0 V8 M10 0 V8" stroke="#6b4f33" stroke-width="3" stroke-linecap="round"/></g>';

const sky = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8cdda"/><stop offset="1" stop-color="#e3eeee"/></linearGradient>
<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b6a4a"/><stop offset="1" stop-color="#5e4632"/></linearGradient></defs>
<rect width="800" height="480" fill="url(#sky)"/>
<g fill="#aebfcc"><ellipse cx="130" cy="58" rx="86" ry="26"/><ellipse cx="190" cy="44" rx="56" ry="26"/><ellipse cx="560" cy="48" rx="96" ry="28"/><ellipse cx="630" cy="34" rx="60" ry="26"/></g>`;
const leaf = (x, y, r, c) => `<path d="M${x} ${y} q10 -9 20 0 q-8 11 -20 0Z" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`;
const plant = (x, y, h = 1) => `<g transform="translate(${x} ${y}) scale(${h})"><path d="M0 0 Q-2 -26 0 -44" stroke="#2f7a45" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M0 -14 q-24 -4 -26 -26 q22 0 26 26Z M0 -26 q24 -4 26 -26 q-22 0 -26 26Z" fill="#3f9a52"/><circle cx="0" cy="-48" r="7" fill="#f2c15b"/><circle cx="0" cy="-48" r="3" fill="#e08a2c"/></g>`;
const ring = (cx, cy, rx, ry) => `<ellipse class="focus-ring" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#f2c15b" stroke-width="7" stroke-dasharray="14 9" stroke-linecap="round"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#17324d" stroke-width="2" stroke-dasharray="14 9" stroke-linecap="round" opacity=".55"/>`;
const arrow = (d) => `<path class="flow" d="${d}" fill="none" stroke="#1d6f9a" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 12" marker-end="url(#ah)"/>`;
const defsArrow = '<defs><marker id="ah" markerWidth="3.2" markerHeight="3.2" refX="5" refY="4.5" viewBox="0 0 9 9" orient="auto"><path d="M0 0 L9 4.5 L0 9Z" fill="#1d6f9a"/></marker></defs>';
const sign = (x, y) => `<g transform="translate(${x} ${y})"><rect x="-3" y="-60" width="6" height="62" fill="#8a6a45"/><rect x="-27" y="-94" width="54" height="42" rx="4" fill="#f7f4ec" stroke="#17324d" stroke-width="3"/><path d="M-17 -82 H17 M-17 -72 H17 M-17 -62 H8" stroke="#1fa6a2" stroke-width="3.5" stroke-linecap="round"/><rect x="-9" y="-100" width="18" height="9" rx="3" fill="#17324d"/></g>`;
const drainGrate = (x, y, w, leaves) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="30" rx="5" fill="#3f4b52"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${8 + i * ((w - 16) / 7)}" y="5" width="${(w - 16) / 7 - 5}" height="20" rx="2" fill="#1d262b"/>`).join('')}${leaves ? leaf(10, 12, -20, '#d97b29') + leaf(34, 6, 25, '#b9571a') + leaf(24, 20, 70, '#e0a331') + leaf(w - 40, 10, -40, '#c4661f') : ''}</g>`;

function gardenScene(focus) {
  const bedRing = focus === 'garden' ? ring(640, 300, 190, 74) : '';
  const drainRing = focus === 'drain' ? ring(655, 420, 80, 36) : '';
  return `${sky}${defsArrow}
<g><rect x="0" y="96" width="250" height="170" fill="#c9b49b"/><g fill="#a8c0cc"><rect x="22" y="116" width="40" height="46" rx="3"/><rect x="92" y="116" width="40" height="46" rx="3"/><rect x="162" y="116" width="40" height="46" rx="3"/><rect x="22" y="188" width="40" height="46" rx="3"/><rect x="92" y="188" width="40" height="46" rx="3"/></g><rect x="162" y="188" width="40" height="78" rx="3" fill="#8a6a45"/></g>
<g fill="#4f8f5c"><circle cx="700" cy="190" r="58"/><circle cx="760" cy="215" r="48"/><circle cx="640" cy="215" r="42"/></g><rect x="694" y="230" width="12" height="30" fill="#6b4f33"/>
<rect x="0" y="262" width="800" height="218" fill="#8fbf7a"/><rect x="0" y="262" width="800" height="14" fill="#7aae68"/>
<g fill="#b98f5f">${Array.from({ length: 22 }, (_, i) => `<rect x="${i * 38 + 2}" y="226" width="30" height="46" rx="3"/>`).join('')}</g><rect x="0" y="244" width="800" height="9" fill="#a37a4b"/>
<path d="M0 330 L400 306 L540 478 L0 478Z" fill="#b1bbb8"/><path d="M0 330 L400 306" stroke="#8f9a97" stroke-width="5"/><path d="M110 478 L70 330 M260 478 L210 322 M410 478 L330 314" stroke="#9aa5a2" stroke-width="3" opacity=".7"/>
<ellipse cx="548" cy="440" rx="132" ry="34" fill="#6fa9bf"/><ellipse cx="548" cy="436" rx="104" ry="22" fill="#8cc3d6"/><ellipse class="ripple" cx="560" cy="438" rx="22" ry="7" fill="none" stroke="#e3eeee" stroke-width="3"/><ellipse class="ripple r2" cx="520" cy="440" rx="22" ry="7" fill="none" stroke="#e3eeee" stroke-width="3"/>
${drainGrate(612, 398, 90, true)}
<g><rect x="476" y="300" width="300" height="52" rx="6" fill="#a77a4f"/><path d="M476 322 H776" stroke="#8a6238" stroke-width="3"/><rect x="470" y="272" width="312" height="34" rx="8" fill="#6b4a33"/>${[500, 548, 596, 644, 692, 740].map((x, i) => plant(x, 280, i % 2 ? 1.05 : 0.92)).join('')}</g>
${sign(352, 338)}${person({ x: 418, y: 352, s: 1.0, skin: SKIN[1], shirt: '#1fa6a2', hat: sunHat, prop: wateringCan })}${person({ x: 96, y: 346, s: 0.98, skin: SKIN[0], shirt: '#17324d', hair: '#8a8f94', prop: rake })}
${arrow('M150 352 Q300 380 430 428')}${arrow('M300 336 Q400 372 480 420')}${bedRing}${drainRing}`;
}

function sideScene(focus) {
  const bedRing = focus === 'garden' ? ring(646, 216, 180, 76) : '';
  const drainRing = focus === 'drain' ? ring(493, 322, 64, 34) : '';
  return `${sky}${defsArrow}
<rect x="0" y="296" width="800" height="184" fill="url(#soil)"/>
<g fill="#4c3827" opacity=".35"><circle cx="90" cy="380" r="8"/><circle cx="210" cy="430" r="10"/><circle cx="330" cy="395" r="7"/><circle cx="620" cy="420" r="9"/><circle cx="730" cy="380" r="8"/></g>
<path d="M0 214 L330 292 L330 308 L0 230Z" fill="#aeb8b5"/><path d="M0 214 L330 292" stroke="#8f9a97" stroke-width="4"/>
<rect x="330" y="292" width="124" height="16" fill="#8fbf7a" opacity="0"/><path d="M330 296 Q392 312 454 296" fill="#6fa9bf"/><ellipse class="ripple" cx="392" cy="298" rx="24" ry="5" fill="none" stroke="#e3eeee" stroke-width="3"/>
<rect x="454" y="292" width="76" height="16" rx="3" fill="#3f4b52"/><rect x="466" y="296" width="52" height="8" fill="#1d262b"/>${leaf(468, 294, -15, '#d97b29')}${leaf(494, 292, 30, '#b9571a')}
<rect x="484" y="308" width="18" height="116" fill="#7f8c93"/><rect x="484" y="408" width="316" height="18" fill="#7f8c93"/><rect x="488" y="312" width="10" height="108" fill="#3a444a"/>
<path d="M454 296 Q520 296 548 272 L800 272 V300 H454Z" fill="#8fbf7a"/><rect x="556" y="168" width="170" height="104" rx="8" fill="#a77a4f"/><rect x="564" y="176" width="154" height="92" rx="5" fill="#6b4a33"/><path d="M556 224 H726" stroke="#8a6238" stroke-width="3"/>
${[596, 640, 684].map((x, i) => plant(x, 176, i % 2 ? 1.1 : 0.95)).join('')}
${sign(300, 236)}${person({ x: 764, y: 274, s: 0.78, skin: SKIN[1], shirt: '#1fa6a2', hat: sunHat, prop: wateringCan })}${person({ x: 60, y: 226, s: 0.78, skin: SKIN[0], shirt: '#17324d', hair: '#8a8f94', prop: rake })}
${arrow('M60 252 Q180 262 300 300')}
<g stroke="#17324d" stroke-width="3" fill="none" stroke-linecap="round"><path d="M738 180 V296"/><path d="M732 186 L738 178 L744 186 M732 290 L738 298 L744 290"/></g>
${bedRing}${drainRing}`;
}

/** @param {{view:'garden'|'side', focus?:'drain'|'garden'|'', title:string, labels:{higher:string,lower:string}}} o */
export function sceneSvg({ view, focus = '', title, labels }) {
  const body = view === 'side' ? sideScene(focus) : gardenScene(focus);
  const tags = view === 'side' ? `<g font-family="system-ui,sans-serif" font-weight="700" font-size="22"><text x="576" y="256" fill="#fff" stroke="#17324d" stroke-width="4" paint-order="stroke">${labels.higher}</text><text x="316" y="340" fill="#fff" stroke="#17324d" stroke-width="4" paint-order="stroke">${labels.lower}</text></g>` : '';
  return `<svg viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${title}" preserveAspectRatio="xMidYMid slice">${body}${tags}</svg>`;
}
/** A second, smaller picture for the transfer step: a school roof, a downspout and a wet doorway. */
export function schoolScene({ title }) {
  return `<svg viewBox="0 0 800 300" role="img" aria-label="${title}" preserveAspectRatio="xMidYMid slice">${sky.replace('height="480"', 'height="300"')}${defsArrow}
<rect x="40" y="70" width="520" height="150" fill="#c9b49b"/><path d="M20 70 L300 20 L580 70Z" fill="#6b5a4a"/><rect x="250" y="130" width="86" height="90" rx="5" fill="#8a6a45"/><circle cx="324" cy="178" r="4" fill="#f2c15b"/><g fill="#a8c0cc"><rect x="80" y="104" width="60" height="52" rx="3"/><rect x="170" y="104" width="60" height="52" rx="3"/><rect x="380" y="104" width="60" height="52" rx="3"/><rect x="470" y="104" width="60" height="52" rx="3"/></g>
<rect x="552" y="72" width="10" height="148" fill="#7f8c93"/>${arrow('M557 110 L557 214')}
<rect x="0" y="220" width="800" height="80" fill="#b1bbb8"/><path d="M0 252 H800" stroke="#9aa5a2" stroke-width="3"/><ellipse cx="400" cy="262" rx="150" ry="22" fill="#6fa9bf"/><ellipse cx="400" cy="258" rx="118" ry="13" fill="#8cc3d6"/><ellipse class="ripple" cx="420" cy="260" rx="22" ry="6" fill="none" stroke="#e3eeee" stroke-width="3"/>
${arrow('M562 226 Q520 262 470 262')}</svg>`;
}
/** Ms. Rivera's round portrait for the chat. */
export const portrait = () => '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="22" fill="#1fa6a2"/><circle cx="22" cy="25" r="10" fill="#8d5a3b"/><path d="M12 22 Q13 12 22 12 Q31 12 32 22 Q22 17 12 22Z" fill="#3a2a22"/><ellipse cx="22" cy="14" rx="17" ry="3.6" fill="#f2c15b"/><path d="M13 14 Q22 3 31 14Z" fill="#f2c15b"/><circle cx="18.5" cy="25" r="1.4" fill="#24323f"/><circle cx="25.5" cy="25" r="1.4" fill="#24323f"/><path d="M18.5 29.5 Q22 32.5 25.5 29.5" fill="none" stroke="#24323f" stroke-width="1.6" stroke-linecap="round"/></svg>';
