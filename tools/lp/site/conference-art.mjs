// Original pictures for the Family–Teacher Conference Kit: subject icons, the four-step path, feeling faces and
// "talk" prompts. One drawing per name, 96×96, text-free (so nothing depends on a font) and in the Language Page
// palette (navy, teal, coral, amber, sand; no purple). The page inlines them, the PDF inlines them, and the Word
// file embeds a PNG made from the same markup (see conference-kit.mjs), so all three always show the same picture.
const NAVY = "#17324d";
const TEAL = "#1fa6a2";
const TEAL_D = "#0b6e6a";
const CORAL = "#f2765a";
const AMBER = "#f2c15b";
const CREAM = "#fffdf8";
const BLUSH = "#fce4db";
const MINT = "#dff2f0";
const SKY = "#dfeaf5";
const SUN = "#fdf0cf";

const disc = (fill) => `<circle cx="48" cy="48" r="46" fill="${fill}"/>`;
const line = (d, stroke = NAVY, w = 3) =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const face = (fill, mouth, extra = "") =>
  `<circle cx="48" cy="48" r="40" fill="${fill}" stroke="${NAVY}" stroke-width="3"/>` +
  `<circle cx="35" cy="42" r="4.5" fill="${NAVY}"/><circle cx="61" cy="42" r="4.5" fill="${NAVY}"/>` +
  line(mouth, NAVY, 4) +
  extra;

const STAR =
  "M48 18l8.5 18.2 19.8 2.4-14.7 13.6 3.9 19.6L48 62.4 30.5 71.8l3.9-19.6L19.7 38.6l19.8-2.4z";

export const ART = {
  // Subjects
  ela:
    disc(BLUSH) +
    `<path d="M14 30c12-5 25-3 34 3v36c-9-6-22-8-34-3z" fill="${CREAM}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M82 30c-12-5-25-3-34 3v36c9-6 22-8 34-3z" fill="${CREAM}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    line("M21 41c6-1.6 12-1 19 1.6M21 51c6-1.6 12-1 19 1.6", CORAL) +
    line("M56 42.6c7-2.6 13-3.2 19-1.6M56 52.6c7-2.6 13-3.2 19-1.6", TEAL),
  math:
    disc(SKY) +
    `<rect x="14" y="30" width="30" height="30" rx="7" fill="${TEAL}" stroke="${NAVY}" stroke-width="3"/>` +
    `<circle cx="24" cy="40" r="3" fill="${CREAM}"/><circle cx="34" cy="50" r="3" fill="${CREAM}"/>` +
    `<rect x="52" y="36" width="30" height="30" rx="7" fill="${CORAL}" stroke="${NAVY}" stroke-width="3"/>` +
    `<circle cx="61" cy="45" r="3" fill="${CREAM}"/><circle cx="73" cy="45" r="3" fill="${CREAM}"/><circle cx="61" cy="57" r="3" fill="${CREAM}"/><circle cx="73" cy="57" r="3" fill="${CREAM}"/>` +
    line("M48 18v14M41 25h14", NAVY, 4),
  science:
    disc(MINT) +
    `<path d="M40 16h16M43 16v22L24 70c-3 6 1 10 7 10h34c6 0 10-4 7-10L53 38V16" fill="${CREAM}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M32 62l11-18h10l11 18 3 8c1 3-1 5-4 5H33c-3 0-5-2-4-5z" fill="${TEAL}"/>` +
    `<circle cx="44" cy="58" r="3" fill="${CREAM}"/><circle cx="53" cy="50" r="2.4" fill="${CREAM}"/><circle cx="55" cy="63" r="2" fill="${CREAM}"/>` +
    `<circle cx="66" cy="24" r="4" fill="${AMBER}" stroke="${NAVY}" stroke-width="2"/><circle cx="74" cy="34" r="2.6" fill="${CORAL}"/>`,
  social:
    disc(SUN) +
    `<circle cx="48" cy="48" r="29" fill="${TEAL}" stroke="${NAVY}" stroke-width="3"/>` +
    line("M19 48h58M48 19c-14 15-14 43 0 58M48 19c14 15 14 43 0 58", CREAM, 2.5) +
    `<path d="M70 16c-7 0-12 5-12 11 0 8 12 19 12 19s12-11 12-19c0-6-5-11-12-11z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3"/>` +
    `<circle cx="70" cy="27" r="4" fill="${CREAM}"/>`,
  esol:
    disc(MINT) +
    `<path d="M14 24h44a7 7 0 0 1 7 7v20a7 7 0 0 1-7 7H34l-14 12V58h-6a7 7 0 0 1-7-7V31a7 7 0 0 1 7-7z" fill="${TEAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M44 44h30a7 7 0 0 1 7 7v16a7 7 0 0 1-7 7h-4v12L56 74H44a7 7 0 0 1-7-7V51a7 7 0 0 1 7-7z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    line("M20 36h30M20 46h18", CREAM, 3.5) +
    line("M49 56h26M49 65h16", CREAM, 3.5),
  sel:
    disc(BLUSH) +
    `<path d="M48 76C22 58 16 44 16 34c0-9 7-15 15-15 7 0 13 4 17 11 4-7 10-11 17-11 8 0 15 6 15 15 0 10-6 24-32 42z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M30 33c1-4 4-6 8-6" fill="none" stroke="${CREAM}" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M80 14l2.4 5.2 5.6.6-4.2 3.8 1.2 5.6-5-2.8-5 2.8 1.2-5.6-4.2-3.8 5.6-.6z" fill="${AMBER}" stroke="${NAVY}" stroke-width="1.6" stroke-linejoin="round"/>`,

  // The four conference steps
  ready:
    disc(MINT) +
    `<rect x="24" y="20" width="48" height="62" rx="7" fill="${CREAM}" stroke="${NAVY}" stroke-width="3"/>` +
    `<rect x="35" y="13" width="26" height="14" rx="5" fill="${AMBER}" stroke="${NAVY}" stroke-width="3"/>` +
    line("M32 42l4 4 7-8M32 58l4 4 7-8", TEAL_D, 3.5) +
    line("M50 43h15M50 59h15", NAVY, 3.5),
  share:
    disc(SUN) +
    `<path d="M20 24h56a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H50L34 78V66H20a8 8 0 0 1-8-8V32a8 8 0 0 1 8-8z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3.4" stroke-linejoin="round" transform="translate(7 6) scale(.85)"/>` +
    `<path d="${STAR}" fill="${AMBER}" stroke="${NAVY}" stroke-width="4" stroke-linejoin="round" transform="translate(18.5 15) scale(.62)"/>`,
  plan:
    disc(BLUSH) +
    `<rect x="18" y="18" width="60" height="60" rx="9" fill="${CREAM}" stroke="${NAVY}" stroke-width="3"/>` +
    `<rect x="26" y="28" width="11" height="11" rx="3" fill="${MINT}" stroke="${TEAL_D}" stroke-width="2.5"/>` +
    line("M28 33l3 3 5-6", TEAL_D, 3) +
    `<rect x="26" y="45" width="11" height="11" rx="3" fill="${MINT}" stroke="${TEAL_D}" stroke-width="2.5"/>` +
    line("M28 50l3 3 5-6", TEAL_D, 3) +
    `<rect x="26" y="62" width="11" height="11" rx="3" fill="${CREAM}" stroke="${NAVY}" stroke-width="2.5"/>` +
    line("M44 33h26M44 50h26M44 67h18", NAVY, 3.5),
  follow:
    disc(SKY) +
    `<rect x="16" y="22" width="64" height="58" rx="9" fill="${CREAM}" stroke="${NAVY}" stroke-width="3"/>` +
    `<path d="M16 31a9 9 0 0 1 9-9h46a9 9 0 0 1 9 9v10H16z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    line("M32 14v14M64 14v14", NAVY, 4) +
    `<path d="M48 73C36 65 30 59 30 53c0-4 3-7 7-7 4 0 8 2 11 6 3-4 7-6 11-6 4 0 7 3 7 7 0 6-6 12-18 20z" fill="${CORAL}" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/>`,

  // Feelings, from happiest to "need help"
  "face-great": face(
    TEAL,
    "M30 56c4 14 32 14 36 0z",
    `<path d="M30 56c4 14 32 14 36 0z" fill="${CREAM}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>`,
  ),
  "face-good": face("#8fd8d3", "M32 57c5 9 27 9 32 0"),
  "face-ok": face(AMBER, "M34 62h28"),
  "face-tricky": face("#f6a68f", "M33 65c5-8 25-8 30 0"),
  "face-help": face(
    CORAL,
    "M33 66c5-9 25-9 30 0",
    `<path d="M70 14c4 6 8 9 8 14a8 8 0 0 1-16 0c0-5 4-8 8-14z" fill="${SKY}" stroke="${NAVY}" stroke-width="2.5" stroke-linejoin="round"/>`,
  ),

  // Talk prompts
  faces:
    disc(SUN) +
    `<circle cx="30" cy="38" r="15" fill="${TEAL}" stroke="${NAVY}" stroke-width="2.5"/><circle cx="25" cy="35" r="2.2" fill="${NAVY}"/><circle cx="35" cy="35" r="2.2" fill="${NAVY}"/>` +
    line("M23 43c4 6 10 6 14 0", NAVY, 2.5) +
    `<circle cx="66" cy="38" r="15" fill="${AMBER}" stroke="${NAVY}" stroke-width="2.5"/><circle cx="61" cy="35" r="2.2" fill="${NAVY}"/><circle cx="71" cy="35" r="2.2" fill="${NAVY}"/>` +
    line("M60 46h12", NAVY, 2.5) +
    `<circle cx="48" cy="68" r="15" fill="${CORAL}" stroke="${NAVY}" stroke-width="2.5"/><circle cx="43" cy="65" r="2.2" fill="${NAVY}"/><circle cx="53" cy="65" r="2.2" fill="${NAVY}"/>` +
    line("M41 75c4-5 10-5 14 0", NAVY, 2.5),
  pencil:
    disc(MINT) +
    `<path d="M24 72l4-16L62 22l12 12-34 34z" fill="${AMBER}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M62 22l8-8 12 12-8 8z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M24 72l4-16 12 12z" fill="${CREAM}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/><path d="M24 72l2-8 6 6z" fill="${NAVY}"/>`,
  people:
    disc(BLUSH) +
    `<circle cx="34" cy="34" r="11" fill="${TEAL}" stroke="${NAVY}" stroke-width="3"/>` +
    `<path d="M14 76c0-14 9-24 20-24s20 10 20 24z" fill="${TEAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<circle cx="64" cy="38" r="9" fill="${AMBER}" stroke="${NAVY}" stroke-width="3"/>` +
    `<path d="M48 78c0-12 7-21 16-21s16 9 16 21z" fill="${AMBER}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>`,
  sprout:
    disc(MINT) +
    line("M48 78V44", NAVY, 4) +
    `<path d="M48 48C48 34 38 26 24 26c0 14 10 22 24 22z" fill="${TEAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M48 42c0-12 9-19 22-19 0 12-9 19-22 19z" fill="${AMBER}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M30 78h36l-4-10H34z" fill="${CORAL}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>`,
  star:
    disc(SUN) +
    `<path d="${STAR}" fill="${AMBER}" stroke="${NAVY}" stroke-width="3.5" stroke-linejoin="round" transform="translate(0 2)"/>`,
  hand:
    disc(SKY) +
    `<path d="M32 78V50l-6-8c-2-3 2-7 5-4l7 8V26a4 4 0 0 1 8 0v16V22a4 4 0 0 1 8 0v20V26a4 4 0 0 1 8 0v18V34a4 4 0 0 1 8 0v26c0 12-8 20-20 20z" fill="${AMBER}" stroke="${NAVY}" stroke-width="3" stroke-linejoin="round"/>`,
};

export const FACE_IDS = ["great", "good", "ok", "tricky", "help"];

/** Full inline <svg> for the page and PDF. `title` makes it a labelled image; without it the picture is decorative. */
export function svg(name, { size = 96, cls = "", title = "" } = {}) {
  const inner = ART[name];
  if (!inner) throw new Error(`conference-art: no picture named "${name}"`);
  const a11y = title
    ? `role="img" aria-label="${title.replace(/"/g, "&quot;")}"`
    : 'aria-hidden="true" focusable="false"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="${size}" height="${size}"${cls ? ` class="${cls}"` : ""} ${a11y}>${inner}</svg>`;
}
