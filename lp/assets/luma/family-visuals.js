import { picSvg } from "./canvas-art.js";
import { biNode, el } from "./ui.js";

const FAMILY_TURNS = [
  {
    image: "parent",
    role: { en: "You ask", es: "Usted pregunta" },
    phrase: {
      en: "What is one reading skill we could practice at home this week?",
      es: "¿Qué destreza de lectura podríamos practicar en casa esta semana?",
    },
  },
  {
    image: "teacher",
    role: { en: "The teacher might say", es: "El maestro podría decir" },
    phrase: {
      en: "After reading together, ask your child to retell what happened first and next.",
      es: "Después de leer juntos, pídale a su hijo o hija que cuente qué pasó primero y qué pasó después.",
    },
  },
  {
    image: "house",
    role: { en: "You ask for an example", es: "Usted pide un ejemplo" },
    phrase: {
      en: "Could you show me what that might sound like?",
      es: "¿Podría darme un ejemplo de cómo sería?",
    },
  },
];

function picture(image) {
  return el("span.luma-family-illustration", { svg: picSvg(image, ""), "aria-hidden": "true" });
}

export function familyStoryboard({ lang, translate, audioButton }) {
  return el("ol.luma-family-storyboard", { role: "list" }, ...FAMILY_TURNS.map((turn) =>
    el("li.luma-family-turn", {}, picture(turn.image),
      el("div", {},
        el("h3", { text: turn.role[lang] }),
        el("p", { lang: "en", text: turn.phrase.en }),
        lang === "es" ? el("p", { lang: "es", text: turn.phrase.es }) : null,
        audioButton?.(translate("Hear this line", "Escuchar esta frase"), turn.phrase.en),
      ),
    ),
  ));
}

const ANSWER_ART = {
  "reading-practice": "book", "five-minutes": "family", "help-child": "parent",
  "home-language": "family", "math-home": "house", conference: "teacher", interpreter: "school",
  school: "school", "school-letter": "book", "school-message": "phone",
};

export function familyAnswerVisual(id, text, lang, mode) {
  const image = ANSWER_ART[id];
  return image
    ? el("div.luma-family-answer", {}, picture(image), biNode(text, lang, mode))
    : biNode(text, lang, mode);
}
