// The thinking path in front of a writing task: a first idea, then the facts that help, then a second look at the idea.
// Not a kind itself: write_scaffold.js mounts it when a payload carries `decide` and `evidence`.
//   decide:   { q, options: [{ label, note }], answer? }   `note` shows only after the evidence, for the chosen option
//   evidence: { ask, items: [{ text, fits, why }] }        `why` says what the fact does or does not tell us
// The first idea is kept beside the current one and never overwritten. Nothing is sent or scored.
import { speakButton } from "../studio-ui.js";
import { announce, h } from "../studio-core.js";

const step = (title, ...body) =>
  h("section", { class: "ws-think st-card st-card--flat", "aria-label": title }, ...body);

export function decideStep(d, state, { save, open }) {
  const note = h("p", { class: "st-feedback", role: "status", hidden: true });
  const buttons = d.options.map((o, i) =>
    h(
      "button",
      {
        type: "button",
        class: "ws-choice",
        "data-key": `idea${i}`,
        onclick: () => {
          if (!Number.isInteger(state.firstIdea)) state.firstIdea = i;
          state.idea = i;
          save();
          open();
          if (!state.evidenceChecked)
            announce("Your first idea is saved. Now look at the facts below.");
        },
      },
      o.label,
    ),
  );
  const el = step(
    "Decide first",
    h("h3", null, "1. Decide first"),
    h(
      "div",
      { class: "ws-think__q" },
      h("p", null, d.q),
      speakButton(`${d.q} ${d.options.map((o) => o.label).join(". ")}`, "Read the question aloud"),
    ),
    h("div", { class: "ws-choices", role: "group", "aria-label": d.q }, buttons),
    note,
  );
  el.paint = () => {
    buttons.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(state.idea === i));
    });
    note.hidden = !Number.isInteger(state.idea);
    if (note.hidden) return;
    const changed = state.idea !== state.firstIdea;
    const now = state.evidenceChecked
      ? `${d.options[state.idea].note} ${changed ? "You changed your idea after looking at the facts. That is good thinking." : "Do the facts still fit your idea? You can change it."}`
      : "Saved as your first idea. You can change it after you look at the facts.";
    if (note.textContent !== now) note.textContent = now;
  };
  return el;
}

export function evidenceStep(e, state, { save, open }) {
  const picked = new Set(state.evidence);
  const result = h("div", { class: "ws-proof", role: "status" });
  const boxes = e.items.map((it, i) => {
    const input = h("input", { type: "checkbox", id: `ws-e-${i}`, "data-key": `fact${i}` });
    input.checked = picked.has(i);
    input.addEventListener("change", () => {
      if (input.checked) picked.add(i);
      else picked.delete(i);
      state.evidence = [...picked].sort();
      save();
    });
    return h("label", { class: "ws-fact", for: input.id }, input, h("span", null, it.text));
  });
  function show() {
    const need = e.items.filter((it, i) => it.fits && !picked.has(i)).length;
    result.replaceChildren(
      ...[...picked]
        .sort()
        .map((i) =>
          h(
            "p",
            { class: `st-feedback ${e.items[i].fits ? "st-feedback--ok" : "st-feedback--no"}` },
            h("span", null, h("b", null, e.items[i].fits ? "Helps. " : "Does not help here. "), e.items[i].why),
          ),
        ),
      need
        ? h("p", { class: "st-feedback" }, `${need} more fact${need === 1 ? "" : "s"} would help. Look again.`)
        : h("p", { class: "st-feedback" }, "Now look back at your idea. Keep it or change it."),
    );
  }
  const check = h(
    "button",
    {
      type: "button",
      class: "st-btn st-btn--primary",
      "data-key": "proof",
      onclick: () => {
        if (!picked.size) {
          result.replaceChildren(h("p", { class: "st-feedback" }, "Choose at least one fact first."));
          return;
        }
        if (!state.evidenceFirst) state.evidenceFirst = [...picked].sort();
        state.evidenceChecked = true;
        save();
        show();
        open();
      },
    },
    "Check these facts",
  );
  const el = step(
    "Find the facts that help",
    h("h3", null, "2. Find the facts that help"),
    h("p", null, e.ask),
    h("div", { class: "ws-facts", role: "group", "aria-label": e.ask }, boxes),
    h("div", { class: "ow-bar" }, check),
    result,
  );
  if (state.evidenceChecked) show();
  return el;
}

/** For the printed copy: both ideas and the chosen facts, so a teacher can see whether the thinking moved. */
export function thinkingLines(p, state) {
  const idea = (i) => p.decide?.options[i]?.label;
  return [
    { label: "My first idea", text: idea(state.firstIdea) },
    { label: "My idea now", text: idea(state.idea) },
    {
      label: "Facts I used",
      text: (state.evidence || [])
        .map((i) => p.evidence?.items[i]?.text)
        .filter(Boolean)
        .join(" "),
    },
  ].filter((x) => x.text);
}
