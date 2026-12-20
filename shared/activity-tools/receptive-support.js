// Optional receptive-language supports. Only authored activity pictures and vocabulary enter this panel.
import { el } from "./dom.js";

export function supportPicture(picture) {
  const src = picture?.src;
  if (typeof src !== "string" || typeof picture.alt !== "string" || !picture.alt.trim())
    return null;
  // Local, authored illustrations only. Reject traversal, external hosts and active URL schemes.
  if (!/^(?:\/access-practice-lab\/)?pictures\/[a-zA-Z0-9_/-]+\.(?:svg|webp|png|jpg)$/.test(src))
    return null;
  return { src: src.startsWith("/") ? src : `/access-practice-lab/${src}`, alt: picture.alt };
}

export function supportPictures({ picture, words, tx }) {
  const image = supportPicture(picture);
  const seen = new Set();
  const cards = words.filter((w) => w.icon && !seen.has(w.term) && seen.add(w.term)).slice(0, 8);
  return el(
    "div",
    { class: "at-support" },
    el(
      "p",
      { class: "at-note" },
      tx(
        "Use the pictures to think about the words. Find your answer in what you hear or read.",
        "Usa las imágenes para pensar en las palabras. Busca tu respuesta en lo que escuchas o lees.",
      ),
    ),
    image
      ? el(
          "figure",
          { class: "at-context-picture" },
          el("img", { src: image.src, alt: image.alt, loading: "lazy", decoding: "async" }),
        )
      : null,
    cards.length
      ? el(
          "ul",
          { class: "at-pics", "aria-label": tx("Picture words", "Palabras con imágenes") },
          cards.map((w) =>
            el(
              "li",
              null,
              el("span", { "aria-hidden": "true" }, w.icon),
              el("b", { lang: "en" }, w.term),
            ),
          ),
        )
      : null,
  );
}

const KINDS = {
  sequence: [
    ["First", "Primero"],
    ["Next", "Después"],
    ["Last", "Al final"],
  ],
  cause: [
    ["Cause: what happened?", "Causa: ¿qué pasó?"],
    ["Effect: what changed?", "Efecto: ¿qué cambió?"],
  ],
  evidence: [
    ["My idea", "Mi idea"],
    ["A detail that supports it", "Un detalle que la apoya"],
  ],
};
const NAMES = {
  sequence: ["Sequence", "Secuencia"],
  cause: ["Cause and effect", "Causa y efecto"],
  evidence: ["Idea and evidence", "Idea y evidencia"],
};

export function createPlan({ value, domain, tx, onChange }) {
  const initial = Object.hasOwn(KINDS, value?.kind) ? value.kind : "sequence";
  let kind = initial;
  const drafts = Object.fromEntries(
    Object.keys(KINDS).map((k) => [
      k,
      Array.from({ length: 3 }, (_, i) =>
        typeof value?.drafts?.[k]?.[i] === "string" ? value.drafts[k][i].slice(0, 1000) : "",
      ),
    ]),
  );
  const fields = el("div", { class: "at-plan-fields" });
  const select = el(
    "select",
    { class: "at-plan-select" },
    Object.entries(NAMES).map(([key, label]) => el("option", { value: key }, tx(...label))),
  );
  select.value = kind;
  const save = () => onChange({ kind, drafts });
  const paint = () => {
    fields.replaceChildren(
      ...KINDS[kind].map((label, index) => {
        const area = el("textarea", {
          rows: "3",
          maxlength: "1000",
          dir: "auto",
          "data-nsr-ignore": true,
        });
        area.value = drafts[kind][index];
        area.addEventListener("input", () => {
          drafts[kind][index] = area.value;
          save();
        });
        return el("label", { class: "at-plan-box" }, el("b", null, tx(...label)), area);
      }),
    );
  };
  select.addEventListener("change", () => {
    kind = select.value;
    paint();
    save();
  });
  paint();
  return el(
    "div",
    { class: "at-support" },
    el(
      "p",
      { class: "at-note" },
      domain === "Listening"
        ? tx(
            "Listen once for the main idea. Replay for details. Use words or short notes in the boxes.",
            "Escucha una vez para captar la idea principal. Vuelve a escuchar para encontrar detalles. Usa palabras o notas cortas en los recuadros.",
          )
        : tx(
            "Read once for the main idea. Reread for details. Use words or short notes in the boxes.",
            "Lee una vez para captar la idea principal. Vuelve a leer para encontrar detalles. Usa palabras o notas cortas en los recuadros.",
          ),
    ),
    el(
      "label",
      { class: "at-plan-box" },
      el("b", null, tx("Choose a plan", "Elige un organizador")),
      select,
    ),
    fields,
    el(
      "p",
      { class: "at-note" },
      tx(
        "These are your practice notes. They are not submitted as your answer.",
        "Estas son tus notas de práctica. No se envían como tu respuesta.",
      ),
    ),
  );
}
