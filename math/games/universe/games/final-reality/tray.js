// The Final Reality — the native controls beside the picture. Everything the hands can do
// in the scene can be done here with a keyboard, a switch or a screen reader.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { hintKeys, facts } from "./hints.js";
import { dials, num, parseInteger } from "./math.js";
import { TRAY } from "./place.js";
import { task } from "./rules.js";

export const CSS = `
.orb{position:absolute;display:flex;flex-direction:column;gap:10px;overflow:auto;color:#fdf3dc;background:linear-gradient(180deg,#1c5a63,#134650 50%,#0e3842);border:1px solid #6fb7ad;border-top:4px solid #f0b54d;border-radius:18px;padding:12px 14px;box-shadow:inset 0 1px 0 rgba(255,248,224,.25),0 10px 26px rgba(60,40,10,.35)}
.frame[data-view=wide] .orb{right:calc((100% - var(--sx) - var(--sw)) + 10px);bottom:12px;width:max(236px,calc(var(--sw)*${(TRAY - 14) / 960}));max-height:calc(var(--sh) - 150px)}
.frame[data-view=side] .orb{right:8px;width:248px;max-height:calc(var(--sh) - 118px);bottom:6px;padding:8px 10px;gap:6px}
.frame[data-view=stack] .orb{left:0;right:0;bottom:0;min-height:calc(var(--vh) - var(--sy) - var(--sh));max-height:calc(var(--vh) - var(--sy) - 120px);border-radius:18px 18px 0 0;border-width:4px 0 0;padding:10px 12px;gap:8px;justify-content:center}
.frame[data-view=wide] .orb.flat,.frame[data-view=side] .orb.flat{flex-direction:row;justify-content:center;width:auto;left:50%;right:auto;transform:translateX(-50%);padding:8px 12px;border-radius:16px;background:rgba(16,64,74,.88)}
.frame[data-view=stack] .orb.flat{display:grid;grid-template-columns:1fr 1fr;align-content:center}
.orb h2{margin:0;font-size:18px;color:#ffe2a0}
.orb p{margin:0;font-size:16px;line-height:1.35}
.orb .bad{color:#ffd0a8;font-weight:700}
.orb .dial{display:grid;gap:4px;border:0;margin:0;padding:0;min-width:0}
.orb .dial label{font-size:16px;font-weight:700;line-height:1.15}
.orb .dial>div{display:grid;grid-template-columns:52px minmax(0,1fr) 52px;gap:8px}
.orb .dial button{min-height:50px;font-size:27px;line-height:1;padding:0;font-weight:800;touch-action:manipulation}
.orb input{font:inherit;font-weight:800;font-size:26px;width:100%;min-width:0;min-height:50px;box-sizing:border-box;text-align:center;color:#ffe9b8;background:#0a2b33;border:2px solid #e0a23f;border-radius:12px;padding:2px 4px;font-variant-numeric:tabular-nums}
.orb input:focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.orb .throw{min-height:54px;font-size:19px}
.orb .two{display:grid;gap:8px}
.frame[data-view=stack] .orb .two{grid-template-columns:1fr 1fr}
.frame[data-view=side] .orb .two{gap:5px}
.frame[data-view=side] .orb .two .dial{grid-template-columns:62px 1fr;align-items:center}
.frame[data-view=side] .orb .two .dial label{font-size:14px}
.frame[data-view=side] .orb .dial>div{grid-template-columns:44px minmax(0,1fr) 44px;gap:4px}
.frame[data-view=side] .orb .dial button,.frame[data-view=side] .orb input{min-height:44px;font-size:21px;padding:0}
.frame[data-view=stack] .orb .two .dial>div{grid-template-columns:46px minmax(0,1fr) 46px;gap:5px}
.orb .row2{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:8px}
.orb .row2 button{padding:6px 8px}
.orb[data-busy] .dial,.orb[data-busy] .throw{opacity:.55}
.orb .hintbox{border-left:4px solid #ffd166;padding:6px 10px;background:#0a2b33;border-radius:4px 10px 10px 4px}
.frame:has(.orb:not([hidden]))[data-view=wide] .caption{grid-area:1/2;align-self:start;justify-self:end;margin-top:calc(44px + 1.4cqw);width:calc(var(--sw)*${(TRAY - 14) / 960});max-width:none;font-size:clamp(16px,1.35cqw,19px);pointer-events:none}
.frame[data-view=wide] .hud{grid-template-columns:1fr calc(var(--sw)*${(TRAY - 14) / 960})}
.frame[data-view=wide] .tools{justify-content:flex-end}
.frame[data-view=wide] .objective{align-self:start}
.caption #line{flex:1}
.frame[data-view=stack] .hud{pointer-events:none;grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective,.frame[data-view=stack] .objective *{min-width:0;white-space:normal}
.frame[data-view=stack] .caption,.frame[data-view=stack][data-strip="0"] .caption{grid-area:2/1/3/3;align-self:start;justify-self:stretch;margin:6px;pointer-events:none}
.frame[data-view=stack] .objective{font-size:15px;line-height:1.2;padding:4px 10px}
.frame[data-view=side] .hud>.caption#caption{pointer-events:none;top:4px;bottom:auto;left:auto;right:58px;transform:none;width:200px;max-width:none;box-sizing:border-box;padding:5px 10px;border-radius:14px;font-size:14px;line-height:1.22;animation:none}
.frame[data-view=side] #caption svg,.frame[data-view=side] #caption #who{display:none}
.frame[data-view=side] .objective{font-size:14px}
.objective small{font-size:max(14px,.76em)}
.tools button{font-size:max(14px,1.1cqw)}
.frame[data-view=side] .titleblock .muted{font-size:14px}
.frame[data-view=wide] .toast{left:auto;right:16px;top:76px;transform:none;animation:none}
.titleblock .levels button{padding:6px 12px}
:host([data-contrast]) .orb{background:#000;border-color:#fff}
:host([data-contrast]) .orb input{background:#000;color:#fff;border-color:#fff}
`;

export class Tray {
  /** @param {any} g the game */
  constructor(g) {
    this.g = g;
    this.node = el("section.orb", { id: "tray", hidden: true });
    this.fields = [];
    g.$("panel").before(this.node);
  }

  /** Rebuild for this moment. `take`: put the keyboard back on the picture if its control is gone. */
  refresh(take = false) {
    const { g, node } = this;
    if (!g.subject || g.mode === "title" || g.mode === "done") return;
    const w = g.world;
    const held = g.shadowRoot.activeElement?.dataset?.k;
    node.hidden = false;
    node.textContent = "";
    node.toggleAttribute("data-busy", w.phase === "run");
    node.setAttribute("aria-label", g.t("trayTitle"));
    this.fields.length = 0;
    const flat = w.phase === "hall" || w.phase === "finale";
    node.classList.toggle("flat", flat);
    if (w.phase === "hall") this.hall(w);
    else if (w.phase === "finale") node.append(this.button("skip", () => g.act("Skipped", "Saltó", { type: "skip" })));
    else this.bench(w);
    const again = held && node.querySelector(`[data-k="${held}"]`);
    if (again) again.focus({ preventScroll: true });
    else if ((take || held) && g.mode === "play") (w.phase === "won" ? node.querySelector("button") : g.canvas).focus({ preventScroll: true });
  }
  button(key, run, cls = "") {
    const b = action(this.g.t(key), run, cls);
    b.dataset.k = key;
    return b;
  }
  hall(w) {
    const { g, node } = this;
    w.tasks.forEach((_, i) => {
      if (w.done[i]) return;
      const b = action(g.view_.names[(w.level % 2) * 4 + i], () => g.open(i), ".gold");
      b.dataset.k = `w${i}`;
      node.append(b);
    });
  }
  bench(w) {
    const { g, node } = this;
    const k = task(w);
    if (g.note) node.append(el("p.bad", { role: "status" }, g.note));
    if (w.phase === "won") {
      node.append(el("h2", null, g.view_.names[(w.level % 2) * 4 + w.at]), this.button(w.done.every(Boolean) ? "goLast" : "goOn", () => g.leave(), ".gold.throw"));
      return;
    }
    const ds = dials(k);
    const box = el(`div${ds.length > 1 ? ".two" : ""}`);
    ds.forEach((d, i) => box.append(this.dial(d, i)));
    const go = this.button("throw", () => g.commit(), ".gold.throw");
    node.append(box, go);
    if (w.misses[w.at] && w.phase !== "run") this.hints(k);
    const back = this.button("allWheels", () => g.leave());
    const row = node.querySelector(".row2");
    if (row) row.append(back);
    else node.append(el("div.row2", null, back));
  }
  dial(d, i) {
    const { g } = this;
    const name = g.t(`d_${d.id}`);
    const nudge = (key, way, text) => {
      const b = el("button", { type: "button", "data-k": `${key}${i}`, "aria-label": g.t(key, { name }), on: { click: () => g.nudge(i, way) } }, text);
      return b;
    };
    const input = el("input", {
      type: "text",
      id: `dial${i}`,
      inputmode: d.lo < 0 ? "text" : "numeric",
      autocomplete: "off",
      maxlength: "3",
      "data-k": `f${i}`,
      value: num(g.draft[i]),
      on: {
        focus: () => input.select(),
        change: () => this.typed(input, d, i),
        keydown: (e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            g.nudge(i, e.key === "ArrowUp" ? 1 : -1);
          } else if (e.key === "Enter") {
            e.preventDefault();
            if (this.typed(input, d, i)) g.commit();
          }
        },
      },
    });
    this.fields[i] = input;
    return el("div.dial", null, el("label", { for: `dial${i}` }, name), el("div", null, nudge("less", -1, "−"), input, nudge("plus", 1, "+")));
  }
  /** A typed value either is on the dial or is refused in words; it is never quietly changed. */
  typed(input, d, i) {
    const { g } = this;
    const n = parseInteger(input.value);
    const fits = n !== null && n >= d.lo && n <= d.hi;
    if (!fits || (n - d.lo) % d.step) {
      g.note = g.t(fits ? "badStep" : "badNumber", { lo: num(d.lo), hi: num(d.hi), step: d.step });
      g.audio.sfx("tick");
      this.refresh();
      return false;
    }
    const had = g.note;
    g.note = "";
    g.set(i, n);
    if (had) this.refresh();
    return true;
  }
  /** The dials moved: show it without rebuilding anything. */
  sync() {
    this.fields.forEach((f, i) => {
      f.value = num(this.g.draft[i]);
    });
  }
  hints(k) {
    const { g, node } = this;
    const lines = hintKeys(k).map((key) => g.t(key, facts(k)));
    const from = g.view.mode === "wide" ? 0 : Math.max(0, g.hints - 1);
    for (let i = from; i < g.hints; i++) node.append(el("p.hintbox", { role: "status" }, lines[i]));
    if (g.hints >= lines.length) return;
    node.append(
      el(
        "div.row2",
        null,
        this.button(g.hints ? "hintMore" : "hint", () => {
          g.hints++;
          g.support(g.hints > 1 ? "hint-step" : "hint-method");
          g.audio.sfx("open");
          this.refresh();
        }),
      ),
    );
  }
}
