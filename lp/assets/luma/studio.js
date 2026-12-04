// Luma English + Conversation Studio: one role-play runner over scenarios.js, following the adult cycle
// goal -> words -> model conversation -> guided turns (frames, help on request) -> feedback -> revision ->
// independent turn (frames hidden) -> transfer to a new place -> take-home phrase card.
// Feedback is about getting the message across (checkReply), never accent or native-like pronunciation.
import { picSvg } from "./canvas-art.js";
import { checkReply, pick, validateScenario } from "./contract.js";
import { SCENARIOS } from "./scenarios.js";
import { biNode, el, put, t, printStage } from "./ui.js";
import { listen } from "./voice.js";

export const SCENARIO_IDS = new Set(SCENARIOS.map((s) => s.id));
export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);

export const LEVELS = [
  { id: "new", label: { en: "I am new to English", es: "Soy nuevo/a en inglés" } },
  { id: "some", label: { en: "I know some English", es: "Sé algo de inglés" } },
  {
    id: "everyday",
    label: { en: "I can have everyday conversations", es: "Puedo tener conversaciones diarias" },
  },
];
export const byLevel = (level) => SCENARIOS.filter((s) => !level || s.level === level);

const L = (lang, mode) => (mode === "english" ? "en" : lang);

/** ctx: { lang, mode, stage, say(bi, state), speakEn(text), avatar, onDone(id), onExit(), onOpen(id), micOk() } */
export function playScenario(id, ctx) {
  const s = scenarioById(id);
  if (!s || validateScenario(s).length) return null;
  const { lang, mode, stage } = ctx;
  const ll = L(lang, mode);
  let phase = "intro";
  let turn = 0;
  let listening = null;

  const btn = (label, on, cls = "") =>
    el(`button.luma-btn${cls ? `.${cls}` : ""}`, { type: "button", on: { click: on } }, label);
  const roleTag = () =>
    el(
      "p.luma-role",
      { role: "note" },
      el("span.luma-badge", { text: ll === "es" ? "Simulación" : "Practice role-play" }),
      biNode(s.role, lang, mode, "span"),
    );

  function show(...nodes) {
    put(stage, el("h3", { text: pick(s.place, ll) }), roleTag(), ...nodes);
    stage.querySelector("button.luma-primary, button")?.focus();
  }

  function intro() {
    ctx.say(s.goal, "explaining");
    const words = el("ul.luma-words", { role: "list" });
    for (const w of s.words)
      words.append(
        el(
          "li",
          {},
          btn(w.en, () => ctx.speakEn(w.en), "luma-say"),
          lang !== "en" && mode !== "english" ? el("span", { lang, text: w[lang] || "" }) : null,
        ),
      );
    show(
      biNode(s.goal, lang, mode),
      el("h4", {
        text: ll === "es" ? "Palabras útiles (toque para oír)" : "Useful words (tap to hear)",
      }),
      words,
      el(
        "div.luma-row",
        {},
        btn(t("next", lang), model, "luma-primary"),
        btn(t("back", lang), ctx.onExit),
      ),
    );
  }

  function model() {
    phase = "model";
    ctx.say(
      {
        en: "Listen to the example conversation first.",
        es: "Primero escuche la conversación de ejemplo.",
      },
      "explaining",
    );
    const list = el("ol.luma-dialog");
    for (const line of s.model) {
      const who =
        line.who === "luma" ? pick(s.role, "en").split(",")[0] : ll === "es" ? "Usted" : "You";
      list.append(
        el(
          `li.luma-line.is-${line.who}`,
          {},
          el("strong", { text: `${who}: ` }),
          btn(line.en, () => ctx.speakEn(line.en), "luma-say"),
          lang !== "en" && mode !== "english"
            ? el("span.luma-gloss", { lang, text: line[lang] || "" })
            : null,
        ),
      );
    }
    const all = btn(ll === "es" ? "Escuchar todo" : "Hear it all", async () => {
      // speak() resolves false when cancelled (Stop, Close, leaving): stop the whole dialogue then.
      for (const line of s.model) if (!(await ctx.speakEn(line.en))) break;
    });
    show(
      list,
      el(
        "div.luma-row",
        {},
        all,
        btn(
          ll === "es" ? "Ahora yo" : "My turn",
          () => {
            phase = "guided";
            turn = 0;
            play();
          },
          "luma-primary",
        ),
      ),
    );
  }

  function play() {
    const tr = s.turns[turn];
    const independent = phase === "independent";
    ctx.say(tr.luma, "asking");
    const said = el(
      "p.luma-they",
      {},
      el("span.luma-pic-wrap.is-sm", { svg: picSvg("teacher", ""), "aria-hidden": "true" }),
      btn(tr.luma.en, () => ctx.speakEn(tr.luma.en), "luma-say"),
    );
    const gloss =
      !independent && lang !== "en" && mode !== "english"
        ? el("p.luma-gloss", { lang, text: tr.luma[lang] || "" })
        : null;
    const input = el("input.luma-input", {
      type: "text",
      autocomplete: "off",
      spellcheck: "true",
      lang: "en",
      "aria-label": ll === "es" ? "Su respuesta en inglés" : "Your answer in English",
    });
    const out = el("div.luma-out", { "aria-live": "polite" });
    const frames = el(
      "div.luma-frames",
      { hidden: independent ? true : null },
      el("p.luma-muted", { text: ll === "es" ? "Puede decir:" : "You can say:" }),
      ...tr.frames.map((f) =>
        btn(
          f,
          () => {
            input.value = f.replace(/___/g, "").replace(/\s+/g, " ").trim();
            input.focus();
          },
          "luma-frame",
        ),
      ),
    );
    const help = independent
      ? btn(ll === "es" ? "Necesito ayuda" : "I need help", () => {
          frames.hidden = false;
        })
      : null;
    const submit = (e) => {
      e?.preventDefault();
      const r = checkReply(tr, input.value);
      if (r.ok) {
        ctx.avatar?.set("encouraging");
        put(out, 
          el(
            "div.luma-feedback.is-ok",
            { role: "status" },
            el("strong", { text: ll === "es" ? "¡Se entiende muy bien! " : "That works! " }),
            el("span", { lang: "en", text: `"${input.value.trim()}"` }),
          ),
        );
        ctx.say(
          { en: "That gets your message across.", es: "Eso comunica su mensaje." },
          "encouraging",
        );
        nextBtn.hidden = false;
        nextBtn.focus();
      } else {
        put(out, 
          el(
            "div.luma-feedback.is-try",
            { role: "status" },
            biNode(tr.tip, lang, mode, "span"),
            r.missing.length
              ? el(
                  "p.luma-muted",
                  {},
                  ll === "es" ? "Pruebe incluir: " : "Try including: ",
                  el("strong", { lang: "en", text: r.missing.join(", ") }),
                )
              : null,
          ),
        );
        ctx.say(tr.tip, "explaining");
        frames.hidden = false;
      }
    };
    const mic = ctx.micOk()
      ? btn(
          t("talk", lang),
          async (e) => {
            const b = e.currentTarget;
            if (listening) return listening.stop();
            b.textContent = t("stop", lang);
            b.setAttribute("aria-pressed", "true");
            ctx.avatar?.set("listening");
            listening = listen({
              lang: "en",
              onText: (interim, fin) => {
                input.value = (fin + interim).trim();
              },
            });
            try {
              input.value = (await listening) || input.value;
              if (input.value) submit();
            } catch (err) {
              put(out, 
                el("p.luma-muted", {
                  text: t(err.code === "denied" ? "micDenied" : "micNone", lang),
                }),
              );
            }
            listening = null;
            b.textContent = t("talk", lang);
            b.removeAttribute("aria-pressed");
          },
          "luma-mic",
        )
      : null;
    const nextBtn = btn(
      t("next", lang),
      () => {
        turn += 1;
        if (turn < s.turns.length) return play();
        if (phase === "guided") {
          phase = "independent";
          turn = 0;
          return betweenRounds();
        }
        finish();
      },
      "luma-primary",
    );
    nextBtn.hidden = true;
    const form = el(
      "form.luma-reply",
      { on: { submit } },
      input,
      el("div.luma-row", {}, btn(t("check", lang), submit, "luma-primary"), mic, help),
    );
    const step = el("p.luma-progress", {
      text: `${independent ? (ll === "es" ? "Usted solo/a" : "On your own") : ll === "es" ? "Con ayuda" : "With help"} · ${turn + 1} / ${s.turns.length}`,
    });
    show(step, said, gloss, frames, form, out, el("div.luma-row", {}, nextBtn));
  }

  function betweenRounds() {
    ctx.say(
      {
        en: "Great. Now try the same conversation on your own. The sentence help is hidden, but you can open it.",
        es: "Muy bien. Ahora intente la misma conversación usted solo/a. La ayuda está escondida, pero puede abrirla.",
      },
      "encouraging",
    );
    show(
      el("p", { text: ll === "es" ? "Ahora, sin ayuda." : "Now, on your own." }),
      el("div.luma-row", {}, btn(t("start", lang), play, "luma-primary")),
    );
  }

  function finish() {
    phase = "done";
    ctx.onDone(s.id);
    ctx.avatar?.set("celebrating");
    ctx.say(
      {
        en: "You did it. Here is your phrase card. Next, try the same skill in a new place.",
        es: "Lo logró. Aquí está su tarjeta de frases. Después, practique lo mismo en otro lugar.",
      },
      "celebrating",
    );
    const card = el(
      "ul.luma-card",
      { role: "list", "aria-label": "Phrase card" },
      ...s.card.map((p) =>
        el(
          "li",
          {},
          btn(p, () => ctx.speakEn(p), "luma-say"),
        ),
      ),
    );
    const nextS = scenarioById(s.transfer);
    const copy = btn(t("copy", lang), async (e) => {
      try {
        await navigator.clipboard.writeText(s.card.join("\n"));
        e.currentTarget.textContent = t("copied", lang);
      } catch {}
    });
    show(
      el("h4", { text: ll === "es" ? "Su tarjeta de frases" : "Your phrase card" }),
      card,
      el(
        "div.luma-row",
        {},
        copy,
        btn(t("print", lang), printStage),
      ),
      nextS
        ? el(
            "div.luma-row",
            {},
            btn(
              `${ll === "es" ? "Nuevo lugar" : "New place"}: ${pick(nextS.place, ll)}`,
              () => ctx.onOpen(nextS.id),
              "luma-primary",
            ),
            btn(t("done", lang), ctx.onExit),
          )
        : btn(t("done", lang), ctx.onExit, "luma-primary"),
    );
  }

  intro();
  return {
    stop: () => listening?.stop(),
    get busy() {
      return phase !== "intro" && phase !== "done";
    },
  };
}

/** The level + place picker for "Learn English". */
export function scenarioMenu(ctx, level = "") {
  const { lang, mode, stage } = ctx;
  const ll = L(lang, mode);
  const levels = el(
    "div.luma-options",
    { role: "group", "aria-label": ll === "es" ? "Su nivel" : "Your level" },
    ...LEVELS.map((l) =>
      el(
        "button.luma-btn",
        {
          type: "button",
          "aria-pressed": l.id === level ? "true" : "false",
          on: { click: () => scenarioMenu(ctx, l.id) },
        },
        pick(l.label, ll),
      ),
    ),
  );
  const list = el(
    "ul.luma-choices",
    { role: "list" },
    ...byLevel(level).map((s) =>
      el(
        "li",
        {},
        el(
          "button.luma-choice",
          { type: "button", on: { click: () => ctx.onOpen(s.id) } },
          el("strong", { text: pick(s.place, ll) }),
          el("span", { text: pick(s.goal, ll) }),
        ),
      ),
    ),
  );
  put(stage, 
    el("h3", {
      text: ll === "es" ? "Practicar inglés para la vida real" : "English for real life",
    }),
    levels,
    list,
    el(
      "div.luma-row",
      {},
      el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
    ),
  );
}
