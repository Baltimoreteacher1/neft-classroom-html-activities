// The ratio model. Three views of one pair, always in step: whole recipes with anything left over, the mix itself beside
// the recipe, and a double number line whose two markers are joined by a thread. The rails are scaled to the recipe, so
// the thread stands straight exactly when the pair keeps the ratio. Colour is never the only sign.
import { calm, el, fmt, wait } from "./dom.js";
import { compare, same, share, ticks } from "./ratio.js";

const W = 640;
const PAD = 46;

/** A colour between pale water and full concentrate, spread out so a small change of strength can be seen. */
function tint(pair, base) {
  const d = share(pair) - share(base);
  const t = Math.max(0, Math.min(1, 0.52 + d * 2.6));
  const mix = (x, y) => Math.round(x + (y - x) * t);
  return `rgb(${mix(252, 214)} ${mix(236, 84)} ${mix(196, 52)})`;
}

/** Split a pair into whole recipes and what is left over. */
export function packs([a, b], [p, q]) {
  const n = Math.floor(Math.min(a / p, b / q) + 1e-9);
  return { n, left: [Math.round((a - n * p) * 1000) / 1000, Math.round((b - n * q) * 1000) / 1000] };
}

export function bench(world, { say, lang, pair, max, interactive = false, glass = true, onInput } = {}) {
  const base = world.base;
  const A = world.a.name[lang] || world.a.name.en;
  const B = world.b.name[lang] || world.b.name.en;
  const top = Math.max(max || 0, base[0] * 5, (base[0] * (max || 0)) / base[1]);
  // Counted things read as amounts: "2 cups of water", not "2 water".
  const full = (q, name) => { const u = q.unit?.[lang] || q.unit?.en; return u ? `${u} ${say("of")} ${name}` : name; };
  const amounts = [full(world.a, A), full(world.b, B)];
  const marks = ticks(base, top);
  const end = [marks.at(-1)[0], marks.at(-1)[1]];
  const x = (v, i) => PAD + (v / end[i]) * (W - PAD * 2);
  let now = pair || base;
  let run = 0;
  let spot = null;
  let frame = 0;

  const groups = el("div", { class: "lx-packs", "aria-hidden": "true" });
  const packText = el("p", { class: "lx-packtext" });
  const liquid = (label, p) => {
    const fill = el("span", { class: "lx-liquid", css: { "background-color": tint(p, base) } });
    return { fill, node: el("figure", { class: `lx-glass lx-glass-${world.look}` }, el("span", { class: "lx-vessel", "aria-hidden": "true" }, fill), el("figcaption", { text: label })) };
  };
  const ref = liquid(say("recipe"), base);
  const mine = liquid(say("yours"), now);

  const thread = el("line", { class: "lx-thread", x1: 0, x2: 0, y1: 44, y2: 116 });
  const dotA = el("circle", { class: "lx-dot lx-dot-a", r: 9, cy: 44 });
  const dotB = el("circle", { class: "lx-dot lx-dot-b", r: 9, cy: 116 });
  const svg = el("svg", { viewBox: `0 0 ${W} 160`, class: "lx-lines", "aria-hidden": "true", focusable: "false" },
    el("line", { class: "lx-rail lx-rail-a", x1: PAD, x2: W - PAD, y1: 44, y2: 44 }),
    el("line", { class: "lx-rail lx-rail-b", x1: PAD, x2: W - PAD, y1: 116, y2: 116 }),
    marks.map(([a, b]) => [
      el("line", { class: "lx-tick", x1: x(a, 0), x2: x(a, 0), y1: 37, y2: 51 }),
      el("text", { x: x(a, 0), y: 26, "text-anchor": "middle", text: fmt(a) }),
      el("line", { class: "lx-tick", x1: x(b, 1), x2: x(b, 1), y1: 109, y2: 123 }),
      el("text", { x: x(b, 1), y: 146, "text-anchor": "middle", text: fmt(b) }),
    ]),
    thread, dotA, dotB,
  );
  const slider = (i, name) =>
    el("input", { type: "range", class: `lx-range lx-range-${i ? "b" : "a"}`, min: 0, max: end[i], step: Number.isInteger(base[i]) ? 1 : 0.5, value: now[i], "aria-label": name,
      on: { input: (e) => { const p = [...now]; p[i] = Number(e.target.value); set(p); onInput?.(p); } } });
  const ranges = interactive ? [slider(0, A), slider(1, B)] : [];
  const lineText = el("p", { class: "visually-hidden" });
  const status = el("p", { class: "lx-verdict", role: "status" });

  const node = el("div", { class: "lx-bench", role: "group" },
    el("div", { class: "lx-bench-top" }, el("div", { class: "lx-packwrap" }, groups, packText), glass && world.look !== "counts" ? el("div", { class: "lx-glasses" }, ref.node, mine.node) : null),
    el("div", { class: "lx-linewrap" }, el("span", { class: "lx-railname lx-railname-a", text: A }), svg, ranges, el("span", { class: "lx-railname lx-railname-b", text: B })),
    lineText, status);

  function drawPacks() {
    const { n, left } = packs(now, base);
    const whole = [...now, ...base].every(Number.isInteger) && now[0] + now[1] <= 80;
    groups.replaceChildren();
    if (whole) {
      const block = (a, b, cls, i) =>
        el("span", { class: `lx-pack ${cls}`, css: { "--i": i } },
          Array.from({ length: a }, () => el("i", { class: "lx-unit lx-unit-a" })),
          Array.from({ length: b }, () => el("i", { class: "lx-unit lx-unit-b" })));
      for (let i = 0; i < n; i++) groups.append(block(base[0], base[1], "", i));
      if (left[0] || left[1]) groups.append(block(left[0], left[1], "lx-pack-left", n));
    } else {
      const big = Math.max(now[0], now[1], 1);
      for (const [i, v] of now.entries())
        groups.append(el("span", { class: `lx-barunit lx-unit-${i ? "b" : "a"}`, css: { "inline-size": `${(v / big) * 100}%` }, text: fmt(v) }));
    }
    const bits = [say("batches", { n })];
    if (left[0] || left[1]) bits.push(say("left", { x: fmt(left[0]), y: fmt(left[1]), a: amounts[0], b: amounts[1] }));
    packText.textContent = bits.join(". ");
  }
  const verdict = () => {
    if (now[0] === base[0] && now[1] === base[1]) return say("mixStart");
    const how = compare(now, base);
    const sense = world.sense?.[lang] || world.sense?.en || (lang === "es" ? "razón" : "ratio");
    return say({ same: "mixSame", stronger: "mixStronger", weaker: "mixWeaker", empty: "mixWeaker" }[how], { sense, a: A, b: B });
  };
  /** Markers and thread move as one piece, so the line never points at a place neither marker is. */
  function slide(to) {
    cancelAnimationFrame(frame);
    const from = spot || to;
    const t0 = performance.now();
    const step = (t) => {
      const k = calm() || !spot ? 1 : Math.min(1, (t - t0) / 360);
      const e = 1 - (1 - k) ** 3;
      spot = [0, 1].map((i) => from[i] + (to[i] - from[i]) * e);
      thread.setAttribute("x1", spot[0]);
      thread.setAttribute("x2", spot[1]);
      dotA.setAttribute("cx", spot[0]);
      dotB.setAttribute("cx", spot[1]);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    step(t0);
  }
  function set(p, { quiet = false } = {}) {
    now = p;
    slide([0, 1].map((i) => Math.min(W - PAD + 22, x(p[i], i))));
    const ok = same(p, base);
    node.dataset.same = String(ok);
    mine.fill.style.setProperty("background-color", tint(p, base));
    mine.fill.style.setProperty("block-size", `${Math.min(92, 30 + ((p[0] + p[1]) / (end[0] + end[1])) * 90)}%`);
    ranges.forEach((r, i) => { r.value = p[i]; r.setAttribute("aria-valuetext", `${fmt(p[i])} ${i ? B : A}`); });
    drawPacks();
    lineText.textContent = `${say("line", { a: A, b: B })} ${say("thread", { x: fmt(p[0]), y: fmt(p[1]), a: amounts[0], b: amounts[1] })}`;
    if (!quiet) status.textContent = verdict();
  }
  /** Move through each pair in turn; the last one speaks. A newer call stops an older one. */
  async function play(frames) {
    const mineRun = ++run;
    node.classList.add("lx-acting");
    for (const [i, f] of frames.entries()) {
      if (mineRun !== run) return false;
      set(f, { quiet: i < frames.length - 1 });
      if (i < frames.length - 1) await wait(620);
    }
    node.classList.remove("lx-acting");
    return true;
  }
  ref.fill.style.setProperty("block-size", "46%");
  set(now);
  return { node, set, play, names: [A, B], amounts, get pair() { return now; } };
}
