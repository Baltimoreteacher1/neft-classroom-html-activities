// sentence_bridge — the parts of a sentence are planks. Put them in order and press Walk: the walker goes as far as the
// sentence makes sense and stops at the first plank that is out of place. Then the player swaps one plank for their own
// words and crosses on a new sentence.
import { hintLadder, h, shuffleNotSame } from "./_kit.js";
import { listenControls, slBtn, startKind } from "./_audio.js";

const NS = "http://www.w3.org/2000/svg";
const W = 640;
const GAP = { x: 130, w: 380 };
function svg(tag, attrs, ...kids) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) n.setAttribute(k, String(v));
  n.append(...kids);
  return n;
}

/** The picture: two banks, water, one plank per sentence part and a walker. Decoration; the list below carries the text. */
function scene(count) {
  const w = GAP.w / count;
  const planks = Array.from({ length: count }, (_, i) =>
    svg("rect", { class: "lg-plank", x: GAP.x + i * w + 3, y: 112, width: w - 6, height: 14, rx: 4 }),
  );
  const walker = svg(
    "g",
    { class: "lg-walker" },
    svg("circle", { cx: 0, cy: -44, r: 11, class: "lg-walker__head" }),
    svg("rect", { x: -9, y: -33, width: 18, height: 20, rx: 6, class: "lg-walker__body" }),
    svg("rect", { x: -16, y: -31, width: 8, height: 16, rx: 3, class: "lg-walker__pack" }),
    svg("path", { d: "M-4 -14 L-7 0 M4 -14 L7 0", class: "lg-walker__legs" }),
  );
  const el = svg(
    "svg",
    { viewBox: `0 0 ${W} 190`, class: "lg-river", "aria-hidden": "true", focusable: "false" },
    svg("rect", { width: W, height: 190, class: "lg-river__sky" }),
    svg("circle", { cx: 560, cy: 38, r: 20, class: "lg-river__sun" }),
    svg("path", { d: "M0 100 Q90 50 190 92 T400 84 T640 92 V190 H0Z", class: "lg-river__hill" }),
    svg("rect", { x: 120, y: 142, width: 400, height: 48, class: "lg-river__water" }),
    svg("path", { d: "M130 156 q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0", class: "lg-river__wave" }),
    svg("path", { d: "M0 112 H124 Q132 150 118 190 H0Z", class: "lg-river__bank" }),
    svg("path", { d: `M${W} 112 H516 Q508 150 522 190 H${W}Z`, class: "lg-river__bank" }),
    ...planks,
    walker,
  );
  const at = (i) => (i < 0 ? 84 : i >= count ? 560 : GAP.x + i * w + w / 2);
  const move = (i) => {
    walker.style.transform = `translate(${at(i)}px, 112px)`;
  };
  move(-1);
  return { el, planks, move };
}

export default function mount(root, ctx) {
  const kit = startKind(root, ctx, "sentence_bridge");
  const { text, chunks, ask } = ctx.payload;
  const n = chunks.length;
  const bank = shuffleNotSame(ctx, chunks.map((_, i) => i), `${kit.seed}:planks`);
  let placed = Array(n).fill(null);
  let misses = 0;
  let crossing = false;
  let stuck = -1;

  const pic = scene(n);
  const heading = h("h3", {
    class: "sl-prompt",
    tabindex: "-1",
    "data-focus": "",
    text: "Build the sentence so the walker can cross",
  });
  const slots = h("ol", { class: "lg-slots", "aria-label": "Your bridge" });
  const tray = h("div", { class: "lg-tray", role: "group", "aria-label": "Planks" });
  const fb = kit.feedback("Tap the planks in order. Tap a plank on the bridge to take it back.");
  const walk = slBtn("Walk across", { primary: true, key: "walk", onclick: cross });
  const hints = hintLadder(ctx, () => [
    "Which plank starts with a capital letter? A sentence often starts there.",
    "Which plank ends with a period? That plank goes last.",
    `Read the planks out loud in order. Listen for the place where it stops making sense. ${ask}`,
  ]);
  const stage = h(
    "div",
    { class: "sl-stage lg-bridge" },
    heading,
    pic.el,
    slots,
    fb.el,
    tray,
    h("div", { class: "sg-actions" }, walk),
    hints,
  );
  root.append(stage);

  /** Two parts with the same words may trade places. */
  const right = (slot) => placed[slot] !== null && chunks[placed[slot]].text === chunks[slot].text;

  function render(focusKey) {
    slots.replaceChildren(
      ...placed.map((id, i) => {
        const btn = h(
          "button",
          {
            type: "button",
            class: `lg-slot${id === null ? " is-empty" : ""}${i === stuck ? " is-stuck" : ""}`,
            "data-key": `s${i}`,
            disabled: id === null ? true : null,
            "aria-label": id === null ? `Plank ${i + 1}, empty` : `Plank ${i + 1}: ${chunks[id].text}. Tap to take it back.`,
          },
          id === null ? "…" : chunks[id].text,
        );
        btn.addEventListener("click", () => {
          if (crossing || id === null) return;
          placed[i] = null;
          stuck = -1;
          pic.move(-1);
          render(`p${id}`);
        });
        return h("li", null, btn);
      }),
    );
    tray.replaceChildren(
      ...bank
        .filter((id) => !placed.includes(id))
        .map((id) => {
          const btn = h("button", { type: "button", class: "lg-plankbtn", "data-key": `p${id}`, text: chunks[id].text });
          btn.addEventListener("click", () => {
            if (crossing) return;
            const i = placed.indexOf(null);
            placed[i] = id;
            stuck = -1;
            ctx.announce(`Plank ${i + 1}: ${chunks[id].text}`);
            render(bank.find((b) => !placed.includes(b)) === undefined ? "walk" : `p${bank.find((b) => !placed.includes(b))}`);
          });
          return btn;
        }),
    );
    pic.planks.forEach((p, i) => {
      p.classList.toggle("is-down", placed[i] !== null);
      p.classList.toggle("is-stuck", i === stuck);
    });
    walk.disabled = placed.includes(null);
    if (focusKey) root.querySelector(`[data-key="${CSS.escape(focusKey)}"]`)?.focus({ preventScroll: true });
  }

  /** Step plank by plank to `to`, then call `then`. One jump when motion is reduced. */
  function travel(to, then) {
    if (kit.reduced) {
      pic.move(to);
      return then();
    }
    let i = -1;
    const step = () => {
      pic.move(++i);
      if (i >= to) return kit.later(then, 360);
      kit.later(step, 360);
    };
    step();
  }

  function cross() {
    if (crossing || placed.includes(null)) return;
    crossing = true;
    const bad = placed.findIndex((_, i) => !right(i));
    if (bad < 0) return travel(n, crossed);
    misses++;
    travel(Math.max(-1, bad - 1), () => {
      crossing = false;
      stuck = bad;
      render(`s${bad}`);
      kit.fx(pic.planks[bad], "sg-shake");
      fb.set(
        bad === 0
          ? "The walker cannot start. Read plank 1. Can a sentence begin that way?"
          : `The walker stopped at plank ${bad + 1}. Read planks 1 to ${bad + 1} out loud. What should come next?`,
        "no",
      );
    });
  }

  function crossed() {
    crossing = false;
    ctx.announce(`The walker is across. ${text}`);
    const caption = h("p", { class: "sl-caption", text });
    let pick = null;
    const input = h("input", {
      type: "text",
      class: "ow-input lg-own",
      id: "lgOwn",
      maxlength: "120",
      autocomplete: "off",
    });
    const own = h("p", { class: "lg-challenge__frame" });
    const mine = () => chunks.map((c, i) => (i === pick ? input.value.trim() || "___" : c.text)).join(" ");
    const label = h("label", { class: "sl-ask", for: "lgOwn" });
    const edit = h("div", { class: "lg-swap", hidden: true }, label, input, own);
    const again = slBtn("Cross on my sentence", {
      primary: true,
      key: "own-walk",
      onclick: () => {
        if (pick === null || !input.value.trim()) {
          own.textContent = "Pick a plank and write your own words first.";
          ctx.announce(own.textContent);
          return;
        }
        pic.move(-1);
        kit.later(() => travel(n, () => finish(true)), kit.reduced ? 0 : 400);
        again.disabled = true;
      },
    });
    input.addEventListener("input", () => {
      own.textContent = mine();
    });
    const title = h("h3", { class: "sl-prompt", tabindex: "-1", "data-focus": "", text: "You are across! Now make it yours" });
    stage.replaceChildren(
      title,
      pic.el,
      caption,
      listenControls(text, caption, { label: "sentence" }).el,
      h("p", { class: "sl-ask", text: "Pick one plank to change. Keep the rest." }),
      h(
        "div",
        { class: "lg-tray", role: "group", "aria-label": "Planks to change" },
        ...chunks.map((c, i) => {
          const b = h("button", { type: "button", class: "lg-plankbtn", "data-key": `c${i}`, "aria-pressed": "false" }, c.text, h("small", { text: c.role }));
          b.addEventListener("click", () => {
            pick = i;
            for (const x of b.parentNode.children) x.setAttribute("aria-pressed", String(x === b));
            label.textContent = `Write new words for “${c.text}”`;
            edit.hidden = false;
            own.textContent = mine();
            input.focus({ preventScroll: true });
          });
          return b;
        }),
      ),
      edit,
      h(
        "div",
        { class: "sg-actions" },
        again,
        slBtn("Finish without changing it", { ghost: true, key: "finish", onclick: () => finish(false) }),
      ),
    );
    title.focus({ preventScroll: true });
  }

  function finish(changed) {
    kit.finish(
      misses,
      n,
      `You built the sentence${misses ? ` after ${misses} ${misses === 1 ? "stop" : "stops"}` : " on the first walk"}.${changed ? " Read your own sentence to a partner, and ask if it makes sense." : ""}`,
    );
  }

  render();
  return () => kit.destroy();
}
