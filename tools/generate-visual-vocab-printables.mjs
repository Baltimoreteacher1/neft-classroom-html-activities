#!/usr/bin/env node
/**
 * Visual Vocabulary printables (no device needed), generated at build time from the one shared content source
 * (access-practice-lab/src/visual-vocab/): 4 word sets x 5 activities x 3 support levels = 60 pages of each kind.
 *   dist/access-practice-lab/printables/visual-vocab-<set>-<activity>-<level>.html   STUDENT pages: no answers
 *   dist/access-practice-lab/printables/visual-vocab.html                            index of the 60 student pages
 *   dist/access-teacher/packets/visual-vocab-<set>-<activity>-<level>-key.html       TEACHER pages: the student page
 *       plus the answer key on its own page
 *   dist/access-teacher/packets/visual-vocab-keys.html                               index of the 60 answer keys
 * The pages are the same print view the browser's "PDF" button opens (download/print.js), so the printed page, the Word
 * file and the PowerPoint file cannot drift from these. Practice materials only: nothing here is a WIDA or ACCESS score.
 * Usage: node tools/generate-visual-vocab-printables.mjs [studentDir] [teacherDir]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { printDocumentHTML } from "../access-practice-lab/src/download/print.js";
import { esc } from "../access-practice-lab/src/util.js";
import {
  ACTIVITIES,
  levelName,
  VV_LEVELS,
} from "../access-practice-lab/src/visual-vocab/activities.js";
import { studentDocument } from "../access-practice-lab/src/visual-vocab/doc.js";
import { answerKeyDocument } from "../access-practice-lab/src/visual-vocab/key.js";
import { SETS } from "../access-practice-lab/src/visual-vocab/words.js";
import { REPO_ROOT } from "./lib/access-lab-content.mjs";

const SITE_ORIGIN = "https://thelanguagepage.com";
const [studentArg, teacherArg] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const studentDir = studentArg || join(REPO_ROOT, "dist", "access-practice-lab", "printables");
const teacherDir = teacherArg || join(REPO_ROOT, "dist", "access-teacher", "packets");
mkdirSync(studentDir, { recursive: true });
mkdirSync(teacherDir, { recursive: true });

const UI = {
  print: "Print or save as PDF",
  close: "Close",
  howTo: "To make a PDF, press Print and choose “Save as PDF” as the destination.",
};
// The print view's buttons are wired by the opener in the browser; a static page wires its own.
const WIRE =
  '<script>document.querySelector("[data-pv-print]")?.addEventListener("click",()=>window.print());document.querySelector("[data-pv-close]")?.addEventListener("click",()=>{window.close();history.length>1&&history.back()});</script>';
const page = (doc) =>
  printDocumentHTML(doc, { origin: "", ui: UI }).replace("</body>", `${WIRE}</body>`);

const name = (s, a, l) => `visual-vocab-${s}-${a}-${l.toLowerCase()}`;
const opts = (s, a) => ({
  lang: "en",
  url: `${SITE_ORIGIN}/access-practice-lab/wordlab/pictures/${s}-${a}`,
});

function indexHTML({ title, lead, href }) {
  const head = VV_LEVELS.map((l) => `<th scope="col">${l} · ${esc(levelName(l)[0])}</th>`).join("");
  const sections = SETS.map(
    (s) =>
      `<section><h2>${esc(s.en)}</h2><table><caption>${esc(s.en)}: ${esc(lead)}</caption><thead><tr><th scope="col">Activity</th>${head}</tr></thead><tbody>${ACTIVITIES.map(
        (a) =>
          `<tr><th scope="row">${esc(a.en)}</th>${VV_LEVELS.map((l) => `<td><a href="${esc(href(s.id, a.id, l))}">${esc(a.en)}, ${esc(levelName(l)[0])}</a></td>`).join("")}</tr>`,
      ).join("")}</tbody></table></section>`,
  ).join("");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)}</title><style>body{font:16px/1.5 system-ui,sans-serif;max-width:60rem;margin:1.5rem auto;padding:0 1rem;color:#1b1f23}table{border-collapse:collapse;width:100%;margin:.5rem 0 1.5rem}th,td{border:1px solid #8a9199;padding:.5rem;text-align:left}a{color:#0b4f8a;display:inline-block;min-height:44px;line-height:44px}</style></head><body><main><h1>${esc(title)}</h1><p>${esc(lead)}</p>${sections}</main></body></html>`;
}

let count = 0;
for (const set of SETS)
  for (const act of ACTIVITIES)
    for (const level of VV_LEVELS) {
      const base = name(set.id, act.id, level);
      writeFileSync(
        join(studentDir, `${base}.html`),
        page(studentDocument(set.id, act.id, level, opts(set.id, act.id))),
      );
      writeFileSync(
        join(teacherDir, `${base}-key.html`),
        page(answerKeyDocument(set.id, act.id, level, opts(set.id, act.id))),
      );
      count += 2;
    }

writeFileSync(
  join(studentDir, "visual-vocab.html"),
  indexHTML({
    title: "Visual Vocabulary printables",
    lead: "Print-ready activity pages with pictures, in three support levels (Starting, Growing, Expanding). No answers on these pages.",
    href: (s, a, l) => `${name(s, a, l)}.html`,
  }),
);
writeFileSync(
  join(teacherDir, "visual-vocab-keys.html"),
  indexHTML({
    title: "Visual Vocabulary answer keys (teacher only)",
    lead: "Each page is the student activity followed by its answer key on a separate page.",
    href: (s, a, l) => `${name(s, a, l)}-key.html`,
  }),
);
console.log(`generate-visual-vocab-printables: ${count + 2} pages written.`);
