// Create · "Use your own file or text": a teacher's Word file, text file or pasted text becomes the starting resource,
// read entirely on this device by the Activity Studio's source workspace (studio/x/ingest*.js: no network, no model,
// nothing logged). Anything ambiguous (an unmarked answer, a broken choice list) is listed for the teacher, never guessed.

import { h } from "../studio/editor/ui.js";

export const UPLOAD_TYPES = ".docx,.txt,.md,.csv,.pdf";
const MAX_BYTES = 5 * 1024 * 1024;
const PDFJS_URL = "/assets/vendor/pdfjs-3.11.174.min.js";
const PDFJS_WORKER_URL = "/assets/vendor/pdfjs-3.11.174.worker.min.js";
const MAX_PDF_PAGES = 10;
const MAX_PDF_CHARS = 160_000;

let pdfjsPromise;

function loadPdfJs() {
  if (globalThis.pdfjsLib) return Promise.resolve(globalThis.pdfjsLib);
  pdfjsPromise ||= new Promise((resolve, reject) => {
    if (typeof document === "undefined") return reject(new Error("PDF reading needs a browser."));
    const script = document.createElement("script");
    script.src = PDFJS_URL;
    script.async = true;
    script.onload = () => {
      const lib = globalThis.pdfjsLib;
      if (!lib?.getDocument) return reject(new Error("The PDF reader did not start."));
      lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      resolve(lib);
    };
    script.onerror = () => reject(new Error("The PDF reader could not load."));
    document.head.append(script);
  }).catch((error) => {
    pdfjsPromise = null;
    throw error;
  });
  return pdfjsPromise;
}

/** Extract readable text from a digital PDF. Scanned pages need OCR and are intentionally unsupported. */
export async function extractPdfText(bytes, { pdfjs } = {}) {
  const lib = pdfjs || (await loadPdfJs());
  const task = lib.getDocument({
    data: bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes),
    isEvalSupported: false,
    disableAutoFetch: true,
    disableStream: true,
  });
  const doc = await task.promise;
  const lines = [];
  let charCount = 0;
  let truncated = doc.numPages > MAX_PDF_PAGES;
  try {
    for (let pageNumber = 1; pageNumber <= Math.min(doc.numPages, MAX_PDF_PAGES); pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      const rows = new Map();
      for (const item of content.items || []) {
        const value = String(item.str || "").trim();
        if (!value) continue;
        const y = Math.round(Number(item.transform?.[5] || 0) / 3);
        const row = rows.get(y) || [];
        row.push([Number(item.transform?.[4] || 0), value]);
        rows.set(y, row);
      }
      for (const y of [...rows.keys()].sort((a, b) => b - a)) {
        const line = rows.get(y).sort((a, b) => a[0] - b[0]).map((entry) => entry[1]).join(" ");
        lines.push(line);
        charCount += line.length + 1;
        if (charCount >= MAX_PDF_CHARS) {
          truncated = true;
          break;
        }
      }
      if (truncated && charCount >= MAX_PDF_CHARS) break;
    }
    return { text: lines.join("\n").slice(0, MAX_PDF_CHARS).trim(), truncated };
  } finally {
    await doc.destroy?.();
  }
}

/**
 * Read one source into an activity. Pure apart from the lazy imports.
 * @param {{name?: string, bytes?: Uint8Array, text?: string}} input
 * @returns {Promise<{ok: true, activity, review: {en,es}[], title} | {ok: false, error: {en, es}}>}
 */
export async function readUpload({ name = "", bytes, text }) {
  const lower = name.toLowerCase();
  const ingest = await import("../studio/x/ingest.js");
  let result;
  let pdfNotice = null;
  if (bytes && bytes.length > MAX_BYTES)
    return {
      ok: false,
      error: { en: "That file is larger than 5 MB.", es: "Ese archivo pesa más de 5 MB." },
    };
  if (lower.endsWith(".pdf")) {
    try {
      const extracted = await extractPdfText(bytes || new Uint8Array());
      if (!extracted.text)
        return {
          ok: false,
          error: {
            en: "No selectable text was found. Scanned PDFs are not supported yet; use a text-based PDF or paste its text.",
            es: "No se encontró texto seleccionable. Aún no se admiten PDF escaneados; use un PDF con texto o pegue el texto.",
          },
        };
      if (extracted.truncated)
        pdfNotice = {
          en: "Only the first 10 pages or 160,000 characters were read. Check the original PDF before using this draft.",
          es: "Solo se leyeron las primeras 10 páginas o 160,000 caracteres. Revise el PDF original antes de usar este borrador.",
        };
      result = ingest.ingestText(extracted.text, {
        filename: name || "uploaded.pdf",
        type: "pdf",
        bytes: bytes?.length,
      });
    } catch {
      return {
        ok: false,
        error: {
          en: "That PDF could not be read. Try a text-based PDF or paste its text.",
          es: "No se pudo leer ese PDF. Pruebe un PDF con texto o pegue el texto.",
        },
      };
    }
  } else if (lower.endsWith(".docx")) {
    const { ingestDocx } = await import("../studio/x/ingest-docx.js");
    result = await ingestDocx(bytes, { filename: name });
  } else {
    const src =
      typeof text === "string" ? text : new TextDecoder().decode(bytes || new Uint8Array());
    result = ingest.ingestText(src, { filename: name || "pasted.txt" });
  }
  if (!result?.ok)
    return {
      ok: false,
      error: result?.error?.en
        ? result.error
        : { en: "Nothing could be read from that.", es: "No se pudo leer nada de eso." },
    };
  const { buildActivityFromIngest } = await import("../studio/x/ingest-build.js");
  const title =
    name
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[-_]+/g, " ")
      .trim()
      .slice(0, 100) || "My resource";
  const built = buildActivityFromIngest(result, {}, { title });
  if (!built.ok || !built.activity)
    return {
      ok: false,
      error: {
        en: "No questions, words or passage could be found in that. Check the format and try again.",
        es: "No se encontraron preguntas, palabras ni lecturas. Revise el formato e intente de nuevo.",
      },
    };
  const review = [...(result.review || []), ...(built.review || []), ...(pdfNotice ? [pdfNotice] : [])]
    .map((r) => r.reason || r)
    .filter((r) => r && typeof r.en === "string");
  return { ok: true, activity: built.activity, review, title: built.activity.title || title };
}

/**
 * The upload view inside the Create dialog.
 * @param {{S: Function, lang: string, body: HTMLElement, onActivity: (activity, source, review) => void, back: () => void}} env
 */
export function showUpload(env) {
  const { S, body } = env;
  const msg = h("p.cr-status", { role: "status", "aria-live": "polite" });
  const say = (m) => {
    msg.textContent = m;
  };
  const tr = (p) => (env.lang === "es" ? p.es : p.en);
  const use = async (input) => {
    say(S("Reading…", "Leyendo…"));
    const r = await readUpload(input).catch(() => ({
      ok: false,
      error: { en: "That could not be read.", es: "No se pudo leer." },
    }));
    if (!r.ok) return say(tr(r.error));
    say("");
    env.onActivity(
      r.activity,
      {
        family: "upload",
        ref: (input.name || "pasted").replace(/[^A-Za-z0-9_-]+/g, "-").slice(0, 120) || "pasted",
        title: r.title,
      },
      r.review.map(tr),
    );
  };
  const file = h("input.cr-input", {
    type: "file",
    accept: UPLOAD_TYPES,
    "aria-describedby": "cr-up-hint",
  });
  file.addEventListener("change", async () => {
    const f = file.files?.[0];
    if (f) use({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) });
  });
  const area = h("textarea.cr-input.cr-paste", {
    rows: 8,
    "aria-label": S("Paste text", "Pegar texto"),
    placeholder: S(
      "Paste questions, a word list or a passage. Example:\n1. What do seeds need?\nA. Water and sun *\nB. Snow",
      "Pegue preguntas, una lista de palabras o una lectura. Ejemplo:\n1. ¿Qué necesitan las semillas?\nA. Agua y sol *\nB. Nieve",
    ),
  });
  body.replaceChildren(
    h(
      "p.cr-lede",
      S(
        "Start from your own material. It is read on this device only; nothing is uploaded.",
        "Empiece con su propio material. Se lee solo en este dispositivo; no se sube nada.",
      ),
    ),
    h("label.cr-label", S("Word, PDF or text file", "Archivo de Word, PDF o texto"), file),
    h(
      "p.cr-fine",
      { id: "cr-up-hint" },
      S(
        "Word (.docx), text (.txt, .md, .csv), or a digital PDF with selectable text. Scanned PDFs are not supported.",
        "Word (.docx), texto (.txt, .md, .csv) o un PDF digital con texto seleccionable. No se admiten PDF escaneados.",
      ),
    ),
    h("label.cr-label", S("Or paste text", "O pegue texto"), area),
    h(
      "div.cr-actions",
      h(
        "button.cr-btn.cr-primary",
        {
          type: "button",
          onclick: () =>
            area.value.trim()
              ? use({ name: "", text: area.value })
              : say(S("Paste some text first.", "Primero pegue texto.")),
        },
        S("Use this text", "Usar este texto"),
      ),
      h("button.cr-btn", { type: "button", onclick: () => env.back() }, S("Back", "Volver")),
    ),
    msg,
  );
}
