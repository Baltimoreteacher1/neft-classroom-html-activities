// Visual Vocabulary downloads in the browser: a PDF (the print view's "Save as PDF"), a Word file and a PowerPoint
// file of any activity at any support level. The controls are tiny markup; the builders (document model, Word writer,
// PowerPoint writer, pictures) load on the first click with a dynamic import, so the page itself stays light.
// Student files never contain answers; the answer-key edition lives only on the gated Teacher Hub (key.js).
import { i18nFor } from "../i18n.js";
import { BASE, html, icon } from "../util.js";
import { ACTIVITIES, VV_LEVELS, levelName } from "./activities.js";

const FORMATS = [
  ["pdf", "PDF", "print"],
  ["docx", "Word", "download"],
  ["pptx", "PowerPoint", "download"],
];
const MIME = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const btn = (I, fmt, label, ico, set, act, level, small = true) => {
  const text = fmt === "pdf" ? I.T("PDF", "PDF") : label;
  return html`<button
    type="button"
    class="btn ${small ? "small" : ""}"
    data-vv-dl="${fmt}"
    data-set="${set}"
    data-act="${act}"
    data-level="${level}"
    aria-label="${I.S(`${text}: ${levelName(level)[0]} version`, `${text}: versión ${levelName(level)[1]}`)}"
  >
    ${icon(ico)} ${text}
  </button>`;
};

/** The three file buttons for one activity at the learner's current level. */
export function downloadPanelHTML(I, set, act, level) {
  const [tierEn, tierEs] = levelName(level);
  return html`<section class="vv-dl" aria-labelledby="vv-dl-h-${act}">
    <h3 id="vv-dl-h-${act}">
      ${icon("download")} ${I.T("Download this activity", "Descarga esta actividad")}
    </h3>
    <p class="fine">
      ${I.T(`Version: ${tierEn}. Choose a file to print, edit or project. The files have no answers.`, `Versión: ${tierEs}. Elige un archivo para imprimir, editar o proyectar. Los archivos no incluyen respuestas.`)}
    </p>
    <div class="row-actions">
      ${FORMATS.map(([fmt, label, ico]) => btn(I, fmt, label, ico, set, act, level, false))}
    </div>
    <p class="fine" role="status" data-vv-status="${set}.${act}.${level}"></p>
  </section>`;
}

/** Every activity x three versions x three formats, folded away on the set page. */
export function downloadMatrixHTML(I, set) {
  return html`<details class="wl-details vv-matrix">
    <summary>
      ${icon("download")}
      ${I.T("Download any activity, in any version", "Descarga cualquier actividad, en cualquier versión")}
    </summary>
    <p class="fine">
      ${I.T("Each activity comes in three versions (Starting, Growing, Expanding) and three file types: PDF, Word and PowerPoint. The files have no answers.", "Cada actividad viene en tres versiones (Comenzando, Creciendo, Ampliando) y en tres tipos de archivo: PDF, Word y PowerPoint. Los archivos no incluyen respuestas.")}
    </p>
    <div
      class="vv-table-wrap"
      tabindex="0"
      role="region"
      aria-label="${I.S("Downloads", "Descargas")}"
    >
      <table class="vv-table">
        <caption class="visually-hidden">
          ${I.T("Downloads by activity and version", "Descargas por actividad y versión")}
        </caption>
        <thead>
          <tr>
            <th scope="col">${I.T("Activity", "Actividad")}</th>
            ${VV_LEVELS.map((l) => html`<th scope="col">${l} · ${I.T(levelName(l)[0], levelName(l)[1])}</th>`)}
          </tr>
        </thead>
        <tbody>
          ${ACTIVITIES.map(
            (a) =>
              html`<tr>
                <th scope="row">${I.T(a.en, a.es)}</th>
                ${VV_LEVELS.map(
                  (l) =>
                    html`<td>
                      <span class="vv-dl-row"
                        >${FORMATS.map(([fmt, label, ico]) => btn(I, fmt, label, ico, set, a.id, l))}</span
                      >
                    </td>`,
                )}
              </tr>`,
          )}
        </tbody>
      </table>
    </div>
    <p class="fine" role="status" data-vv-status="${set}.matrix"></p>
  </details>`;
}

const langOf = (I) => (I.bilingual ? "bi" : I.spanish ? "es" : "en");
const say = (set, act, level, text) => {
  const el =
    document.querySelector(`[data-vv-status="${set}.${act}.${level}"]`) ||
    document.querySelector(`[data-vv-status="${set}.matrix"]`);
  if (el) el.textContent = text;
};

/** Load each picture's PNG once: a Map of path → bytes. A picture that fails to load is left out (the file falls back to its alt text). */
export async function loadImages(paths, base = BASE, fetcher = globalThis.fetch) {
  const out = new Map();
  await Promise.all(
    paths.map(async (p) => {
      try {
        const res = await fetcher(`${base}/${p}`);
        if (res.ok) out.set(p, new Uint8Array(await res.arrayBuffer()));
      } catch {
        /* left out */
      }
    }),
  );
  return out;
}

const printUi = (I) => ({
  print: I.S("Print or save as PDF", "Imprimir o guardar como PDF"),
  close: I.S("Close", "Cerrar"),
  howTo: I.S(
    "To make a PDF, press Print and choose “Save as PDF” as the destination.",
    "Para hacer un PDF, pulsa Imprimir y elige “Guardar como PDF” como destino.",
  ),
});

/** Handle a click on a download control. Returns true when it was one. The print window opens synchronously (popup rules). */
export function onVvDownload(e, ctx) {
  const el = e.target?.closest?.("[data-vv-dl]");
  if (!el) return false;
  const { vvDl: fmt, set, act, level } = el.dataset;
  const I = i18nFor(ctx);
  const win = fmt === "pdf" ? globalThis.window?.open?.("", "_blank") || null : null;
  say(set, act, level, I.S("Preparing your file…", "Preparando tu archivo…"));
  run(fmt, set, act, level, I, win).then(
    (text) => say(set, act, level, text),
    (err) => {
      console.warn("visual vocabulary download", err);
      if (win && !win.closed) win.close();
      say(
        set,
        act,
        level,
        I.S(
          "The file could not be built. Try again.",
          "No se pudo crear el archivo. Inténtalo otra vez.",
        ),
      );
    },
  );
  return true;
}

async function run(fmt, set, act, level, I, win) {
  const [{ studentDocument, documentImages }, { saveFile }] = await Promise.all([
    import("./doc.js"),
    import("../download/run.js"),
  ]);
  const doc = studentDocument(set, act, level, {
    lang: langOf(I),
    url: `${location.origin}${BASE}/wordlab/pictures/${set}-${act}`,
  });
  if (fmt === "pdf") {
    const { openPrintView, printDocumentHTML } = await import("../download/print.js");
    if (win && !win.closed) openPrintView(win, doc, printUi(I));
    else {
      const frame = document.createElement("iframe");
      frame.title = doc.title;
      frame.style.cssText =
        "position:fixed;inset:auto auto 0 0;width:1px;height:1px;border:0;opacity:0";
      frame.srcdoc = printDocumentHTML(doc, { origin: location.origin, ui: printUi(I) });
      frame.addEventListener("load", () => {
        frame.contentWindow.print();
        setTimeout(() => frame.remove(), 60_000);
      });
      document.body.append(frame);
    }
    return I.S(
      "The print view is open. Choose “Save as PDF” to keep a PDF.",
      "La vista para imprimir está abierta. Elige “Guardar como PDF” para guardar un PDF.",
    );
  }
  const images = await loadImages(documentImages(doc));
  if (fmt === "docx") {
    const { toDocx } = await import("../download/docx.js");
    saveFile(toDocx(doc, { images }), `${doc.slug}.docx`, MIME.docx);
    return I.S("Word file downloaded.", "Archivo de Word descargado.");
  }
  const { toPptx } = await import("./pptx.js");
  saveFile(toPptx(doc, { images }), `${doc.slug}.pptx`, MIME.pptx);
  return I.S("PowerPoint file downloaded.", "Archivo de PowerPoint descargado.");
}
