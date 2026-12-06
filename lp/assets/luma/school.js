// School communication helper: builds a short, polite message to the school from choices, in English with the
// family's language beside it. It never asks for a child's name, ID, address or anything private (the message
// says "my child" and the family adds a name themselves if they want). Nothing is sent: copy, share or print.
// Machine translation is not interpretation: for meetings and important papers, the helper says to ask for a
// qualified interpreter.
import { pick } from "./contract.js";
import { el, t, put } from "./ui.js";

/** Each template: label, and parts chosen by the family. `{x}` is filled from the chosen option. */
export const TEMPLATES = [
  {
    id: "absent",
    label: { en: "My child will be absent", es: "Mi hijo o hija va a faltar" },
    pick: {
      key: "when",
      label: { en: "When?", es: "¿Cuándo?" },
      opts: [
        { id: "today", en: "today", es: "hoy" },
        { id: "tomorrow", en: "tomorrow", es: "mañana" },
      ],
    },
    pick2: {
      key: "why",
      label: { en: "Reason (optional)", es: "Motivo (opcional)" },
      opts: [
        { id: "", en: "", es: "" },
        { id: "sick", en: " because they are sick", es: " porque está enfermo/a" },
        { id: "appt", en: " because of an appointment", es: " por una cita" },
        { id: "family", en: " because of a family matter", es: " por un asunto familiar" },
      ],
    },
    text: {
      en: "Hello. My child will be absent {when}{why}. Please let me know about any work they should do at home. Thank you.",
      es: "Hola. Mi hijo o hija va a faltar {when}{why}. Por favor, avíseme si hay tareas que debe hacer en casa. Gracias.",
    },
  },
  {
    id: "interpreter",
    label: { en: "Ask for an interpreter", es: "Pedir un intérprete" },
    pick: {
      key: "lang",
      label: { en: "Which language?", es: "¿Qué idioma?" },
      opts: [
        { id: "es", en: "Spanish", es: "español" },
        { id: "ar", en: "Arabic", es: "árabe" },
        { id: "fr", en: "French", es: "francés" },
        { id: "pt", en: "Portuguese", es: "portugués" },
        { id: "ht", en: "Haitian Creole", es: "criollo haitiano" },
        { id: "other", en: "my language", es: "mi idioma" },
      ],
    },
    text: {
      en: "Hello. I would like an interpreter in {lang} for meetings and phone calls, and important papers in {lang} when possible. Thank you.",
      es: "Hola. Me gustaría un intérprete en {lang} para reuniones y llamadas, y documentos importantes en {lang} cuando sea posible. Gracias.",
    },
  },
  {
    id: "meeting",
    label: { en: "Ask for a meeting", es: "Pedir una reunión" },
    pick: {
      key: "about",
      label: { en: "About what?", es: "¿Sobre qué?" },
      opts: [
        { id: "progress", en: "how my child is doing", es: "cómo le va a mi hijo o hija" },
        {
          id: "english",
          en: "my child's English learning",
          es: "el aprendizaje del inglés de mi hijo o hija",
        },
        { id: "help", en: "how I can help at home", es: "cómo puedo ayudar en casa" },
      ],
    },
    text: {
      en: "Hello. I would like to meet with you to talk about {about}. What days and times are good for you? Thank you.",
      es: "Hola. Me gustaría reunirme con usted para hablar de {about}. ¿Qué días y horas le convienen? Gracias.",
    },
  },
  {
    id: "homework",
    label: { en: "A question about homework", es: "Una pregunta sobre la tarea" },
    pick: {
      key: "q",
      label: { en: "What do you need?", es: "¿Qué necesita?" },
      opts: [
        {
          id: "understand",
          en: "We don't understand the homework. Could you explain it in a simple way?",
          es: "No entendemos la tarea. ¿Podría explicarla de forma sencilla?",
        },
        {
          id: "language",
          en: "Is it OK if we talk about the homework in our home language first?",
          es: "¿Está bien si hablamos de la tarea primero en nuestro idioma?",
        },
        {
          id: "time",
          en: "The homework is taking a very long time. How long should it take?",
          es: "La tarea está tomando mucho tiempo. ¿Cuánto tiempo debería tomar?",
        },
      ],
    },
    text: { en: "Hello. {q} Thank you.", es: "Hola. {q} Gracias." },
  },
  {
    id: "reply",
    label: { en: "Answer a letter from school", es: "Responder a una carta de la escuela" },
    pick: {
      key: "ans",
      label: { en: "What do you want to say?", es: "¿Qué quiere decir?" },
      opts: [
        { id: "attend", en: "I will be there.", es: "Voy a estar allí." },
        {
          id: "cannot",
          en: "I cannot come that day. Could we find another time?",
          es: "No puedo ir ese día. ¿Podemos buscar otro momento?",
        },
        {
          id: "sent",
          en: "I signed the form and my child is bringing it back.",
          es: "Firmé el formulario y mi hijo o hija lo va a devolver.",
        },
        {
          id: "pay",
          en: "I will send the money with my child.",
          es: "Voy a mandar el dinero con mi hijo o hija.",
        },
        {
          id: "question",
          en: "I have a question about the letter. Could you call me or explain it?",
          es: "Tengo una pregunta sobre la carta. ¿Me puede llamar o explicarla?",
        },
      ],
    },
    text: {
      en: "Hello. I read the letter from school. {ans} Thank you.",
      es: "Hola. Leí la carta de la escuela. {ans} Gracias.",
    },
  },
];

export function buildMessage(tpl, choice) {
  const fill = (lang) =>
    tpl.text[lang].replace(/\{(\w+)\}/g, (_m, k) => {
      const spec = [tpl.pick, tpl.pick2].find((p) => p?.key === k);
      const opt = spec?.opts.find((o) => o.id === choice[k]) || spec?.opts[0];
      return opt?.[lang] ?? "";
    });
  return { en: fill("en"), es: fill("es") };
}

/** ctx: { lang, mode, stage, say(bi, state), onExit() } */
export function openSchool(ctx, tplId = "", choice = {}) {
  const { lang, mode, stage } = ctx;
  const ll = mode === "english" ? "en" : lang;
  const tpl = TEMPLATES.find((x) => x.id === tplId);
  if (!tpl) {
    ctx.say(
      { en: "What do you want to tell the school?", es: "¿Qué quiere decirle a la escuela?" },
      "asking",
    );
    put(stage, 
      el("h3", { text: ll === "es" ? "Mensaje para la escuela" : "Message to the school" }),
      el(
        "ul.luma-choices",
        { role: "list" },
        ...TEMPLATES.map((x) =>
          el(
            "li",
            {},
            el(
              "button.luma-choice",
              { type: "button", on: { click: () => openSchool(ctx, x.id) } },
              el("strong", { text: pick(x.label, ll) }),
            ),
          ),
        ),
      ),
      el("p.luma-muted", {
        text:
          ll === "es"
            ? "No se envía nada. No escriba nombres ni números de identificación aquí."
            : "Nothing is sent. Don't type names or ID numbers here.",
      }),
      el(
        "div.luma-row",
        {},
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    stage.querySelector("button")?.focus();
    return;
  }
  const picker = (spec) =>
    el(
      "fieldset.luma-fieldset",
      {},
      el("legend", { text: pick(spec.label, ll) }),
      el(
        "div.luma-options",
        {},
        ...spec.opts
          .filter((o) => o.id || spec.key === "why")
          .map((o) =>
            el(
              "button.luma-btn",
              {
                type: "button",
                "aria-pressed": (choice[spec.key] ?? spec.opts[0].id) === o.id ? "true" : "false",
                on: { click: () => openSchool(ctx, tpl.id, { ...choice, [spec.key]: o.id }) },
              },
              o.id
                ? (ll === "es" ? o.es : o.en).trim().replace(/^because (of )?/, "")
                : ll === "es"
                  ? "Sin motivo"
                  : "No reason",
            ),
          ),
      ),
    );
  const msg = buildMessage(tpl, choice);
  const copy = (text) => async (e) => {
    try {
      await navigator.clipboard.writeText(text);
      e.currentTarget.textContent = t("copied", lang);
    } catch {}
  };
  const share = navigator.share
    ? el(
        "button.luma-btn",
        {
          type: "button",
          on: { click: () => navigator.share({ text: `${msg.en}\n\n${msg.es}` }).catch(() => {}) },
        },
        ll === "es" ? "Compartir" : "Share",
      )
    : null;
  put(stage, 
    el("h3", { text: pick(tpl.label, ll) }),
    picker(tpl.pick),
    tpl.pick2 ? picker(tpl.pick2) : null,
    el(
      "div.luma-msg",
      {},
      el("h4", { text: "English" }),
      el("p.luma-msg-text", { lang: "en", text: msg.en }),
      el(
        "button.luma-btn.luma-primary",
        { type: "button", on: { click: copy(msg.en) } },
        `${t("copy", lang)} (English)`,
      ),
    ),
    lang !== "en"
      ? el(
          "div.luma-msg",
          {},
          el("h4", { text: "Español" }),
          el("p.luma-msg-text", { lang: "es", text: msg.es }),
          el(
            "button.luma-btn",
            { type: "button", on: { click: copy(`${msg.en}\n\n${msg.es}`) } },
            ll === "es" ? "Copiar los dos" : "Copy both",
          ),
        )
      : null,
    el("p.luma-muted", {
      text:
        ll === "es"
          ? "Esta es una traducción automática para mensajes cortos. Para reuniones y documentos importantes, pida un intérprete calificado."
          : "This is machine-assisted wording for short messages. For meetings and important papers, ask for a qualified interpreter.",
    }),
    el(
      "div.luma-row",
      {},
      share,
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => openSchool(ctx) } },
        t("back", lang),
      ),
    ),
  );
  ctx.say(
    {
      en: "Here is your message. Copy it and send it the way you usually talk with the school.",
      es: "Aquí está su mensaje. Cópielo y envíelo como siempre se comunica con la escuela.",
    },
    "explaining",
  );
}
