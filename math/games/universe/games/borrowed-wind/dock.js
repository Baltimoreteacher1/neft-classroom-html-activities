// Borrowed Wind — the controls a student touches: one box per value, the plumb line or the
// chalk, hint and Let go; a number pad for a touch screen; and big keys while in the air.

import { el } from "../../runtime/chrome.js";
import { IN } from "../../runtime/sim.js";
import { hasShape, isRocky, needsPlumb } from "./acts.js";
import { sails } from "./shapes.js";

export const DOCKCSS = `
.frame .touch{display:none!important}
.dock{position:absolute;right:1.1cqw;bottom:1.1cqw;display:flex;align-items:flex-end;justify-content:flex-end;gap:9px;flex-wrap:wrap;max-width:62cqw;z-index:2}
.dock[hidden],.air[hidden],.steer[hidden]{display:none}
.dock button{padding:4px 12px;font-size:17px}
.dock .round{padding:0;width:44px;min-width:44px;font-size:22px;line-height:1}
.dock .ten{font-size:16px}
.dock .go{min-height:54px;padding:6px 24px;font-size:21px}
.dock .set{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 5px;background:linear-gradient(180deg,rgba(18,52,74,.95),rgba(7,27,38,.95));border:1px solid rgba(233,198,122,.5);border-radius:14px;padding:4px 8px 6px}
.dock .set.on{border-color:#ffd98a;box-shadow:0 0 0 1px #ffd98a}
.dock .set .name{flex:1 0 100%;width:0;text-align:center;white-space:nowrap;font-weight:700;font-size:15px;line-height:1.15;color:var(--cream)}
.dock input{font:inherit;font-weight:700;font-size:21px;width:3.1em;height:44px;text-align:center;color:#ffe9b8;background:#061b27;border:2px solid #c9932f;border-radius:10px;padding:2px}
.dock input.bad{border-color:#ffb08f;border-style:dashed}
.dock .keys{display:none}
.dock .keys button{padding:0;min-width:0;font-size:20px;min-height:44px}
.air{position:absolute;right:1.1cqw;bottom:14px;min-height:58px;min-width:230px;font-size:21px;z-index:3}
.frame[data-view=stack] .air{left:8px;right:8px;bottom:12px}
.steer{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-between;padding:10px;gap:10px;z-index:2;pointer-events:none}
.steer button{pointer-events:auto;min-height:72px;flex:0 1 46%;font-size:18px;touch-action:none;user-select:none;-webkit-user-select:none}
.frame[data-view=side] .steer button{flex:0 0 128px;min-height:96px}
.frame[data-view=side] .steer{padding:6px}
.frame[data-view=stack] .objective small{font-size:14px}
.frame[data-view=stack] .titleblock .levels{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.frame[data-view=stack] .titleblock .levels button{font-size:14px;line-height:1.15;padding:3px 6px;min-height:44px}
.frame[data-view=stack] .veil.title{background:linear-gradient(180deg,rgba(7,27,38,.96) 0,rgba(7,27,38,.9) 22%,rgba(7,27,38,0) 33%,rgba(7,27,38,0) 50%,rgba(7,27,38,.95) 60%)}
.frame[data-view=wide] .caption{justify-self:start;max-width:36cqw;margin-bottom:0}
.frame[data-view=wide][data-dock=none] .caption{max-width:46cqw}
.frame[data-view=wide] .toast{left:auto;right:1.2cqw;top:13%;transform:none}
.frame[data-view=stack] .toast{top:calc(var(--sy) + 8px)}
.frame[data-view=stack][data-card="1"] .toast{top:calc(var(--sy) + 138px)}
.frame[data-view=stack] .dock,.frame[data-view=side] .dock{gap:7px}
.frame[data-view=stack] .dock{left:8px;right:8px;bottom:8px;max-width:none;justify-content:center}
.frame[data-view=stack] .dock .go{flex:1 1 auto;min-height:48px}
.frame[data-view=stack] .dock .aid{min-height:48px}
.frame[data-view=stack] .dock .set{flex:1 1 auto;padding:4px 4px 6px}
.frame[data-view=stack] .dock .set.short{flex:1 1 44%;min-width:164px}
.frame[data-view=stack] .dock input{width:2.7em}
.frame[data-view=stack] .dock[data-keys="1"] .keys{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;flex-basis:100%}
.frame[data-view=stack] .dock[data-keys="1"] .aid{display:none}
.frame[data-view=stack] .hud>.caption#caption{font-size:16px;margin:4px 8px;padding:6px 10px}
.frame[data-view=stack][data-dock=tall] .hud>.caption#caption{grid-area:2/1/3/3;align-self:end;margin-bottom:var(--lift,4px)}
.frame[data-view=stack] .caption svg{width:36px;height:36px}
.frame[data-view=stack] .hud{grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective{min-width:0}
.frame[data-view=side] .dock{right:4px;bottom:4px;max-width:calc(100% - 12px)}
.frame[data-view=side] .hud>.caption#caption{top:4px;bottom:auto;padding:4px 12px}
.frame[data-view=side] .caption svg{width:32px;height:32px}
.frame[data-view=side] .dock[data-keys="1"] .keys{display:grid;grid-template-columns:repeat(12,1fr);gap:4px;flex-basis:100%;order:-1}
.frame[data-view=side] .dock .go{min-height:46px}
.frame[data-view=side] .toast{top:36%}
`;

const CALM = { preventScroll: true };
const KEYS = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", "."];

/** @param {any} g the game */
export class Dock {
  constructor(g) {
    this.g = g;
    this.root = el("div.dock", { id: "dock", hidden: true });
    this.air = /** @type {HTMLButtonElement} */ (el("button.air.gold", { type: "button", hidden: true }));
    this.air.addEventListener("click", () => {
      g.tap();
      g.canvas.focus(CALM);
    });
    this.steer = el("div.steer", { hidden: true });
    this.pads = [IN.LEFT, IN.RIGHT].map((bit) => {
      const b = el("button", { type: "button" });
      b.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        g.input.press(bit);
      });
      for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, () => g.input.lift(bit));
      this.steer.append(b);
      return b;
    });
    this.airKey = "";
    this.flying = false;
    g.$("frame").addEventListener("scroll", () => {
      g.$("frame").scrollTop = g.$("frame").scrollLeft = 0;
    });
    g.$("frame").append(this.root, this.steer, this.air);
    this.boxes = {};
    this.sets = {};
  }

  /** What the air offers: the furl cord, "go on", or two keys to lean with. */
  fly(key, steer) {
    if (key !== this.airKey) {
      this.airKey = key;
      this.air.hidden = !key;
      if (key) this.air.textContent = this.g.t(key);
      if (key === "furl" || key === "opened") this.air.focus(CALM);
    }
    const s = steer && this.g.coarse.matches;
    if (s === this.flying) return;
    this.flying = s;
    this.steer.hidden = !s;
    if (s) ["back_", "fwd"].forEach((k, i) => (this.pads[i].textContent = `${i ? "" : "◀ "}${this.g.t(k)}${i ? " ▶" : ""}`));
  }

  build(act) {
    const { g } = this;
    const { desk } = g;
    this.act = act;
    this.root.textContent = "";
    this.boxes = {};
    this.sets = {};
    this.field = null;
    const btn = (cls, text, label, fn, more) => el(`button${cls}`, { type: "button", "aria-label": label, on: { click: fn }, ...more }, text);
    for (const f of desk.fields) {
      const name = g.fieldName(f.id);
      const unit = f.kind === "ft" ? g.t("unitFt") : f.kind === "links" ? g.t("unitLinks") : "";
      const i = /** @type {HTMLInputElement} */ (el("input", { type: "text", "aria-label": unit ? `${name} (${unit})` : name, value: desk.text(f.id), autocomplete: "off", spellcheck: "false", inputmode: g.coarse.matches ? "none" : "decimal", maxlength: "5" }));
      i.addEventListener("input", () => {
        i.classList.toggle("bad", !desk.type(f.id, i.value));
        g.select(f.id);
      });
      i.addEventListener("focus", () => {
        this.field = i;
        i.select();
        g.select(f.id);
        this.tall();
      });
      i.addEventListener("blur", () => setTimeout(() => this.tall(), 60));
      i.addEventListener("keydown", (e) => {
        if (e.code === "Enter") {
          const all = Object.values(this.boxes);
          const next = all[all.indexOf(i) + 1];
          if (next) next.focus(CALM);
          else g.letGo();
          e.preventDefault();
        } else if (e.code === "ArrowUp" || e.code === "ArrowDown") {
          g.nudge(e.code === "ArrowUp" ? 1 : -1, e.shiftKey, f.id);
          i.value = desk.text(f.id);
          e.preventDefault();
        }
        if (e.code !== "Escape") e.stopPropagation();
      });
      this.boxes[f.id] = i;
      const step = (text, d, big, key) => btn(big ? ".round.ten" : ".round", text, `${name}: ${g.t(key)}`, () => {
        g.select(f.id);
        g.nudge(d, big, f.id);
      });
      const box = el(f.kind === "links" ? "div.set" : "div.set.short", { role: "group", "aria-label": name }, el("span.name", { "aria-hidden": "true" }, unit ? `${name} (${unit})` : name),
        f.kind === "links" ? step("−10", -1, true, "lessTen") : "", step("−", -1, false, "less"), i, step("+", 1, false, "more"), f.kind === "links" ? step("+10", 1, true, "moreTen") : "");
      this.sets[f.id] = box;
      this.root.append(box);
    }
    if (hasShape(act)) {
      const b = btn(".aid", "", "", () => {
        desk.set.tri = desk.set.tri ? 0 : 1;
        g.audio.sfx("paper", 0.6);
        name();
      });
      const name = () => {
        const s = g.t(desk.set.tri ? "shapeTri" : "shapeRect");
        b.textContent = `${desk.set.tri ? "△" : "▭"} ${s}`;
        b.title = s;
        b.setAttribute("aria-label", s);
      };
      name();
      this.root.append(b);
    }
    this.plumb = null;
    if (needsPlumb(act)) {
      this.plumb = btn(".aid", g.t("plumb"), g.t("plumb"), () => g.dropPlumb());
      this.root.append(this.plumb);
    }
    if (sails(act, desk.set)[0].cut) this.root.append(btn(".aid", g.t("chalk"), g.t("chalk"), () => g.chalk()));
    const pad = el("div.keys", { role: "group", "aria-label": g.t("keypad"), "data-keys": "" });
    for (const k of KEYS) {
      const b = btn("", k, k === "⌫" ? g.t("erase") : k, () => this.type(k));
      b.addEventListener("pointerdown", (e) => e.preventDefault());
      pad.append(b);
    }
    this.hint = btn(".aid", g.t("hint"), g.t("hint"), () => g.giveHint());
    this.go = btn(".gold.go", g.t("letGo"), g.t("letGo"), () => g.letGo(), { id: "go" });
    this.root.append(pad, this.hint, this.go);
    this.tall();
    this.sync();
  }
  type(k) {
    const i = this.field;
    if (!i) return;
    const all = i.selectionStart === 0 && i.selectionEnd === i.value.length;
    if (k === "⌫") i.value = all ? "" : i.value.slice(0, -1);
    else if (all || i.value.length < 5) i.value = (all ? "" : i.value) + k;
    i.setSelectionRange(i.value.length, i.value.length);
    i.dispatchEvent(new Event("input"));
    this.g.audio.sfx("tick");
  }
  /** The pad is open only while a number is being typed on a touch screen. */
  tall() {
    const { g } = this;
    const on = g.coarse.matches && Object.values(this.boxes).includes(/** @type {any} */ (g.shadowRoot.activeElement));
    this.root.dataset.keys = on ? "1" : "0";
    this.where();
  }
  where() {
    const f = this.g.$("frame");
    const v = this.g.view;
    this.low = 0;
    let at = this.root.hidden ? "none" : "row";
    if (v.mode === "stack" && !this.root.hidden) {
      // Words go between the picture and the controls; with no room there, over the stones.
      const under = window.innerHeight - v.y - v.h - this.root.offsetHeight - 8;
      if (under < 84) {
        at = "tall";
        const lift = Math.max(4, this.root.offsetHeight + 14 - (window.innerHeight - v.y - v.h));
        f.style.setProperty("--lift", `${lift}px`);
        this.low = (lift + 72) / v.scale;
      }
    }
    // On a phone held sideways the number pad covers the quay: the picture moves up.
    if (v.mode === "side" && this.root.dataset.keys === "1" && !this.root.hidden) this.low = 34 + 56 / v.scale;
    f.dataset.dock = at;
    f.dataset.card = this.act && isRocky(this.act) && !this.root.hidden ? "1" : "0";
  }
  show(on) {
    if (this.root.hidden === !on) return;
    this.root.hidden = !on;
    this.where();
  }
  sync() {
    const { desk, shadowRoot } = this.g;
    for (const f of desk.fields) {
      const i = this.boxes[f.id];
      if (!i) continue;
      if (shadowRoot.activeElement !== i) {
        i.value = desk.text(f.id);
        i.classList.remove("bad");
      }
      this.sets[f.id].classList.toggle("on", desk.fields.length > 1 && desk.sel === f.id);
    }
  }
}
