// Builds lp/assets/downloads/conference-guide-<grade>.{pdf,docx} for the Family–Teacher Conference Kit.
// Called by tools/lp/generate-family-downloads.mjs with an open Playwright browser (also used to rasterize
// the pictures for Word, which cannot draw SVG reliably).
import fs from "node:fs";
import path from "node:path";
import { svg } from "../site/conference-art.mjs";
import { renderConferenceDocx } from "./docx.mjs";
import { ATLAS_DIR, buildConferenceModels, loadConferenceData, picturesFor } from "./model.mjs";
import { renderConferenceHtml } from "./pdf.mjs";

const FOOTER = `<div style="width:100%;font-size:8px;color:#4f5b66;text-align:center;padding-bottom:0.3in;font-family:-apple-system,Helvetica,Arial,sans-serif">thelanguagepage.com · Family–Teacher Conference Kit · Kit para la conferencia · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>`;

const dataUri = (file) => `data:image/svg+xml;base64,${fs.readFileSync(file).toString("base64")}`;

/** PNG bytes of one picture, drawn by the same browser that prints the PDF. */
async function rasterize(page, markup, width, height) {
  await page.setViewportSize({ width, height });
  await page.setContent(
    `<!doctype html><body style="margin:0;background:transparent">${markup}</body>`,
  );
  return page.screenshot({
    type: "png",
    omitBackground: true,
    clip: { x: 0, y: 0, width, height },
  });
}

export async function buildConferenceKits({ browser, outDir }) {
  const models = buildConferenceModels(loadConferenceData());
  const page = await browser.newPage();
  const written = [];
  try {
    for (const m of models) {
      const gradeFile = path.join(ATLAS_DIR, `grade-${m.grade.id}.svg`);
      const html = renderConferenceHtml(m, {
        pic: (name) => svg(name, { size: 96 }),
        gradeArt: dataUri(gradeFile),
      });
      await page.setViewportSize({ width: 816, height: 1056 });
      await page.setContent(html, { waitUntil: "load" });
      await page.pdf({
        path: path.join(outDir, `${m.id}.pdf`),
        format: "Letter",
        printBackground: true,
        preferCSSPageSize: true,
        displayHeaderFooter: true,
        headerTemplate: "<span></span>",
        footerTemplate: FOOTER,
        tagged: true,
      });

      const png = {};
      for (const name of picturesFor(m)) {
        png[name] = await rasterize(page, svg(name, { size: 192 }), 192, 192);
      }
      png.grade = await rasterize(
        page,
        `<img src="${dataUri(gradeFile)}" width="960" height="600" alt="">`,
        960,
        600,
      );
      fs.writeFileSync(path.join(outDir, `${m.id}.docx`), await renderConferenceDocx(m, png));
      written.push(m.id);
    }
  } finally {
    await page.close();
  }
  return written;
}
