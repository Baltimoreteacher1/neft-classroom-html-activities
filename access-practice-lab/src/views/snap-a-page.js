// Snap-a-Page (teacher): photograph or upload a page, then get editable text, a reading-level check against a TARGET
// the teacher picks, a key-word list and a rule-based simpler version. Everything runs in this browser tab.
// Privacy: the image is read on this device by the vendored OCR (src/snap/snap-core.js). It is never uploaded or stored,
// and neither is the text: state lives in this module's memory and unmount() clears it. No model writes anything and
// nothing is assigned to students; the teacher reads, edits, copies or prints.
import { analyzeText, levelFit, NOTICE, simplify } from "../level/index.js";
import { pageFlag } from "../../../shared/flags/page-flag.js";
import { crumbsHTML } from "../components.js";
import { loadGlossary } from "../content.js";
import { i18nFor } from "../i18n.js";
import { printSheet } from "../print-sheet.js";
import {
  buildGlossaryIndex,
  decodeToCanvas,
  pickVocabulary,
  recognizeCanvas,
  scanFile,
  SnapError,
  TEXT_LIMIT,
} from "../snap/snap-core.js";
import { BASE, ensureStylesheet, esc, html, icon, raw, toHtml } from "../util.js";

export const FLAG = "snap_a_page";
const LEVELS = [1, 2, 3, 4, 5, 6];
const PREVIEW_WIDTH = 320;
/** The two browser-only steps. Tests replace them with stand-ins so the flow runs without a camera or the OCR files. */
export const hooks = { decode: decodeToCanvas, ocr: recognizeCanvas };

// One state object for the whole view, in memory only. unmount() empties it.
const blank = () => ({
  text: "",
  target: 3,
  math: false,
  run: 0,
  controller: null,
  busy: false,
  stage: "",
  pct: 0,
  notes: [],
  confidence: null,
  preview: null,
  glossary: undefined,
  status: "",
  vocabList: [],
  simple: "",
  unlisten: null,
  timer: 0,
});
let state = blank();
let I = null;
let rootEl = null;

const MESSAGES = {
  "not-a-file": [
    "That is not a file this page can read.",
    "Esa no es un archivo que esta página pueda leer.",
  ],
  empty: ["That file is empty.", "Ese archivo está vacío."],
  "too-big": [
    "That file is larger than 25 MB. Crop it, or take the photo again at a lower setting.",
    "Ese archivo pesa más de 25 MB. Recórtelo o tome la foto otra vez con una calidad menor.",
  ],
  "not-image": [
    "That file is not a picture. Choose a photo or scan (JPEG, PNG, WebP, GIF or BMP).",
    "Ese archivo no es una imagen. Elija una foto o un escaneo (JPEG, PNG, WebP, GIF o BMP).",
  ],
  heic: [
    "This phone photo format (HEIC) cannot be opened here. Take a screenshot of the photo, or set the camera to its most compatible format, then try again.",
    "Este formato de foto del teléfono (HEIC) no se puede abrir aquí. Tome una captura de pantalla de la foto, o ponga la cámara en su formato más compatible, y vuelva a intentarlo.",
  ],
  unreadable: [
    "This page could not open that picture. It may be damaged. Try another one.",
    "Esta página no pudo abrir esa imagen. Puede estar dañada. Pruebe con otra.",
  ],
  "too-many-pixels": [
    "That picture is extremely large (over 64 million pixels). Crop it, or take it again at a lower setting.",
    "Esa imagen es enorme (más de 64 millones de píxeles). Recórtela o tómela otra vez con una calidad menor.",
  ],
  "ocr-unavailable": [
    "The text reader could not load on this page. You can still type or paste the text in the box below.",
    "El lector de texto no pudo cargarse en esta página. Todavía puede escribir o pegar el texto en el cuadro de abajo.",
  ],
  "ocr-failed": [
    "The text reader stopped before it finished. Try again, or type or paste the text below.",
    "El lector de texto se detuvo antes de terminar. Inténtelo de nuevo, o escriba o pegue el texto abajo.",
  ],
  cancelled: ["Cancelled. Nothing was kept.", "Cancelado. No se guardó nada."],
  "no-text": [
    "No text was found in that picture. Try again with the page flat, in bright even light, filling the frame. Or type the text below.",
    "No se encontró texto en esa imagen. Inténtelo de nuevo con la página plana, con luz clara y pareja, llenando el cuadro. O escriba el texto abajo.",
  ],
  garbage: [
    "Only a few readable words were found, so nothing was added to the text box. Try again with the page flat, in bright even light. Or type the text below.",
    "Solo se encontraron unas pocas palabras legibles, así que no se agregó nada al cuadro de texto. Inténtelo de nuevo con la página plana y con luz clara. O escriba el texto abajo.",
  ],
};
const say = (code) => {
  const m = MESSAGES[code] || MESSAGES["ocr-failed"];
  return I.S(m[0], m[1]);
};

const STAGES = {
  check: ["Checking the file…", "Revisando el archivo…"],
  decode: ["Opening the picture…", "Abriendo la imagen…"],
  read: ["Reading the text on this device…", "Leyendo el texto en este dispositivo…"],
  load: ["Loading the text reader…", "Cargando el lector de texto…"],
};

// ------------------------------------------------------------------------------------------------ page shell

function shellHTML() {
  const levelOptions = LEVELS.map(
    (n) =>
      html`<option value="${n}" ${n === state.target ? "selected" : ""}>
        ${I.S(
          `Level ${n}${n === 1 ? " (most support)" : n === 6 ? " (least support)" : ""}`,
          `Nivel ${n}${n === 1 ? " (más apoyo)" : n === 6 ? " (menos apoyo)" : ""}`,
        )}
      </option>`,
  );
  return html` <div class="sp">
    <section class="sp-hero">
      <p class="eyebrow">${icon("teacher")} ${I.T("Teacher workspace", "Espacio docente")}</p>
      <h1 tabindex="-1">${I.T("Snap a Page", "Foto de una página")}</h1>
      <p class="lead">
        ${I.T("Photograph or upload a worksheet, a textbook page or a reading. Get the text to edit, a reading-level check, the key words and a simpler version.", "Tome una foto o suba una hoja de trabajo, una página del libro o una lectura. Reciba el texto para editar, una revisión del nivel de lectura, las palabras clave y una versión más sencilla.")}
      </p>
      <p class="sp-privacy" data-sp-privacy>
        ${icon("lock")}
        <span>
          <strong>${I.T("Nothing leaves this device.", "Nada sale de este dispositivo.")}</strong>
          ${I.T("The picture is read here, in this browser tab. It is not uploaded or saved, and the text is cleared when you leave this page.", "La imagen se lee aquí, en esta pestaña del navegador. No se sube ni se guarda, y el texto se borra cuando usted sale de esta página.")}
        </span>
      </p>
      <p class="fine">
        ${I.T("Use blank pages or published text. If a page has a student's name or work on it, cover that part before you take the picture.", "Use páginas en blanco o textos publicados. Si una página tiene el nombre o el trabajo de un estudiante, cubra esa parte antes de tomar la foto.")}
      </p>
    </section>

    <section class="panel sp-panel" aria-labelledby="sp-h-add">
      <h2 id="sp-h-add">${I.T("1. Add a page", "1. Agregue una página")}</h2>
      <div class="sp-actions">
        <label class="btn sp-pick">
          ${icon("reading")}
          <span>${I.T("Take a photo", "Tomar una foto")}</span>
          <input class="sp-file" type="file" accept="image/*" capture="environment" data-sp-file />
        </label>
        <label class="btn ghost sp-pick">
          ${icon("upload")}
          <span>${I.T("Choose an image", "Elegir una imagen")}</span>
          <input class="sp-file" type="file" accept="image/*" data-sp-file />
        </label>
        <button type="button" class="btn ghost" data-sp-cancel hidden>
          ${I.T("Cancel", "Cancelar")}
        </button>
      </div>
      <p class="fine">
        ${I.T("You can also type or paste text in the box below and skip the picture.", "También puede escribir o pegar texto en el cuadro de abajo y omitir la imagen.")}
      </p>
      <div class="sp-progress" data-sp-progress hidden>
        <progress
          max="100"
          value="0"
          aria-label="${I.S("Reading progress", "Progreso de lectura")}"
        ></progress>
      </div>
      <p class="sp-status" role="status" aria-live="polite" data-sp-status></p>
      <div class="sp-preview" data-sp-preview></div>
    </section>

    <section class="panel sp-panel" aria-labelledby="sp-h-text">
      <h2 id="sp-h-text">${I.T("2. The text", "2. El texto")}</h2>
      <p class="fine" data-sp-conf></p>
      <p class="sp-check">
        ${I.T("Check the scan against the page. Scans can swap look-alike letters and numbers (l and 1, O and 0) or skip a line. Fix anything wrong here. The checks below use what is in this box.", "Compare el escaneo con la página. Los escaneos pueden confundir letras y números parecidos (l y 1, O y 0) o saltarse una línea. Corrija aquí lo que esté mal. Las revisiones de abajo usan lo que hay en este cuadro.")}
      </p>
      <label class="field" for="sp-text"
        >${I.T("Text from the page (you can edit it)", "Texto de la página (puede editarlo)")}</label
      >
      <textarea id="sp-text" class="sp-text" lang="en" rows="12" data-sp-text spellcheck="false">
${state.text}</textarea>
      <p class="fine" data-sp-count></p>
      <button type="button" class="btn ghost" data-sp-clear>
        ${I.T("Clear the picture and the text", "Borrar la imagen y el texto")}
      </button>
    </section>

    <section class="panel sp-panel" aria-labelledby="sp-h-level">
      <h2 id="sp-h-level">${I.T("3. Reading-level check", "3. Revisión del nivel de lectura")}</h2>
      <p class="fine">
        ${I.T("Compares the text with the language level you pick. The level is a target for the text, not a score for anyone.", "Compara el texto con el nivel de lenguaje que usted elija. El nivel es una meta para el texto, no una puntuación para nadie.")}
      </p>
      <div class="sp-row">
        <label class="field"
          >${I.T("Target level", "Nivel meta")}
          <select data-sp-target>
            ${levelOptions}
          </select>
        </label>
        <label class="sp-toggle">
          <input type="checkbox" data-sp-math ${state.math ? "checked" : ""} />
          <span
            >${I.T("This is a math page (keep numbers and math words)", "Es una página de matemáticas (conservar números y palabras de matemáticas)")}</span
          >
        </label>
      </div>
      <div data-sp-level aria-live="polite"></div>
    </section>

    <section class="panel sp-panel" aria-labelledby="sp-h-vocab">
      <h2 id="sp-h-vocab">${I.T("4. Key words", "4. Palabras clave")}</h2>
      <div data-sp-vocab></div>
    </section>

    <section class="panel sp-panel" aria-labelledby="sp-h-simple">
      <h2 id="sp-h-simple">${I.T("5. A simpler version", "5. Una versión más sencilla")}</h2>
      <div data-sp-simple></div>
    </section>
    <p class="fine">${I.S(NOTICE.en, NOTICE.es)}</p>
  </div>`;
}

// ------------------------------------------------------------------------------------------------ painting

const $q = (sel) => rootEl?.querySelector(sel);
const put = (sel, markup) => {
  const el = $q(sel);
  if (el) el.innerHTML = toHtml(markup);
};

function setStatus(text) {
  state.status = text;
  const el = $q("[data-sp-status]");
  if (el) el.textContent = text;
}

function paintBusy() {
  const cancel = $q("[data-sp-cancel]");
  if (cancel) cancel.hidden = !state.busy;
  const bar = $q("[data-sp-progress]");
  if (bar) {
    bar.hidden = !state.busy;
    bar.querySelector("progress").value = state.pct;
  }
  for (const input of rootEl?.querySelectorAll("[data-sp-file]") || []) input.disabled = state.busy;
  rootEl?.querySelector(".sp")?.setAttribute("aria-busy", String(state.busy));
}

function paintNotes() {
  const hint = state.confidence;
  const conf = $q("[data-sp-conf]");
  if (conf)
    conf.textContent = hint
      ? I.S(
          `The text reader's own estimate is about ${hint.pct}% (${{ clear: "clear", mixed: "mixed", fuzzy: "fuzzy" }[hint.band]}). It is only a hint, so read the text against the page.`,
          `La estimación del propio lector de texto es de alrededor de ${hint.pct}% (${{ clear: "clara", mixed: "mixta", fuzzy: "borrosa" }[hint.band]}). Es solo una pista, así que compare el texto con la página.`,
        )
      : "";
  const preview = $q("[data-sp-preview]");
  if (preview && state.preview && !preview.contains(state.preview))
    preview.replaceChildren(state.preview);
  const notes = $q("[data-sp-status]");
  if (notes && state.notes.length)
    notes.textContent = [state.status, ...state.notes.map((n) => I.S(n[0], n[1]))]
      .filter(Boolean)
      .join(" ");
}

function paintCount() {
  const el = $q("[data-sp-count]");
  if (!el) return;
  const n = state.text.length;
  el.textContent = !n
    ? ""
    : n > TEXT_LIMIT
      ? I.S(
          `${n.toLocaleString("en-US")} characters. The checks read only the first ${TEXT_LIMIT.toLocaleString("en-US")}.`,
          `${n.toLocaleString("en-US")} caracteres. Las revisiones leen solo los primeros ${TEXT_LIMIT.toLocaleString("en-US")}.`,
        )
      : I.S(`${n.toLocaleString("en-US")} characters.`, `${n.toLocaleString("en-US")} caracteres.`);
}

const emptyHTML = () =>
  html`<p class="fine">
    ${I.T("Add a page or type some text to see this.", "Agregue una página o escriba un texto para ver esto.")}
  </p>`;

async function glossaryIndex() {
  if (state.glossary === undefined) {
    const data = await loadGlossary().catch(() => null);
    state.glossary = data ? buildGlossaryIndex(data.terms) : null;
  }
  return state.glossary;
}

async function chipHTML(level) {
  const ui = await import("../ui/shared/index.js");
  await ui.ensureSharedUi();
  return ui.renderLevelChipHTML({ I, level, kind: "reading" });
}

function levelHTML(chip, fit) {
  const t = state.target;
  const verdict = fit.ok
    ? I.T(`This text fits level ${t}.`, `Este texto es adecuado para el nivel ${t}.`)
    : fit.aboveTop
      ? I.T("This text reads above level 6.", "Este texto se lee por encima del nivel 6.")
      : I.T(
          `This text reads closer to level ${fit.estimatedLevel}.`,
          `Este texto se lee más cercano al nivel ${fit.estimatedLevel}.`,
        );
  const reasons = fit.reasons
    .slice(0, 4)
    .map((r) => `<li>${esc(I.S(r.message, r.messageEs || r.message))}</li>`)
    .join("");
  return html`<p>${raw(chip)}</p>
    <p><strong>${verdict}</strong></p>
    ${raw(reasons ? `<ul class="fine">${reasons}</ul>` : "")}`;
}

function vocabHTML(words, analysis) {
  if (!words.length)
    return html`<p>
      ${I.T("No subject or academic words stood out in this text.", "Ninguna palabra de materia o académica destacó en este texto.")}
    </p>`;
  const rows = words
    .map(
      (w) =>
        `<li><strong lang="en">${esc(w.word)}</strong> <span class="sp-tag">${esc(w.kind === "subject" ? I.S("subject word", "palabra de la materia") : I.S("academic word", "palabra académica"))}</span>${w.def ? ` <span lang="en">${esc(w.def)}</span>` : ""}</li>`,
    )
    .join("");
  const found = analysis.tier3Words.length + analysis.tier2Words.length;
  return html` <p class="fine">
      ${I.T(`Showing ${words.length} of ${found} words that may need teaching. Meanings come from the lab word list where it has one.`, `Se muestran ${words.length} de ${found} palabras que pueden necesitar enseñanza. Los significados vienen de la lista de palabras del laboratorio cuando la tiene.`)}
    </p>
    <ul class="sp-words">
      ${raw(rows)}
    </ul>
    <p class="fine">
      ${I.T("Spanish translations are not shown. The lab's word list has no reviewed Spanish yet, and this page only shows Spanish a person has reviewed.", "No se muestran traducciones al español. La lista de palabras del laboratorio todavía no tiene español revisado, y esta página solo muestra español que una persona ha revisado.")}
    </p>
    <div class="sp-actions">
      <button type="button" class="btn small" data-sp-copy="vocab">
        ${I.T("Copy the list", "Copiar la lista")}
      </button>
      <button type="button" class="btn small ghost" data-sp-print="vocab">
        ${I.T("Print the list", "Imprimir la lista")}
      </button>
    </div>`;
}

function simpleHTML(out, chip) {
  if (out.blocked)
    return html`<p>
      ${I.T("A rewrite was held back because it would have changed a number, unit or math word. Your text is unchanged.", "Se detuvo una reescritura porque habría cambiado un número, una unidad o una palabra de matemáticas. Su texto no cambió.")}
    </p>`;
  if (!out.changes.length)
    return html`<p>
      ${I.T("No safe rewrite was found. The hard words here are subject words, so only you can choose to replace them.", "No se encontró una reescritura segura. Las palabras difíciles aquí son palabras del tema, así que solo usted puede elegir cambiarlas.")}
    </p>`;
  const list = out.changes
    .slice(0, 12)
    .map(
      (c) =>
        `<li lang="en">${esc(c.kind === "split" ? "split a long sentence" : `${c.from} → ${c.to}`)}</li>`,
    )
    .join("");
  const fitLine = out.fit.ok
    ? I.T(
        `The simpler version fits level ${state.target}.`,
        `La versión más sencilla es adecuada para el nivel ${state.target}.`,
      )
    : I.T(
        `The simpler version still reads closer to level ${out.fit.estimatedLevel}.`,
        `La versión más sencilla todavía se lee más cercana al nivel ${out.fit.estimatedLevel}.`,
      );
  return html` <p class="fine">
      ${I.T("A rule-based rewrite, not written by a model. Read it before you use it. You decide what students see; nothing is assigned from here.", "Una reescritura basada en reglas, no escrita por un modelo. Léala antes de usarla. Usted decide lo que ven los estudiantes; desde aquí no se asigna nada.")}
    </p>
    <p>${raw(chip)} <strong>${fitLine}</strong></p>
    <label class="field" for="sp-simple-text"
      >${I.T("Simpler version (read only)", "Versión más sencilla (solo lectura)")}</label
    >
    <textarea id="sp-simple-text" class="sp-text" lang="en" rows="10" readonly data-sp-simple-text>
${out.text}</textarea>
    <details class="sp-changes">
      <summary>
        ${I.T(`What changed (${out.changes.length})`, `Qué cambió (${out.changes.length})`)}
      </summary>
      <ul>
        ${raw(list)}
      </ul>
    </details>
    <div class="sp-actions">
      <button type="button" class="btn small" data-sp-copy="simple">
        ${I.T("Copy this version", "Copiar esta versión")}
      </button>
      <button type="button" class="btn small ghost" data-sp-print="simple">
        ${I.T("Print this version", "Imprimir esta versión")}
      </button>
    </div>`;
}

/** Re-runs the three checks from the box. Pure and fast; the glossary and the chip are the only async parts. */
async function refreshChecks() {
  const run = state.run;
  const text = state.text.trim();
  paintCount();
  if (!text) {
    for (const s of ["[data-sp-level]", "[data-sp-vocab]", "[data-sp-simple]"]) put(s, emptyHTML());
    return;
  }
  const opts = { math: state.math };
  const analysis = analyzeText(text, opts);
  const fit = levelFit(text, state.target, opts);
  const out = simplify(text, state.target, opts);
  const [chip, simpleChip, glossary] = await Promise.all([
    chipHTML(state.target),
    chipHTML(state.target),
    glossaryIndex(),
  ]);
  if (run !== state.run || !rootEl?.isConnected || state.text.trim() !== text) return;
  put("[data-sp-level]", levelHTML(chip, fit));
  put("[data-sp-vocab]", vocabHTML(pickVocabulary(analysis, glossary), analysis));
  put("[data-sp-simple]", simpleHTML(out, simpleChip));
  state.vocabList = pickVocabulary(analysis, glossary);
  state.simple = out.text;
}

// ------------------------------------------------------------------------------------------------ the scan

function paintPreview(canvas) {
  const scale = Math.min(1, PREVIEW_WIDTH / canvas.width);
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.round(canvas.width * scale));
  small.height = Math.max(1, Math.round(canvas.height * scale));
  small.getContext("2d")?.drawImage(canvas, 0, 0, small.width, small.height);
  small.className = "sp-canvas";
  small.setAttribute("role", "img");
  small.setAttribute(
    "aria-label",
    I.S("Small preview of the page you chose", "Vista previa pequeña de la página que eligió"),
  );
  state.preview = small;
  put("[data-sp-preview]", "");
  $q("[data-sp-preview]")?.append(small);
}

function dropPreview() {
  if (state.preview) {
    state.preview.width = 0;
    state.preview.height = 0;
  }
  state.preview = null;
  $q("[data-sp-preview]")?.replaceChildren();
}

function cancelScan() {
  state.run += 1;
  state.controller?.abort();
  state.controller = null;
  state.busy = false;
  state.pct = 0;
}

async function startScan(file) {
  cancelScan();
  dropPreview();
  const run = state.run;
  const controller = new AbortController();
  state.controller = controller;
  state.busy = true;
  state.notes = [];
  state.confidence = null;
  paintBusy();
  setStatus("");
  let lastStage = "";
  const stage = (s) => {
    if (run !== state.run || s === lastStage) return;
    lastStage = s;
    setStatus(I.S(...STAGES[s]));
  };
  try {
    const result = await scanFile(file, {
      signal: controller.signal,
      onStage: stage,
      decode: async (f) => {
        const d = await hooks.decode(f);
        if (run === state.run) paintPreview(d.canvas);
        return d;
      },
      ocr: (canvas, opts) =>
        hooks.ocr(canvas, {
          ...opts,
          onProgress: (m) => {
            if (run !== state.run || !m) return;
            if (m.status === "recognizing text" && typeof m.progress === "number") {
              stage("read");
              state.pct = Math.round(m.progress * 100);
              const bar = $q("[data-sp-progress] progress");
              if (bar) bar.value = state.pct;
            } else if (/loading|initializ/.test(String(m.status))) stage("load");
          },
        }),
    });
    if (run !== state.run) return;
    state.notes = [];
    if (result.size.small)
      state.notes.push([
        "The picture is small, so some words may be misread.",
        "La imagen es pequeña, así que algunas palabras pueden leerse mal.",
      ]);
    if (result.quality.state === "empty") {
      setStatus(say("no-text"));
    } else if (result.quality.state === "garbage") {
      setStatus(say("garbage"));
    } else {
      state.text = result.text;
      state.confidence = result.confidence;
      const box = $q("[data-sp-text]");
      if (box) box.value = state.text;
      setStatus(
        I.S("Done. Check the text against the page.", "Listo. Compare el texto con la página."),
      );
      await refreshChecks();
    }
    paintNotes();
  } catch (error) {
    if (run !== state.run) return;
    setStatus(say(error instanceof SnapError ? error.code : "ocr-failed"));
    if (
      error instanceof SnapError &&
      [
        "not-a-file",
        "empty",
        "too-big",
        "not-image",
        "heic",
        "unreadable",
        "too-many-pixels",
      ].includes(error.code)
    )
      dropPreview();
  } finally {
    if (run === state.run) {
      state.busy = false;
      state.controller = null;
      state.pct = 0;
      paintBusy();
    }
  }
}

// ------------------------------------------------------------------------------------------------ copy and print

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = Object.assign(document.createElement("textarea"), { value: text });
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    return ok;
  }
}

const paragraphs = (text) =>
  String(text)
    .split(/\n{2,}/)
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");

function printMarkup(kind) {
  const draft = esc(
    I.S(
      "Teacher draft. Read it and check it before students see it.",
      "Borrador para el docente. Léalo y revíselo antes de que lo vean los estudiantes.",
    ),
  );
  if (kind === "vocab") {
    const items = (state.vocabList || [])
      .map((w) => `<li><strong>${esc(w.word)}</strong>${w.def ? ` — ${esc(w.def)}` : ""}</li>`)
      .join("");
    return raw(
      `<article class="sp-print" lang="en"><h1>${esc(I.S("Key words", "Palabras clave"))}</h1><ul>${items}</ul><p class="fine">${draft}</p></article>`,
    );
  }
  return raw(
    `<article class="sp-print" lang="en"><h1>${esc(I.S(`Simpler version, level ${state.target}`, `Versión más sencilla, nivel ${state.target}`))}</h1>${paragraphs(state.simple || "")}<p class="fine">${draft}</p></article>`,
  );
}

async function onClick(e) {
  const t = e.target.closest?.("button");
  if (!t || !rootEl?.contains(t)) return;
  if (t.matches("[data-sp-cancel]")) {
    cancelScan();
    paintBusy();
    dropPreview();
    setStatus(say("cancelled"));
  } else if (t.matches("[data-sp-clear]")) {
    cancelScan();
    Object.assign(state, { text: "", notes: [], confidence: null, vocabList: [], simple: "" });
    dropPreview();
    const box = $q("[data-sp-text]");
    if (box) box.value = "";
    paintBusy();
    paintNotes();
    setStatus(
      I.S(
        "Cleared. Nothing is kept on this device.",
        "Borrado. No se guarda nada en este dispositivo.",
      ),
    );
    await refreshChecks();
    box?.focus();
  } else if (t.dataset.spCopy) {
    const text =
      t.dataset.spCopy === "vocab"
        ? (state.vocabList || []).map((w) => (w.def ? `${w.word}: ${w.def}` : w.word)).join("\n")
        : state.simple || "";
    setStatus(
      (await copyText(text))
        ? I.S("Copied.", "Copiado.")
        : I.S(
            "Could not copy. Select the text and copy it yourself.",
            "No se pudo copiar. Seleccione el texto y cópielo usted.",
          ),
    );
  } else if (t.dataset.spPrint) {
    printSheet(printMarkup(t.dataset.spPrint));
  }
}

function onFile(e) {
  const input = e.target.closest?.("[data-sp-file]");
  if (!input) return;
  const file = input.files?.[0];
  input.value = ""; // drop the reference so the same file can be chosen again and nothing keeps the picture alive
  if (file) void startScan(file);
}

function onInput(e) {
  if (!e.target.matches?.("[data-sp-text]")) return;
  state.text = e.target.value;
  paintCount();
  clearTimeout(state.timer);
  state.timer = setTimeout(() => void refreshChecks(), 450);
}

function onChange(e) {
  if (e.target.matches?.("[data-sp-file]")) return onFile(e);
  if (e.target.matches?.("[data-sp-target]")) state.target = Number(e.target.value) || 3;
  else if (e.target.matches?.("[data-sp-math]")) state.math = e.target.checked;
  else return;
  void refreshChecks();
}

// ------------------------------------------------------------------------------------------------ view contract

export async function render(ctx) {
  I = i18nFor(ctx);
  await ensureStylesheet("snap-a-page.css");
  const title = I.S("Snap a Page", "Foto de una página");
  const crumbs = crumbsHTML([
    [I.S("Lab", "Laboratorio"), `${BASE}/`],
    [I.S("Teacher tools", "Herramientas docentes"), `${BASE}/launch-studio`],
    [title, null],
  ]);
  if (!(await pageFlag(FLAG))) {
    return {
      title,
      html: html`${crumbs}
        <section class="panel sp-panel">
          <h1>${title}</h1>
          <p>
            ${I.T("This tool is turned off right now.", "Esta herramienta está desactivada por ahora.")}
          </p>
        </section>`,
    };
  }
  return { title, html: html`${crumbs}${shellHTML()}` };
}

export function mount(root, ctx) {
  I = i18nFor(ctx);
  rootEl = root;
  if (!root.querySelector(".sp")) return;
  state.unlisten?.();
  const handlers = { click: onClick, change: onChange, input: onInput };
  for (const [type, fn] of Object.entries(handlers)) root.addEventListener(type, fn);
  state.unlisten = () => {
    for (const [type, fn] of Object.entries(handlers)) root.removeEventListener(type, fn);
  };
  paintBusy();
  paintNotes();
  setStatus(state.status);
  void refreshChecks();
}

/** Leaving the page: stop any scan, drop the picture and the text. Nothing was ever written anywhere. */
export function unmount() {
  cancelScan();
  state.unlisten?.();
  clearTimeout(state.timer);
  dropPreview();
  state = blank();
  rootEl = null;
}
