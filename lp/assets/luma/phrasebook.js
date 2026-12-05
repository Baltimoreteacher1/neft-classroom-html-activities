// Luma's school phrasebook: sentences a family can play aloud (English) or show on the screen at the front office,
// and the school words families meet, each with a plain meaning. Authored text only (phrases.js); nothing is sent or
// stored. ctx: { lang, mode, stage, say(bi, state), speakEn(text), canSpeakEn, onExit() }
import { fold, pick } from "./contract.js";
import { iconSvg } from "./icons.js";
import { PHRASE_GROUPS, PHRASES } from "./phrases.js";
import { el, put, t } from "./ui.js";

const W = {
  title: { en: "School phrasebook", es: "Frases para la escuela" },
  intro: {
    en: "Tap Listen to hear it in English, or Show to hold up the phone at the school.",
    es: "Toque Escuchar para oírlo en inglés, o Mostrar para enseñar el teléfono en la escuela.",
  },
  listen: { en: "Listen", es: "Escuchar" },
  show: { en: "Show", es: "Mostrar" },
  search: { en: "Search the phrasebook", es: "Buscar en las frases" },
  searchPh: { en: "Search: absent, interpreter, bus…", es: "Buscar: falta, intérprete, autobús…" },
  none: { en: "Nothing found. Try another word.", es: "No se encontró nada. Pruebe otra palabra." },
  showHint: { en: "Show this to the person at school.", es: "Muestre esto a la persona de la escuela." },
  close: { en: "Done", es: "Listo" },
};
const w = (k, l) => pick(W[k], l);
const ico = (n) => el("span.luma-ico", { svg: iconSvg(n), "aria-hidden": "true" });

/** Phrases in a group, or matching a search in either language (accent-blind; every word must appear). */
export function findPhrases(group = "office", query = "") {
  const words = fold(query).split(" ").filter(Boolean);
  if (!words.length) return PHRASES.filter((p) => p.group === group);
  return PHRASES.filter((p) => {
    const hay = fold(`${p.en} ${p.es} ${p.note?.en || ""} ${p.note?.es || ""}`);
    return words.every((x) => hay.includes(x));
  });
}

export function openPhrasebook(ctx, st = { group: "office", q: "" }) {
  const { stage, lang, mode } = ctx;
  const l = mode === "english" ? "en" : lang;
  const list = el("ul.luma-phrases", { role: "list" });
  const tool = (icon, label, on) =>
    el("button.luma-tool", { type: "button", on: { click: on } }, ico(icon), el("span", { text: label }));

  function showCard(p, opener) {
    const done = el("button.luma-btn.luma-primary", { type: "button" }, w("close", l));
    const card = el(
      "div.luma-showcard",
      { role: "dialog", "aria-modal": "false", "aria-label": p.en },
      el("p.luma-showcard-hint", { text: w("showHint", l) }),
      el("p.luma-showcard-en", { lang: "en", text: p.en }),
      l !== "en" ? el("p.luma-showcard-home", { lang: l, text: pick(p, l) }) : null,
      el(
        "div.luma-row",
        {},
        ctx.canSpeakEn ? tool("listen", w("listen", l), () => ctx.speakEn(p.en)) : null,
        done,
      ),
    );
    const close = () => {
      card.remove();
      opener?.focus();
    };
    done.addEventListener("click", close);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    });
    stage.append(card);
    done.focus();
  }

  function drawList() {
    const rows = findPhrases(st.group, st.q);
    if (!rows.length) return put(list, el("li.luma-lib-empty", { text: w("none", l) }));
    put(
      list,
      ...rows.map((p) => {
        const show = tool("expand", w("show", l), () => showCard(p, show));
        return el(
          "li.luma-phrase",
          { "data-group": p.group },
          el("p.luma-phrase-en", { lang: "en", text: p.en }),
          l !== "en" ? el("p.luma-phrase-home", { lang: l, text: pick(p, l) }) : null,
          p.note ? el("p.luma-phrase-note", { lang: l, text: pick(p.note, l) }) : null,
          el(
            "div.luma-turn-tools",
            {},
            ctx.canSpeakEn ? tool("listen", w("listen", l), () => ctx.speakEn(p.en)) : null,
            show,
          ),
        );
      }),
    );
  }

  const seg = el(
    "div.luma-seg",
    { role: "group", "aria-label": w("title", l) },
    ...PHRASE_GROUPS.map((g) =>
      el(
        "button.luma-seg-btn",
        {
          type: "button",
          "data-k": g.id,
          "aria-pressed": g.id === st.group && !st.q ? "true" : "false",
          on: {
            click: () => {
              st.group = g.id;
              st.q = "";
              openPhrasebook(ctx, st);
              stage.querySelector(`.luma-seg-btn[data-k="${g.id}"]`)?.focus();
            },
          },
        },
        pick(g.title, l),
      ),
    ),
  );
  const search = el("input.luma-input.luma-lib-search", {
    type: "search",
    id: "luma-phrase-q",
    value: st.q,
    placeholder: w("searchPh", l),
    autocomplete: "off",
    maxlength: "60",
    on: {
      input: (e) => {
        st.q = e.target.value;
        for (const b of seg.children) b.setAttribute("aria-pressed", !st.q && b.dataset.k === st.group ? "true" : "false");
        drawList();
      },
    },
  });
  const heading = el("h3", { tabindex: "-1" }, ico("chat"), w("title", l));
  put(
    stage,
    heading,
    el("p.luma-muted", { text: w("intro", l) }),
    seg,
    el("div.luma-lib-find", {}, ico("search"), el("label.luma-sr", { for: "luma-phrase-q", text: w("search", l) }), search),
    list,
    el("div.luma-row", {}, el("button.luma-btn", { type: "button", on: { click: ctx.onExit } }, t("back", lang))),
  );
  drawList();
  if (!st.shown) {
    st.shown = true;
    ctx.say(W.intro, "explaining");
    heading.focus();
  }
  return null;
}
