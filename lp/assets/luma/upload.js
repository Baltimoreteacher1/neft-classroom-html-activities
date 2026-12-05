// "Upload a letter": choose a file, drop it on Luma, or paste a photo. The file is read on this device (files.js);
// its words go into the letter box and the file itself is let go. A photo is shown (object URL, revoked when the
// family clears it or leaves) so they can copy its words with the phone's own text-from-photo feature.
import { pick } from "./contract.js";
import { ACCEPT, photoText, readFile } from "./files.js";
import { iconSvg } from "./icons.js";
import { el, put } from "./ui.js";

const W = {
  upload: { en: "Upload a letter", es: "Subir una carta" },
  formats: {
    en: "PDF, Word, text, email or a photo. The file stays on this device.",
    es: "PDF, Word, texto, correo o una foto. El archivo se queda en este aparato.",
  },
  reading: { en: "Reading {name}…", es: "Leyendo {name}…" },
  read: {
    en: "Luma read {name}. Check the words below.",
    es: "Luma leyó {name}. Revise las palabras abajo.",
  },
  photo: { en: "Your photo of the letter", es: "Su foto de la carta" },
  photoRead: {
    en: "Luma read the words in your photo. Check them: photos can be misread.",
    es: "Luma leyó las palabras de su foto. Revíselas: una foto se puede leer mal.",
  },
  photoTip: {
    en: "To get the words from a photo: on an iPhone, open the photo, touch and hold the words, and tap Copy. On Android, use Google Lens, then Copy text. Then paste the words in the box.",
    es: "Para sacar las palabras de una foto: en un iPhone, abra la foto, mantenga el dedo sobre las palabras y toque Copiar. En Android, use Google Lens y luego Copiar texto. Después pegue las palabras en el cuadro.",
  },
  type: {
    en: "Luma cannot read this kind of file. Try a PDF, a Word file (.docx), text, or a photo.",
    es: "Luma no puede leer este tipo de archivo. Pruebe un PDF, un archivo de Word (.docx), texto o una foto.",
  },
  size: {
    en: "This file is too big (over 10 MB).",
    es: "Este archivo es muy grande (más de 10 MB).",
  },
  empty: { en: "This file is empty.", es: "Este archivo está vacío." },
  doc: {
    en: "This is an old Word file (.doc). Open it and save it as .docx or PDF, or copy the words and paste them.",
    es: "Es un archivo de Word antiguo (.doc). Ábralo y guárdelo como .docx o PDF, o copie las palabras y péguelas.",
  },
  unreadable: {
    en: "Luma could not find words in this file. It may be a scan. Take a photo of it instead, or copy the words and paste them.",
    es: "Luma no encontró palabras en este archivo. Puede ser una imagen escaneada. Tómele una foto, o copie las palabras y péguelas.",
  },
  remove: { en: "Remove photo", es: "Quitar foto" },
};
const w = (k, l, name = "") => pick(W[k], l).replace("{name}", name);
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

/** The first file in a drop or paste, if any. */
export const firstFile = (dt) =>
  (dt?.files && dt.files[0]) ||
  [...(dt?.items || [])].find((i) => i.kind === "file")?.getAsFile() ||
  null;

/**
 * l: language; box: the letter textarea; onText(): draw after words arrive.
 * Returns { controls, status, preview, load(file), clear() }.
 */
export function makeUpload({ l, box, onText }) {
  let url = "";
  const status = el("p.luma-upload-status", { role: "status" });
  const preview = el("div.luma-upload-photo", { hidden: true });
  const input = el("input.luma-sr", {
    type: "file",
    accept: ACCEPT,
    tabindex: "-1",
    "aria-hidden": "true",
  });
  const pickBtn = el(
    "button.luma-btn",
    { type: "button", on: { click: () => input.click() } },
    ico("upload"),
    el("span", { text: w("upload", l) }),
  );
  const clear = () => {
    if (url) URL.revokeObjectURL(url);
    url = "";
    preview.hidden = true;
    put(preview);
  };

  async function load(file) {
    if (!file) return;
    clear();
    const name = file.name || w("photo", l);
    status.textContent = w("reading", l, name);
    const r = await readFile(file);
    if (r.error) {
      status.textContent = w(r.error, l);
      return;
    }
    if (r.kind === "image") {
      url = r.url;
      const img = el("img", { src: url, alt: w("photo", l) });
      put(
        preview,
        img,
        el(
          "button.luma-tool",
          {
            type: "button",
            on: { click: () => (clear(), (status.textContent = ""), box.focus()) },
          },
          ico("close"),
          el("span", { text: w("remove", l) }),
        ),
      );
      preview.hidden = false;
      await img.decode().catch(() => {});
      const words = await photoText(img);
      if (words) {
        box.value = words;
        status.textContent = w("photoRead", l);
        onText();
      } else {
        status.textContent = w("photoTip", l);
        box.focus();
      }
      return;
    }
    box.value = r.text.slice(0, Number(box.maxLength) > 0 ? Number(box.maxLength) : r.text.length);
    status.textContent = w("read", l, name);
    onText();
  }

  input.addEventListener("change", () => {
    load(input.files?.[0]);
    input.value = "";
  });
  // Drop a file on the box, or paste a photo into it (pasted words still paste as words).
  box.addEventListener("dragover", (e) => {
    if ([...(e.dataTransfer?.types || [])].includes("Files")) {
      e.preventDefault();
      box.classList.add("is-drop");
    }
  });
  box.addEventListener("dragleave", () => box.classList.remove("is-drop"));
  box.addEventListener("drop", (e) => {
    box.classList.remove("is-drop");
    const f = firstFile(e.dataTransfer);
    if (!f) return;
    e.preventDefault();
    load(f);
  });
  box.addEventListener("paste", (e) => {
    const f = firstFile(e.clipboardData);
    if (!f || e.clipboardData.getData("text")) return;
    e.preventDefault();
    load(f);
  });

  const controls = el(
    "div.luma-upload",
    {},
    pickBtn,
    input,
    el("span.luma-upload-formats", { text: w("formats", l) }),
  );
  return { controls, status, preview, load, clear };
}

/**
 * Dropping a file anywhere on Luma's panel opens the letter helper with it. open(file) is given by the panel.
 */
export function acceptDrops(root, open) {
  root.addEventListener("dragover", (e) => {
    if ([...(e.dataTransfer?.types || [])].includes("Files")) e.preventDefault();
  });
  root.addEventListener("drop", (e) => {
    if (e.defaultPrevented) return;
    const f = firstFile(e.dataTransfer);
    if (!f) return;
    e.preventDefault();
    open(f);
  });
}
