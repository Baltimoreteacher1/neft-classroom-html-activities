// Lesson figures: one small spec per figure, drawn the same way on screen, in print and (as a table) in Word.
//   { type: "groups", title, rows: [{ label, count, mark }] }     counted objects in labeled rows, one object per unit
//   { type: "scene", title?, panels: [{ scene, caption }] }       a drawn situation (SCENES below)
//   { type: "source", items: [{ kind, title, by, text, note? }] } short texts; `kind` says what each one is
// The picture is the evidence: a groups figure shows the objects and never prints the totals. Alt text carries the same
// information for a reader who cannot see it. Pure string building: no DOM needed, every authored string is escaped.

const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ESC[c]);

const INK = "#17324d";
const TEAL = "#1b7f7c";
const AMBER = "#f2c15b";
const CORAL = "#d9583f";
const SOFT = "#dfeeea";

const svg = (w, hgt, alt, body) =>
  `<svg viewBox="0 0 ${w} ${hgt}" role="img" aria-label="${esc(alt)}" class="lf__svg"><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const label = (x, y, text, anchor = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="17" font-weight="600" fill="${INK}">${esc(text)}</text>`;

// ── Counted objects ──────────────────────────────────────────────────────────
// Every mark differs in shape as well as color. Each draws inside a 40 x 44 cell whose top left is (0, 0).
const MARKS = {
  tomato: {
    word: "●",
    draw: `<path d="M20 40V22" stroke="${TEAL}" stroke-width="3" fill="none"/><path d="M20 34c-8 0-11-4-12-9 7 0 11 3 12 9zM20 34c8 0 11-4 12-9-7 0-11 3-12 9z" fill="${TEAL}"/><circle cx="20" cy="13" r="10" fill="${CORAL}" stroke="${INK}" stroke-width="1.5"/><path d="M15 5l5 3 5-3" stroke="${TEAL}" stroke-width="2.5" fill="none"/>`,
  },
  pepper: {
    word: "▲",
    draw: `<path d="M20 40V28" stroke="${TEAL}" stroke-width="3" fill="none"/><path d="M20 38c-8 0-11-3-12-8 7 0 11 2 12 8zM20 38c8 0 11-3 12-8-7 0-11 2-12 8z" fill="${TEAL}"/><path d="M13 6h14c2 8-2 17-7 23C15 23 11 14 13 6z" fill="${AMBER}" stroke="${INK}" stroke-width="1.5"/><path d="M20 6V1" stroke="${TEAL}" stroke-width="3"/>`,
  },
  can: {
    word: "■",
    draw: `<rect x="9" y="7" width="22" height="32" rx="3" fill="${SOFT}" stroke="${INK}" stroke-width="2"/><path d="M9 16h22M9 30h22" stroke="${INK}" stroke-width="2"/>`,
  },
  bottle: {
    word: "◆",
    draw: `<path d="M16 3h8v9c0 4 6 5 6 12v12c0 2-1 4-3 4H13c-2 0-3-2-3-4V24c0-7 6-8 6-12z" fill="${TEAL}" fill-opacity=".35" stroke="${INK}" stroke-width="2"/>`,
  },
};
export const MARK_NAMES = Object.keys(MARKS);
const PER_LINE = 7;

function groups(spec) {
  let y = 0;
  let body = "";
  for (const row of spec.rows) {
    body += label(4, y + 20, row.label, "start");
    for (let i = 0; i < row.count; i++)
      body += `<g data-mark="${esc(row.mark)}" transform="translate(${4 + (i % PER_LINE) * 44} ${y + 28 + Math.floor(i / PER_LINE) * 48})">${MARKS[row.mark].draw}</g>`;
    y += 28 + Math.ceil(row.count / PER_LINE) * 48 + 8;
  }
  return svg(320, y, figureAlt(spec), body);
}

// ── Drawn situations ─────────────────────────────────────────────────────────
const line = (d, color = INK, width = 2.5, extra = "") =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${extra}/>`;
const GROUND = line("M10 160H310", "#8793a6", 2.5);

export const SCENES = {
  magnet_clip: {
    alt: "A bar magnet lies on a table. A paper clip lies to the right with an empty space between them. Small lines behind the clip show that it is sliding toward the magnet.",
    draw: `${GROUND}<rect x="24" y="112" width="62" height="46" rx="4" fill="${INK}"/><rect x="86" y="112" width="62" height="46" rx="4" fill="${CORAL}"/>
      <text x="55" y="142" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">S</text><text x="117" y="142" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">N</text>
      ${line("M213 141h34a9 9 0 0 1 0 18h-40a13 13 0 0 1 0-26h44", "#586274", 3.5)}${line("M272 138h22M276 147h26M272 156h22", "#8793a6", 2.5)}
      ${line("M154 96v-8M190 96v-8M154 92h36", TEAL, 2)}${label(172, 78, "empty space")}${label(86, 186, "magnet")}${label(236, 186, "paper clip")}`,
  },
  foot_ball: {
    alt: "A shoe touches the side of a soccer ball at the moment of the kick. There is no space between the shoe and the ball.",
    draw: `${GROUND}<path d="M62 60l34-6 8 56c20 8 40 12 56 14 14 2 20 10 20 22v10H74c-6 0-8-4-8-10z" fill="${TEAL}" stroke="${INK}" stroke-width="3"/><path d="M66 146h114" stroke="#fff" stroke-width="4"/>${line("M108 112l10-12M124 118l8-12M140 122l7-11", "#fff", 3)}
      <circle cx="216" cy="122" r="36" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M216 106l15 11-6 18h-18l-6-18z" fill="${INK}"/>${line("M216 106V87M231 117l18-6M225 135l12 15M207 135l-12 15M201 117l-18-6", INK, 2.5)}${label(110, 186, "foot")}${label(216, 186, "ball")}`,
  },
  ring_magnets: {
    alt: "Two ring magnets are on one upright pole. The bottom ring rests on the base. The top ring stays up in the air with a 2 centimeter space between the two rings.",
    draw: `${GROUND}<rect x="90" y="146" width="140" height="14" rx="4" fill="#8793a6"/><rect x="154" y="18" width="12" height="130" rx="5" fill="${AMBER}" stroke="${INK}" stroke-width="2"/>
      <rect x="112" y="118" width="96" height="28" rx="12" fill="${INK}"/><rect x="112" y="48" width="96" height="28" rx="12" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
      ${line("M222 78h12M222 116h12M228 78v38", TEAL, 2)}${label(242, 103, "2 cm", "start")}${label(104, 68, "top ring", "end")}${label(104, 138, "bottom ring", "end")}`,
  },
  turtle: {
    alt: "A turtle with a big round shell on its back. Labels point to its shell, head and legs.",
    draw: `${GROUND}<path d="M232 116c16-18 44-14 46 4 1 12-12 18-26 17l-24 2z" fill="${TEAL}" stroke="${INK}" stroke-width="3"/><circle cx="262" cy="114" r="3.5" fill="${INK}"/>${line("M266 128c5 1 8 0 10-2")}
      <path d="M98 134h26v24H98zM186 134h26v24h-26z" fill="${TEAL}" stroke="${INK}" stroke-width="3"/><path d="M80 136l-18 8 20 4z" fill="${TEAL}" stroke="${INK}" stroke-width="3"/>
      <path d="M78 140c0-50 34-82 78-82s80 32 80 82z" fill="${AMBER}" stroke="${INK}" stroke-width="3.5"/>${line("M157 58v82M118 72l18 34-8 34M196 72l-18 34 8 34M136 106h42M92 100l44 6M222 100l-44 6", INK, 2.5)}${label(156, 40, "shell")}${label(278, 88, "head")}${label(156, 186, "legs")}`,
  },
  porcupine: {
    alt: "A porcupine with many long, sharp quills standing up on its back. Labels point to its quills, nose and feet.",
    draw: `${GROUND}${line("M92 124L52 84M100 112L66 60M112 102L88 42M128 96L114 32M146 92l-4-62M164 92l10-60M180 98l22-56M194 106l32-46M84 136L36 112", INK, 4)}
      <path d="M78 146c0-34 32-56 72-56 34 0 58 14 68 34l34 14c6 3 5 10-2 11l-40 5H96c-12 0-18-2-18-8z" fill="#b9825a" stroke="${INK}" stroke-width="3"/><circle cx="222" cy="130" r="3.5" fill="${INK}"/><circle cx="254" cy="142" r="5" fill="${INK}"/><path d="M110 152h18v8h-18zM184 152h18v8h-18z" fill="${INK}"/>
      ${label(150, 20, "quills")}${label(282, 130, "nose")}${label(156, 186, "feet")}`,
  },
};

const panel = (p) =>
  `<div class="lf__panel">${svg(320, 194, SCENES[p.scene].alt, SCENES[p.scene].draw)}${p.caption ? `<p class="lf__cap">${esc(p.caption)}</p>` : ""}</div>`;

const source = (s) =>
  `<article class="lf__source"><p class="lf__kind">${esc(s.kind)}</p><h4>${esc(s.title)}</h4>${s.by ? `<p class="lf__by">${esc(s.by)}</p>` : ""}<p class="lf__text">${esc(s.text)}</p>${s.note ? `<p class="lf__note">${esc(s.note)}</p>` : ""}</article>`;

/** Words a screen reader hears for a groups figure; scenes carry their own alt text. */
export function figureAlt(spec) {
  if (spec.type === "groups")
    return `${spec.title}. ${spec.rows.map((r) => `${r.label}: ${r.count} drawn`).join(". ")}.`;
  if (spec.type === "scene") return spec.panels.map((p) => SCENES[p.scene].alt).join(" ");
  return "";
}

export const figureList = (figure) => (figure ? [figure].flat() : []);

/** Complete markup for one figure or a list of them. */
export function figureHtml(figure) {
  return figureList(figure)
    .map((spec) => {
      const body =
        spec.type === "groups"
          ? groups(spec)
          : spec.type === "scene"
            ? `<div class="lf__panels">${spec.panels.map(panel).join("")}</div>`
            : `<div class="lf__sources">${spec.items.map(source).join("")}</div>`;
      const title = spec.title ? `<figcaption>${esc(spec.title)}</figcaption>` : "";
      return `<figure class="lf lf--${spec.type}">${title}${body}</figure>`;
    })
    .join("");
}

/** Rows for renderers with no drawing (Word): the same objects as characters, the same scene in words. */
export function figureRows(spec) {
  if (spec.type === "groups")
    return spec.rows.map((r) => [r.label, Array(r.count).fill(MARKS[r.mark].word).join("  ")]);
  if (spec.type === "scene")
    return spec.panels.map((p) => [p.caption || "Picture", SCENES[p.scene].alt]);
  return spec.items.map((s) => [
    [s.kind, s.title, s.by].filter(Boolean).join(" · "),
    [s.text, s.note].filter(Boolean).join(" "),
  ]);
}

/** Problems with a figure spec (empty = valid). Used by lesson-checks.mjs. */
export function figureProblems(figure) {
  const out = [];
  for (const f of figureList(figure)) {
    if (f.type === "groups") {
      if (!f.title || !f.rows?.length) out.push("groups figure needs title and rows");
      for (const r of f.rows || [])
        if (
          !r.label ||
          !MARKS[r.mark] ||
          !(Number.isInteger(r.count) && r.count > 0 && r.count <= 21)
        )
          out.push(`groups row "${r.label}" needs label, known mark and a count of 1-21`);
      if (new Set(f.rows?.map((r) => r.mark)).size !== f.rows?.length)
        out.push("groups rows must use different marks");
    } else if (f.type === "scene") {
      if (!f.panels?.length || f.panels.some((p) => !SCENES[p.scene])) out.push("unknown scene");
    } else if (f.type === "source") {
      if (!f.items?.length || f.items.some((s) => !s.kind || !s.title || !s.text))
        out.push("source items need kind, title and text");
    } else out.push(`unknown figure type "${f.type}"`);
  }
  return out;
}

/** Browser helper: a DOM node for a figure, or null. */
export function figureNode(figure) {
  if (!figureList(figure).length) return null;
  const el = document.createElement("div");
  el.className = "lf-host";
  el.innerHTML = figureHtml(figure); // constants plus escaped authored text
  return el;
}

/** Figure rules, shared by the studio stylesheet's print twin. */
export const FIGURE_CSS = `.lf{margin:0 0 10pt;break-inside:avoid}.lf figcaption{font-weight:700;margin-bottom:4pt}.lf__svg{display:block;width:100%;max-width:2.9in;height:auto}.lf__panels,.lf__sources{display:flex;flex-wrap:wrap;gap:10pt}.lf__panel{flex:1 1 2.4in;max-width:2.9in}.lf__cap{margin:2pt 0 0}.lf__source{flex:1 1 3in;border:1pt solid #8793a6;border-left:4pt solid #17324d;border-radius:4pt;padding:6pt 9pt}.lf__source h4,.lf__source p{margin:0 0 3pt}.lf__kind{font-weight:700;font-size:9.5pt}.lf__by,.lf__note{font-size:9.5pt}.lf__text{font-size:12pt}`;
