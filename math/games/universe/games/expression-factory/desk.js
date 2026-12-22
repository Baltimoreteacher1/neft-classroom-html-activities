// Expression Factory — the packing desk: the native controls beside the picture.
// Everything a finger can do in the scene can be done here with a keyboard.

import { el } from "../../runtime/chrome.js";
import { action } from "../../runtime/controls.js";
import { shelfOf } from "./levels.js";
import { round } from "./rules.js";
import { DESK } from "./place.js";

export const CSS = `
.desk{position:absolute;display:flex;flex-direction:column;gap:9px;overflow:auto;color:#3a1d0e;background:linear-gradient(180deg,#fff8e6,#fbe8c4);border:2px solid #b9782a;border-top:6px solid #c4552e;border-radius:18px;padding:12px;box-shadow:0 8px 22px rgba(60,24,8,.35)}
.frame[data-view=wide] .desk,.frame[data-view=side] .desk{right:calc((100% - var(--sx) - var(--sw)) + 8px);bottom:10px;width:max(230px,calc(var(--sw)*${(DESK - 8) / 960}));max-height:calc(var(--sh) - 150px)}
.frame[data-view=side] .desk{right:8px;bottom:6px;width:300px;max-height:calc(var(--vh) - 74px);padding:8px;gap:6px}
.frame[data-view=stack] .desk{left:0;right:0;bottom:0;min-height:calc(var(--vh) - var(--sy) - var(--sh));max-height:calc(var(--vh) - var(--sy) - 200px);border-radius:16px 16px 0 0;border-width:6px 0 0;padding:8px;gap:7px;justify-content:center}
.desk p{margin:0;font-size:16px;line-height:1.3}
.desk .bad{font-weight:700;color:#8a2f12;background:#ffe3cf;border-radius:10px;padding:6px 10px}
.desk .steps{display:grid;gap:6px}
.desk .step{display:grid;grid-template-columns:1fr 44px 34px 44px;gap:4px;align-items:center;font-weight:700;font-size:16px}
.desk .step.on span{color:#a3401b}
.desk .step output{text-align:center;font-size:21px;font-variant-numeric:tabular-nums}
.desk .step button{padding:0;font-size:22px;border-radius:50%;width:44px;height:44px}
.frame:not([data-view=wide]) .desk .steps{grid-template-columns:repeat(auto-fit,minmax(114px,1fr));gap:4px}
.frame:not([data-view=wide]) .desk .steps:has(.step:nth-child(4)){grid-template-columns:1fr 1fr;gap:4px 12px}
.frame:not([data-view=wide]) .desk .steps .step{font-size:14px;line-height:1.1;grid-template-columns:44px 26px 44px;gap:0 1px;justify-content:center}
.frame:not([data-view=wide]) .desk .steps .step span{grid-column:1/4;text-align:center}
.frame:not([data-view=wide]) .desk .steps:has(.step:nth-child(4)) .step{grid-template-columns:1fr 44px 26px 44px}
.frame:not([data-view=wide]) .desk .steps:has(.step:nth-child(4)) .step span{grid-column:auto;text-align:left}
.frame:not([data-view=wide]) .desk .line:has(>span+input){grid-template-columns:auto 1fr;gap:6px 10px;align-items:center}
.frame:not([data-view=wide]) .desk .line .pads{grid-column:1/-1}
.frame:not([data-view=wide]) .desk .pair label{grid-template-columns:auto 1fr;align-items:center;gap:6px}
@media(min-width:600px){.frame[data-view=stack] .desk .steps:has(.step:nth-child(4)){grid-template-columns:repeat(4,1fr)}}
.desk .said{font-weight:700;border-left:4px solid #0f6f78;padding:1px 0 1px 9px;line-height:1.25}
.desk .line{display:grid;gap:4px;font-weight:700;font-size:15px}
.desk input{font:inherit;font-weight:700;font-size:25px;width:100%;min-width:0;min-height:50px;text-align:center;color:#3a1d0e;background:#fffefa;border:2px solid #a3401b;border-radius:12px;padding:2px 6px;box-shadow:inset 0 2px 4px rgba(90,40,10,.18)}
.desk input:focus-visible,.desk button:focus-visible{outline:3px solid #0f6f78;outline-offset:2px}
.desk .pads{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.desk .pads button{padding:0;min-width:0;font-size:20px}
.desk .pads.full{grid-template-columns:repeat(8,1fr);gap:3px}
.frame[data-view=side] .desk .pads.full{grid-template-columns:repeat(6,1fr)}
.frame[data-view=side] .desk .pads{gap:3px}
.desk .tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.desk .tabs button{padding:6px 4px;font-size:15px;line-height:1.1}
.desk [aria-pressed=true]{background:linear-gradient(180deg,#0f6f78,#0b545c);border-color:#083f45;color:#fff;outline:3px solid #f2b84b;outline-offset:0}
.desk .pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.desk .pair label{display:grid;gap:2px;text-align:center;font-weight:700;font-size:15px}
.desk .belt{display:grid;gap:6px}
.desk .belt div{display:flex;gap:6px}
.desk .belt button{flex:1;padding:4px 8px;font-size:15px}
.frame[data-view=side] .desk .belt{grid-template-columns:1fr 1fr}
.frame[data-view=stack] .desk .belt{grid-auto-flow:column;grid-auto-columns:1fr}
.frame[data-view=stack] .desk .belt button{padding:2px 4px;font-size:14px;line-height:1.1}
.desk .gold{min-height:50px;font-size:18px}
.desk .hintbox{border-left:5px solid #0f6f78;background:#e4f3ef;border-radius:4px 10px 10px 4px;padding:6px 10px}
.frame:has(.desk:not([hidden]))[data-view=wide] .caption{grid-area:1/2;align-self:start;justify-self:end;margin-top:calc(44px + 1.2cqw);width:calc(var(--sw)*${(DESK - 8) / 960});max-width:none;font-size:clamp(15px,1.3cqw,18px);pointer-events:none}
.frame[data-view=wide] .hud{grid-template-columns:1fr calc(var(--sw)*${(DESK - 8) / 960})}
.frame[data-view=wide] .tools{justify-content:flex-end}
.caption #line{flex:1}
.caption #who{display:none}
.frame[data-view=stack] .hud{pointer-events:none;grid-template-columns:minmax(0,1fr) auto}
.frame[data-view=stack] .objective,.frame[data-view=stack] .objective *{min-width:0;white-space:normal}
.frame[data-view=stack] .objective{font-size:16px;line-height:1.2;padding:4px 10px}
.frame[data-view=stack]:has(.desk:not([hidden])) #caption{display:none}
.frame[data-view=side] .hud>.caption#caption{pointer-events:none;top:4px;bottom:auto;left:auto;right:58px;transform:none;width:198px;max-width:none;box-sizing:border-box;padding:4px 8px;border-radius:12px;font-size:14px;line-height:1.2;animation:none}
.frame[data-view=side] #caption svg{display:none!important}
.objective small{font-size:max(14px,.76em)}
.frame .objective{align-self:start}
.tools button{font-size:max(14px,1.1cqw)}
.frame[data-view=wide] .toast{left:auto;right:16px;top:76px;transform:none;animation:none}
.lessons{margin:.9em 0 .5em}
.titleblock .lessons button,.titleblock .levels button{padding:6px 12px}
.titleblock [aria-pressed=true]{border-color:#ffe2a0;box-shadow:0 0 0 2px #f2b84b}
:host([data-contrast]) .desk{background:#000;color:#fff;border-color:#fff}
:host([data-contrast]) .desk input{background:#000;color:#fff;border-color:#fff}
:host([data-contrast]) .desk .bad,:host([data-contrast]) .desk .hintbox{background:#000;color:#fff;border:1px solid #fff}
:host([data-contrast]) .desk .step.on span{color:#ffd166}
:host([data-contrast]) .desk [aria-pressed=true]{background:#ffd166;color:#000}
`;

const PAD = ["1", "2", "3", "4", "5", "+", "(", "⌫", "6", "7", "8", "9", "0", "−", ")", "x"];
const PAD6 = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0", "x", "+", "−", "(", ")"];
const DIGITS = ["1", "2", "3", "4", "5", "⌫", "6", "7", "8", "9", "0"];
const MARKS = ["x", "+", "−", "(", ")", "⌫"];
const GO = { pack: "goPack", eval: "goEval", weigh: "goWeigh", twin: "goTwin", fill: "goFill", share: "goShare", sort: "goSort" };
const KEY = { box: "a", one: "b", cup: "c", tray: "k" };

export class Desk {
  /** @param {any} g the game */
  constructor(g) {
    this.g = g;
    this.node = el("section.desk", { id: "desk", hidden: true });
    /** What is typed and not sent. */
    this.draft = {};
    this.claim = "";
    this.note = "";
    this.hint = false;
    this.picked = -1;
    this.typing = false;
    this.last = null;
    this.out = {};
  }
  fresh() {
    this.draft = {};
    this.claim = "";
    this.note = "";
    this.hint = false;
    this.picked = -1;
    this.typing = false;
  }
  /** A small screen: the keys show only while a field is being filled. */
  phone() {
    return this.g.view.mode !== "wide";
  }

  /** What would be sent now. */
  answer() {
    const k = round(this.g.world).kind;
    const num = (key) => (/^\d{1,3}$/.test(this.draft[key] || "") ? Number(this.draft[key]) : null);
    if (k === "eval") return { n: this.g.world.n };
    if (k === "weigh") return { claim: this.claim, a: num("a"), b: num("b"), l: num("l"), r: num("r") };
    return { label: this.draft.label || "" };
  }

  build() {
    const { g, node } = this;
    const w = g.world;
    const held = g.shadowRoot.activeElement?.dataset?.k;
    node.textContent = "";
    node.setAttribute("aria-label", g.t("desk"));
    this.out = {};
    const add = (...kids) => node.append(...kids.filter(Boolean));
    if (w.phase === "show") {
      add(this.words());
      const b = action(g.t("goSkip"), () => g.act({ type: "skip" }));
      b.dataset.k = "go";
      add(b);
    } else if (w.phase === "judged" && w.res.ok) {
      add(this.words());
      const b = action(g.t(w.at + 1 < w.rounds.length ? "goNext" : "goLast"), () => g.act({ type: "next" }), ".gold");
      b.dataset.k = "go";
      add(b);
    } else {
      const r = round(w);
      const brief = this.phone() && this.typing;
      if (this.note) add(el("p.bad", { role: "status" }, this.note));
      else if (!brief) add(this.words());
      if (r.kind === "eval") add(this.counter());
      else if (r.kind === "weigh") add(this.weigher(w));
      else {
        if (!brief) add(r.kind === "sort" ? this.belt(w) : this.steps(w));
        add(this.label());
      }
      const go = action(g.t(GO[r.kind]), () => g.commit(), ".gold");
      go.dataset.k = "go";
      const hint = w.misses && !brief ? this.hinter(r) : null;
      if (hint && this.phone() && !this.hint) add(el("div.pair", null, hint, go));
      else add(hint, go);
    }
    const again = held && node.querySelector(`[data-k="${held}"]`);
    if (again) again.focus({ preventScroll: true });
    else if (held && g.mode === "play") (node.querySelector("[data-k=go]") || g.canvas).focus({ preventScroll: true });
  }

  /** On a phone the spoken line stands here, where it covers nothing. The caption stays the live text. */
  words() {
    return this.g.view.mode === "stack" && this.g.spoken ? el("p.said", { "aria-hidden": "true" }, this.g.spoken) : null;
  }
  /** Something was said: change the line without touching the fields. */
  hear() {
    const p = this.node.querySelector(".said");
    if (p) p.textContent = this.g.spoken;
    else if (this.g.view.mode === "stack" && this.g.mode === "play" && !this.typing && !this.note) this.node.prepend(/** @type {any} */ (this.words()));
  }

  /** Numbers changed in the scene: write them without rebuilding the desk. */
  sync() {
    const { g } = this;
    const w = g.world;
    if (this.out.n && g.shadowRoot.activeElement !== this.out.n) this.out.n.value = w.n ?? "";
    if (this.out.x) this.out.x.textContent = w.x ?? "?";
    if (this.out.proof) this.out.proof.textContent = this.proofText(w);
    shelfOf(w).forEach((t, i) => {
      const o = this.out[t];
      if (!o) return;
      o.textContent = String(w.cart[KEY[t]]);
      o.parentNode.classList.toggle("on", i === w.sel);
    });
  }

  steps(w) {
    const { g } = this;
    return el(
      "div.steps",
      null,
      shelfOf(w).map((t, i) => {
        const what = g.t(t);
        const out = (this.out[t] = el("output", null, String(w.cart[KEY[t]])));
        const b = (d, glyph, key) =>
          el("button", { type: "button", "data-k": `${t}${d}`, "aria-label": g.t(key, { what }), on: { click: () => g.act({ type: "cart", item: t, v: g.world.cart[KEY[t]] + d }) } }, glyph);
        return el(`div.step${i === w.sel ? ".on" : ""}`, null, el("span", null, what), b(-1, "−", "takeOne"), out, b(1, "+", "addOne"));
      }),
    );
  }

  entry(key, name, max, clean, on) {
    const { g } = this;
    const node = el("input", {
      type: "text",
      inputmode: this.phone() && g.coarse.matches ? "none" : clean === "digits" ? "numeric" : "text",
      autocomplete: "off",
      autocapitalize: "off",
      spellcheck: "false",
      maxlength: String(max),
      "aria-label": name,
      "data-k": key,
      value: this.draft[key] ?? "",
      on: {
        input: () => {
          node.value = clean === "digits" ? node.value.replace(/\D/g, "") : node.value.replace(/[^\dxX+\-−–*×·() ]/g, "");
          this.draft[key] = node.value;
          on?.(node.value);
        },
        focus: () => {
          this.last = node;
          if (!this.typing && this.phone()) {
            this.typing = true;
            this.build();
          }
        },
        keydown: (e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          g.commit();
        },
      },
    });
    return node;
  }

  label() {
    const { g } = this;
    const input = this.entry("label", g.t("labelField"), 30, "label", () => g.typed());
    this.last = input;
    const phone = this.phone();
    return el("div.line", null, el("span", { "aria-hidden": "true" }, g.t("labelField")), input, phone ? (this.typing ? this.pad(g.view.mode === "side" ? PAD6 : PAD, ".full") : null) : this.pad(MARKS));
  }

  pad(keys, cls = "") {
    const { g } = this;
    return el(
      `div.pads${cls}`,
      { role: "group", "aria-label": g.t("keys") },
      keys.map((c) =>
        el("button", { type: "button", "aria-label": c === "⌫" ? g.t("erase") : c, on: { pointerdown: (e) => e.preventDefault(), click: () => this.press(c) } }, c),
      ),
    );
  }
  press(c) {
    const n = this.last;
    if (!n?.isConnected) return;
    let s = n.value;
    let p = n.selectionStart ?? s.length;
    const q = n.selectionEnd ?? p;
    if (c === "⌫") {
      const from = p === q ? Math.max(0, p - 1) : p;
      s = s.slice(0, from) + s.slice(q);
      p = from;
    } else if (s.length < Number(n.maxLength)) {
      s = s.slice(0, p) + c + s.slice(q);
      p++;
    }
    n.value = s;
    n.dispatchEvent(new Event("input"));
    n.setSelectionRange(p, p);
    this.g.audio.sfx("tick");
  }

  counter() {
    const { g } = this;
    const input = this.entry("n", g.t("numField"), 2, "digits", (v) => g.act({ type: "room", n: v === "" ? 0 : Number(v) }, true));
    input.value = g.world.n ?? "";
    this.out.n = input;
    this.last = input;
    const b = (d, glyph, key) =>
      el("button", { type: "button", "data-k": `n${d}`, "aria-label": g.t(key, { what: g.t("numField") }), on: { click: () => g.act({ type: "room", n: (g.world.n ?? 0) + d }) } }, glyph);
    return el(
      "div.line",
      null,
      el("span", { "aria-hidden": "true" }, g.t("numField")),
      el("div", { style: "display:grid;grid-template-columns:48px 1fr 48px;gap:8px" }, b(-1, "−", "takeOne"), input, b(1, "+", "addOne")),
      this.phone() && this.typing ? this.pad(DIGITS) : null,
    );
  }

  proofText(w) {
    return w.x === null ? this.g.t("proofNoX") : this.g.t("proofDiffer", { x: w.x });
  }
  weigher(w) {
    const { g } = this;
    const out = (this.out.x = el("output", null, String(w.x ?? "?")));
    const b = (d, glyph, key) =>
      el("button", { type: "button", "data-k": `x${d}`, "aria-label": g.t(key, { what: "x" }), on: { click: () => g.act({ type: "slide", x: (g.world.x ?? -d) + d }) } }, glyph);
    const tab = (id, key) =>
      el(
        "button",
        {
          type: "button",
          "data-k": id,
          "aria-pressed": String(this.claim === id),
          on: {
            click: () => {
              this.claim = id;
              this.note = "";
              this.build();
            },
          },
        },
        g.t(key),
      );
    const field = (key, name) => el("label", null, el("span", null, g.t(name)), this.entry(key, g.t(name), 3, "digits"));
    const same = this.claim === "same";
    const phone = this.phone();
    const box = el(
      "div.line",
      null,
      // With a claim chosen a phone has room for the fields only; x still slides in the picture.
      phone && this.claim ? null : el("div.step", null, el("span", null, g.t("xField")), b(-1, "−", "takeOne"), out, b(1, "+", "addOne")),
      phone && this.typing ? null : el("div.tabs", null, tab("same", "sameTab"), tab("differ", "differTab")),
    );
    if (this.claim) {
      const p = el("p", null, same ? g.t("proofSame") : this.proofText(w));
      if (!same) this.out.proof = p;
      box.append(p, el("div.pair", null, same ? [field("a", "nBoxes"), field("b", "nOnes")] : [field("l", "leftW"), field("r", "rightW")]));
      if (phone && this.typing) box.append(this.pad(DIGITS));
      this.last = box.querySelector(".pair input");
    }
    return box;
  }

  groupName(q) {
    const { g } = this;
    const part = (a, b) => {
      const bits = [];
      if (a > 0) bits.push(a === 1 ? g.t("gBox1") : g.t("gBox", { n: a }));
      if (a < 0) bits.push(g.t("gBoxAway", { n: -a }));
      if (b > 0) bits.push(g.t("gOne", { n: b }));
      if (b < 0) bits.push(g.t("gCup", { n: -b }));
      return bits.length === 2 ? g.t("dAnd", { a: bits[0], b: bits[1] }) : bits[0] || g.t("dNothing");
    };
    return q.k > 1 ? g.t("gTray", { k: q.k, each: part(q.a, q.b) }) : part(q.a, q.b - (q.c || 0));
  }
  belt(w) {
    const { g } = this;
    return el(
      "div.belt",
      { role: "group", "aria-label": `${g.t("belt")}. ${g.t("joinTip")}` },
      this.phone() ? null : el("p", { "aria-hidden": "true" }, g.t("joinTip")),
      w.groups.map((q, i) => {
        const pour = () => g.act({ type: "pour", i });
        // A tray can only be poured out: on a phone that is its one button.
        if (q.k > 1 && this.phone()) return el("button", { type: "button", "data-k": `p${i}`, "aria-label": `${g.t("pourIt")}: ${this.groupName(q)}`, on: { click: pour } }, g.t("pourIt"));
        return el(
          "div",
          null,
          el(
            "button",
            {
              type: "button",
              "data-k": `g${i}`,
              "aria-pressed": String(this.picked === i),
              on: {
                click: () => {
                  const from = this.picked;
                  this.picked = from === i ? -1 : i;
                  if (from >= 0 && from !== i) {
                    this.picked = -1;
                    g.act({ type: "join", i: from, j: i });
                  } else this.build();
                },
              },
            },
            this.groupName(q),
          ),
          q.k > 1 ? el("button", { type: "button", "data-k": `p${i}`, on: { click: pour } }, g.t("pourIt")) : null,
        );
      }),
    );
  }

  hinter(r) {
    const { g } = this;
    if (this.hint) return el("p.hintbox", { role: "status" }, g.t(`hint${r.kind[0].toUpperCase()}${r.kind.slice(1)}`, { x: r.x }));
    const b = action(g.t("hint"), () => {
      this.hint = true;
      g.support("hint-method");
      g.audio.sfx("open");
      this.build();
    });
    b.dataset.k = "hint";
    return b;
  }
}
