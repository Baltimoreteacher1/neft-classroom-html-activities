// Formats for a generated resource (see activity-resources.js for the block model): on-page HTML (preview + print),
// plain text, a standalone .html file, and the inputs the lazy Word/PowerPoint bundle takes. Every string is escaped
// here; the model itself holds plain text only. The student page and the teacher notes stay apart in every format.
import { organizerHtml, SHEET_LABELS } from "../organizer.js";
import { esc, t, uiLang } from "../ui.js";
import { tl } from "./activity-content.js";

const langAttr = (b) => (b.lang ? ` lang="${b.lang}"` : "");
const lis = (items) => items.map((x) => `<li>${esc(x)}</li>`).join("");
let uid = 0;

/** One block as HTML. `interactive` turns lines into text boxes, checklists into checkboxes, reveals into details. */
export function blockHtml(b, interactive = false) {
  const L = langAttr(b);
  switch (b.k) {
    case "h":
      return `<h3${L}>${esc(b.text)}</h3>`;
    case "p":
      return `<p${L} class="ss-gen-p${b.cls ? ` ss-gen-${b.cls}` : ""}">${b.strong ? `<strong>${esc(b.text)}</strong>` : esc(b.text)}</p>`;
    case "list":
      return b.ordered ? `<ol${L}>${lis(b.items)}</ol>` : `<ul${L}>${lis(b.items)}</ul>`;
    case "frames":
      return `<ul${L} class="ss-frames${b.cards ? " ss-gen-cutcards" : ""}">${lis(b.items)}</ul>`;
    case "words":
      return `<ul class="ss-gen-words">${lis(b.items)}</ul>`;
    case "checklist":
      if (interactive)
        return `<ul${L} class="ss-check ss-gen-checks">${b.items.map((x) => `<li><label><input type="checkbox"> <span>${esc(x)}</span></label></li>`).join("")}</ul>`;
      return `<ul${L} class="ss-check">${b.items.map((x) => `<li><span class="ss-tick" aria-hidden="true"></span>${esc(x)}</li>`).join("")}</ul>`;
    case "lines": {
      const label = b.label ? esc(b.label) : esc(tl("ss.act.r.answer", b.lang || "en"));
      if (interactive) {
        const id = `ss-gen-a${++uid}`;
        return `<div class="ss-gen-field"><label for="${id}">${label}</label><textarea id="${id}" rows="${Math.max(2, b.n)}"></textarea></div>`;
      }
      return `${b.label ? `<p${L} class="ss-gen-label">${label}</p>` : ""}<div class="ss-lines">${'<span class="ss-line"></span>'.repeat(b.n)}</div>`;
    }
    case "box":
      return `<div class="ss-box ss-gen-box"><p>${esc(b.label)}</p></div>`;
    case "table":
      return `<table class="ss-table"><thead><tr>${b.columns.map((c) => `<th scope="col">${esc(c)}</th>`).join("")}</tr></thead><tbody>${`<tr>${b.columns.map(() => "<td></td>").join("")}</tr>`.repeat(b.rows)}</tbody></table>`;
    case "cards":
      return `<div class="ss-gen-cards">${b.cards.map((c) => `<section class="ss-gen-card"><h4>${esc(c.title)}</h4>${c.rows.map((r) => blockHtml(r, interactive)).join("")}</section>`).join("")}</div>`;
    case "reveal":
      if (interactive)
        return `<details class="ss-gen-reveal"><summary>${esc(b.summary)}</summary><ul class="ss-frames">${lis(b.items)}</ul></details>`;
      return `<p class="ss-gen-label">${esc(b.summary)}</p><ul class="ss-frames">${lis(b.items)}</ul>`;
    case "slide":
      return `<section class="ss-gen-slide"><h3>${esc(b.title)}</h3>${b.blocks.map((x) => blockHtml(x)).join("")}</section>`;
    default:
      return "";
  }
}

/** The student page: the strategy's own organizer renderer for organizers, the block model for everything else. */
export function studentHtml(res, input, { interactive = false } = {}) {
  if (res.org)
    return organizerHtml(res.org, res.lang, {
      topic: tl("ss.act.r.topic", res.lang, { topic: input.topic }),
      draftNote: res.lang === "es" ? tl("ss.act.r.draft", "es") : "",
    });
  const l = SHEET_LABELS[res.lang] || SHEET_LABELS.en;
  const meta =
    res.type === "slides"
      ? ""
      : `<p class="ss-sheet-meta"><span>${esc(l.name)}: ____________________</span><span>${esc(l.date)}: __________</span></p>`;
  return `<article class="ss-sheet ss-gen-sheet${res.type === "slides" ? " ss-gen-deck" : ""}" lang="${res.lang}"><header class="ss-sheet-head"><h2>${esc(res.title)}</h2>${meta}</header>${res.student.map((b) => blockHtml(b, interactive)).join("\n")}</article>`;
}
/** Teacher notes, always their own section (and their own printed page). */
export const notesHtml = (res) =>
  `<section class="ss-teacher-notes ss-gen-notes"><h2>${esc(t("ss.act.tn.title"))}</h2>${res.teacher.map((b) => blockHtml(b)).join("\n")}</section>`;

/* ---------- plain text ---------- */

const RULE = "________________________________________";
function blockText(b) {
  switch (b.k) {
    case "h":
      return ["", b.text.toUpperCase()];
    case "p":
      return [b.text];
    case "list":
    case "frames":
      return b.items.map((x, i) => (b.ordered ? `${i + 1}. ${x}` : `- ${x}`));
    case "words":
      return [b.items.join(" · ")];
    case "checklist":
      return b.items.map((x) => `[ ] ${x}`);
    case "lines":
      return [...(b.label ? [b.label] : []), ...Array(b.n).fill(RULE)];
    case "box":
      return [`[ ${b.label} ]`, "", ""];
    case "table":
      return [
        b.columns.join(" | "),
        ...Array(b.rows).fill(b.columns.map(() => "____").join(" | ")),
      ];
    case "cards":
      return b.cards.flatMap((c) => ["", `== ${c.title} ==`, ...c.rows.flatMap(blockText)]);
    case "reveal":
      return [b.summary, ...b.items.map((x) => `- ${x}`)];
    case "slide":
      return ["", `--- ${b.title} ---`, ...b.blocks.flatMap(blockText)];
    default:
      return [];
  }
}
export const studentText = (res) =>
  [res.title, "", ...res.student.flatMap(blockText)].join("\n").trim();
export const notesText = (res) =>
  [t("ss.act.tn.title"), "", ...res.teacher.flatMap(blockText)].join("\n").trim();

/* ---------- standalone .html file ---------- */

// Inline CSS lives only inside the downloaded file (the site itself keeps style-src 'self'). The file's own CSP
// forbids scripts and every network request, so the reveal and checklist work with <details> and checkboxes alone.
const FILE_CSS = `body{font:16px/1.5 Arial,Helvetica,sans-serif;color:#24323F;background:#F7F4EC;margin:0;padding:1rem}
main{max-width:48rem;margin:0 auto;background:#fff;padding:1.25rem;border-radius:8px}
h1{font-size:1.6rem;margin:0 0 .5rem;color:#17324D}h2{color:#17324D}h3{margin:1.2rem 0 .4rem}
.ss-frames{list-style:none;padding:0;display:grid;gap:.5rem}.ss-frames li{border:1px dashed #777;border-radius:6px;padding:.5rem .7rem}
.ss-gen-words{list-style:none;padding:0;display:flex;flex-wrap:wrap;gap:.5rem}.ss-gen-words li{border:1.5px solid #17324D;border-radius:999px;padding:.2rem .8rem;font-weight:700}
.ss-check{list-style:none;padding:0}.ss-check li{margin:.4rem 0}.ss-check label{display:flex;gap:.6rem;align-items:center;min-height:44px;cursor:pointer}
.ss-check input{width:1.4rem;height:1.4rem}.ss-check input:checked+span{text-decoration:line-through;color:#4b5a66}
.ss-tick{display:inline-block;width:1em;height:1em;border:1.5px solid #333;margin-inline-end:.5em}
textarea{width:100%;box-sizing:border-box;font:inherit;padding:.5rem;border:1.5px solid #555;border-radius:6px}
.ss-gen-field label{display:block;font-weight:700;margin:.6rem 0 .2rem}
.ss-gen-cards{display:grid;gap:.8rem;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr))}
.ss-gen-card{border:2px solid #1FA6A2;border-radius:8px;padding:.6rem .8rem}.ss-gen-card h4{margin:0 0 .3rem;font-size:1.2rem}
details{border:2px solid #F2C15B;border-radius:8px;padding:.5rem .8rem;margin:.6rem 0}summary{min-height:44px;display:flex;align-items:center;font-weight:700;cursor:pointer}
:focus-visible{outline:3px solid #17324D;outline-offset:2px}
.ss-lines{display:grid;gap:1.6em;padding:.8em 0}.ss-line{display:block;border-bottom:1px solid #555}
.ss-box{border:1.5px solid #333;border-radius:6px;min-height:8rem;padding:.5em}.ss-gen-note{font-size:1.0625rem;color:#4b5a66}
.ss-gen-topic{font-weight:700}.ss-gen-slide{border:2px solid #17324D;border-radius:8px;padding:1rem;margin:1rem 0;aspect-ratio:16/9;overflow:hidden}
table{border-collapse:collapse;width:100%}th,td{border:1px solid #444;padding:.4em;text-align:start}td{height:2.4em}
@media print{body{background:#fff;padding:0}main{padding:0}details{border:0}.ss-gen-slide{break-after:page}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}`;

/** A complete, self-contained HTML document for the student page or the teacher notes. */
export function standaloneHtml(res, input, part) {
  const lang = part === "notes" ? uiLang() : res.lang;
  const body =
    part === "notes" ? notesHtml(res) : studentHtml(res, input, { interactive: res.interactive });
  const title = part === "notes" ? `${res.title} · ${t("ss.act.tn.title")}` : res.title;
  return `<!DOCTYPE html>
<html lang="${esc(lang)}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>${esc(title)}</title>
<style>${FILE_CSS}</style>
</head>
<body>
<main>
${body}
</main>
</body>
</html>
`;
}

/* ---------- inputs for the Word / PowerPoint bundle ---------- */

/** makeDocx({title, sections}): the student page, then the teacher notes starting on a new page. */
export function docxInput(res, input) {
  const l = SHEET_LABELS[res.lang] || SHEET_LABELS.en;
  return {
    title: res.title,
    sections: [
      {
        heading: res.title,
        meta:
          res.type === "slides" ? [] : [`${l.name}: ____________________    ${l.date}: __________`],
        blocks: res.student,
      },
      { heading: t("ss.act.tn.title"), pageBreakBefore: true, blocks: res.teacher },
    ],
  };
}
/** makePptx({title, slides}): the resource's slides; teacher notes ride in the speaker notes. */
export function pptxInput(res) {
  const notes = notesText(res);
  return {
    title: res.title,
    slides: res.slides.map((s, i) => ({ ...s, notes: s.notes || (i === 0 ? notes : "") })),
  };
}

/** A safe file name from the topic and resource title. */
export const fileName = (input, res, ext) =>
  `${
    `${input.topic}-${res.title}`
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase()
      .slice(0, 60) || "resource"
  }.${ext}`;
