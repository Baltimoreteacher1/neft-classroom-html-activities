// The school letter helper on Luma's stage (the reading itself is letter.js). The letter stays in this panel: it is
// not sent, saved, put in the address bar or kept after the family leaves. ctx: { lang, mode, stage, say, speakEn,
// canSpeakEn, onExit }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import {
  LETTER_MAX,
  SAMPLE,
  readLetter,
  resolveDate,
  segments,
  sentencesOf,
  suggestReply,
  toIcs,
} from "./letter.js";
import { TEMPLATES, buildMessage } from "./school.js";
import { el, put, t } from "./ui.js";
import { makeUpload } from "./upload.js";
import { stopSpeaking } from "./voice.js";
import { runQuiz } from "./wordquiz.js";

const W = {
  title: { en: "Read a school letter", es: "Leer una carta de la escuela" },
  intro: {
    en: "Paste, type or upload a note from school. Luma marks what to do, the dates and the school words. The letter stays on this device.",
    es: "Pegue, escriba o suba una nota de la escuela. Luma marca lo que hay que hacer, las fechas y las palabras de la escuela. La carta se queda en este aparato.",
  },
  label: { en: "The letter, in English", es: "La carta, en inglés" },
  ph: { en: "Paste the letter here…", es: "Pegue la carta aquí…" },
  read: { en: "Read it with me", es: "Léala conmigo" },
  sample: { en: "Try an example", es: "Probar un ejemplo" },
  clear: { en: "Clear", es: "Borrar" },
  todo: { en: "What to do", es: "Qué hay que hacer" },
  todoN: { en: "{n} things to do", es: "{n} cosas que hacer" },
  nothing: {
    en: "Luma did not find anything to do. Ask the school if you are not sure.",
    es: "Luma no encontró nada que hacer. Pregunte en la escuela si no está seguro.",
  },
  dates: { en: "Dates, times and money", es: "Fechas, horas y dinero" },
  words: { en: "School words in this letter", es: "Palabras de la escuela en esta carta" },
  deadline: { en: "Deadline", es: "Fecha límite" },
  listen: { en: "Listen", es: "Escuchar" },
  calendar: { en: "Add to calendar", es: "Agregar al calendario" },
  calendarCheck: { en: "Check this date against the letter before saving:", es: "Revise esta fecha en la carta antes de guardarla:" },
  calendarManual: { en: "Check the date in the letter and add it to your calendar yourself.", es: "Revise la fecha en la carta y agréguela a su calendario." },
  done: { en: "Done", es: "Hecho" },
  private: {
    en: "Luma does not send or save this letter. Clear it when you finish.",
    es: "Luma no envía ni guarda esta carta. Bórrela cuando termine.",
  },
  ask: {
    en: "Not sure? Say: “Can you explain this letter, please?”",
    es: "¿Tiene dudas? Diga: “Can you explain this letter, please?” (¿Me puede explicar esta carta, por favor?)",
  },
  readAll: { en: "Read the whole letter to me", es: "Léame toda la carta" },
  stopRead: { en: "Stop reading", es: "Dejar de leer" },
  follow: {
    en: "Follow along: Luma lights up each sentence as it reads.",
    es: "Siga la lectura: Luma ilumina cada oración mientras lee.",
  },
  practice: { en: "Practice these words", es: "Practicar estas palabras" },
  reply: { en: "Write back to the school", es: "Responder a la escuela" },
  replyHint: {
    en: "Pick what you want to say. Luma writes it in English for you to copy.",
    es: "Elija lo que quiere decir. Luma lo escribe en inglés para que lo copie.",
  },
  copyEn: { en: "Copy (English)", es: "Copiar (inglés)" },
  copied: { en: "Copied", es: "Copiado" },
  kind_date: { en: "date", es: "fecha" },
  kind_time: { en: "time", es: "hora" },
  kind_money: { en: "money", es: "dinero" },
};
const w = (k, l) => pick(W[k], l);
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });
const tool = (icon, label, on) =>
  el(
    "button.luma-tool",
    { type: "button", on: { click: on } },
    ico(icon),
    el("span", { text: label }),
  );

/** English text with dates, times and money marked (built as nodes, never as HTML). */
const marked = (text, marks) =>
  el(
    "p.luma-letter-line",
    { lang: "en" },
    ...segments(text, marks).map((s) =>
      s.kind ? el(`mark.luma-hl.is-${s.kind}`, { text: s.text }) : document.createTextNode(s.text),
    ),
  );

function saveIcs(item, date, lang) {
  const title = pick(item.action, lang);
  const url = URL.createObjectURL(new Blob([toIcs(date, title)], { type: "text/calendar" }));
  const a = el("a.luma-sr", {
    href: url,
    download: `school-${pick(item.action, "en").toLowerCase().replace(/\W+/g, "-")}.ics`,
  });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const REPLY = TEMPLATES.find((x) => x.id === "reply");

/** "Write back": the family picks an answer; Luma shows the English note (and their language) to copy or share. */
function replyBlock(l, todo) {
  const host = el("div.luma-reply");
  const draw = (ans) => {
    const msg = buildMessage(REPLY, { ans });
    const copy = el(
      "button.luma-btn.luma-primary",
      {
        type: "button",
        on: {
          click: async (e) => {
            const b = e.currentTarget;
            try {
              await navigator.clipboard.writeText(msg.en);
              b.textContent = w("copied", l);
            } catch {}
          },
        },
      },
      ico("copy"),
      el("span", { text: w("copyEn", l) }),
    );
    put(
      host,
      el("h4", {}, ico("send"), w("reply", l)),
      el("p.luma-muted", { text: w("replyHint", l) }),
      el(
        "div.luma-options",
        {},
        ...REPLY.pick.opts.map((o) =>
          el(
            "button.luma-btn.luma-reply-opt",
            {
              type: "button",
              "data-ans": o.id,
              "aria-pressed": String(o.id === ans),
              on: { click: () => (draw(o.id), host.querySelector(`[data-ans="${o.id}"]`)?.focus()) },
            },
            pick(o, l),
          ),
        ),
      ),
      el("p.luma-msg-text.luma-reply-en", { lang: "en", text: msg.en }),
      l !== "en" ? el("p.luma-msg-text.luma-reply-home", { lang: l, text: pick(msg, l) }) : null,
      el(
        "div.luma-row",
        {},
        copy,
        navigator.share
          ? el(
              "button.luma-btn",
              {
                type: "button",
                on: { click: () => navigator.share({ text: msg.en }).catch(() => {}) },
              },
              l === "es" ? "Compartir" : "Share",
            )
          : null,
      ),
    );
  };
  draw(suggestReply(todo));
  return host;
}

export function openLetter(ctx, st = { text: "" }) {
  const { stage, lang, mode } = ctx;
  const l = mode === "english" ? "en" : lang;
  const out = el("div.luma-letter-out", { "aria-live": "polite" });
  const box = el("textarea.luma-input.luma-letter-box", {
    id: "luma-letter-text",
    rows: "7",
    maxlength: String(LETTER_MAX),
    placeholder: w("ph", l),
    spellcheck: "false",
    autocomplete: "off",
    lang: "en",
  });
  box.value = st.text;
  const up = makeUpload({ l, box, onText: () => draw() });
  let reading = 0; // bumps on every start/stop, so an old reading loop knows to quit

  /** Read the letter aloud one sentence at a time, lighting up the sentence being read. */
  async function readAll(btn, list) {
    const run = ++reading;
    if (btn.getAttribute("aria-pressed") === "true") {
      stopSpeaking();
      return stopRead(btn, list);
    }
    btn.setAttribute("aria-pressed", "true");
    btn.lastChild.textContent = w("stopRead", l);
    for (const li of list.children) {
      if (run !== reading) return;
      li.classList.add("is-reading");
      li.scrollIntoView?.({ block: "nearest" });
      const ok = await ctx.speakEn(li.textContent);
      li.classList.remove("is-reading");
      if (!ok || run !== reading) break;
    }
    if (run === reading) stopRead(btn, list);
  }
  function stopRead(btn, list) {
    reading++;
    btn.setAttribute("aria-pressed", "false");
    btn.lastChild.textContent = w("readAll", l);
    for (const li of list.children) li.classList.remove("is-reading");
  }

  function draw() {
    if (out.querySelector('.luma-readall [aria-pressed="true"]')) (reading++, stopSpeaking());
    st.text = box.value;
    const r = readLetter(box.value);
    if (r.empty) return put(out);
    const formatDate = new Intl.DateTimeFormat(["en-US", "es-US"][Number(l === "es")], { dateStyle: "long" });
    const todo = r.todo.map((item) => {
      const date = item.date && resolveDate(item.date);
      return el(
        "li.luma-todo",
        { "data-action": item.action.id },
        el(
          "button.luma-todo-check",
          {
            type: "button",
            "aria-pressed": "false",
            "aria-label": `${w("done", l)}: ${pick(item.action, l)}`,
            on: {
              click: (e) => {
                const b = e.currentTarget;
                const on = b.getAttribute("aria-pressed") !== "true";
                b.setAttribute("aria-pressed", String(on));
                b.closest(".luma-todo").classList.toggle("is-done", on);
              },
            },
          },
          ico("check"),
        ),
        el(
          "div.luma-todo-body",
          {},
          el(
            "p.luma-todo-act",
            {},
            el("strong", { lang: l, text: pick(item.action, l) }),
            l !== "en"
              ? el("span.luma-todo-en", { lang: "en", text: ` · ${item.action.en}` })
              : null,
            item.deadline ? el("span.luma-pill.is-deadline", { text: w("deadline", l) }) : null,
          ),
          marked(item.sentence, item.marks),
          date
            ? el("p.luma-note", { text: `${w("calendarCheck", l)} ${formatDate.format(date)}` })
            : item.deadline || item.marks.some((m) => m.kind === "date")
              ? el("p.luma-note", { text: w("calendarManual", l) })
              : null,
          el(
            "div.luma-turn-tools",
            {},
            ctx.canSpeakEn
              ? tool("listen", w("listen", l), () => ctx.speakEn(item.sentence))
              : null,
            date ? tool("calendar", w("calendar", l), () => saveIcs(item, date, l)) : null,
          ),
        ),
      );
    });
    const chips = r.marks.map((m) =>
      el(
        "li",
        {},
        el(`mark.luma-hl.is-${m.kind}`, { lang: "en", text: m.text }),
        el("span.luma-sr", { text: ` (${w(`kind_${m.kind}`, l)})` }),
      ),
    );
    const words = r.words.map((p) =>
      el(
        "li.luma-phrase",
        {},
        el("p.luma-phrase-en", { lang: "en", text: p.en }),
        l !== "en" ? el("p.luma-phrase-home", { lang: l, text: pick(p, l) }) : null,
        el("p.luma-phrase-note", { lang: l, text: pick(p.note, l) }),
      ),
    );
    put(
      out,
      el(
        "h4",
        {},
        ico("check"),
        r.todo.length ? w("todoN", l).replace("{n}", r.todo.length) : w("todo", l),
      ),
      r.todo.length
        ? el("ol.luma-todos", {}, ...todo)
        : el("p.luma-muted", { text: w("nothing", l) }),
      chips.length ? el("h4", {}, ico("calendar"), w("dates", l)) : null,
      chips.length ? el("ul.luma-letter-marks", { role: "list" }, ...chips) : null,
      words.length ? el("h4", {}, ico("book"), w("words", l)) : null,
      words.length ? el("ul.luma-phrases", { role: "list" }, ...words) : null,
      el("p.luma-letter-ask", { text: w("ask", l) }),
      readAlong(r),
      r.words.some((p) => p.note) ? practiceBlock(r.words) : null,
      replyBlock(l, r.todo),
    );
  }

  function readAlong(r) {
    if (!ctx.canSpeakEn) return null;
    const list = el(
      "ol.luma-readalong",
      { lang: "en", tabindex: "0", "aria-label": w("readAll", l) },
      ...sentencesOf(box.value).map((s) => el("li", { text: s })),
    );
    const btn = el(
      "button.luma-btn",
      { type: "button", "aria-pressed": "false" },
      ico("listen"),
      el("span", { text: w("readAll", l) }),
    );
    btn.addEventListener("click", () => readAll(btn, list));
    return el(
      "div.luma-readall",
      { "data-todos": String(r.todo.length) },
      btn,
      el("p.luma-muted", { text: w("follow", l) }),
      list,
    );
  }

  function practiceBlock(words) {
    const host = el("div.luma-quiz");
    put(
      host,
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => runQuiz(host, words, l, ctx) } },
        ico("book"),
        el("span", { text: `${w("practice", l)} (${Math.min(words.length, 6)})` }),
      ),
    );
    return host;
  }

  const heading = el("h3", { tabindex: "-1" }, ico("letter"), w("title", l));
  put(
    stage,
    heading,
    el("p.luma-muted", { text: w("intro", l) }),
    el("label.luma-letter-label", { for: "luma-letter-text", text: w("label", l) }),
    box,
    up.controls,
    up.preview,
    up.status,
    el(
      "div.luma-row",
      {},
      el(
        "button.luma-btn.luma-primary",
        {
          type: "button",
          on: {
            click: () => (draw(), out.querySelector("h4")?.scrollIntoView?.({ block: "nearest" })),
          },
        },
        w("read", l),
      ),
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => ((box.value = SAMPLE.en), draw()) } },
        w("sample", l),
      ),
      el(
        "button.luma-btn",
        { type: "button", on: { click: () => ((box.value = ""), up.clear(), (up.status.textContent = ""), draw(), box.focus()) } },
        w("clear", l),
      ),
    ),
    el("p.luma-letter-private", {}, ico("heart"), el("span", { text: w("private", l) })),
    out,
    el(
      "div.luma-row",
      {},
      el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
    ),
  );
  if (st.text) draw();
  if (!st.shown) {
    st.shown = true;
    ctx.say(W.intro, "explaining");
    heading.focus();
  }
  // Leaving Luma clears the letter: nothing of it outlives this view.
  return {
    stop: () => (reading++, stopSpeaking(), (st.text = ""), (box.value = ""), up.clear()),
    load: up.load,
  };
}
