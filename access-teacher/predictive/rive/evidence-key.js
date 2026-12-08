// "Watch how each is drawn": a step-by-step walk-through inside the Evidence key disclosure (rive/evidence-key).
// This module owns the step; the file draws it. All words are DOM text taken from EVIDENCE_TYPES, so the
// walk-through and the static key cannot disagree. Nothing loads until the button is pressed.
import { h } from "../dom.js";
import { EVIDENCE_TYPES } from "../domain-style.js";

let seq = 0;

function build(wrap, mount) {
  const panelId = `pi-evwalk-${++seq}`;
  const last = EVIDENCE_TYPES.length;
  let step = 0;
  let handle = null;
  let drawn = false;

  const labels = EVIDENCE_TYPES.map((t, i) =>
    h(
      "span",
      { class: `pi-evwalk-label is-${i + 1}`, "aria-hidden": "true", hidden: true },
      t.label,
    ),
  );
  const host = h("div", { class: "pi-rive pi-rive-evkey" });
  const caption = h("p", { class: "pi-evwalk-caption", "aria-live": "polite" });
  const button = (text, on) =>
    h("button", { type: "button", class: "btn small", on: { click: on } }, text);
  const back = button("Back", () => step > 1 && go(step - 1, "prev"));
  const next = button("Next", () => step < last && go(step + 1, "next"));
  const replay = button("Replay", () => go(1, "replay"));

  function go(n, trigger) {
    if (!drawn) return;
    step = n;
    const type = EVIDENCE_TYPES[n - 1];
    handle.update({
      step: n,
      playing: true,
      caption: type.how,
      ...(trigger ? { [trigger]: true } : {}),
    });
    caption.replaceChildren(h("strong", {}, `${n} of ${last}: ${type.label}.`), ` ${type.how}`);
    labels.forEach((label, i) => (label.hidden = i >= n));
    // aria-disabled, not disabled: a focused button must not drop focus at the first or last step.
    back.setAttribute("aria-disabled", String(n === 1));
    next.setAttribute("aria-disabled", String(n === last));
  }

  const panel = h(
    "div",
    { class: "pi-evwalk-panel", id: panelId, hidden: true },
    h("div", { class: "pi-evwalk-stage" }, host, labels),
    h(
      "div",
      { class: "pi-evwalk-side" },
      caption,
      h("div", { class: "pi-evwalk-controls" }, back, next, replay),
    ),
  );
  const open = h(
    "button",
    {
      type: "button",
      class: "btn small pi-evwalk-open",
      "aria-expanded": "false",
      "aria-controls": panelId,
    },
    "Watch how each is drawn",
  );
  const ui = h("div", { class: "pi-rive-ui pi-evwalk" }, open, panel);

  open.addEventListener("click", () => {
    const show = panel.hidden;
    panel.hidden = !show;
    open.setAttribute("aria-expanded", String(show));
    if (!show) return handle?.update({ playing: false });
    if (handle) return go(1, "replay");
    const bind = { step: 0, playing: false, caption: "" };
    EVIDENCE_TYPES.forEach((t, i) => (bind[`label${i + 1}`] = t.label));
    handle = mount(host, { id: "evidence-key", bind, fit: "contain" });
    handle.ready.then((ok) => {
      drawn = ok;
      if (ok) return go(1);
      // The graphic cannot draw: take the walk-through away and leave the written key as it was.
      if (!ui.isConnected) return;
      const hadFocus = ui.contains(document.activeElement);
      ui.remove();
      if (hadFocus) wrap.querySelector("summary")?.focus();
    });
  });
  wrap.append(ui);
}

export function attach({ root, mount }) {
  const wrap = root.querySelector("details.pi-evkey-wrap");
  if (wrap && !wrap.querySelector(".pi-evwalk")) build(wrap, mount);
}
