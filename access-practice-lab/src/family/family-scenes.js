// Illustrated Family Moment stages. SVG first (space is not the math content).
// Each place is a room families recognize; spots map to talk turns.
import { html, raw } from "../util.js";

export const SCENE_SPOTS = {
  dinner: { plate: [27, 73], pitcher: [79, 53], window: [81, 16] },
  walk: { tree: [19, 45], sign: [86, 21], sky: [62, 26] },
  car: { road: [48, 49], glass: [26, 24], bag: [79, 71] },
  chores: { sink: [21, 65], basket: [76, 63], soap: [48, 54] },
  bedtime: { lamp: [16, 33], book: [56, 68], moon: [84, 15] },
  waiting: { chair: [24, 64], clock: [58, 22], door: [86, 51] },
};

const pair = (I, o) => (o && typeof o === "object" ? I.T(o.en, o.es) : "");

// Flat-shaded rooms with layered depth. No gradients or ids: the same markup is inlined as a thumbnail and as the stage,
// and shared ids would collide. Palette stays navy / teal / off-white / amber / coral. Each named spot (SCENE_SPOTS)
// sits on a real object so its label points at something the family can see and say.
const SCENES = {
  dinner: () => `
  <rect width="720" height="360" fill="#F7F4EC"/>
  <rect width="720" height="236" fill="#d7e8ea"/>
  <rect y="168" width="720" height="68" fill="#8ec8c6"/>
  <rect y="164" width="720" height="8" fill="#17324D"/>
  <rect x="48" y="40" width="112" height="84" rx="6" fill="#F7F4EC" stroke="#17324D" stroke-width="5"/>
  <path d="M56 114 L88 74 L112 100 L128 84 L152 114Z" fill="#1FA6A2"/>
  <circle cx="132" cy="62" r="9" fill="#F2C15B"/>
  <rect x="512" y="22" width="184" height="134" rx="8" fill="#17324D"/>
  <rect x="522" y="32" width="80" height="114" fill="#f4d48a"/>
  <rect x="610" y="32" width="76" height="114" fill="#f4d48a"/>
  <circle cx="562" cy="112" r="22" fill="#F2765A" opacity=".85"/>
  <path d="M522 146 L522 118 Q560 98 602 120 L602 146Z" fill="#7eb8b4"/>
  <path d="M610 146 L610 112 Q650 90 686 114 L686 146Z" fill="#5f9f9c"/>
  <rect x="602" y="32" width="8" height="114" fill="#17324D"/>
  <path d="M498 18 H530 Q540 80 526 156 H498Z" fill="#F2765A"/>
  <path d="M514 18 Q520 90 512 156" stroke="#c9553b" stroke-width="3" fill="none"/>
  <rect x="506" y="154" width="196" height="10" rx="3" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <path d="M330 0 V46" stroke="#17324D" stroke-width="3"/>
  <path d="M296 90 Q300 50 330 46 Q360 50 364 90Z" fill="#F2C15B" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="330" cy="94" rx="70" ry="14" fill="#F2C15B" opacity=".25"/>
  <rect y="236" width="720" height="124" fill="#e0c9a0"/>
  <path d="M0 262 H720 M0 296 H720 M0 330 H720" stroke="#c9b48a" stroke-width="2"/>
  <ellipse cx="360" cy="322" rx="320" ry="30" fill="#1FA6A2" opacity=".35"/>
  <ellipse cx="360" cy="316" rx="276" ry="26" fill="#17324D" opacity=".18"/>
  <rect x="150" y="268" width="16" height="64" fill="#6b4421"/>
  <rect x="554" y="268" width="16" height="64" fill="#6b4421"/>
  <ellipse cx="360" cy="262" rx="262" ry="66" fill="#8a5a2b"/>
  <ellipse cx="360" cy="254" rx="246" ry="54" fill="#e8c48a"/>
  <ellipse cx="360" cy="252" rx="226" ry="44" fill="none" stroke="#F7F4EC" stroke-width="3" opacity=".45"/>
  <ellipse cx="245" cy="256" rx="62" ry="22" fill="#17324D" opacity=".14"/>
  <ellipse cx="245" cy="250" rx="60" ry="21" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="245" cy="250" rx="42" ry="13" fill="#eef3f0"/>
  <ellipse cx="236" cy="248" rx="22" ry="8" fill="#ffffff"/>
  <ellipse cx="258" cy="251" rx="14" ry="6" fill="#F2765A"/>
  <circle cx="268" cy="246" r="3.5" fill="#247b4a"/><circle cx="276" cy="250" r="3.5" fill="#247b4a"/><circle cx="262" cy="244" r="3" fill="#247b4a"/>
  <path d="M170 238 V262 M174 238 V262 M178 238 V262" stroke="#8a97a3" stroke-width="2"/>
  <rect x="312" y="224" width="9" height="40" rx="3" fill="#cfd8dc" transform="rotate(8 316 244)"/>
  <ellipse cx="368" cy="238" rx="46" ry="15" fill="#17324D" opacity=".14" transform="translate(0 7)"/>
  <ellipse cx="368" cy="234" rx="44" ry="14" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="368" cy="233" rx="34" ry="9" fill="#F2765A"/>
  <path d="M344 231 Q356 227 366 231 M372 235 Q384 231 394 235" stroke="#F7F4EC" stroke-width="2" fill="none" opacity=".7"/>
  <ellipse cx="452" cy="262" rx="52" ry="18" fill="#17324D" opacity=".14"/>
  <ellipse cx="452" cy="258" rx="50" ry="17" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <ellipse cx="452" cy="258" rx="34" ry="10" fill="#eef3f0"/>
  <path d="M430 258 Q440 246 452 254 Q462 246 474 258Z" fill="#F2C15B"/>
  <ellipse cx="504" cy="246" rx="30" ry="8" fill="#17324D" opacity=".18"/>
  <path d="M470 196 Q452 200 456 220 Q458 232 470 228" fill="none" stroke="#17324D" stroke-width="5" stroke-linecap="round"/>
  <rect x="470" y="186" width="40" height="58" rx="11" fill="#1FA6A2" stroke="#17324D" stroke-width="3"/>
  <rect x="476" y="206" width="28" height="32" rx="6" fill="#8ec8c6" opacity=".55"/>
  <path d="M478 196 V228" stroke="#F7F4EC" stroke-width="4" stroke-linecap="round" opacity=".55"/>
  <path d="M510 190 L522 184 L520 198Z" fill="#17324D"/>
  <ellipse cx="490" cy="186" rx="20" ry="7" fill="#17324D"/>
  <rect x="148" y="212" width="42" height="60" rx="14" fill="#8a5a2b" opacity=".0"/>
  <path d="M572 240 l-5 -26 h28 l-5 26Z" fill="#d7e8ea" stroke="#17324D" stroke-width="3"/>
  <path d="M570 226 h22" stroke="#7eb8b4" stroke-width="8"/>
  <path d="M600 244 l-4 -22 h24 l-4 22Z" fill="#d7e8ea" stroke="#17324D" stroke-width="3"/>
  <rect x="96" y="204" width="46" height="70" rx="16" fill="#c9553b"/>
  <rect x="90" y="196" width="58" height="22" rx="10" fill="#F2765A"/>
  <rect x="602" y="204" width="46" height="70" rx="16" fill="#c9553b" opacity="0"/>`,
  walk: () => `
  <rect width="720" height="360" fill="#cfe8e6"/>
  <rect width="720" height="150" fill="#8ec8c6"/>
  <circle cx="446" cy="66" r="52" fill="#F2C15B" opacity=".28"/>
  <circle cx="446" cy="66" r="34" fill="#F2C15B"/>
  <path d="M90 74 q18 -22 46 -8 q22 -12 40 8 q18 4 14 18 h-130 q-6 -12 30 -18Z" fill="#F7F4EC"/>
  <path d="M560 40 q14 -16 36 -6 q18 -8 30 8 q14 4 10 16 h-90 q-4 -10 14 -18Z" fill="#F7F4EC" opacity=".9"/>
  <path d="M580 112 q6 -8 12 0 q6 -8 12 0" fill="none" stroke="#17324D" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M0 190 L110 118 L214 186 L300 128 L408 192 L520 124 L640 186 L720 150 V220 H0Z" fill="#1FA6A2" opacity=".55"/>
  <path d="M0 214 L90 164 L180 214 L284 154 L380 214 L480 168 L580 214 L720 170 V240 H0Z" fill="#17324D" opacity=".85"/>
  <rect x="300" y="170" width="78" height="64" fill="#F7F4EC"/><path d="M292 172 L339 140 L386 172Z" fill="#F2765A"/>
  <rect x="320" y="196" width="18" height="38" fill="#17324D"/><rect x="346" y="188" width="18" height="18" fill="#f4d48a"/>
  <rect x="420" y="182" width="64" height="52" fill="#f4d48a"/><path d="M412 184 L452 156 L492 184Z" fill="#17324D"/>
  <rect x="436" y="200" width="14" height="34" fill="#8a5a2b"/><rect x="458" y="196" width="16" height="16" fill="#8ec8c6"/>
  <rect x="580" y="176" width="70" height="58" fill="#8ec8c6"/><path d="M572 178 L615 148 L658 178Z" fill="#c9553b"/>
  <rect x="600" y="198" width="16" height="36" fill="#F7F4EC"/><rect x="624" y="192" width="16" height="16" fill="#F7F4EC"/>
  <rect y="232" width="720" height="128" fill="#7fbf7a"/>
  <path d="M0 250 Q180 236 360 248 T720 240 V260 Q540 270 360 262 T0 270Z" fill="#6aaa66"/>
  <path d="M-20 360 L250 262 H470 L760 360Z" fill="#d9c9a3"/>
  <path d="M-20 360 L250 262 H262 L-4 360Z M740 360 L470 262 H458 L724 360Z" fill="#b8a47a"/>
  <path d="M360 360 L356 262 H364Z" fill="#F7F4EC" opacity=".7"/>
  <rect x="116" y="180" width="26" height="92" rx="6" fill="#6b4421"/>
  <rect x="124" y="196" width="6" height="70" fill="#8a5a2b" opacity=".7"/>
  <circle cx="130" cy="146" r="64" fill="#247b4a"/>
  <circle cx="92" cy="172" r="40" fill="#2f9a5c"/>
  <circle cx="170" cy="170" r="42" fill="#2f9a5c"/>
  <circle cx="112" cy="124" r="26" fill="#3fb46f" opacity=".8"/>
  <circle cx="152" cy="132" r="9" fill="#F2765A"/><circle cx="100" cy="150" r="8" fill="#F2765A"/><circle cx="162" cy="170" r="8" fill="#F2C15B"/>
  <ellipse cx="130" cy="274" rx="72" ry="12" fill="#17324D" opacity=".2"/>
  <ellipse cx="518" cy="268" rx="26" ry="6" fill="#17324D" opacity=".22"/>
  <rect x="514" y="214" width="8" height="54" fill="#17324D"/>
  <rect x="478" y="192" width="82" height="24" rx="5" fill="#1FA6A2" stroke="#17324D" stroke-width="3"/>
  <path d="M488 204 h46" stroke="#F7F4EC" stroke-width="4" stroke-linecap="round"/>
  <rect x="494" y="170" width="66" height="22" rx="5" fill="#F2C15B" stroke="#17324D" stroke-width="3"/>
  <path d="M504 181 h30" stroke="#17324D" stroke-width="4" stroke-linecap="round"/>
  <path d="M560 192 l14 -6 v12Z" fill="#17324D"/>
  <rect x="640" y="214" width="46" height="34" rx="5" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <rect x="660" y="248" width="6" height="24" fill="#17324D"/>
  <path d="M648 224 h30" stroke="#F7F4EC" stroke-width="3" stroke-linecap="round"/>
  <g fill="#F7F4EC" stroke="#17324D" stroke-width="2"><circle cx="30" cy="288" r="6"/><circle cx="52" cy="298" r="6"/></g>
  <g fill="#F2765A"><circle cx="30" cy="288" r="2.5"/><circle cx="52" cy="298" r="2.5"/></g>
  <path d="M300 232 V250 M312 232 V250 M324 232 V250 M336 232 V250" stroke="#F7F4EC" stroke-width="3" opacity="0"/>`,
  car: () => `
  <rect width="720" height="360" fill="#17324D"/>
  <path d="M120 64 L600 64 L640 206 L80 206Z" fill="#8ec8c6"/>
  <path d="M120 64 L600 64 L612 100 L108 100Z" fill="#cfe8e6" opacity=".7"/>
  <circle cx="500" cy="118" r="24" fill="#F2C15B"/>
  <circle cx="500" cy="118" r="38" fill="#F2C15B" opacity=".22"/>
  <path d="M96 206 L120 150 L168 150 L168 206Z" fill="#2a5478"/>
  <rect x="180" y="126" width="46" height="80" fill="#2a5478"/><rect x="232" y="108" width="62" height="98" fill="#1d4366"/>
  <rect x="300" y="134" width="40" height="72" fill="#2a5478"/>
  <g fill="#f4d48a"><rect x="190" y="138" width="8" height="8"/><rect x="206" y="138" width="8" height="8"/><rect x="190" y="156" width="8" height="8"/><rect x="244" y="122" width="8" height="8"/><rect x="262" y="122" width="8" height="8"/><rect x="244" y="142" width="8" height="8"/><rect x="310" y="148" width="8" height="8"/></g>
  <circle cx="430" cy="176" r="22" fill="#247b4a"/><rect x="427" y="186" width="6" height="20" fill="#6b4421"/>
  <circle cx="594" cy="170" r="26" fill="#2f9a5c"/><rect x="591" y="182" width="6" height="24" fill="#6b4421"/>
  <path d="M80 206 L640 206 L720 300 H0Z" fill="#3a4654"/>
  <path d="M0 300 H720 L720 232 L640 206Z" fill="#3a4654"/>
  <path d="M320 206 H400 L560 300 H160Z" fill="#4a5666"/>
  <path d="M360 208 V222 M360 232 V252 M360 262 V290" stroke="#F2C15B" stroke-width="6" stroke-linecap="round"/>
  <path d="M322 206 L176 300 M398 206 L544 300" stroke="#F7F4EC" stroke-width="3" opacity=".6"/>
  <rect x="30" y="0" width="64" height="360" fill="#101f30"/><rect x="626" y="0" width="64" height="360" fill="#101f30"/>
  <path d="M96 64 L120 64 L80 206 L52 206Z" fill="#101f30"/><path d="M624 64 L600 64 L640 206 L668 206Z" fill="#101f30"/>
  <rect x="0" y="0" width="720" height="64" fill="#101f30"/>
  <rect x="318" y="22" width="84" height="30" rx="8" fill="#2a3c52" stroke="#8ec8c6" stroke-width="2"/>
  <rect x="326" y="28" width="68" height="18" rx="4" fill="#8ec8c6" opacity=".5"/>
  <rect x="352" y="0" width="16" height="22" fill="#2a3c52"/>
  <path d="M360 118 q40 -30 90 -22" stroke="#F7F4EC" stroke-width="4" stroke-linecap="round" opacity=".5" fill="none"/>
  <path d="M0 300 H720 V360 H0Z" fill="#1d2b3b"/>
  <path d="M60 312 Q360 292 660 312 V360 H60Z" fill="#26384c"/>
  <rect x="150" y="306" width="420" height="6" rx="3" fill="#1FA6A2" opacity=".55"/>
  <path d="M30 210 Q40 190 70 190 H210 Q240 190 244 222 V360 H30Z" fill="#2a5478"/>
  <rect x="86" y="150" width="104" height="52" rx="22" fill="#2a5478"/>
  <path d="M96 164 H180" stroke="#17324D" stroke-width="3" opacity=".6"/>
  <path d="M476 222 Q480 190 510 190 H650 Q690 190 690 224 V360 H476Z" fill="#2a5478"/>
  <rect x="520" y="150" width="104" height="52" rx="22" fill="#2a5478"/>
  <rect x="520" y="152" width="104" height="14" rx="7" fill="#355f88" opacity=".6"/>
  <rect x="526" y="190" width="68" height="74" rx="14" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <rect x="534" y="224" width="52" height="30" rx="8" fill="#c9553b"/>
  <path d="M546 190 V160 Q560 148 574 160 V190" fill="none" stroke="#F2C15B" stroke-width="6" stroke-linecap="round"/>
  <path d="M540 242 h40" stroke="#F7F4EC" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  chores: () => `
  <rect width="720" height="360" fill="#e8f1ee"/>
  <g stroke="#cfe0dc" stroke-width="2"><path d="M0 40 H720 M0 80 H720 M0 120 H720 M0 160 H720 M0 200 H720"/><path d="M60 0 V210 M120 0 V210 M180 0 V210 M240 0 V210 M300 0 V210 M360 0 V210 M420 0 V210 M480 0 V210 M540 0 V210 M600 0 V210 M660 0 V210"/></g>
  <rect x="96" y="30" width="208" height="130" rx="8" fill="#17324D"/>
  <rect x="106" y="40" width="188" height="110" fill="#d7e8ea"/>
  <circle cx="250" cy="82" r="16" fill="#F2C15B"/>
  <path d="M106 150 L106 114 Q150 96 200 118 Q250 100 294 122 V150Z" fill="#7eb8b4"/>
  <rect x="198" y="40" width="6" height="110" fill="#17324D"/>
  <rect x="352" y="48" width="130" height="10" rx="4" fill="#8a5a2b"/>
  <rect x="362" y="14" width="28" height="34" rx="6" fill="#F2C15B" stroke="#17324D" stroke-width="3"/>
  <rect x="398" y="22" width="26" height="26" rx="6" fill="#1FA6A2" stroke="#17324D" stroke-width="3"/>
  <rect x="432" y="10" width="30" height="38" rx="6" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <rect x="352" y="104" width="130" height="10" rx="4" fill="#8a5a2b"/>
  <path d="M364 104 V84 h22 V104 M396 104 V78 h20 V104 M428 104 V88 h24 V104" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <rect x="560" y="40" width="110" height="130" rx="6" fill="#F7F4EC" stroke="#17324D" stroke-width="4"/>
  <path d="M572 150 L604 96 L628 128 L644 108 L660 150Z" fill="#1FA6A2" opacity=".8"/>
  <circle cx="640" cy="68" r="12" fill="#F2765A"/>
  <path d="M0 200 H720" stroke="#17324D" stroke-width="5"/>
  <rect y="204" width="720" height="70" fill="#e8c48a"/>
  <rect y="204" width="720" height="8" fill="#f6dba8"/>
  <rect y="274" width="720" height="64" fill="#2a5478"/>
  <path d="M120 274 V338 M240 274 V338 M360 274 V338 M480 274 V338 M600 274 V338" stroke="#17324D" stroke-width="3"/>
  <g fill="#F2C15B"><circle cx="106" cy="296" r="4"/><circle cx="226" cy="296" r="4"/><circle cx="466" cy="296" r="4"/><circle cx="586" cy="296" r="4"/></g>
  <rect y="338" width="720" height="22" fill="#c9b48a"/>
  <ellipse cx="202" cy="236" rx="96" ry="22" fill="#cfd8dc" stroke="#17324D" stroke-width="4"/>
  <ellipse cx="202" cy="238" rx="80" ry="16" fill="#7eb8b4"/>
  <ellipse cx="190" cy="236" rx="34" ry="7" fill="#F7F4EC" opacity=".6"/>
  <path d="M236 176 V196 Q236 206 226 206 H214" fill="none" stroke="#8a97a3" stroke-width="7" stroke-linecap="round"/>
  <rect x="228" y="168" width="18" height="10" rx="3" fill="#8a97a3"/>
  <circle cx="170" cy="226" r="7" fill="#F7F4EC" opacity=".85"/><circle cx="154" cy="233" r="5" fill="#F7F4EC" opacity=".85"/><circle cx="182" cy="219" r="4" fill="#F7F4EC" opacity=".85"/>
  <path d="M292 212 h58 l-6 34 h-46Z" fill="none"/>
  <g transform="translate(346 0)"><rect x="-17" y="228" width="34" height="46" rx="9" fill="#F2C15B" stroke="#17324D" stroke-width="3"/><rect x="-8" y="216" width="16" height="14" rx="3" fill="#17324D"/><rect x="-2" y="206" width="22" height="8" rx="3" fill="#17324D"/><path d="M-8 242 h16" stroke="#F7F4EC" stroke-width="4" stroke-linecap="round"/><circle cx="-26" cy="232" r="7" fill="#F7F4EC" stroke="#8ec8c6" stroke-width="2"/><circle cx="30" cy="226" r="5" fill="#F7F4EC" stroke="#8ec8c6" stroke-width="2"/><circle cx="26" cy="214" r="3" fill="#F7F4EC" stroke="#8ec8c6" stroke-width="2"/></g>
  <path d="M470 252 l10 -44 h76 l10 44Z" fill="#c9a06a" stroke="#17324D" stroke-width="3"/>
  <path d="M476 236 H570 M480 222 H566" stroke="#8a5a2b" stroke-width="2"/>
  <rect x="482" y="194" width="68" height="18" rx="5" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <rect x="490" y="180" width="60" height="18" rx="5" fill="#8ec8c6" stroke="#17324D" stroke-width="3"/>
  <rect x="496" y="168" width="52" height="16" rx="5" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <path d="M626 274 v-46 l22 -16 l22 16 v46Z" fill="#F2C15B" stroke="#17324D" stroke-width="3" transform="translate(0 0)"/>
  <path d="M640 226 h16" stroke="#17324D" stroke-width="3"/>`,
  bedtime: () => `
  <rect width="720" height="360" fill="#17324D"/>
  <rect y="248" width="720" height="112" fill="#2a5478"/>
  <path d="M0 248 H720" stroke="#101f30" stroke-width="4"/>
  <path d="M520 220 V70 Q590 8 660 70 V220Z" fill="#101f30"/>
  <path d="M530 214 V76 Q590 20 650 76 V214Z" fill="#0b1826"/>
  <circle cx="590" cy="66" r="30" fill="#F7F4EC"/>
  <circle cx="602" cy="58" r="26" fill="#0b1826"/>
  <circle cx="590" cy="66" r="48" fill="#F7F4EC" opacity=".08"/>
  <g fill="#F2C15B"><circle cx="548" cy="104" r="3"/><circle cx="628" cy="120" r="2.5"/><circle cx="612" cy="150" r="2"/><circle cx="560" cy="150" r="2"/></g>
  <path d="M530 214 H650" stroke="#F7F4EC" stroke-width="3" opacity=".7"/>
  <g fill="#F2C15B"><circle cx="160" cy="46" r="2.5"/><circle cx="260" cy="30" r="2"/><circle cx="410" cy="44" r="2.5"/></g>
  <path d="M250 70 l4 10 10 1 -8 7 3 10 -9 -6 -9 6 3 -10 -8 -7 10 -1Z" fill="#F2C15B" opacity=".8"/>
  <rect x="190" y="132" width="250" height="140" rx="10" fill="#101f30"/>
  <rect x="204" y="144" width="222" height="116" fill="#2a5478"/>
  <path d="M204 260 L252 190 L286 230 L322 176 L368 246 L400 206 L426 244 V260Z" fill="#1d4366"/>
  <circle cx="400" cy="170" r="10" fill="#F7F4EC" opacity=".8"/>
  <rect x="60" y="226" width="64" height="90" rx="6" fill="#8a5a2b"/>
  <rect x="68" y="236" width="48" height="30" rx="3" fill="#6b4421"/>
  <rect x="68" y="272" width="48" height="30" rx="3" fill="#6b4421"/>
  <circle cx="92" cy="251" r="3" fill="#F2C15B"/><circle cx="92" cy="287" r="3" fill="#F2C15B"/>
  <rect x="76" y="216" width="32" height="12" rx="4" fill="#6b4421"/>
  <rect x="108" y="140" width="14" height="14" fill="#17324D"/>
  <circle cx="115" cy="196" r="64" fill="#F2C15B" opacity=".12"/>
  <circle cx="115" cy="196" r="38" fill="#F2C15B" opacity=".14"/>
  <rect x="112" y="196" width="6" height="22" fill="#cfd8dc"/>
  <path d="M90 196 L100 154 H130 L140 196Z" fill="#F2C15B" stroke="#F7F4EC" stroke-width="2"/>
  <path d="M100 196 L106 160 H124 L130 196Z" fill="#f9e3a6" opacity=".8"/>
  <rect x="108" y="212" width="14" height="6" rx="3" fill="#F7F4EC"/>
  <rect x="150" y="196" width="40" height="124" rx="6" fill="#8a5a2b"/>
  <rect x="150" y="186" width="40" height="14" rx="5" fill="#a56e3a"/>
  <rect x="190" y="248" width="470" height="76" rx="12" fill="#1d4366"/>
  <rect x="196" y="236" width="150" height="38" rx="19" fill="#F7F4EC"/>
  <path d="M206 244 q60 -10 130 0" stroke="#cfd8dc" stroke-width="3" fill="none"/>
  <path d="M190 262 H660 V306 H190Z" fill="#F2765A"/>
  <path d="M190 262 q30 18 60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t60 0 t20 0" fill="#c9553b"/>
  <g fill="#F7F4EC" opacity=".85"><circle cx="270" cy="284" r="5"/><circle cx="350" cy="288" r="5"/><circle cx="430" cy="284" r="5"/><circle cx="510" cy="288" r="5"/><circle cx="590" cy="284" r="5"/></g>
  <g fill="#1FA6A2"><path d="M310 282 l6 -8 6 8 -6 8Z"/><path d="M470 282 l6 -8 6 8 -6 8Z"/><path d="M630 282 l6 -8 6 8 -6 8Z"/></g>
  <path d="M300 240 L346 222 L392 240 L346 262Z" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <path d="M346 222 V262" stroke="#17324D" stroke-width="3"/>
  <path d="M312 238 l26 -9 M314 246 l24 -8 M354 229 l26 9 M354 238 l24 8" stroke="#8a97a3" stroke-width="2"/>
  <rect x="186" y="300" width="480" height="26" rx="8" fill="#101f30"/>
  <ellipse cx="400" cy="336" rx="240" ry="14" fill="#101f30" opacity=".5"/>`,
  waiting: () => `
  <rect width="720" height="360" fill="#F7F4EC"/>
  <rect width="720" height="250" fill="#d7e8ea"/>
  <rect y="190" width="720" height="60" fill="#8ec8c6"/>
  <rect y="186" width="720" height="6" fill="#17324D"/>
  <rect y="250" width="720" height="110" fill="#e0c9a0"/>
  <g stroke="#c9b48a" stroke-width="2"><path d="M0 280 H720 M0 316 H720"/><path d="M90 250 V360 M210 250 V360 M330 250 V360 M450 250 V360 M570 250 V360 M690 250 V360"/></g>
  <rect x="52" y="30" width="170" height="108" rx="6" fill="#F7F4EC" stroke="#17324D" stroke-width="5"/>
  <rect x="66" y="44" width="68" height="14" rx="3" fill="#F2765A"/>
  <path d="M66 70 H206 M66 84 H190 M66 98 H200 M66 112 H170" stroke="#8a97a3" stroke-width="4" stroke-linecap="round"/>
  <rect x="150" y="44" width="56" height="14" rx="3" fill="#1FA6A2"/>
  <rect x="250" y="40" width="190" height="96" rx="6" fill="#17324D"/>
  <rect x="260" y="50" width="170" height="76" fill="#2a5478"/>
  <path d="M276 108 h58 M276 94 h80 M276 80 h120" stroke="#F7F4EC" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  <circle cx="404" cy="68" r="6" fill="#F2C15B"/>
  <circle cx="518" cy="79" r="46" fill="#17324D"/>
  <circle cx="518" cy="79" r="40" fill="#F7F4EC"/>
  <g stroke="#17324D" stroke-width="3" stroke-linecap="round"><path d="M518 46 V54 M518 112 V104 M485 79 H493 M551 79 H543"/></g>
  <path d="M518 79 L518 54" stroke="#17324D" stroke-width="5" stroke-linecap="round"/>
  <path d="M518 79 L540 90" stroke="#F2765A" stroke-width="5" stroke-linecap="round"/>
  <circle cx="518" cy="79" r="5" fill="#17324D"/>
  <rect x="578" y="132" width="86" height="148" rx="6" fill="#17324D"/>
  <rect x="588" y="142" width="66" height="138" rx="3" fill="#1FA6A2"/>
  <rect x="598" y="152" width="46" height="62" rx="3" fill="#8ec8c6"/>
  <path d="M606 206 L626 164 L638 206Z" fill="#F7F4EC" opacity=".45"/>
  <rect x="640" y="196" width="8" height="26" rx="4" fill="#F2C15B"/>
  <ellipse cx="620" cy="284" rx="60" ry="8" fill="#17324D" opacity=".2"/>
  <ellipse cx="200" cy="318" rx="190" ry="20" fill="#17324D" opacity=".14"/>
  <g>
  <rect x="70" y="214" width="96" height="56" rx="14" fill="#F2C15B" stroke="#17324D" stroke-width="4"/>
  <rect x="66" y="246" width="104" height="26" rx="10" fill="#e0a93a" stroke="#17324D" stroke-width="4"/>
  <rect x="78" y="272" width="8" height="38" fill="#17324D"/><rect x="152" y="272" width="8" height="38" fill="#17324D"/>
  <rect x="154" y="214" width="96" height="56" rx="14" fill="#1FA6A2" stroke="#17324D" stroke-width="4"/>
  <rect x="150" y="246" width="104" height="26" rx="10" fill="#178a86" stroke="#17324D" stroke-width="4"/>
  <rect x="162" y="272" width="8" height="38" fill="#17324D"/><rect x="236" y="272" width="8" height="38" fill="#17324D"/>
  <rect x="238" y="214" width="96" height="56" rx="14" fill="#F2765A" stroke="#17324D" stroke-width="4"/>
  <rect x="234" y="246" width="104" height="26" rx="10" fill="#d4573b" stroke="#17324D" stroke-width="4"/>
  <rect x="246" y="272" width="8" height="38" fill="#17324D"/><rect x="320" y="272" width="8" height="38" fill="#17324D"/>
  </g>
  <rect x="368" y="262" width="96" height="10" rx="5" fill="#8a5a2b"/>
  <rect x="378" y="272" width="8" height="36" fill="#6b4421"/><rect x="446" y="272" width="8" height="36" fill="#6b4421"/>
  <rect x="384" y="244" width="64" height="18" rx="3" fill="#F7F4EC" stroke="#17324D" stroke-width="3"/>
  <rect x="392" y="230" width="64" height="16" rx="3" fill="#F2765A" stroke="#17324D" stroke-width="3"/>
  <rect x="680" y="200" width="30" height="80" rx="8" fill="#c9553b"/>
  <path d="M695 200 Q668 170 672 140 M695 200 Q700 160 690 130 M695 200 Q722 170 712 146" stroke="#247b4a" stroke-width="12" stroke-linecap="round" fill="none"/>`,
};

export function sceneSVG(place) {
  const draw = SCENES[place] || SCENES.dinner;
  const index = Math.max(0, Object.keys(SCENE_SPOTS).indexOf(place));
  // Each cell is 600 × 400 atlas units. Trim the seams and keep the vector fallback underneath.
  const x = (index % 2) * 600 + 3;
  const y = Math.floor(index / 2) * 400 + 2;
  return raw(`<svg class="fam-scene-svg" viewBox="0 0 594 396" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
    <g transform="scale(.825 1.1)">${draw()}</g>
    <image href="/access-practice-lab/pictures/family-places.webp" x="-${x}" y="-${y}" width="1200" height="1200"/>
  </svg>`);
}

export function sceneStageHTML(I, { place, spots = [], activeSpot = "", minutes = 5, label }) {
  const layout = SCENE_SPOTS[place] || {};
  const caption = html`${pair(I, label)} · ${I.T(`${minutes} minutes`, `${minutes} minutos`)}`;
  return html`<figure
    class="fam-moment-stage fam-moment-stage--${place}"
    data-fam-moment-stage="${place}"
  >
    ${sceneSVG(place)}
    <div class="fam-moment-hotspots">
      ${spots.map((s, i) => {
        const [x, y] = layout[s.id] || [20 + i * 28, 55];
        const on = s.id === activeSpot;
        return html`<button
          type="button"
          class="fam-spot${on ? " is-on" : ""}"
          style="left:${x}%;top:${y}%"
          data-fam-moment-spot="${s.id}"
          data-fam-moment-turn="${i}"
          aria-pressed="${on ? "true" : "false"}"
        >
          <span class="fam-spot-pulse" aria-hidden="true"></span>
          <span class="fam-spot-label">${pair(I, s.label)}</span>
        </button>`;
      })}
    </div>
    <figcaption>${caption}</figcaption>
  </figure>`;
}

export function placeThumbHTML(place) {
  return html`<span class="fam-place-thumb fam-place-thumb--${place}" aria-hidden="true"
    >${sceneSVG(place)}</span
  >`;
}

/** Map spot order to turn index; 2-minute mode always uses turn 0. */
export function turnIndexForSpot(spots, spotId, turnCount, minutes = 5) {
  if (minutes === 2 || !turnCount) return 0;
  const i = (spots || []).findIndex((s) => s.id === spotId);
  if (i < 0) return -1;
  return Math.min(i, turnCount - 1);
}

export function sceneHTML(I, placeId, spots = [], { activeSpot = "", minutes = 5, label } = {}) {
  return sceneStageHTML(I, { place: placeId, spots, activeSpot, minutes, label });
}

export function sceneIdsMatchPlaces(placeIds) {
  const sceneIds = Object.keys(SCENE_SPOTS);
  return (
    placeIds.length === sceneIds.length &&
    placeIds.every((id) => sceneIds.includes(id) && SCENES[id])
  );
}
