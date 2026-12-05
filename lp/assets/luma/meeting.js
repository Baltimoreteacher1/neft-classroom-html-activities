// "My meeting card": the family picks the questions they want to ask at a parent-teacher meeting, then shows the
// card on the phone (English large, their language under it), plays each question aloud, or prints it with space to
// write the answers. Questions are authored (phrases.js, "With the teacher"); the family's choice is kept on this
// device as phrase ids only (prefs.meeting), so the card is ready on the day. Nothing is sent.
// ctx: { lang, mode, stage, prefs, save(), say, speakEn, canSpeakEn, onExit }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { PHRASES } from "./phrases.js";
import { el, put, t } from "./ui.js";

export const MEETING_MAX = 8;
export const MEETING_QUESTIONS = PHRASES.filter((p) => p.group === "teacher" && p.en.endsWith("?"));
const BY_ID = new Map(MEETING_QUESTIONS.map((p) => [p.id, p]));

/** The family's card: known question ids only, in the order they were picked, at most MEETING_MAX. */
export const cardOf = (ids = []) =>
  ids
    .filter((id) => BY_ID.has(id))
    .slice(0, MEETING_MAX)
    .map((id) => BY_ID.get(id));
/** Add or remove one question; returns the new id list (unknown ids and a full card change nothing). */
export function toggleQuestion(ids = [], id) {
  const clean = cardOf(ids).map((p) => p.id);
  if (clean.includes(id)) return clean.filter((x) => x !== id);
  return BY_ID.has(id) && clean.length < MEETING_MAX ? [...clean, id] : clean;
}

const W = {
  title: { en: "My meeting card", es: "Mi tarjeta para la reunión" },
  intro: {
    en: "Pick the questions you want to ask the teacher. Luma keeps your card on this device, ready for the meeting.",
    es: "Elija las preguntas que quiere hacerle al maestro. Luma guarda su tarjeta en este aparato, lista para la reunión.",
  },
  count: { en: "{n} of {max} questions on your card", es: "{n} de {max} preguntas en su tarjeta" },
  full: {
    en: "Your card is full. Take one off to add another.",
    es: "Su tarjeta está llena. Quite una para agregar otra.",
  },
  show: { en: "Show my card", es: "Mostrar mi tarjeta" },
  print: { en: "Print my card", es: "Imprimir mi tarjeta" },
  hint: {
    en: "Questions for my child's teacher",
    es: "Preguntas para el maestro de mi hijo o hija",
  },
  tip: {
    en: "Tip: you can ask for an interpreter before the meeting. You can also show this card and point.",
    es: "Consejo: puede pedir un intérprete antes de la reunión. También puede mostrar esta tarjeta y señalar.",
  },
  listen: { en: "Listen", es: "Escuchar" },
  close: { en: "Done", es: "Listo" },
  notes: { en: "Notes", es: "Notas" },
};
const w = (k, l) => pick(W[k], l);
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openMeeting(ctx, st = {}) {
  const { stage, lang, mode, prefs } = ctx;
  const l = mode === "english" ? "en" : lang;
  const status = el("p.luma-lib-count", { role: "status" });
  const list = el("ul.luma-meet-pick", { role: "list" });
  const showBtn = el(
    "button.luma-btn.luma-primary",
    { type: "button" },
    ico("expand"),
    el("span", { text: w("show", l) }),
  );
  const printBtn = el(
    "button.luma-btn",
    { type: "button" },
    ico("print"),
    el("span", { text: w("print", l) }),
  );

  function showCard(opener, thenPrint = false) {
    const card = cardOf(prefs.meeting);
    if (!card.length) return;
    const done = el("button.luma-btn.luma-primary", { type: "button" }, w("close", l));
    const sheet = el(
      "div.luma-showcard.luma-meetcard",
      { role: "dialog", "aria-modal": "false", "aria-label": w("title", l) },
      el("p.luma-showcard-hint", { text: w("hint", l) }),
      el(
        "ol.luma-meet-list",
        {},
        ...card.map((p) =>
          el(
            "li",
            {},
            el("p.luma-meet-en", { lang: "en", text: p.en }),
            l !== "en" ? el("p.luma-meet-home", { lang: l, text: pick(p, l) }) : null,
            el("p.luma-meet-notes", { "aria-hidden": "true", text: `${w("notes", l)}: ` }),
            ctx.canSpeakEn
              ? el(
                  "button.luma-tool",
                  {
                    type: "button",
                    "aria-label": `${w("listen", l)}: ${p.en}`,
                    on: { click: () => ctx.speakEn(p.en) },
                  },
                  ico("listen"),
                  el("span", { text: w("listen", l) }),
                )
              : null,
          ),
        ),
      ),
      el("div.luma-row", {}, done),
    );
    const close = () => {
      sheet.remove();
      opener?.focus();
    };
    done.addEventListener("click", close);
    sheet.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      close();
    });
    stage.append(sheet);
    done.focus();
    if (thenPrint) {
      document.body.classList.add("luma-print");
      addEventListener("afterprint", () => document.body.classList.remove("luma-print"), {
        once: true,
      });
      window.print();
    }
  }

  function draw() {
    const picked = new Set(cardOf(prefs.meeting).map((p) => p.id));
    const n = picked.size;
    status.textContent =
      w("count", l).replace("{n}", n).replace("{max}", MEETING_MAX) +
      (n >= MEETING_MAX ? ` ${w("full", l)}` : "");
    showBtn.disabled = printBtn.disabled = !n;
    put(
      list,
      ...MEETING_QUESTIONS.map((p) => {
        const on = picked.has(p.id);
        return el(
          "li",
          {},
          el(
            "button.luma-meet-q",
            {
              type: "button",
              "data-q": p.id,
              "aria-pressed": String(on),
              disabled: !on && n >= MEETING_MAX ? true : null,
              on: {
                click: () => {
                  prefs.meeting = toggleQuestion(prefs.meeting, p.id);
                  ctx.save();
                  draw();
                  list.querySelector(`[data-q="${p.id}"]`)?.focus();
                },
              },
            },
            el("span.luma-meet-box", {}, ico("check")),
            el(
              "span.luma-meet-text",
              {},
              el("span.luma-meet-en", { lang: "en", text: p.en }),
              l !== "en" ? el("span.luma-meet-home", { lang: l, text: pick(p, l) }) : null,
            ),
          ),
        );
      }),
    );
  }
  showBtn.addEventListener("click", () => showCard(showBtn));
  printBtn.addEventListener("click", () => showCard(printBtn, true));

  const heading = el("h3", { tabindex: "-1" }, ico("clipboard"), w("title", l));
  put(
    stage,
    heading,
    el("p.luma-muted", { text: w("intro", l) }),
    status,
    list,
    el("p.luma-muted", { text: w("tip", l) }),
    el("div.luma-row", {}, showBtn, printBtn),
    el(
      "div.luma-row",
      {},
      el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
    ),
  );
  draw();
  if (!st.shown) {
    st.shown = true;
    ctx.say(W.intro, "explaining");
    heading.focus();
  }
  return null;
}
