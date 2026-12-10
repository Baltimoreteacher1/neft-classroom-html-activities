// Activity art: small inline SVG scenes for a language domain (listening, speaking, reading, writing, vocabulary,
// game) and for a school subject (ELA, Math, Science, Social Studies). Decorative only: every SVG is aria-hidden and
// the page text carries the meaning. Pure strings, no DOM, safe to import from any page and from Node tests.
// Palette: navy #17324D, teal #1FA6A2, off-white #F7F4EC, amber #F2C15B, coral #E07A5F (speaking), body #24323F.

const N = "#17324D";
const T = "#1FA6A2";
const A = "#F2C15B";
const C = "#E07A5F";
const W = "#FFFDF7";
const S = "#DCE9EA";

const svg = (body, cls) =>
  `<svg class="${cls}" viewBox="0 0 120 90" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const ground = (fill) => `<rect x="0" y="0" width="120" height="90" rx="18" fill="${fill}"/>`;

const DOMAIN = {
  listening: `${ground("#E3F4F3")}
    <circle cx="96" cy="20" r="9" fill="${A}" opacity=".55"/>
    <path d="M46 26c-10 0-17 8-17 18 0 8 5 11 8 15 3 4 2 10 9 10 6 0 9-4 9-9" fill="none" stroke="${N}" stroke-width="5" stroke-linecap="round"/>
    <path d="M46 36c-4 0-7 3-7 7" fill="none" stroke="${N}" stroke-width="4" stroke-linecap="round"/>
    <path d="M70 34q7 10 0 20M79 28q12 16 0 32M88 22q17 22 0 44" fill="none" stroke="${T}" stroke-width="4" stroke-linecap="round"/>`,
  speaking: `${ground("#FBEDE7")}
    <rect x="16" y="18" width="52" height="34" rx="12" fill="${C}"/>
    <path d="M28 52l-6 12 16-12z" fill="${C}"/>
    <circle cx="32" cy="35" r="3.5" fill="${W}"/><circle cx="42" cy="35" r="3.5" fill="${W}"/><circle cx="52" cy="35" r="3.5" fill="${W}"/>
    <rect x="56" y="40" width="48" height="30" rx="12" fill="${N}"/>
    <path d="M92 70l6 10-16-10z" fill="${N}"/>
    <rect x="66" y="51" width="28" height="4" rx="2" fill="${A}"/><rect x="66" y="59" width="18" height="4" rx="2" fill="${S}"/>`,
  reading: `${ground("#E8EEF5")}
    <path d="M60 28c-10-7-24-8-38-4v44c14-4 28-3 38 4z" fill="${W}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M60 28c10-7 24-8 38-4v44c-14-4-28-3-38 4z" fill="${W}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 36h20M30 44h22M30 52h16M70 36h20M68 44h22M74 52h16" stroke="${T}" stroke-width="3" stroke-linecap="round"/>
    <path d="M82 14l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="${A}"/>`,
  writing: `${ground("#FBF3E0")}
    <rect x="18" y="16" width="56" height="62" rx="8" fill="${W}" stroke="${N}" stroke-width="3"/>
    <path d="M28 32h36M28 42h36M28 52h24M28 62h30" stroke="${S}" stroke-width="3" stroke-linecap="round"/>
    <path d="M28 32h26" stroke="${T}" stroke-width="3" stroke-linecap="round"/>
    <g transform="rotate(35 86 46)"><rect x="80" y="12" width="12" height="56" rx="3" fill="${A}"/><path d="M80 68h12l-6 12z" fill="${N}"/><rect x="80" y="12" width="12" height="8" rx="3" fill="${C}"/></g>`,
  vocabulary: `${ground("#E6F2EA")}
    <g transform="rotate(-8 40 46)"><rect x="14" y="22" width="44" height="50" rx="8" fill="${W}" stroke="${N}" stroke-width="3"/><rect x="22" y="32" width="28" height="18" rx="4" fill="${A}"/><path d="M22 58h28" stroke="${N}" stroke-width="3" stroke-linecap="round"/></g>
    <g transform="rotate(7 80 44)"><rect x="58" y="18" width="44" height="50" rx="8" fill="${W}" stroke="${N}" stroke-width="3"/><circle cx="80" cy="37" r="9" fill="${T}"/><path d="M66 54h28M70 61h20" stroke="${N}" stroke-width="3" stroke-linecap="round"/></g>`,
  game: `${ground("#EAF0F6")}
    <path d="M24 30h22a8 8 0 0 1 16 0h22v20a8 8 0 0 0 0 16v12H24V66a8 8 0 0 1 0-16z" fill="${T}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M92 16l3.5 8 8.5 1-6.5 6 2 8.5-7.5-4.5-7.5 4.5 2-8.5-6.5-6 8.5-1z" fill="${A}" stroke="${N}" stroke-width="2"/>
    <circle cx="50" cy="56" r="5" fill="${W}"/>`,
};

const SUBJECT = {
  ELA: `<rect x="10" y="16" width="34" height="58" rx="5" fill="${T}"/><rect x="46" y="22" width="30" height="52" rx="5" fill="${A}"/><rect x="78" y="12" width="30" height="62" rx="5" fill="${C}"/>
    <path d="M18 28h18M54 34h14M86 24h14" stroke="${W}" stroke-width="3" stroke-linecap="round"/><rect x="6" y="74" width="108" height="6" rx="3" fill="${N}"/>`,
  Math: `<rect x="12" y="44" width="30" height="30" rx="5" fill="${T}"/><path d="M60 18l24 42H36z" fill="${A}" stroke="${N}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="92" cy="56" r="18" fill="${C}"/><path d="M22 59h10M27 54v10M86 56h12" stroke="${W}" stroke-width="3" stroke-linecap="round"/>`,
  Science: `<path d="M48 14h24M52 14v22L34 70a6 6 0 0 0 5 9h42a6 6 0 0 0 5-9L68 36V14" fill="${W}" stroke="${N}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M42 58h36l7 13a4 4 0 0 1-4 6H39a4 4 0 0 1-4-6z" fill="${T}"/><circle cx="54" cy="66" r="3" fill="${W}"/><circle cx="66" cy="61" r="2.5" fill="${W}"/>
    <circle cx="96" cy="26" r="7" fill="${A}"/><circle cx="22" cy="32" r="5" fill="${C}"/>`,
  "Social Studies": `<circle cx="60" cy="45" r="30" fill="${T}" stroke="${N}" stroke-width="3"/>
    <path d="M44 28c6 4 4 10 10 12s4 10-2 12-4 10-10 6M70 22c-2 6 6 8 4 14s8 6 10 12" fill="none" stroke="${A}" stroke-width="5" stroke-linecap="round"/>
    <path d="M30 45h60M60 15c-14 16-14 44 0 60M60 15c14 16 14 44 0 60" fill="none" stroke="${W}" stroke-width="1.6" opacity=".7"/>`,
};

/** Normalise a domain label ("Listening", "Vocabulary", "Game", ...) to an art key. */
export function domainKey(domain) {
  const d = String(domain || "").toLowerCase();
  if (d.includes("listen")) return "listening";
  if (d.includes("speak")) return "speaking";
  if (d.includes("read")) return "reading";
  if (d.includes("writ")) return "writing";
  if (d.includes("vocab") || d.includes("word")) return "vocabulary";
  return "game";
}

/** Domain scene as an SVG string. */
export function domainArt(domain, cls = "aa-art") {
  return svg(DOMAIN[domainKey(domain)], `${cls} aa-art--${domainKey(domain)}`);
}

/** Subject scene as an SVG string (falls back to ELA's books). */
export function subjectArt(subject, cls = "aa-subject") {
  const body = SUBJECT[subject] || SUBJECT.ELA;
  return svg(body, cls);
}
