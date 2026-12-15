// Student blocks of a pack as static HTML. Nothing here reads `pack.teacher`: a student page is built only from the
// student side of the file, and packs.test.mjs checks the output for any teacher sentence.
import { esc, html, raw } from "../site/util.mjs";
import { diagramBlock } from "./diagrams.mjs";

/** Student text: the English line with the Spanish line under it, each marked with its language. */
export const bi = (o) =>
  html`<span class="pk-en" lang="en">${o.en}</span> <span class="pk-es" lang="es">${o.es}</span>`;

/** Teacher text: one language at a time, following the page's language switch (pack.css). */
export const sw = (o) =>
  html`<span class="pk-l-en" lang="en">${o.en}</span><span class="pk-l-es" lang="es">${o.es}</span>`;

/** Two parallel lists as one list of {en, es} pairs. */
export const pairs = (o) => o.en.map((en, i) => ({ en, es: o.es[i] }));
export const biList = (o, tag = "ul", cls = "") =>
  html`${raw(`<${tag}${cls ? ` class="${cls}"` : ""}>`)}${pairs(o).map((p) => html`<li>${bi(p)}</li>`)}${raw(`</${tag}>`)}`;
export const swList = (o) => html`<ul>${pairs(o).map((p) => html`<li>${sw(p)}</li>`)}</ul>`;

const frameText = (s) =>
  raw(
    esc(s).replace(
      /_{3,}/g,
      '<span class="pk-blank"><span class="visually-hidden">blank</span></span>',
    ),
  );
const scroll = (label, inner) =>
  html`<div class="pk-scroll" role="region" aria-label="${label}" tabindex="0">${inner}</div>`;
const blankLines = (n) =>
  raw(`<div class="pk-lines" aria-hidden="true">${"<span></span>".repeat(n)}</div>`);

const RENDER = {
  passage: (b) =>
    html`<div class="pk-passage" lang="en"><h4>${b.title}</h4>${b.paras.map((p) => html`<p>${p}</p>`)}</div>`,
  table: (b) =>
    html`${scroll(
      b.caption.en,
      html`<table class="pk-table"><caption>${bi(b.caption)}</caption><thead><tr>${b.columns.map((c) => html`<th scope="col" lang="en">${c}</th>`)}</tr></thead><tbody>${b.rows.map(
        (r) =>
          html`<tr>${r.map((c, i) => (i ? html`<td lang="en">${c}</td>` : html`<th scope="row" lang="en">${c}</th>`))}</tr>`,
      )}</tbody></table>`,
    )}${b.note ? html`<p class="pk-note">${bi(b.note)}</p>` : ""}`,
  listen: (b, T) => html`<div class="pk-listen">
<h4>${T("ss.pack.st.listen")} <span lang="en">${b.title}</span></h4>
<p class="pk-note">${T("ss.pack.st.noRecording")}</p>
<p class="btn-row no-print"><button type="button" class="btn small secondary" data-pk-listen hidden>${T("ss.pack.st.playVoice")}</button></p>
<details class="pk-script"><summary>${T("ss.pack.st.script")}</summary><div lang="en">${scriptLines(b)}</div></details>
</div>`,
  questions: (b, T) =>
    html`<h4>${T("ss.pack.st.talkAbout")}</h4><ol class="pk-q">${b.items.map((q) => html`<li>${bi(q)}</li>`)}</ol>`,
  frames: (b, T) =>
    html`<h4>${T("ss.pack.st.frames")}</h4><ul class="pk-frames" lang="en">${b.items.map((f) => html`<li>${frameText(f)}</li>`)}</ul>`,
  organizer: (b) =>
    scroll(
      b.title.en,
      html`<table class="pk-table pk-org"><caption>${bi(b.title)}</caption><thead><tr>${pairs(b.columns).map((c) => html`<th scope="col">${bi(c)}</th>`)}</tr></thead><tbody>${b.labels.map(
        (l) =>
          html`<tr><th scope="row" lang="en">${l}</th>${b.columns.en.slice(1).map(() => raw("<td></td>"))}</tr>`,
      )}</tbody></table>`,
    ),
  checklist: (b, T) =>
    html`<h4>${T("ss.pack.st.checklist")}</h4>${biList(b.items, "ul", "pk-check")}`,
  lines: (b, T) =>
    html`<h4>${bi(b.prompt)}</h4><p class="pk-note no-print">${T("ss.pack.st.onPaper")}</p>${blankLines(b.lines)}`,
  diagram: diagramBlock,
};

/** The lines of a listening script, used on the student page (closed) and on the teacher page. */
export const scriptLines = (b) =>
  b.lines.map((l) => html`<p data-pk-line><strong>${l.speaker}:</strong> ${l.text}</p>`);

/** One block. `uid` must be unique on the page: drawings use it for their arrowheads. */
export const renderBlock = (b, T, uid) =>
  html`<div class="pk-block pk-block-${b.kind}" data-pk-slide>${RENDER[b.kind](b, T, uid)}</div>`;
