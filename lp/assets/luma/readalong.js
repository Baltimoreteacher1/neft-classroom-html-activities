// Luma Read Together: a family picks a short story; Luma reads it aloud and lights up each word as it is spoken.
// Any word can be tapped to hear it and see what it means. "Your turn" listens while the reader says a line and
// lights the words it heard (gentle: any word counts, nothing is scored or saved). The home language sits under each
// line when the family wants it. Everything runs in this browser; the microphone is used only while the button is held.
// ctx: { lang, mode, stage, prefs, say, canSpeakEn, micOk(), onDone(id), onExit }
import { pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { STORIES, STORY_BANDS, compareReading, keyOf, wordsOf } from "./stories.js";
import { el, put, t } from "./ui.js";
import { listen, speak, stopSpeaking } from "./voice.js";

const W = {
  title: { en: "Read Together", es: "Leer juntos" },
  intro: {
    en: "Pick a short story. I read it aloud and light up each word. Tap any word to hear it and see what it means.",
    es: "Escoja un cuento corto. Yo lo leo en voz alta e ilumino cada palabra. Toque cualquier palabra para oírla y ver qué significa.",
  },
  band: { en: "Grades {b}", es: "Grados {b}" },
  min: { en: "{n} min", es: "{n} min" },
  play: { en: "Read it to me", es: "Léamelo" },
  stop: { en: "Stop", es: "Parar" },
  slow: { en: "Slower", es: "Más despacio" },
  home: { en: "Show Spanish", es: "Mostrar español" },
  homeOff: { en: "Hide Spanish", es: "Ocultar español" },
  turn: { en: "Your turn: read line {n}", es: "Su turno: lea la línea {n}" },
  listening: {
    en: "Listening… read the line out loud.",
    es: "Escuchando… lea la línea en voz alta.",
  },
  heard: {
    en: "I heard {n} of {m} words. Every word you try counts.",
    es: "Escuché {n} de {m} palabras. Cada palabra que intenta cuenta.",
  },
  great: { en: "Wonderful reading!", es: "¡Muy buena lectura!" },
  noMic: {
    en: "I couldn't hear that. You can still read aloud together: I'll listen next time.",
    es: "No pude oír. Igual pueden leer en voz alta juntos: escucharé la próxima vez.",
  },
  talk: { en: "Talk about it (any language)", es: "Hablen del cuento (en cualquier idioma)" },
  done: { en: "We read it!", es: "¡Lo leímos!" },
  stories: { en: "All stories", es: "Todos los cuentos" },
  tapped: { en: "{w}", es: "{w}" },
};
const w = (k, l, v = {}) => pick(W[k], l).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? "");
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

export function openReadAlong(ctx, st = {}) {
  const { stage, lang, mode } = ctx;
  const l = mode === "english" ? "en" : lang;
  let mic = null;
  let playing = false;

  function stop() {
    playing = false;
    stopSpeaking();
    mic?.stop?.();
    mic = null;
  }

  function menu() {
    stop();
    const heading = el("h3", { tabindex: "-1" }, ico("book"), w("title", l));
    put(
      stage,
      heading,
      el("p.luma-muted", { text: w("intro", l) }),
      ...STORY_BANDS.map((b) =>
        el(
          "section.luma-read-band",
          {},
          el("h4", { text: w("band", l, { b }) }),
          el(
            "div.luma-cards",
            {},
            STORIES.filter((s) => s.band === b).map((s) =>
              el(
                "button.luma-card-btn",
                { type: "button", "data-story": s.id, on: { click: () => reader(s) } },
                el("span.luma-card-ico", {}, ico("book")),
                el(
                  "span.luma-card-text",
                  {},
                  el("strong", { lang: "en", text: s.title.en }),
                  el("span", {
                    text: `${l !== "en" ? `${pick(s.title, l)} · ` : ""}${w("min", l, { n: s.minutes })}`,
                  }),
                ),
              ),
            ),
          ),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang)),
      ),
    );
    if (!st.shown) {
      st.shown = true;
      ctx.say(W.intro, "explaining");
    }
    heading.focus();
  }

  function reader(story) {
    stop();
    let rate = ctx.prefs?.rate || 0.9;
    let showHome = l !== "en";
    const tip = el("p.luma-read-tip", { role: "status" });
    const lineEls = story.lines.map((line, i) => {
      const words = wordsOf(line.en).map((word, j) =>
        el(
          "button.luma-word",
          {
            type: "button",
            "data-i": j,
            class: story.words[keyOf(word)] ? "luma-word is-key" : "luma-word",
            on: { click: (e) => tapWord(word, e.currentTarget) },
          },
          word,
        ),
      );
      const home = el("span.luma-read-home", {
        lang: l,
        text: pick(line, l),
        hidden: !showHome || l === "en",
      });
      return el(
        "p.luma-read-line",
        { "data-line": i, lang: "en" },
        ...words.flatMap((b) => [b, " "]),
        home,
      );
    });

    function tapWord(word, btn) {
      // Show the meaning right under the line that was tapped, where the reader is looking.
      btn?.closest(".luma-read-line")?.after(tip);
      const k = keyOf(word);
      const g = story.words[k];
      put(
        tip,
        el("strong", { lang: "en", text: word.replace(/[^A-Za-z']/g, "") }),
        g ? ` — ${pick(g, l)}` : "",
      );
      if (ctx.canSpeakEn) speak(word.replace(/[^A-Za-z']/g, ""), { lang: "en", rate: 0.8 });
    }
    function clearMarks() {
      for (const b of stage.querySelectorAll(".luma-word"))
        b.classList.remove("is-now", "is-heard");
      for (const p of lineEls) p.classList.remove("is-reading");
    }
    async function readAll() {
      if (playing) return (stop(), sync());
      playing = true;
      sync();
      for (const [i, line] of story.lines.entries()) {
        if (!playing) break;
        clearMarks();
        const p = lineEls[i];
        p.classList.add("is-reading");
        p.scrollIntoView?.({ block: "nearest" });
        const btns = [...p.querySelectorAll(".luma-word")];
        let k = -1;
        const ok = await speak(line.en, {
          lang: "en",
          rate,
          onWord: () => {
            btns[k]?.classList.remove("is-now");
            k = Math.min(k + 1, btns.length - 1);
            btns[k]?.classList.add("is-now");
          },
        });
        if (!ok) break;
      }
      playing = false;
      clearMarks();
      sync();
    }
    async function yourTurn(i) {
      stop();
      clearMarks();
      const p = lineEls[i];
      p.classList.add("is-reading");
      p.after(tip);
      put(tip, w("listening", l));
      try {
        mic = listen({ lang: "en" });
        const said = await mic;
        const { heard, score } = compareReading(story.lines[i].en, said);
        const btns = [...p.querySelectorAll(".luma-word")];
        heard.forEach((j) => btns[j]?.classList.add("is-heard"));
        const n = heard.size;
        const m = btns.length;
        put(tip, `${score >= 0.8 ? `${w("great", l)} ` : ""}${w("heard", l, { n, m })}`);
        ctx.avatar?.set?.(score >= 0.8 ? "celebrating" : "encouraging");
      } catch {
        put(tip, w("noMic", l));
      } finally {
        mic = null;
      }
    }

    const playBtn = el("button.luma-btn.luma-primary", { type: "button", on: { click: readAll } });
    const slowBtn = el(
      "button.luma-btn",
      {
        type: "button",
        "aria-pressed": String(rate < 0.8),
        on: {
          click: () => {
            rate = rate < 0.8 ? ctx.prefs?.rate || 0.9 : 0.65;
            slowBtn.setAttribute("aria-pressed", String(rate < 0.8));
          },
        },
      },
      w("slow", l),
    );
    const homeBtn =
      l !== "en"
        ? el("button.luma-btn", {
            type: "button",
            on: {
              click: () => {
                showHome = !showHome;
                for (const h of stage.querySelectorAll(".luma-read-home")) h.hidden = !showHome;
                sync();
              },
            },
          })
        : null;
    function sync() {
      put(
        playBtn,
        ico(playing ? "close" : "listen"),
        el("span", { text: w(playing ? "stop" : "play", l) }),
      );
      if (homeBtn) homeBtn.textContent = w(showHome ? "homeOff" : "home", l);
    }
    const turnBtns = ctx.micOk?.()
      ? el(
          "div.luma-row.luma-read-turns",
          {},
          story.lines.map((_, i) =>
            el(
              "button.luma-btn",
              { type: "button", on: { click: () => yourTurn(i) } },
              ico("mic"),
              w("turn", l, { n: i + 1 }),
            ),
          ),
        )
      : null;
    const heading = el("h3", { tabindex: "-1", lang: "en" }, ico("book"), story.title.en);
    put(
      stage,
      heading,
      l !== "en" ? el("p.luma-muted", { lang: l, text: pick(story.title, l) }) : null,
      el(
        "div.luma-row",
        {},
        ctx.canSpeakEn ? playBtn : null,
        ctx.canSpeakEn ? slowBtn : null,
        homeBtn,
      ),
      el("div.luma-read-text", {}, lineEls),
      tip,
      turnBtns,
      el(
        "section.luma-read-talk",
        {},
        el("h4", {}, ico("chat"), w("talk", l)),
        el(
          "ul",
          {},
          story.talk.map((q) =>
            el(
              "li",
              {},
              el("span", { lang: "en", text: q.en }),
              l !== "en" ? el("span.luma-read-home", { lang: l, text: pick(q, l) }) : null,
            ),
          ),
        ),
      ),
      el(
        "div.luma-row",
        {},
        el(
          "button.luma-btn.luma-primary",
          {
            type: "button",
            on: {
              click: () => {
                stop();
                ctx.onDone?.(story.id);
                ctx.avatar?.set?.("celebrating");
                menu();
              },
            },
          },
          ico("check"),
          w("done", l),
        ),
        el("button.luma-btn", { type: "button", on: { click: menu } }, w("stories", l)),
      ),
    );
    sync();
    heading.focus();
  }

  const first = STORIES.find((s) => s.id === st.story);
  if (first) reader(first);
  else menu();
  return { stop };
}
