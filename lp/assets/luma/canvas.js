// Luma Canvas: plays a validated visual lesson (lessons.js) step by step on the panel's stage.
// Model -> guided attempt -> feedback -> another attempt -> transfer. Every interaction is a real button (keyboard,
// screen reader and touch all work); nothing depends on dragging, colour, sound or animation alone.
import { picSvg } from "./canvas-art.js";
import { pick, validateLesson } from "./contract.js";
import { LESSONS } from "./lessons.js";
import { biNode, el, spoken, t, put } from "./ui.js";

export const LESSON_IDS = new Set(LESSONS.map((l) => l.id));
export const lessonById = (id) => LESSONS.find((l) => l.id === id);

const DOMAINS = [
  {
    pic: "parent",
    k: "listen",
    en: "Listening",
    es: "Escuchar",
    d: { en: "Understand what people say", es: "Entender lo que dicen" },
  },
  {
    pic: "teacher",
    k: "speak",
    en: "Speaking",
    es: "Hablar",
    d: { en: "Share ideas out loud", es: "Compartir ideas en voz alta" },
  },
  {
    pic: "book",
    k: "read",
    en: "Reading",
    es: "Leer",
    d: { en: "Understand what is written", es: "Entender lo escrito" },
  },
  {
    pic: "pencil",
    k: "write",
    en: "Writing",
    es: "Escribir",
    d: { en: "Put ideas on paper", es: "Poner ideas por escrito" },
  },
];

/**
 * ctx: { lang, mode, say(bi, state), stage (element), onDone(id), onExit() }
 * Returns { stop() }.
 */
export function playLesson(id, ctx) {
  const lesson = lessonById(id);
  if (!lesson || validateLesson(lesson).length) return null;
  const { lang, mode, stage } = ctx;
  let i = 0;
  let tries = 0;

  const head = el(
    "div.luma-lesson-head",
    {},
    el("h3", { text: pick(lesson.title, lang === "en" || mode === "english" ? "en" : lang) }),
    el("p.luma-progress", { "aria-live": "polite" }),
  );
  const body = el("div.luma-lesson-body");
  const nav = el("div.luma-lesson-nav");
  put(stage, head, body, nav);

  const button = (label, on, cls = "") =>
    el(`button.luma-btn${cls ? `.${cls}` : ""}`, { type: "button", on: { click: on } }, label);

  function feedback(ok, why) {
    tries += 1;
    const box = el(`div.luma-feedback.${ok ? "is-ok" : "is-try"}`, { role: "status" });
    box.append(
      el("strong", {
        text: ok
          ? lang === "es" && mode !== "english"
            ? "¡Sí! "
            : "Yes! "
          : lang === "es" && mode !== "english"
            ? "Casi. "
            : "Almost. ",
      }),
      biNode(why, lang, mode, "span"),
    );
    ctx.say(why, ok ? "encouraging" : "explaining");
    return box;
  }

  function render() {
    const step = lesson.steps[i];
    tries = 0;
    head.querySelector(".luma-progress").textContent = `${i + 1} / ${lesson.steps.length}`;
    put(body, biNode(step.say, lang, mode, "p"));
    ctx.say(
      step.say,
      step.kind === "scene" || step.kind === "ladder" || step.kind === "domains"
        ? "explaining"
        : "asking",
    );
    if (step.kind === "scene") {
      const grid = el("ul.luma-scene", { role: "list" });
      for (const it of step.items) {
        const n = Math.max(1, Math.min(6, it.count || 1));
        const label = it.label?.en || it.pic;
        const pics = el("div.luma-pics", { "data-count": n });
        for (let k = 0; k < n; k++)
          pics.append(
            el("span.luma-pic-wrap", {
              svg: picSvg(it.pic, label),
              "aria-hidden": k ? "true" : null,
            }),
          );
        grid.append(
          el(
            "li.luma-scene-item",
            {},
            pics,
            biNode(it.label, lang, mode === "home" ? "both" : mode, "span"),
          ),
        );
      }
      body.append(grid);
    }
    if (step.kind === "domains") {
      const grid = el("ul.luma-scene.luma-domains", { role: "list" });
      for (const d of DOMAINS)
        grid.append(
          el(
            "li.luma-scene-item",
            { "data-domain": d.k },
            el("span.luma-pic-wrap", { svg: picSvg(d.pic, d.en) }),
            el("strong", { lang: "en", text: d.en }),
            lang !== "en" ? el("span", { lang, text: d[lang] }) : null,
            biNode(d.d, lang, mode, "span"),
          ),
        );
      body.append(grid);
    }
    if (step.kind === "ladder") {
      const ol = el("ol.luma-ladder");
      step.rungs.forEach((r, k) => {
        const li = el(
          "li.luma-rung",
          { "data-rung": k + 1 },
          biNode(r.label, lang, mode, "strong"),
          el("q", { lang: "en", text: r.example }),
        );
        ol.append(li);
      });
      body.append(ol);
    }
    if (step.kind === "choose") {
      body.append(biNode(step.prompt, lang, mode, "p"));
      const opts = el("div.luma-options", { role: "group", "aria-label": step.prompt?.en || "" });
      const out = el("div.luma-out");
      for (const o of step.options) {
        opts.append(
          button(o.text, (e) => {
            for (const b of opts.querySelectorAll("button")) b.removeAttribute("aria-pressed");
            e.currentTarget.setAttribute("aria-pressed", "true");
            put(out, feedback(Boolean(o.correct), o.why));
            if (o.correct) {
              for (const b of opts.querySelectorAll("button")) b.disabled = true;
              ctx.avatar?.set("celebrating");
            }
          }),
        );
      }
      body.append(opts, out);
    }
    if (step.kind === "build") {
      body.append(biNode(step.prompt, lang, mode, "p"));
      const line = el("p.luma-build-line", {
        "aria-live": "polite",
        "aria-label": lang === "es" ? "Su oración" : "Your sentence",
      });
      const tiles = el("div.luma-tiles", { role: "group" });
      const out = el("div.luma-out");
      const chosen = [];
      const redraw = () => {
        put(line, 
          ...chosen.map((w, k) =>
            button(
              w,
              () => {
                chosen.splice(k, 1);
                redraw();
              },
              "luma-word",
            ),
          ),
        );
        if (!chosen.length) line.append(el("span.luma-muted", { text: "…" }));
        for (const b of tiles.querySelectorAll("button"))
          b.disabled =
            chosen.filter((w) => w === b.dataset.w).length >=
            step.tiles.filter((w) => w === b.dataset.w).length;
      };
      for (const w of step.tiles) {
        const b = button(
          w,
          () => {
            chosen.push(w);
            redraw();
          },
          "luma-tile",
        );
        b.dataset.w = w;
        tiles.append(b);
      }
      const check = button(
        t("check", lang),
        () => {
          const ok = chosen.join(" ") === step.answer.join(" ");
          const why = ok
            ? { en: `"${step.answer.join(" ")}"`, es: `"${step.answer.join(" ")}"` }
            : step.hint;
          put(out, feedback(ok, why));
          if (ok) ctx.avatar?.set("celebrating");
          else if (tries >= 2)
            out.append(el("p.luma-model", { lang: "en", text: step.answer.join(" ") }));
        },
        "luma-primary",
      );
      const reset = button(t("tryAgain", lang), () => {
        chosen.length = 0;
        put(out);
        redraw();
      });
      redraw();
      body.append(line, tiles, el("div.luma-row", {}, check, reset), out);
    }
    put(nav, 
      i > 0
        ? button(t("back", lang), () => {
            i -= 1;
            render();
          })
        : button(t("close", lang).replace("Luma", "").trim() || "×", ctx.onExit),
      i < lesson.steps.length - 1
        ? button(
            t("next", lang),
            () => {
              i += 1;
              render();
            },
            "luma-primary",
          )
        : button(
            t("done", lang),
            () => {
              ctx.onDone(lesson.id); ctx.onExit();
            },
            "luma-primary",
          ),
    );
    body.querySelector("button, p")?.focus?.();
  }
  render();
  return { stop() {}, speakText: () => spoken(lesson.steps[i].say, lang, mode) };
}
