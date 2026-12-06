// Luma Talk Time: conversation cards for dinner, the car or the bus stop. One big question at a time, in English and
// the family's language, with a follow-up question and an English sentence starter. Answers can be in any language:
// talking in the home language builds the same thinking skills. The deck is shuffled on the device; nothing is saved.
// ctx: { lang, mode, stage, say, speakEn, canSpeakEn, onDone(id), onExit }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { el, put, t } from "./ui.js";

export const TALK_THEMES = [
  { id: "day", icon: "sun", name: { en: "Our day", es: "Nuestro día" } },
  { id: "feel", icon: "heart", name: { en: "Feelings", es: "Sentimientos" } },
  { id: "think", icon: "spark", name: { en: "What if?", es: "¿Y si…?" } },
  { id: "family", icon: "chat", name: { en: "Our family", es: "Nuestra familia" } },
];
export const TALK_CARDS = [
  {
    id: "t-day-best",
    theme: "day",
    q: { en: "What was the best part of your day?", es: "¿Cuál fue la mejor parte de tu día?" },
    more: { en: "Why was it the best?", es: "¿Por qué fue la mejor?" },
    start: "The best part was...",
  },
  {
    id: "t-day-learn",
    theme: "day",
    q: { en: "What is one thing you learned today?", es: "¿Qué cosa aprendiste hoy?" },
    more: { en: "Can you teach it to me?", es: "¿Me la puedes enseñar?" },
    start: "Today I learned...",
  },
  {
    id: "t-day-hard",
    theme: "day",
    q: { en: "What was hard today?", es: "¿Qué fue difícil hoy?" },
    more: { en: "What could help next time?", es: "¿Qué podría ayudar la próxima vez?" },
    start: "It was hard when...",
  },
  {
    id: "t-day-laugh",
    theme: "day",
    q: { en: "Did anything make you laugh today?", es: "¿Algo te hizo reír hoy?" },
    more: { en: "Tell me the whole story.", es: "Cuéntame toda la historia." },
    start: "I laughed when...",
  },
  {
    id: "t-day-help",
    theme: "day",
    q: {
      en: "Who did you help today, or who helped you?",
      es: "¿A quién ayudaste hoy, o quién te ayudó?",
    },
    more: { en: "How did that feel?", es: "¿Cómo te sentiste?" },
    start: "I helped...",
  },
  {
    id: "t-day-english",
    theme: "day",
    q: {
      en: "What is a new English word you heard today?",
      es: "¿Qué palabra nueva en inglés escuchaste hoy?",
    },
    more: { en: "How do we say it in our language?", es: "¿Cómo se dice en nuestro idioma?" },
    start: "A new word is...",
  },
  {
    id: "t-feel-proud",
    theme: "feel",
    q: {
      en: "When did you feel proud this week?",
      es: "¿Cuándo te sentiste orgulloso u orgullosa esta semana?",
    },
    more: { en: "What did you do?", es: "¿Qué hiciste?" },
    start: "I felt proud when...",
  },
  {
    id: "t-feel-nervous",
    theme: "feel",
    q: {
      en: "What makes you feel nervous at school?",
      es: "¿Qué te pone nervioso o nerviosa en la escuela?",
    },
    more: {
      en: "What helps you feel calm?",
      es: "¿Qué te ayuda a sentirte tranquilo o tranquila?",
    },
    start: "I feel nervous when...",
  },
  {
    id: "t-feel-friend",
    theme: "feel",
    q: { en: "What makes someone a good friend?", es: "¿Qué hace que alguien sea un buen amigo?" },
    more: { en: "Are you a good friend? How?", es: "¿Eres un buen amigo? ¿Cómo?" },
    start: "A good friend...",
  },
  {
    id: "t-feel-happy",
    theme: "feel",
    q: {
      en: "What is something small that makes you happy?",
      es: "¿Qué cosa pequeña te hace feliz?",
    },
    more: { en: "Can we do it this week?", es: "¿Podemos hacerlo esta semana?" },
    start: "I am happy when...",
  },
  {
    id: "t-feel-brave",
    theme: "feel",
    q: {
      en: "Tell me about a time you were brave.",
      es: "Cuéntame de una vez que fuiste valiente.",
    },
    more: { en: "What did you tell yourself?", es: "¿Qué te dijiste a ti mismo o misma?" },
    start: "I was brave when...",
  },
  {
    id: "t-feel-mistake",
    theme: "feel",
    q: { en: "What is a mistake that helped you learn?", es: "¿Qué error te ayudó a aprender?" },
    more: { en: "What would you do differently?", es: "¿Qué harías diferente?" },
    start: "I made a mistake when...",
  },
  {
    id: "t-think-animal",
    theme: "think",
    q: {
      en: "If you could be any animal for a day, which one?",
      es: "Si pudieras ser cualquier animal por un día, ¿cuál serías?",
    },
    more: { en: "What would you do first?", es: "¿Qué harías primero?" },
    start: "I would be a ... because...",
  },
  {
    id: "t-think-power",
    theme: "think",
    q: {
      en: "If you had one superpower, what would it be?",
      es: "Si tuvieras un superpoder, ¿cuál sería?",
    },
    more: {
      en: "How would you use it to help people?",
      es: "¿Cómo lo usarías para ayudar a la gente?",
    },
    start: "My superpower would be...",
  },
  {
    id: "t-think-teacher",
    theme: "think",
    q: {
      en: "If you were the teacher tomorrow, what would you teach?",
      es: "Si mañana fueras el maestro, ¿qué enseñarías?",
    },
    more: { en: "How would you make it fun?", es: "¿Cómo lo harías divertido?" },
    start: "I would teach...",
  },
  {
    id: "t-think-invent",
    theme: "think",
    q: {
      en: "What would you invent to make life easier?",
      es: "¿Qué inventarías para hacer la vida más fácil?",
    },
    more: { en: "How would it work?", es: "¿Cómo funcionaría?" },
    start: "I would invent...",
  },
  {
    id: "t-think-travel",
    theme: "think",
    q: {
      en: "If you could visit any place in the world, where would you go?",
      es: "Si pudieras visitar cualquier lugar del mundo, ¿adónde irías?",
    },
    more: { en: "What would you see there?", es: "¿Qué verías allí?" },
    start: "I would go to...",
  },
  {
    id: "t-think-rule",
    theme: "think",
    q: {
      en: "If you could make one new rule for our home, what would it be?",
      es: "Si pudieras hacer una regla nueva para nuestra casa, ¿cuál sería?",
    },
    more: { en: "Is it fair for everyone? Why?", es: "¿Es justa para todos? ¿Por qué?" },
    start: "My new rule would be...",
  },
  {
    id: "t-family-story",
    theme: "family",
    q: {
      en: "Ask me about when I was your age.",
      es: "Pregúntame cómo era yo cuando tenía tu edad.",
    },
    more: {
      en: "What is different now? What is the same?",
      es: "¿Qué es diferente ahora? ¿Qué es igual?",
    },
    start: "When you were my age, did you...?",
  },
  {
    id: "t-family-food",
    theme: "family",
    q: { en: "What family food do you love most?", es: "¿Qué comida de la familia te gusta más?" },
    more: { en: "Who taught us to make it?", es: "¿Quién nos enseñó a hacerla?" },
    start: "My favorite food is...",
  },
  {
    id: "t-family-place",
    theme: "family",
    q: {
      en: "Where does our family come from? What do you know about it?",
      es: "¿De dónde viene nuestra familia? ¿Qué sabes de ese lugar?",
    },
    more: { en: "What would you like to know?", es: "¿Qué te gustaría saber?" },
    start: "Our family comes from...",
  },
  {
    id: "t-family-words",
    theme: "family",
    q: {
      en: "What word in our language has no good English translation?",
      es: "¿Qué palabra de nuestro idioma no tiene una buena traducción al inglés?",
    },
    more: {
      en: "How would you explain it to a friend?",
      es: "¿Cómo se la explicarías a un amigo?",
    },
    start: "In our language, ... means...",
  },
  {
    id: "t-family-together",
    theme: "family",
    q: {
      en: "What should our family do together this weekend?",
      es: "¿Qué debería hacer nuestra familia junta este fin de semana?",
    },
    more: { en: "What do we need for it?", es: "¿Qué necesitamos para hacerlo?" },
    start: "This weekend we should...",
  },
  {
    id: "t-family-thanks",
    theme: "family",
    q: {
      en: "Who in our family do you want to thank, and why?",
      es: "¿A quién de nuestra familia quieres darle las gracias, y por qué?",
    },
    more: { en: "How can we tell them?", es: "¿Cómo se lo podemos decir?" },
    start: "I want to thank ... because...",
  },
];

/** A shuffled deck for one theme (or all), using the given random source (testable). */
export function deck(theme = "", rand = Math.random) {
  const cards = TALK_CARDS.filter((c) => !theme || c.theme === theme);
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

const W = {
  title: { en: "Talk Time", es: "Hora de hablar" },
  intro: {
    en: "Questions to talk about at dinner, in the car or on the way to school. Answer in any language: talking in your language builds the same thinking skills.",
    es: "Preguntas para hablar en la cena, en el carro o camino a la escuela. Respondan en cualquier idioma: hablar en su idioma desarrolla las mismas habilidades de pensamiento.",
  },
  all: { en: "All questions", es: "Todas las preguntas" },
  next: { en: "Next question", es: "Siguiente pregunta" },
  more: { en: "Then ask", es: "Luego pregunte" },
  start: { en: "English starter", es: "Para empezar en inglés" },
  count: { en: "Card {i} of {n}", es: "Tarjeta {i} de {n}" },
  listen: { en: "Listen", es: "Escuchar" },
  done: {
    en: "Great talking! You finished the deck.",
    es: "¡Muy bien! Terminaron todas las tarjetas.",
  },
  themes: { en: "Other topics", es: "Otros temas" },
};
const w = (k, l, v = {}) => pick(W[k], l).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openTalk(ctx) {
  const { stage, lang, mode } = ctx;
  const l = mode === "english" ? "en" : lang;
  let cards = [];
  let i = 0;
  let seen = 0;

  function themes() {
    const heading = el("h3", { tabindex: "-1" }, ico("chat"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-muted", { text: w("intro", l) }),
      el(
        "div.luma-cards",
        {},
        [...TALK_THEMES, { id: "", icon: "explore", name: W.all }].map((th) =>
          el(
            "button.luma-card-btn",
            { type: "button", "data-theme": th.id || "all", on: { click: () => begin(th.id) } },
            el("span.luma-card-ico", {}, ico(th.icon)),
            el("span.luma-card-text", {}, el("strong", { text: pick(th.name, l) })),
          ),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    heading.focus();
  }

  function begin(theme) {
    cards = deck(theme);
    i = 0;
    card();
  }

  function card() {
    if (i >= cards.length) {
      ctx.onDone?.("talk-time");
      ctx.avatar?.set?.("celebrating");
      put(stage, el("p.luma-talk-done", { role: "status", text: w("done", l) }));
      setTimeout(() => stage.querySelector(".luma-talk-done") && themes(), 1600);
      return;
    }
    const c = cards[i];
    seen++;
    const listen = (text) =>
      ctx.canSpeakEn
        ? el(
            "button.luma-tool",
            {
              type: "button",
              "aria-label": `${w("listen", l)}: ${text}`,
              on: { click: () => ctx.speakEn(text) },
            },
            ico("listen"),
          )
        : null;
    const q = el("p.luma-talk-q", { tabindex: "-1", lang: "en" }, c.q.en, listen(c.q.en));
    put(
      stage,
      el("p.luma-lib-count", { text: w("count", l, { i: i + 1, n: cards.length }) }),
      el(
        "div.luma-talk-card",
        { "data-card": c.id },
        q,
        l !== "en" ? el("p.luma-talk-home", { lang: l, text: pick(c.q, l) }) : null,
        el(
          "p.luma-talk-more",
          {},
          el("b", { text: `${w("more", l)}: ` }),
          el("span", { lang: "en", text: c.more.en }),
          l !== "en" ? el("span.luma-read-home", { lang: l, text: pick(c.more, l) }) : null,
        ),
        el(
          "p.luma-talk-start",
          {},
          el("b", { text: `${w("start", l)}: ` }),
          el("q", { lang: "en", text: c.start }),
          listen(c.start),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          { type: "button", on: { click: () => (i++, card()) } },
          ico("arrow"),
          w("next", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: themes } }, w("themes", l)),
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    q.focus();
    if (seen === 5) ctx.onDone?.("talk-time");
  }

  themes();
  ctx.say?.(W.intro, "explaining");
  return null;
}
