// Teacher Hub: Visual Vocabulary activities WITH their answer keys, as Word, PowerPoint or a print/PDF page, for any
// word set, activity and support level (A Starting, B Growing, C Expanding). This is the only place a Visual Vocabulary
// answer key is built: access-teacher/ is behind the site's auth middleware and no student surface imports key.js.
// The student files (no answers) come from the activity page itself. Mounts its own section after the activity
// downloads (one line in index.html), writes nothing to storage. English, Spanish or bilingual from the lab language
// preference (or ?lang=es|bi): ustedes for adults.
import { langMode, makeI18n } from "/access-practice-lab/src/i18n.js";
import { html, icon, toHtml } from "/access-practice-lab/src/util.js";
import {
  ACTIVITIES,
  VV_LEVELS,
  levelName,
} from "/access-practice-lab/src/visual-vocab/activities.js";
import { SETS } from "/access-practice-lab/src/visual-vocab/words.js";

const PREFS_KEY = "accessPracticeLab:v1:prefs";
const MIME = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};
const state = { set: SETS[0].id, act: ACTIVITIES[0].id, level: "B" };

function modeNow() {
  const q = new URLSearchParams(location.search).get("lang");
  if (["en", "es", "bi"].includes(q)) return q;
  try {
    return langMode(JSON.parse(localStorage.getItem(PREFS_KEY) || "null") || {});
  } catch {
    return "en";
  }
}

const opt = (value, label, selected) =>
  html`<option value="${value}" ${selected ? html`selected` : ""}>${label}</option>`;

function panelHTML(I) {
  return html`<h2 id="vvKeysTitle" tabindex="-1">
      ${icon("download")}
      ${I.T("Visual Vocabulary with answer keys", "Vocabulario visual con clave de respuestas")}
    </h2>
    <p class="fine">
      ${I.T(
        "Choose a word set, an activity and a support level. The answer-key edition is the student page plus the answers on their own page, as a Word file, a PowerPoint file or a print/PDF page. Students download the student page, with no answers, from the activity itself.",
        "Elijan un conjunto de palabras, una actividad y un nivel de apoyo. La edición con clave es la página del estudiante más las respuestas en una página aparte, como archivo de Word, de PowerPoint o página para imprimir o PDF. Los estudiantes descargan la página del estudiante, sin respuestas, desde la propia actividad.",
      )}
    </p>
    <div class="hub-filters row-actions">
      <label class="field"
        ><span>${I.T("Word set", "Conjunto de palabras")}</span>
        <select data-vvk="set">
          ${SETS.map((s) => opt(s.id, I.S(s.en, s.es), s.id === state.set))}
        </select></label
      >
      <label class="field"
        ><span>${I.T("Activity", "Actividad")}</span>
        <select data-vvk="act">
          ${ACTIVITIES.map((a) => opt(a.id, I.S(a.en, a.es), a.id === state.act))}
        </select></label
      >
      <label class="field"
        ><span>${I.T("Support level", "Nivel de apoyo")}</span>
        <select data-vvk="level">
          ${VV_LEVELS.map((l) => opt(l, `${l} · ${I.S(levelName(l)[0], levelName(l)[1])}`, l === state.level))}
        </select></label
      >
    </div>
    <div class="row-actions">
      <button type="button" class="btn btn-primary" data-vvk-go="docx">
        ${icon("download")} ${I.T("Answer key (Word)", "Clave de respuestas (Word)")}
      </button>
      <button type="button" class="btn" data-vvk-go="pptx">
        ${icon("download")} ${I.T("Answer key (PowerPoint)", "Clave de respuestas (PowerPoint)")}
      </button>
      <button type="button" class="btn" data-vvk-go="pdf">
        ${icon("print")}
        ${I.T("Answer key: print or save as PDF", "Clave de respuestas: imprimir o guardar como PDF")}
      </button>
    </div>
    <p class="fine" role="status" data-vvk-status></p>`;
}

function save(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name, hidden: true });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function run(kind, I, win) {
  const [{ answerKeyDocument }, { documentImages }, { loadImages }] = await Promise.all([
    import("/access-practice-lab/src/visual-vocab/key.js"),
    import("/access-practice-lab/src/visual-vocab/doc.js"),
    import("/access-practice-lab/src/visual-vocab/downloads.js"),
  ]);
  const lang = I.bilingual ? "bi" : I.spanish ? "es" : "en";
  const doc = answerKeyDocument(state.set, state.act, state.level, {
    lang,
    url: `${location.origin}/access-practice-lab/wordlab/pictures/${state.set}-${state.act}`,
  });
  if (kind === "pdf") {
    const { openPrintView } = await import("/access-practice-lab/src/download/print.js");
    if (!win) throw new Error("pop-up blocked");
    openPrintView(win, doc, {
      print: I.S("Print or save as PDF", "Imprimir o guardar como PDF"),
      close: I.S("Close", "Cerrar"),
      howTo: I.S(
        "To make a PDF, press Print and choose “Save as PDF”.",
        "Para hacer un PDF, pulsen Imprimir y elijan “Guardar como PDF”.",
      ),
    });
    return I.S(
      "The print view is open in a new tab.",
      "La vista para imprimir está abierta en una pestaña nueva.",
    );
  }
  const images = await loadImages(documentImages(doc), "/access-practice-lab");
  if (kind === "docx") {
    const { toDocx } = await import("/access-practice-lab/src/download/docx.js");
    save(toDocx(doc, { images }), `${doc.slug}.docx`, MIME.docx);
    return I.S("Word file downloaded.", "Archivo de Word descargado.");
  }
  const { toPptx } = await import("/access-practice-lab/src/visual-vocab/pptx.js");
  save(toPptx(doc, { images }), `${doc.slug}.pptx`, MIME.pptx);
  return I.S("PowerPoint file downloaded.", "Archivo de PowerPoint descargado.");
}

export function mountVisualVocabKeys(root = document) {
  let section = root.getElementById("visualVocabKeys");
  if (!section) {
    section = Object.assign(document.createElement("section"), {
      id: "visualVocabKeys",
      className: "th-sec lab-main",
    });
    section.setAttribute("aria-labelledby", "vvKeysTitle");
    const after = root.getElementById("activityDownloads") || root.getElementById("accContent");
    if (after) after.after(section);
    else (root.getElementById("hub") || document.body).before(section);
  }
  const I = makeI18n(modeNow());
  const draw = () => {
    // Whole-section render, like the other hub panels: hub-folds.js rebuilds the fold and keeps it open.
    section.innerHTML = toHtml(panelHTML(I));
  };
  const status = (text) => {
    const el = section.querySelector("[data-vvk-status]");
    if (el) el.textContent = text;
  };
  section.addEventListener("change", (e) => {
    const field = e.target.closest?.("[data-vvk]")?.dataset.vvk;
    if (!field) return;
    state[field] = e.target.value;
    draw();
    section.querySelector(`[data-vvk="${field}"]`)?.focus();
  });
  section.addEventListener("click", async (e) => {
    const go = e.target.closest?.("[data-vvk-go]")?.dataset.vvkGo;
    if (!go) return;
    const win = go === "pdf" ? window.open("", "_blank") : null;
    status(I.S("Preparing the file…", "Preparando el archivo…"));
    try {
      status(await run(go, I, win));
    } catch (err) {
      console.warn("visual vocabulary key", err);
      if (win) win.close();
      status(
        String(err?.message).includes("pop-up")
          ? I.S(
              "Allow pop-ups for this site to open the print view.",
              "Permitan las ventanas emergentes de este sitio para abrir la vista para imprimir.",
            )
          : I.S(
              "The file could not be built. Try again.",
              "No se pudo crear el archivo. Inténtenlo otra vez.",
            ),
      );
    }
  });
  draw();
}
