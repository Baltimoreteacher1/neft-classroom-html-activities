// Language Studio Player — Word Wall (flip cards + study toolbar), Mentor Sentence,
// and interactive Build-Your-Own-Sentence workshop for the studio home.
import { announce, copyText, h, tts } from "./studio-core.js";
import { icon } from "./studio-icons.js";

const TONE_NAMES = {
  concept: "Big idea",
  connector: "Connector",
  evidence: "Proof",
  precision: "Exact words",
};

function speakBtn(text, label, rate) {
  const btn = h(
    "button",
    { type: "button", class: "sh-speak", "aria-label": label, title: label },
    icon("speaker", 20),
  );
  btn.addEventListener("click", async () => {
    btn.classList.add("is-live");
    await tts(typeof text === "function" ? text() : text, { rate });
    btn.classList.remove("is-live");
  });
  return btn;
}

function wordCard(v, band) {
  const flip = (to, { focus = true } = {}) => {
    card.classList.toggle("is-flipped", to);
    front.inert = to;
    back.inert = !to;
    if (focus) (to ? backFlip : frontFlip).focus({ preventScroll: true });
  };
  const frontFlip = h(
    "button",
    { type: "button", class: "st-btn st-btn--sm sh-wc__flip", onclick: () => flip(true) },
    icon("flip", 18),
    "Meaning",
  );
  const backFlip = h(
    "button",
    { type: "button", class: "st-btn st-btn--sm sh-wc__flip", onclick: () => flip(false) },
    icon("flip", 18),
    "Back to word",
  );
  const front = h(
    "div",
    { class: "sh-wc__face sh-wc__front" },
    v.icon
      ? h("span", { class: "sh-wc__icon", "aria-hidden": "true" }, v.icon)
      : h("span", { class: "sh-wc__tier" }, v.tier === 3 ? "Unit word" : "Power word"),
    h("h3", { class: "sh-wc__term" }, v.term),
    h("p", { class: "sh-wc__pos" }, v.pos),
    v.cue ? h("p", { class: "sh-wc__cue" }, h("span", null, "Picture it"), v.cue) : null,
    h("div", { class: "sh-wc__row" }, speakBtn(v.term, `Hear the word ${v.term}`, 0.8), frontFlip),
  );
  const back = h(
    "div",
    { class: "sh-wc__face sh-wc__back" },
    h("p", { class: "sh-wc__def" }, h("b", null, v.term), " — ", v.def),
    h("p", { class: "sh-wc__line" }, h("span", null, "Example"), v.example),
    h("p", { class: "sh-wc__line sh-wc__line--no" }, h("span", null, "Not this"), v.nonexample),
    v.es
      ? h(
          "p",
          { class: "sh-wc__es" },
          h("span", null, "Español"),
          h("b", null, v.es),
          v.es_note ? ` — ${v.es_note}` : "",
        )
      : null,
    v.family?.length
      ? h(
          "p",
          { class: "sh-wc__fam" },
          v.family.map((w) => h("span", { class: "st-tag" }, w)),
        )
      : null,
    h(
      "div",
      { class: "sh-wc__row" },
      speakBtn(v.example, "Hear the example sentence", 0.9),
      backFlip,
    ),
  );
  back.inert = true;
  const card = h(
    "article",
    {
      class: "sh-wc",
      "data-no-wordpop": "",
      "data-band": band,
      "data-tier": v.tier === 3 ? "unit" : "power",
      "aria-label": `Word card: ${v.term}`,
    },
    h("div", { class: "sh-wc__inner" }, front, back),
  );
  card._flip = flip;
  return card;
}

/**
 * Mark each card "New word" or "You saw this in Grade 1" from the shared term bank (which units teach each word),
 * and add a "New words" filter. Quiet on failure: the wall is complete without it.
 */
async function markSeenBefore(unitId, vocab, cards, filtersBox, filterChips) {
  let data;
  try {
    const res = await fetch(`/api/bcpss/units/${encodeURIComponent(unitId)}/word-journeys`);
    data = res.ok ? await res.json() : null;
  } catch {
    return;
  }
  if (!data?.words?.length) return;
  const byTerm = new Map(data.words.map((w) => [w.term.toLowerCase(), w]));
  let fresh = 0;
  vocab.forEach((v, i) => {
    const w = byTerm.get(String(v.term).toLowerCase());
    if (!w) return;
    const isNew = w.status === "new";
    cards[i].dataset.seen = isNew ? "new" : "met";
    if (isNew) fresh += 1;
    const pos = cards[i].querySelector(".sh-wc__pos");
    const label = isNew ? "New word" : `You saw this in ${w.first_grade}`;
    pos?.after(h("p", { class: "sh-wc__seen", "data-seen": isNew ? "new" : "met" }, label));
  });
  if (!filtersBox || !fresh || fresh === vocab.length) return;
  const btn = h(
    "button",
    { type: "button", class: "st-chip sh-wall-filter", "aria-pressed": "false" },
    `New words (${fresh})`,
  );
  btn.addEventListener("click", () => {
    for (const b of [...filterChips, btn]) b.setAttribute("aria-pressed", String(b === btn));
    for (const c of cards) c.hidden = c.dataset.seen !== "new";
  });
  for (const other of filterChips)
    other.addEventListener("click", () => btn.setAttribute("aria-pressed", "false"));
  filterChips.push(btn);
  filtersBox.append(btn);
}

export function wordWall(studio, band, opts = {}) {
  const vocab = studio.vocab || [];
  const cards = vocab.map((v) => wordCard(v, band));
  const unitCount = vocab.filter((v) => v.tier === 3).length;
  const powerCount = vocab.length - unitCount;
  let allFlipped = false;

  const flipAllBtn = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--sm",
      onclick: () => {
        allFlipped = !allFlipped;
        for (const c of cards) c._flip(allFlipped, { focus: false });
        flipAllBtn.textContent = allFlipped ? "Show all words" : "Flip all meanings";
        announce(allFlipped ? "Showing all definitions." : "Showing all word fronts.");
      },
    },
    "Flip all meanings",
  );

  const filterChips =
    unitCount && powerCount
      ? [
          ["all", `All (${vocab.length})`],
          ["unit", `Unit words (${unitCount})`],
          ["power", `Power words (${powerCount})`],
        ].map(([val, label], idx) => {
          const btn = h(
            "button",
            {
              type: "button",
              class: "st-chip sh-wall-filter",
              "aria-pressed": String(idx === 0),
            },
            label,
          );
          btn.addEventListener("click", () => {
            for (const b of filterChips) b.setAttribute("aria-pressed", String(b === btn));
            for (const c of cards) c.hidden = val !== "all" && c.dataset.tier !== val;
          });
          return btn;
        })
      : [];

  const printLinks =
    opts.unitId && !opts.family
      ? h(
          "div",
          { class: "sh-wall-exports" },
          h(
            "a",
            {
              class: "st-btn st-btn--sm st-btn--ghost",
              href: `/api/bcpss/export/${encodeURIComponent(opts.unitId)}?format=pdf&part=wall&wida=${encodeURIComponent(opts.wida || "3_4")}&download=1`,
              target: "_blank",
              rel: "noopener",
            },
            icon("print", 15),
            "Word Wall PDF",
          ),
          h(
            "a",
            {
              class: "st-btn st-btn--sm st-btn--ghost",
              href: `/api/bcpss/export/${encodeURIComponent(opts.unitId)}?format=pdf&part=cards&wida=${encodeURIComponent(opts.wida || "3_4")}&download=1`,
              target: "_blank",
              rel: "noopener",
            },
            "Flashcards PDF",
          ),
        )
      : null;

  const filtersBox = filterChips.length
    ? h("div", { class: "sh-wall-filters", role: "group", "aria-label": "Filter words" }, filterChips)
    : null;
  if (opts.unitId && !opts.family) markSeenBefore(opts.unitId, vocab, cards, filtersBox, filterChips);

  return h(
    "section",
    { class: "sh-section", id: "words", "aria-labelledby": "shWordsH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, "Step 1"),
      h("h2", { id: "shWordsH" }, "Word wall"),
      h("p", { class: "sh-sub" }, "Tap a card to hear the word. Flip it to see the meaning, example, and Spanish support."),
    ),
    h(
      "div",
      { class: "sh-wall-bar" },
      filtersBox,
      flipAllBtn,
      printLinks,
    ),
    h("div", { class: "sh-wall" }, cards),
  );
}

function frameLine(text) {
  const parts = String(text).split(/(\[[^\]]+\])/);
  return h(
    "li",
    { class: "sh-frame" },
    parts.map((p) => (p.startsWith("[") ? h("span", { class: "sh-blank" }, p.slice(1, -1)) : p)),
  );
}

/** Interactive sentence builder: pick a frame, fill blanks by typing or tapping unit words, hear it aloud, copy it. */
function sentenceBuilder(studio, rawFrames) {
  if (!rawFrames.length) return null;
  let activeIdx = 0;
  let activeInput = null;
  const inputs = [];
  const stage = h("div", { class: "sh-builder__stage" });
  const preview = h("p", { class: "sh-builder__preview", "aria-live": "polite" });

  const assemble = () => {
    const parts = String(rawFrames[activeIdx]).split(/(\[[^\]]+\])/);
    let slot = 0;
    return parts
      .map((p) => {
        if (!p.startsWith("[")) return p;
        const val = (inputs[slot++]?.value || "").trim();
        return val || p;
      })
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  };

  const syncPreview = () => {
    const txt = assemble();
    preview.textContent = txt;
  };

  const renderFrame = (idx) => {
    activeIdx = idx;
    inputs.length = 0;
    activeInput = null;
    const parts = String(rawFrames[idx]).split(/(\[[^\]]+\])/);
    const nodes = parts.map((p) => {
      if (!p.startsWith("[")) return h("span", { class: "sh-builder__text" }, p);
      const placeholder = p.slice(1, -1);
      const inp = h("input", {
        type: "text",
        class: "sh-builder__input",
        placeholder,
        "aria-label": `Fill in: ${placeholder}`,
      });
      inp.addEventListener("focus", () => {
        activeInput = inp;
      });
      inp.addEventListener("input", syncPreview);
      inputs.push(inp);
      return inp;
    });
    activeInput = inputs[0] || null;
    stage.replaceChildren(...nodes);
    syncPreview();
  };

  const tabs = rawFrames.map((_, idx) => {
    const btn = h(
      "button",
      {
        type: "button",
        class: "sh-builder__tab",
        "aria-pressed": String(idx === 0),
      },
      `Frame ${idx + 1}`,
    );
    btn.addEventListener("click", () => {
      for (const b of tabs) b.setAttribute("aria-pressed", String(b === btn));
      renderFrame(idx);
    });
    return btn;
  });

  const vocabTerms = (studio.vocab || []).map((v) => v.term);
  const bankChips = vocabTerms.map((term) =>
    h(
      "button",
      {
        type: "button",
        class: "sh-word-chip",
        onclick: () => {
          const target = activeInput || inputs.find((i) => !i.value.trim()) || inputs[0];
          if (!target) return;
          target.value = target.value.trim() ? `${target.value.trim()} ${term}` : term;
          syncPreview();
          target.focus();
        },
      },
      term,
    ),
  );

  const copyBtn = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--sm",
      onclick: async () => {
        const ok = await copyText(assemble());
        announce(ok ? "Sentence copied." : "Select the sentence to copy it.");
      },
    },
    "Copy sentence",
  );
  const clearBtn = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--sm st-btn--ghost",
      onclick: () => {
        for (const i of inputs) i.value = "";
        syncPreview();
        inputs[0]?.focus();
      },
    },
    "Clear",
  );

  renderFrame(0);

  return h(
    "div",
    { class: "sh-builder" },
    h(
      "div",
      { class: "sh-builder__head" },
      h("h4", null, "Build your own sentence"),
      rawFrames.length > 1 ? h("div", { class: "sh-builder__tabs", role: "group", "aria-label": "Choose a frame" }, tabs) : null,
    ),
    stage,
    bankChips.length
      ? h(
          "div",
          { class: "sh-builder__bank" },
          h("span", { class: "sh-exit__bank-label" }, "Tap a unit word to insert:"),
          ...bankChips,
        )
      : null,
    h(
      "div",
      { class: "sh-builder__foot" },
      speakBtn(() => assemble(), "Hear my sentence read aloud", 0.9),
      preview,
      copyBtn,
      clearBtn,
    ),
  );
}

export function mentorSection(studio, level, levelName) {
  const m = studio.mentor;
  const panel = h(
    "div",
    { class: "sh-mentor__panel", "aria-live": "polite" },
    h("p", { class: "sh-mentor__hint" }, "Tap a colored part of the sentence to see what it does."),
  );
  const chunks = m.chunks.map((c) => {
    const btn = h(
      "button",
      { type: "button", class: "sh-chunk", "data-tone": c.tone, "aria-pressed": "false" },
      c.text,
    );
    btn.addEventListener("click", () => {
      for (const b of chunks) b.setAttribute("aria-pressed", String(b === btn));
      panel.dataset.tone = c.tone;
      panel.replaceChildren(
        h(
          "p",
          { class: "sh-mentor__role" },
          h("span", { class: "sh-swatch", "data-tone": c.tone }),
          `${c.role} · ${TONE_NAMES[c.tone] || c.tone}`,
        ),
        h("p", { class: "sh-mentor__ask" }, c.ask),
      );
    });
    return btn;
  });
  const legend = [...new Set(m.chunks.map((c) => c.tone))].map((t) =>
    h("li", null, h("span", { class: "sh-swatch", "data-tone": t }), TONE_NAMES[t] || t),
  );
  const gist = h(
    "p",
    { class: "sh-mentor__gist", hidden: true },
    h("b", null, "In other words: "),
    m.gist,
  );
  const gistBtn = h(
    "button",
    { type: "button", class: "st-btn st-btn--sm", "aria-expanded": "false" },
    "What does it mean?",
  );
  gistBtn.addEventListener("click", () => {
    gist.hidden = !gist.hidden;
    gistBtn.setAttribute("aria-expanded", String(!gist.hidden));
  });
  const rawFrames = studio.frames?.[level] || [];
  const frames = rawFrames.map(frameLine);
  return h(
    "section",
    { class: "sh-section", id: "sentence", "aria-labelledby": "shMentorH" },
    h(
      "div",
      { class: "sh-sechead" },
      h("p", { class: "sh-eyebrow" }, "Step 2"),
      h("h2", { id: "shMentorH" }, "Mentor sentence"),
      h(
        "p",
        { class: "sh-sub" },
        "A strong sentence to learn from. Take it apart, then build your own.",
      ),
    ),
    h(
      "div",
      { class: "sh-mentor st-card" },
      h(
        "p",
        { class: "sh-mentor__text", lang: "en" },
        chunks.flatMap((c, i) => [c, i < chunks.length - 1 ? " " : ""]),
      ),
      h(
        "div",
        { class: "sh-mentor__tools" },
        speakBtn(m.text, "Read the mentor sentence aloud", 0.85),
        gistBtn,
        h("ul", { class: "sh-legend", "aria-label": "Colors" }, legend),
      ),
      gist,
      panel,
    ),
    h(
      "div",
      { class: "sh-frames st-card st-card--flat" },
      h("h3", null, `${levelName} sentence frames`),
      h("ul", { class: "sh-frames__list" }, frames),
      h(
        "p",
        { class: "sh-connectors" },
        h("span", null, "Connector words"),
        (studio.connectors || []).map((w) => h("span", { class: "sh-conn" }, w)),
      ),
      sentenceBuilder(studio, rawFrames),
    ),
  );
}
