// The Data Chase — controls on objects. A desk lists its objects each time something
// changes; here each one is a real button laid exactly over the picture, so it can be
// tapped, dragged, tabbed to and typed into. Positions are in stage units.

import { el } from "../../runtime/chrome.js";
import { TYPE_PAUSE, typeKey } from "./math.js";

export const DESKCSS = `
.desk{position:absolute;left:0;top:0;pointer-events:none;z-index:2;font-weight:700;line-height:1.2}
.desk[hidden]{display:none}
.desk>*{position:absolute;box-sizing:border-box;margin:0}
.desk button,.desk .dial{pointer-events:auto;font:inherit;display:flex;align-items:center;justify-content:center;gap:4px;text-align:center;padding:2px 4px;min-height:0;min-width:0;overflow:hidden;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.desk button:active:not(:disabled){transform:translateY(2px)}
.desk :focus-visible{outline:3px solid var(--focus);outline-offset:2px}
.desk .brass{color:#2a1a0c;background:linear-gradient(180deg,#ffe3a0,#d9a441 46%,#a8761f);border:1px solid #6d4a10;border-radius:10px;box-shadow:inset 0 1px 0 #fff4cf,0 4px 0 #5a3c0c,0 7px 12px rgba(2,13,18,.45)}
.desk .wood{color:#fff2dc;background:linear-gradient(180deg,#9a6638,#6c4222);border:1px solid #3b210f;border-radius:10px;box-shadow:inset 0 1px 0 rgba(255,226,180,.45),0 4px 0 #35200f}
.desk .paper{color:#24323f;background:linear-gradient(180deg,#fffaee,#eadfc4);border:1px solid #b8a679;border-radius:4px;box-shadow:0 4px 9px rgba(2,13,18,.4)}
.desk .paper[aria-pressed=true]{background:#f2c15b;border-color:#fff4d6}
.desk .ink{color:#f7f4ec;background:linear-gradient(180deg,#2b6f6b,#143f42);border:2px solid #7fd4cf;border-radius:8px;box-shadow:0 4px 0 #0a2628}
.desk .ink[aria-pressed=true]{background:linear-gradient(180deg,#ffe3a0,#d9a441);color:#17324d;border-color:#fff4d6;transform:translateY(3px);box-shadow:0 1px 0 #5a3c0c}
.desk .dial{color:#ffe9b8;background:linear-gradient(180deg,#02090d,#12303f 48%,#02090d);border:2px solid #c9932f;border-radius:10px;font-size:1.35em;font-variant-numeric:tabular-nums;cursor:ns-resize}
.desk .post{color:#17324d;background:radial-gradient(circle at 34% 28%,#fff2c8,#e0a93f 55%,#8b5d13);border:2px solid #fff4d6;border-radius:999px;box-shadow:0 5px 8px rgba(2,13,18,.5);cursor:ew-resize}
.desk .rail{background:transparent;border:0;cursor:pointer}
.desk .col{background:transparent;border:2px dashed rgba(247,244,236,.55);border-radius:8px 8px 0 0;align-items:flex-end;color:#f7f4ec}
.desk button:disabled{opacity:.55;cursor:default}
.desk .head{color:#f7f4ec;pointer-events:none;overflow:visible}
.desk .head h2{margin:0;font-size:1.25em;color:var(--gold);line-height:1.1}
.desk .head p{margin:2px 0 0;font-weight:400}
.desk .head .sr,.desk .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.desk .tag{color:#f7f4ec;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;text-shadow:0 1px 3px #000}
.desk .slip{pointer-events:auto;overflow:auto;background:#fffaee;color:#24323f;border-radius:6px;border-left:8px solid var(--c,#c7643f);padding:4px 10px;box-shadow:0 8px 20px rgba(2,13,18,.55);display:flex;flex-direction:column;justify-content:center}
.desk .slip.ok{--c:#1fa6a2}
.desk .slip p{margin:0}
.desk .keys{pointer-events:none;z-index:3;display:flex;justify-content:center;align-items:flex-end}
.desk .keys[data-narrow]{align-items:flex-start}
.desk .keys>div{pointer-events:auto;display:grid;grid-template-columns:repeat(4,44px);grid-auto-rows:44px;gap:3px;padding:3px;background:#0b2233;border:1px solid #c9932f;border-radius:12px;box-shadow:0 8px 24px rgba(2,13,18,.7);font-size:20px}
.desk .keys button{box-shadow:none}
.desk .keys [data-key=OK]{grid-column:1/-1}
.desk .keys[data-narrow]>div{grid-template-columns:repeat(7,44px)}
.desk .keys[data-narrow] [data-key=OK]{grid-column:span 2}
.desk [data-editing]{outline:4px solid #7fd4cf;outline-offset:1px}
@media (max-width:1000px){.frame[data-desk] .tools button span{display:none}}
.frame[data-desk] .objective,.frame[data-desk] .caption,.frame[data-desk] .prompt,.frame[data-desk] .touch,.frame[data-desk] .toast{display:none!important}
.desk .paper.tag{color:#24323f;text-shadow:none}
.desk .wood.tag{color:#fff2dc}
:host([data-contrast]) .desk .paper,:host([data-contrast]) .desk .slip{background:#fff;color:#000;border:2px solid #000}
:host([data-contrast]) .desk .keys>div,:host([data-contrast]) .desk .brass,:host([data-contrast]) .desk .wood,:host([data-contrast]) .desk .ink,:host([data-contrast]) .desk .dial{background:#000;color:#fff;border:2px solid #fff}
:host([data-contrast]) .desk [aria-pressed=true]{background:#ff0;color:#000}
`;

export class Hotspots {
  /** @param {HTMLElement} frame */
  constructor(frame) {
    this.root = el("div.desk", { hidden: true, role: "group" });
    frame.append(this.root);
    this.nodes = new Map();
    this.typed = "";
    this.typedAt = 0;
    this.pad = null;
    this.words = {};
    this.padArea = null;
  }

  clear() {
    this.closePad();
    this.root.textContent = "";
    this.nodes.clear();
  }

  /** Lay the layer over the stage (CSS px). */
  place(v, fontPx) {
    Object.assign(this.root.style, { left: `${v.x}px`, top: `${v.y}px`, width: `${v.w}px`, height: `${v.h}px`, fontSize: `${fontPx}px` });
    this.W = v.W;
    this.H = v.H;
  }

  /** Stage units under a pointer. */
  at(e) {
    const r = this.root.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * this.W, y: ((e.clientY - r.top) / r.height) * this.H };
  }

  sync(list) {
    const seen = new Set();
    for (const s of list) {
      seen.add(s.id);
      let node = this.nodes.get(s.id);
      if (!node) node = this.make(s);
      node.spec = s;
      const e = node.el;
      Object.assign(e.style, {
        left: `${(s.x / this.W) * 100}%`,
        top: `${(s.y / this.H) * 100}%`,
        width: `${(s.w / this.W) * 100}%`,
        height: `${(s.h / this.H) * 100}%`,
      });
      const cls = s.cls || "brass";
      if (e.className !== cls) e.className = cls;
      if (s.html !== undefined) {
        if (node.html !== s.html) e.innerHTML = node.html = s.html;
      } else if (node.html !== s.text) e.textContent = node.html = s.text ?? "";
      if (s.label) e.setAttribute("aria-label", s.label);
      if (s.pressed !== undefined) e.setAttribute("aria-pressed", String(!!s.pressed));
      if (e.tagName === "BUTTON") e.disabled = !!s.disabled;
      if (s.kind === "dial" || s.kind === "post") {
        if (s.value === null) e.removeAttribute("aria-valuenow");
        else e.setAttribute("aria-valuenow", String(s.value));
        e.setAttribute("aria-valuetext", s.value === null ? s.empty : String(s.value));
      }
      // Kept in list order, so Tab walks the desk the way it reads.
      if (this.root.children[seen.size - 1] !== e) this.root.insertBefore(e, this.root.children[seen.size - 1] || null);
    }
    for (const [id, node] of this.nodes)
      if (!seen.has(id)) {
        node.el.remove();
        this.nodes.delete(id);
      }
    if (this.pad) {
      const node = this.nodes.get(this.pad.id);
      if (!node || node.spec.disabled) this.closePad();
      else {
        this.layPad();
        // A point just typed has no value of its own yet: the dial still shows it.
        if (this.typed.endsWith(".")) {
          node.el.textContent = this.typed;
          node.html = null;
        }
      }
    }
  }

  make(s) {
    const tags = { head: "div", tag: "div", slip: "div", dial: "div" };
    const e = document.createElement(tags[s.kind] || "button");
    if (e.tagName === "BUTTON") e.type = "button";
    const node = { el: e, spec: s, html: null };
    this.nodes.set(s.id, node);
    e.dataset.id = s.id;
    if (s.kind === "slip") e.setAttribute("role", "status");
    if (s.kind === "dial" || s.kind === "post") {
      e.setAttribute("role", "slider");
      e.tabIndex = 0;
      e.setAttribute("aria-valuemin", String(s.min));
      e.setAttribute("aria-valuemax", String(s.max));
      this.slider(node);
    } else
      e.addEventListener("click", () => {
        node.spec.tap?.();
      });
    if (s.kind === "rail") {
      e.tabIndex = -1;
      this.slider(node);
    }
    return node;
  }

  type(node, key, idle) {
    const s = node.spec;
    this.typed = typeKey(this.typed, key, { max: s.max, value: s.value, idle });
    const v = Number.parseFloat(this.typed);
    // Typed values are kept as typed, never rounded to the dial's step.
    s.set(Number.isNaN(v) ? null : v);
  }

  /** Number keys beside the desk, writing straight onto one dial. */
  openPad(node) {
    this.closePad();
    const s = node.spec;
    const box = el("div.keys");
    const keys = el("div", { role: "group" });
    keys.setAttribute("aria-label", s.label);
    this.typed = "";
    let fresh = true;
    for (const k of ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "Backspace", "OK"]) {
      const b = el("button.brass", { type: "button" }, k === "Backspace" ? "⌫" : k === "OK" ? "✓" : k);
      b.dataset.key = k;
      if (k === "Backspace") b.setAttribute("aria-label", this.words.del);
      if (k === "OK") b.setAttribute("aria-label", this.words.done);
      b.addEventListener("click", () => {
        if (k === "OK") return this.closePad();
        this.type(node, k, false);
        fresh = false;
      });
      // The first digit replaces what the dial held.
      b.addEventListener("pointerdown", () => {
        if (fresh) this.typed = "";
      });
      keys.append(b);
    }
    box.append(keys);
    this.root.append(box);
    node.el.dataset.editing = "";
    this.pad = { id: s.id, box };
    this.layPad();
  }

  layPad() {
    const a = this.padArea;
    const box = this.pad.box;
    box.toggleAttribute("data-narrow", !!a.narrow);
    Object.assign(box.style, {
      left: `${(a.x / this.W) * 100}%`,
      top: `${(a.y / this.H) * 100}%`,
      width: `${(a.w / this.W) * 100}%`,
      height: `${(a.h / this.H) * 100}%`,
    });
  }

  closePad() {
    if (this.pad) delete this.nodes.get(this.pad.id)?.el.dataset.editing;
    this.pad?.box.remove();
    this.pad = null;
    this.typed = "";
  }

  /** Dials turn (drag up and down), posts slide along their rail; both take arrows and typed digits. */
  slider(node) {
    const e = node.el;
    let from = null;
    const snap = (v) => {
      const s = node.spec;
      return Math.max(s.min, Math.min(s.max, Math.round(v / s.step) * s.step));
    };
    const set = (v) => node.spec.set(v === null ? null : Math.round(snap(v) * 100) / 100);
    const along = (ev) => {
      const s = node.spec;
      set(s.min + ((this.at(ev).x - s.line.x) / s.line.w) * (s.max - s.min));
    };
    e.addEventListener("pointerdown", (ev) => {
      if (node.spec.disabled) return;
      ev.preventDefault();
      e.focus({ preventScroll: true });
      e.setPointerCapture?.(ev.pointerId);
      this.typed = "";
      from = { y: ev.clientY, v: node.spec.value, moved: false };
      if (node.spec.line) along(ev);
    });
    e.addEventListener("pointermove", (ev) => {
      if (!from) return;
      if (node.spec.line) return along(ev);
      const steps = Math.round((from.y - ev.clientY) / 9);
      if (steps) {
        from.moved = true;
        set((from.v ?? node.spec.min) + steps * node.spec.step);
      }
    });
    // A finger that taps a dial without turning it gets number keys: no long run of taps.
    e.addEventListener("pointerup", (ev) => {
      if (from && !from.moved && !node.spec.line && ev.pointerType !== "mouse") this.openPad(node);
    });
    for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) e.addEventListener(n, () => (from = null));
    e.addEventListener("focus", () => (this.typed = ""));
    e.addEventListener("keydown", (ev) => {
      const s = node.spec;
      if (s.disabled || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      const dir = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[ev.key];
      if (dir) {
        this.typed = "";
        set(s.value === null ? (dir > 0 ? s.min : s.max) : s.value + dir * s.step);
      } else if (/^[0-9.,]$/.test(ev.key) || ev.key === "Backspace") {
        this.type(node, ev.key, ev.timeStamp - this.typedAt > TYPE_PAUSE);
        this.typedAt = ev.timeStamp;
      } else if (ev.key === "Enter" || ev.key === "Escape") {
        // The number is finished: the next digit starts a new one.
        this.typed = "";
        if (!this.pad) return;
        this.closePad();
      } else return;
      ev.preventDefault();
      ev.stopPropagation();
    });
  }
}
