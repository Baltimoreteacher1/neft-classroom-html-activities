// Student documents for the Visual Vocabulary activities, in the lab's neutral document model (src/download/model.js):
// the same blocks the Word writer (download/docx.js), the print/PDF view (download/print.js) and the PowerPoint writer
// (pptx.js) all draw. Two blocks are added for pictures: { t: "gallery", items: [{ src, png, alt, label }] } and the
// `png` / `size` fields on a { t: "picture" } block. `src` is the SVG (print) and `png` the raster (Word, PowerPoint),
// both site-relative paths under pictures/visual-vocab/ that the writer resolves.
//
// NO ANSWERS. The student document is built from what a learner sees before answering: the items, the choices in the
// same shuffled order as online, the word bank and the passage. It never reads item.answer, item.bin, item.explain or
// the passage questions' `why`; the answer-key edition (key.js) is teacher only and is imported only by the gated Teacher
// Hub and by tests.
import { finish, fileSlug } from "../download/model.js";
import { labelsFor } from "../download/labels.js";
import { buildActivity, levelName } from "./activities.js";
import { SET_BY_ID, WORD_BY_ID, picturePath } from "./words.js";

const EN = "en";
const LETTER = (i) => String.fromCharCode(65 + i);
const pic = (id) => ({
  src: picturePath(id, "svg"),
  png: picturePath(id, "png"),
  alt: WORD_BY_ID[id].alt,
});
const labelled = (id, label) => ({ ...pic(id), label });

/** "sunny" or "sunny (soleado)" when Spanish is on. */
export const wordText = (id, withEs) =>
  withEs ? `${WORD_BY_ID[id].en} (${WORD_BY_ID[id].es})` : WORD_BY_ID[id].en;

function matchBlocks(a, ctx) {
  const { t, S, es } = ctx;
  const out = a.level === "C" ? [] : [{ t: "label", text: t("chooseOne") }];
  a.items.forEach((item, i) => {
    if (item.mode === "word") {
      out.push(
        { t: "label", text: `${i + 1}.`, lang: EN },
        { t: "picture", altLabel: t("picture"), size: "s", caption: false, ...pic(item.word) },
        {
          t: "choices",
          lang: EN,
          items: item.options.map((id, k) => ({
            mark: "○",
            letter: LETTER(k),
            text: wordText(id, es),
            visual: "",
          })),
        },
      );
    } else {
      out.push(
        { t: "p", text: `${i + 1}. ${item.stem}`, lang: EN, strong: true },
        { t: "gallery", cols: 4, items: item.options.map((id, k) => labelled(id, `${LETTER(k)}`)) },
        { t: "p", text: `${S("Answer", "Respuesta")}: ______` },
      );
    }
  });
  return out;
}

function sortBlocks(a, ctx) {
  const { t, S, es } = ctx;
  const set = SET_BY_ID[a.set];
  const headers = [S("Card", "Tarjeta"), ...set.cats.map((c) => (es ? `${c.en} / ${c.es}` : c.en))];
  const gallery = a.pictures
    ? [
        {
          t: "gallery",
          cols: 3,
          items: a.items.map((c, i) => labelled(c.word, `${i + 1}. ${wordText(c.word, es)}`)),
        },
      ]
    : [];
  return [
    {
      t: "label",
      text: S(
        "Check the box for the group each card belongs in.",
        "Marca el cuadro del grupo al que pertenece cada tarjeta.",
      ),
    },
    ...gallery,
    {
      t: "table",
      caption: "",
      lang: EN,
      headers,
      rows: a.items.map((c, i) => [
        `${i + 1}. ${wordText(c.word, es)}`,
        ...set.cats.map(() => "☐"),
      ]),
    },
  ];
}

function clozeBlocks(a, ctx) {
  const { t, es } = ctx;
  const bank = a.bank.map((id) => wordText(id, es)).join("  ·  ");
  const out = [
    { t: "label", text: t("wordBank") },
    { t: "p", text: bank, lang: EN, strong: true },
  ];
  if (a.pictures)
    out.push({
      t: "gallery",
      cols: 3,
      items: a.items.map((it, i) => labelled(it.word, `${i + 1}`)),
    });
  out.push({ t: "label", text: t("clozeHow") });
  a.items.forEach((it, i) =>
    out.push({ t: "p", text: `${i + 1}. ${it.before}________${it.after}`, lang: EN }),
  );
  return out;
}

function readBlocks(a, ctx) {
  const { t, S, es } = ctx;
  const out = [];
  if (a.pictures)
    out.push(
      { t: "label", text: S("Words in the passage", "Palabras del texto") },
      { t: "gallery", cols: 3, items: a.words.map((id) => labelled(id, wordText(id, es))) },
    );
  out.push({ t: "passage", title: a.passage.title, paras: a.passage.paras, lang: EN });
  out.push({ t: "h", text: t("question") }, { t: "label", text: t("chooseOne") });
  a.items.forEach((it, i) => {
    out.push(
      { t: "p", text: `${i + 1}. ${it.stem}`, lang: EN, strong: true },
      {
        t: "choices",
        lang: EN,
        items: it.options.map((o, k) => ({ mark: "○", letter: LETTER(k), text: o, visual: "" })),
      },
    );
  });
  return out;
}

function buildBlocksFor(a, ctx) {
  const { t, S, es } = ctx;
  if (a.level === "C") {
    const out = [
      {
        t: "label",
        text: S(
          "Look at each picture. Write your own sentence with the word.",
          "Mira cada imagen. Escribe tu propia oración con la palabra.",
        ),
      },
    ];
    a.items.forEach((it, i) => {
      out.push(
        { t: "label", text: `${i + 1}. ${WORD_BY_ID[it.word].en}`, lang: EN },
        { t: "picture", altLabel: t("picture"), size: "s", caption: false, ...pic(it.word) },
        { t: "lines", n: 2 },
      );
    });
    out.push(
      { t: "h", text: t("checkWork") },
      {
        t: "list",
        box: "☐",
        lang: EN,
        items: [
          `My sentence uses the word.`,
          "It starts with a capital letter.",
          "It ends with a period.",
        ],
      },
    );
    return out;
  }
  const out = [
    {
      t: "label",
      text: S(
        "Put the words in order to make a sentence. Write the sentence on the line.",
        "Pon las palabras en orden para formar una oración. Escribe la oración en la línea.",
      ),
    },
  ];
  a.items.forEach((it, i) => {
    out.push(
      { t: "label", text: `${i + 1}. ${wordText(it.word, es)}`, lang: EN },
      { t: "picture", altLabel: t("picture"), size: "s", caption: false, ...pic(it.word) },
      {
        t: "p",
        text: it.given.length
          ? `${it.given.join(" ")}  |  ${it.tiles.map((x) => x.t).join("  /  ")}`
          : it.tiles.map((x) => x.t).join("  /  "),
        lang: EN,
      },
      { t: "lines", n: 1 },
    );
  });
  return out;
}

/** Printed directions: the same tasks as online, worded for pencil and paper (nothing to tap or drag). */
const PRINT_DIRECTIONS = {
  match: {
    A: ["Look at each picture. Fill in the circle next to the word that goes with it.", "Mira cada imagen. Rellena el círculo junto a la palabra que le corresponde."],
    B: ["Look at each picture. Fill in the circle next to the word that goes with it.", "Mira cada imagen. Rellena el círculo junto a la palabra que le corresponde."],
    C: ["Read each clue. Write the letter of the picture that matches it.", "Lee cada pista. Escribe la letra de la imagen que le corresponde."],
  },
  sort: {
    A: ["Look at each picture card. Check the box for the group it belongs in.", "Mira cada tarjeta con imagen. Marca la casilla del grupo al que pertenece."],
    B: ["Look at each picture card. Check the box for the group it belongs in.", "Mira cada tarjeta con imagen. Marca la casilla del grupo al que pertenece."],
    C: ["Read each word. Check the box for the group it belongs in. Think about its picture.", "Lee cada palabra. Marca la casilla del grupo al que pertenece. Piensa en su imagen."],
  },
  cloze: {
    A: ["Read each sentence. Use the picture and the word bank to write the word that fits the blank.", "Lee cada oración. Usa la imagen y el banco de palabras para escribir la palabra que encaja en el espacio."],
    B: ["Read each sentence. Write the word from the word bank that fits the blank.", "Lee cada oración. Escribe del banco la palabra que encaja en el espacio."],
    C: ["Read each sentence. Write the word that fits. The bank has extra words you do not need.", "Lee cada oración. Escribe la palabra que encaja. El banco tiene palabras de más que no necesitas."],
  },
  read: {
    A: ["Read the passage. The pictures show the new words. Then fill in the circle next to each answer.", "Lee el texto. Las imágenes muestran las palabras nuevas. Luego rellena el círculo junto a cada respuesta."],
    B: ["Read the passage. Then fill in the circle next to each answer.", "Lee el texto. Luego rellena el círculo junto a cada respuesta."],
    C: ["Read the passage. Then fill in the circle next to each answer. Go back to the passage to check.", "Lee el texto. Luego rellena el círculo junto a cada respuesta. Vuelve al texto para comprobar."],
  },
  build: {
    A: ["Look at the picture. Put the mixed-up words in order to make a sentence. The word before the line | is already in place.", "Mira la imagen. Pon en orden las palabras mezcladas para formar una oración. La palabra antes de la línea | ya está en su lugar."],
    B: ["Look at the picture. Put the mixed-up words in order to make a sentence. Write it on the line.", "Mira la imagen. Pon en orden las palabras mezcladas para formar una oración. Escríbela en la línea."],
    C: ["Look at the picture. Write your own sentence with the word. Then check your work.", "Mira la imagen. Escribe tu propia oración con la palabra. Luego revisa tu trabajo."],
  },
};

const BODY = {
  match: matchBlocks,
  sort: sortBlocks,
  cloze: clozeBlocks,
  read: readBlocks,
  build: buildBlocksFor,
};

/** The student document (no answers) for one activity at one support level. `url` is the online page. */
export function studentDocument(setId, act, level, { lang = "en", url = "" } = {}) {
  const a = buildActivity(setId, act, level);
  const { t, S, mode } = labelsFor(lang);
  const es = a.glossEs || mode !== "en";
  const set = SET_BY_ID[setId];
  const tier = levelName(level);
  const blocks = [
    { t: "h", text: t("directions") },
    { t: "p", text: PRINT_DIRECTIONS[act][level][0], lang: EN },
  ];
  if (lang !== "en") blocks.push({ t: "p", text: PRINT_DIRECTIONS[act][level][1], lang: "es", em: true });
  blocks.push(...BODY[act](a, { t, S, es }));
  return finish(
    { t, S },
    {
      title: a.title[0],
      meta: [
        S("Visual Vocabulary", "Vocabulario visual"),
        S(set.en, set.es),
        `${t("support")}: ${S(tier[0], tier[1])}`,
      ].join(" · "),
      url,
      blocks,
      lang,
      slug: fileSlug(`visual vocab ${setId} ${act} ${level}`),
    },
  );
}

/** Every picture path (png) a document needs, so a writer can load them once. */
export function documentImages(doc) {
  const out = new Set();
  const walk = (bs) => {
    for (const b of bs) {
      if (b.png) out.add(b.png);
      for (const it of b.items || []) if (it?.png) out.add(it.png);
      if (b.blocks) walk(b.blocks);
    }
  };
  walk(doc.blocks);
  return [...out];
}
