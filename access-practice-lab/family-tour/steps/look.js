// "What your child will see": an annotated interface preview drawn as one small inline SVG (shapes and numerals only, so it
// never needs translating) plus a numbered legend in the family's language. The five parts match the real activity page:
// picture, question with Listen, help (words and sentence starters), response (say or type), and tips. Decorative.
import { t } from "../i18n.js";
import { esc } from "../util.js";

const PIN = (n, x, y, fill) =>
  `<g transform="translate(${x} ${y})"><circle r="15" fill="${fill}" stroke="#fff" stroke-width="3"/><text y="6" text-anchor="middle" font-family="Plus Jakarta Sans,Inter,sans-serif" font-weight="800" font-size="17" fill="#fff">${n}</text></g>`;

const SVG = `<svg class="look-svg" viewBox="0 0 520 300" role="img" aria-label="${"\u0000"}" focusable="false">
  <title>${"\u0000"}</title>
  <rect width="520" height="300" rx="18" fill="#e3f0f1"/>
  <path d="M0 240c90-30 170-30 270-6s170 20 250-8v74H0z" fill="#c9e5e5"/>
  <g>
    <rect x="70" y="22" width="380" height="262" rx="16" fill="#fcfdff" stroke="#d9d2bf" stroke-width="2"/>
    <rect x="70" y="22" width="380" height="34" rx="16" fill="#c0452a"/><rect x="70" y="40" width="380" height="16" fill="#c0452a"/>
    <rect x="86" y="34" width="86" height="9" rx="4.5" fill="#fff" opacity=".9"/>
    <rect x="392" y="31" width="44" height="14" rx="7" fill="#fcc"/>
    <!-- 1 picture -->
    <rect x="88" y="70" width="150" height="104" rx="10" fill="#fbf0e3"/>
    <path d="M88 150c34-26 62-8 92-22s46-4 58 4v42H88z" fill="#f2c15b"/>
    <circle cx="198" cy="98" r="13" fill="#f2765a"/>
    <rect x="124" y="108" width="34" height="42" rx="8" fill="#17324d"/><circle cx="141" cy="98" r="11" fill="#9a6a45"/>
    <!-- 2 question + listen -->
    <rect x="254" y="72" width="178" height="11" rx="5.5" fill="#17324d"/>
    <rect x="254" y="92" width="130" height="11" rx="5.5" fill="#17324d" opacity=".75"/>
    <rect x="254" y="112" width="96" height="30" rx="15" fill="#fff" stroke="#17324d" stroke-width="2"/>
    <path d="M272 120v14l11-7z" fill="#17324d"/><rect x="290" y="122" width="44" height="9" rx="4.5" fill="#17324d" opacity=".6"/>
    <!-- 3 help -->
    <rect x="254" y="152" width="50" height="22" rx="11" fill="#e1ecf8"/><rect x="310" y="152" width="58" height="22" rx="11" fill="#e1ecf8"/><rect x="374" y="152" width="46" height="22" rx="11" fill="#e1ecf8"/>
    <rect x="88" y="186" width="344" height="26" rx="8" fill="#fff" stroke="#a5670a" stroke-width="2" stroke-dasharray="6 5"/>
    <rect x="100" y="195" width="90" height="8" rx="4" fill="#a5670a" opacity=".7"/>
    <!-- 4 response -->
    <rect x="88" y="224" width="120" height="40" rx="20" fill="#c0452a"/>
    <circle cx="112" cy="244" r="8" fill="#fff"/><rect x="128" y="240" width="62" height="8" rx="4" fill="#fff"/>
    <rect x="218" y="224" width="76" height="40" rx="20" fill="#fff" stroke="#17324d" stroke-width="2"/>
    <!-- 5 tips -->
    <rect x="306" y="222" width="126" height="46" rx="10" fill="#d8f0ef" stroke="#0d7a80" stroke-width="2"/>
    <path d="M320 245l7 7 13-14" fill="none" stroke="#0d7a80" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="348" y="236" width="70" height="8" rx="4" fill="#0d7a80" opacity=".6"/><rect x="348" y="250" width="50" height="8" rx="4" fill="#0d7a80" opacity=".4"/>
  </g>
  ${PIN(1, 82, 82, "#17324d")}${PIN(2, 446, 78, "#0d7a80")}${PIN(3, 436, 164, "#2b5f9e")}${PIN(4, 82, 252, "#c0452a")}${PIN(5, 440, 258, "#a5670a")}
</svg>`;

export function lookHTML() {
  const svg = SVG.replace(/\u0000/g, esc(t("look.figure")));
  const rows = [1, 2, 3, 4, 5].map((n) => `<li class="look-${n}"><span class="look-n" aria-hidden="true">${n}</span><span>${esc(t(`look.s${n}`))}</span></li>`).join("");
  return `<section class="look" aria-labelledby="look-h">
    <div class="look-copy"><h2 id="look-h">${esc(t("look.title"))}</h2><p>${esc(t("look.lead"))}</p><ol class="look-legend">${rows}</ol></div>
    <figure class="look-fig">${svg}</figure></section>`;
}
