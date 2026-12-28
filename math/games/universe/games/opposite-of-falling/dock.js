// The Opposite of Falling — the controls a student touches: parts, rope, cue sheet,
// hint and Let go; and one hidden slider per piece, so every drag has a keyboard way.

import { el } from "../../runtime/chrome.js";
import { IN } from "../../runtime/sim.js";
import { geo } from "./geo.js";
import { num, parse } from "./math.js";
import { NET_Y } from "./motion.js";

export const DOCKCSS = `
.frame .touch{display:none!important}
.dock{position:absolute;right:1.1cqw;bottom:1.1cqw;display:flex;align-items:center;justify-content:flex-end;gap:10px;flex-wrap:wrap;max-width:60cqw;z-index:2}
.dock button{padding:4px 12px;font-size:17px}
.dock .round{padding:0;width:46px;font-size:24px;line-height:1}
.dock .go{min-height:54px;padding:6px 26px;font-size:21px}
.dock .set{display:flex;align-items:center;gap:7px;background:linear-gradient(180deg,rgba(18,52,74,.94),rgba(7,27,38,.94));border:1px solid rgba(233,198,122,.55);border-radius:14px;padding:5px 9px}
.dock .set label{font-weight:700;font-size:15px;line-height:1.1;max-width:5.4em;color:var(--cream)}
.dock input{font:inherit;font-weight:700;font-size:21px;width:3.5em;height:44px;text-align:center;color:#ffe9b8;background:#061b27;border:2px solid #c9932f;border-radius:10px;padding:2px}
.dock input.bad{border-color:#ffb08f;border-style:dashed}
.dock .keys{display:none}
.air{position:absolute;right:8px;bottom:8px;left:8px;min-height:64px;font-size:20px;z-index:2;touch-action:none;user-select:none;-webkit-user-select:none}
.frame[data-view=side] .air{left:auto;width:128px}
.frame[data-view=stack] .objective small{font-size:14px}
.frame[data-view=stack] .titleblock .levels{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.frame[data-view=stack] .titleblock .levels button{font-size:14px;line-height:1.15;padding:3px 6px;min-height:44px}
.frame[data-view=stack] .veil.title{background:linear-gradient(180deg,rgba(7,27,38,.96) 0,rgba(7,27,38,.9) 22%,rgba(7,27,38,0) 33%,rgba(7,27,38,0) 50%,rgba(7,27,38,.95) 60%)}
.dock .steps{display:flex;gap:6px}
.handle{position:absolute;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;pointer-events:none;outline:none}
.handle:focus-visible{outline:3px solid var(--focus);outline-offset:3px}
.frame[data-view=wide] .caption{justify-self:start;max-width:37cqw;margin-bottom:0}
.frame[data-view=wide][data-dock=none] .caption{max-width:60cqw}

.frame[data-view=wide] .toast{left:auto;right:1.2cqw;top:13%;transform:none}
.frame[data-view=stack] .toast{top:calc(var(--sy) + 92px)}
.frame[data-view=stack] .dock,.frame[data-view=side] .dock{gap:7px 8px}
.frame[data-view=stack] .dock{left:8px;right:8px;bottom:8px;max-width:none;justify-content:space-between}
.frame[data-view=stack] .dock .go{flex:1 1 auto}
.frame[data-view=stack] .dock .set{flex:1 1 auto;justify-content:center}
.frame[data-view=stack] .dock .cue{flex-basis:100%}
.frame[data-view=stack] .dock .cue input{width:23%}
.frame[data-view=stack] .dock[data-keys="1"] .keys{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;flex-basis:100%}
.dock .keys button{padding:0;min-width:0;font-size:20px;min-height:44px}
.frame[data-view=stack][data-dock=tall] .caption{grid-area:2/1/3/3;align-self:end;margin-bottom:var(--lift,4px)}
.frame[data-view=stack][data-dock=short] .caption{grid-area:2/1/3/3;align-self:start;margin-top:62px}
.frame[data-view=stack][data-dock=short] .toast{top:calc(var(--sy) + 140px)}
.frame[data-view=stack] .caption{font-size:16px;margin:4px 8px;padding:6px 10px}
.frame[data-view=stack] .caption svg{width:36px;height:36px}
.frame[data-view=stack] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0}
.frame[data-view=side] .dock{right:4px;bottom:6px;max-width:74cqw}
.frame[data-view=side] .hud>.caption#caption{top:4px;bottom:auto;padding:4px 12px}
.frame[data-view=side] .caption svg{width:32px;height:32px}
.frame[data-view=side] .dock[data-keys="1"] .keys{display:grid;grid-template-columns:repeat(8,1fr);gap:5px;position:absolute;right:0;bottom:calc(var(--vh)*.274);width:min(560px,66cqw)}
.frame[data-view=side] .dock .go{min-height:46px}
.frame[data-view=side] .toast{top:36%}
`;

/** The page never moves under the ring because a control took the focus. */
const CALM = { preventScroll: true };
const KEYS = ["1", "2", "3", "4", "5", "−", "/", "⌫", "6", "7", "8", "9", "0", ".", "␣", "→"];

/** @param {any} g the game */
export class Dock {
  constructor(g) {
    this.g = g;
    this.root = el("div.dock", { id: "dock", hidden: true });
    this.rail = el("div", { id: "handles", role: "group" });
    // During a flight a phone keeps one big key under the thumb: tuck, then go on.
    this.air = /** @type {HTMLButtonElement} */ (el("button.air", { type: "button", hidden: true }));
    this.air.addEventListener("pointerdown", () => g.input.press(IN.ACT));
    for (const n of ["pointerup", "pointercancel", "pointerleave"]) this.air.addEventListener(n, () => g.input.lift(IN.ACT));
    this.air.addEventListener("click", (e) => {
      if (e.detail) return;
      g.input.press(IN.ACT);
      g.later(0.1, () => g.input.lift(IN.ACT));
    });
    this.airKey = "";
    // Tab must never scroll the ring out of its frame, in any browser.
    g.$("frame").addEventListener("scroll", () => {
      g.$("frame").scrollTop = g.$("frame").scrollLeft = 0;
    });
    g.$("frame").append(this.rail, this.root, this.air);
    this.inputs = [];
    this.handles = {};
    this.mode = "";
  }

  fly(key) {
    const k = this.g.coarse.matches ? key : "";
    if (k === this.airKey) return;
    this.airKey = k;
    this.air.hidden = !k;
    if (k) this.air.textContent = this.g.t(k);
  }

  /** Lay out the controls for an act. */
  build(act) {
    const { g } = this;
    const { desk } = g;
    this.act = act;
    this.root.textContent = "";
    this.rail.textContent = "";
    this.rail.setAttribute("aria-label", g.t("pieces"));
    this.inputs = [];
    this.handles = {};
    const btn = (cls, text, label, fn, more) => el(`button${cls}`, { type: "button", "aria-label": label, on: { click: fn }, ...more }, text);
    const field = (label, value, fn) => {
      const i = /** @type {HTMLInputElement} */ (el("input", { type: "text", "aria-label": label, value, autocomplete: "off", spellcheck: "false", inputmode: g.coarse.matches ? "none" : "text", maxlength: "9" }));
      i.addEventListener("input", () => fn(i));
      i.addEventListener("focus", () => {
        this.field = i;
        i.select();
        this.tall();
      });
      i.addEventListener("keydown", (e) => {
        if (e.code === "Enter") {
          const next = this.inputs[this.inputs.indexOf(i) + 1];
          if (next && !next.value) next.focus(CALM);
          else g.letGo();
          e.preventDefault();
        }
        e.stopPropagation();
      });
      this.inputs.push(i);
      return i;
    };

    if (act.chalk) {
      this.count = el("output", { "aria-live": "polite" }, String(desk.chalk));
      const chalk = field(g.t("chalkLabel"), String(desk.chalk), (i) => {
        const n = Number(i.value);
        if (Number.isInteger(n) && n >= 1 && n <= 12) g.chalk(n, true);
      });
      chalk.style.width = "2.2em";
      this.chalk = chalk;
      this.root.append(el("div.set", null, el("label", { "aria-hidden": "true" }, g.t("chalkIt")),
        btn(".round", "−", g.t("fewer"), () => g.chalk(desk.chalk - 1)), chalk, btn(".round", "+", g.t("moreParts"), () => g.chalk(desk.chalk + 1))));
    }
    if (act.type === "rope") {
      const rope = field(g.t("ropeLabel"), desk.ropeText, (i) => {
        desk.setRope(parse(i.value), i.value);
        i.classList.toggle("bad", !desk.rope);
      });
      this.rope = rope;
      this.root.append(el("div.set", null, el("label", { "aria-hidden": "true" }, g.t("ropeLabel")),
        btn(".round", "−", g.t("ropeLess"), () => g.pay(-1)), rope, btn(".round", "+", g.t("ropeMore"), () => g.pay(1))));
      if (act.side === 0) {
        const side = btn("", "", g.t("sideLabel"), () => {
          desk.side = -desk.side;
          paint();
          g.audio.sfx("tick");
        });
        const paint = () => {
          side.textContent = desk.side < 0 ? "◧" : "◨";
          side.setAttribute("aria-label", `${g.t("sideLabel")}: ${g.t(desk.side < 0 ? "fromLeft" : "fromRight")}`);
          side.title = g.t(desk.side < 0 ? "fromLeft" : "fromRight");
        };
        paint();
        this.root.append(side);
      }
    }
    if (act.type === "cue") {
      const row = el("div.set.cue");
      for (let i = 0; i < 4; i++) {
        const box = field(g.t("cueLabel", { n: i + 1 }), desk.cue[i], (q) => {
          desk.cue[i] = q.value;
          q.classList.toggle("bad", !!q.value && !parse(q.value));
        });
        row.append(box);
      }
      this.root.append(row);
    }
    if (act.type === "cue" || act.type === "rope") {
      const pad = el("div.keys", { role: "group", "aria-label": g.t("keypad") });
      for (const k of KEYS) {
        const b = btn("", k, k === "⌫" ? g.t("erase") : k === "→" ? g.t("nextBox") : k === "␣" ? g.t("spaceKey") : k, () => this.type(k));
        b.addEventListener("pointerdown", (e) => e.preventDefault());
        pad.append(b);
      }
      this.root.append(pad);
    }
    if (desk.slots.length)
      this.root.append(el("div.steps", null,
        btn(".round", "◀", g.t("left"), () => g.nudge(-1)), btn(".round", "▶", g.t("right"), () => g.nudge(1))));
    this.hint = btn("", g.t("hint"), g.t("hint"), () => g.giveHint());
    const go = act.type === "cue" ? "band" : act.type === "spot" ? "lights" : "letGo";
    this.go = btn(".gold.go", g.t(go), g.t(go), () => g.letGo(), { id: "go" });
    this.root.append(this.hint, this.go);

    for (const s of desk.slots) {
      const h = el("div.handle", { role: "slider", tabindex: "0", "aria-label": g.pieceName(s) });
      h.addEventListener("focus", () => g.select(s.id));
      h.addEventListener("keydown", (e) => {
        if (g.pieceKey(e)) e.stopPropagation();
      });
      this.handles[s.id] = h;
      this.rail.append(h);
    }
    this.tall();
    this.sync();
  }

  /** A key of the pad, for a phone: no on-screen keyboard to cover the ring. */
  type(k) {
    const i = this.field && this.inputs.includes(this.field) ? this.field : this.inputs[0];
    if (!i) return;
    if (k === "→") {
      const next = this.inputs[this.inputs.indexOf(i) + 1];
      if (next) next.focus(CALM);
      else {
        i.blur();
        this.tall();
      }
      return;
    }
    const all = i.selectionStart === 0 && i.selectionEnd === i.value.length;
    if (k === "⌫") i.value = all ? "" : i.value.slice(0, -1);
    else if (all || i.value.length < 9) i.value = (all ? "" : i.value) + (k === "␣" ? " " : k === "−" ? "-" : k);
    i.setSelectionRange(i.value.length, i.value.length);
    i.dispatchEvent(new Event("input"));
    this.g.audio.sfx("tick");
  }

  /** The pad is open for a cue sheet, and for a rope while its number is being typed. */
  tall() {
    const { act, g } = this;
    if (!act) return;
    const pad = act.type === "cue" || (act.type === "rope" && this.inputs.includes(/** @type {any} */ (g.shadowRoot.activeElement)));
    this.root.dataset.keys = pad && g.coarse.matches ? "1" : "0";
    this.where();
  }
  where() {
    const f = this.g.$("frame");
    f.dataset.dock = this.root.hidden ? "none" : this.root.dataset.keys === "1" ? "tall" : "row";
    // The pad may reach over the foot of the stage: the words stay above it.
    const v = this.g.view;
    const under = window.innerHeight - v.y - v.h - this.root.offsetHeight - 8;
    // On a short phone there is no room between the ring and the controls: the words hang under
    // the sign, or lie on the bare floor where an act has no close-up.
    if (v.mode === "stack" && f.dataset.dock === "row" && under < 76) f.dataset.dock = this.g.desk.slots.length ? "short" : "tall";
    if (f.dataset.dock === "tall" && v.mode === "stack") f.style.setProperty("--lift", `${Math.max(4, this.root.offsetHeight + 14 - (window.innerHeight - v.y - v.h))}px`);
  }

  show(on) {
    if (this.root.hidden === !on) return;
    this.root.hidden = this.rail.hidden = !on;
    this.where();
  }

  /** Words and values that follow the desk. */
  sync() {
    const { g } = this;
    const { desk } = g;
    for (const s of desk.slots) {
      const h = this.handles[s.id];
      if (!h) continue;
      const f = desk.at[s.id];
      const p = desk.chalk;
      const marks = Math.round(Math.abs(num(f)) * p);
      const lim = desk.act.range * p;
      const out = Math.abs(num(f)) > desk.act.range;
      h.setAttribute("aria-valuemin", "0");
      h.setAttribute("aria-valuemax", String(lim * 2));
      h.setAttribute("aria-valuenow", String(Math.max(0, Math.min(lim * 2, Math.round(num(f) * p) + lim))));
      h.setAttribute("aria-valuetext", out ? g.t("aOut") : marks ? g.t(marks === 1 ? "aMark1" : "aMark", { n: marks, p, side: g.t(f.n < 0 ? "sideL" : "sideR") }) : g.t("aZero"));
    }
    if (this.act?.chalk && this.g.shadowRoot.activeElement !== this.chalk) this.chalk.value = String(desk.chalk);
    if (this.act?.type === "rope" && this.g.shadowRoot.activeElement !== this.rope) {
      this.rope.value = desk.ropeText;
      this.rope.classList.toggle("bad", !desk.rope);
    }
  }

  /** Keep each slider over its piece, so a focus ring shows what the keys move. */
  follow() {
    const { g } = this;
    const v = g.view;
    for (const s of g.desk.slots) {
      const h = this.handles[s.id];
      if (!h) continue;
      const x = g.desk.x(s.id) * geo.u;
      const y = s.role === "bar" ? g.barY(x) : s.role === "hoop" ? g.stage.hoopY || -80 : NET_Y - 30;
      const left = Math.round(v.x + (x - g.camera.x) * g.camera.scale * v.scale);
      const top = Math.round(v.y + (y - g.camera.y) * g.camera.scale * v.scale);
      if (h.X !== left || h.Y !== top) {
        h.X = left;
        h.Y = top;
        h.style.transform = `translate(${left}px,${top}px)`;
      }
    }
  }
}
