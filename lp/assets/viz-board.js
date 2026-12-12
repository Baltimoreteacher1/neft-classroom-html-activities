// Visualize board: the drawing surface of the "Visualize as you read" companion.
// The board is plain JSON (items + template id), rendered to SVG, so undo/redo, saving, a text description and
// keyboard operation all come from the same model. Nothing here touches the network or the passage.
//   item: { id, t: "card"|"text"|"shape"|"stroke", x, y, ... , ref? }   ref = the passage sentence it is linked to

export const W = 400;
export const H = 440;
export const COLORS = {
  ink: "#17324d",
  teal: "#0b6e6a",
  amber: "#8a4b00",
  red: "#b3261e",
  blue: "#1d4ed8",
};
const CARD_W = 108;
const CARD_H = 92;
const MAX_ITEMS = 60;
const MAX_POINTS = 360;
const NS = "http://www.w3.org/2000/svg";

const el = (name, attrs = {}, text) => {
  const n = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const wrap = (s, n, max) => {
  const lines = [];
  let line = "";
  for (const w of String(s).split(/\s+/)) {
    if ((line + " " + w).trim().length > n && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  if (lines.length > max) {
    lines.length = max;
    lines[max - 1] = lines[max - 1].replace(/\s*\S*$/, "") + "…";
  }
  return lines;
};

/** Where the slots of a template sit on the board. layout "columns" = side by side; "hub" = a centre box with boxes around it. */
export function slotRects(tpl) {
  const n = tpl.slots.length;
  if (tpl.layout === "hub") {
    const spots = [
      [100, 14, 200, 120],
      [14, 300, 180, 126],
      [206, 300, 180, 126],
      [14, 150, 90, 130],
    ];
    const rects = tpl.slots.map((s, i) => ({
      x: spots[i % 4][0],
      y: spots[i % 4][1],
      w: spots[i % 4][2],
      h: spots[i % 4][3],
      title: s,
    }));
    return { rects, centre: { x: 112, y: 158, w: 176, h: 130 } };
  }
  const gap = 8;
  const w = (W - 16 - gap * (n - 1)) / n;
  // two columns on a portrait board stack into rows when there are more than three
  if (n > 3) {
    const cols = 2;
    const rows = Math.ceil(n / cols);
    const cw = (W - 16 - gap) / cols;
    const rh = (H - 16 - gap * (rows - 1)) / rows;
    return {
      rects: tpl.slots.map((s, i) => ({
        x: 8 + (i % cols) * (cw + gap),
        y: 8 + Math.floor(i / cols) * (rh + gap),
        w: cw,
        h: rh,
        title: s,
      })),
    };
  }
  return {
    rects: tpl.slots.map((s, i) => ({ x: 8 + i * (w + gap), y: 8, w, h: H - 16, title: s })),
  };
}

export class Board {
  /**
   * @param {{svg: SVGSVGElement, state: object, cards: object[], templates: object[], t: (k:string)=>string, lang: ()=>string,
   *   onChange: ()=>void, onSelect: (item)=>void}} o
   */
  constructor(o) {
    Object.assign(this, o);
    this.items = Array.isArray(o.state.items) ? o.state.items.slice(0, MAX_ITEMS) : [];
    this.tplId = o.state.tpl || null;
    this.tool = "select";
    this.color = COLORS.ink;
    this.size = 3;
    this.shape = "arrow";
    this.selId = null;
    this.undoStack = [];
    this.redoStack = [];
    this.drag = null;
    this.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    this.svg.addEventListener("pointerdown", (e) => this.down(e));
    this.svg.addEventListener("pointermove", (e) => this.move(e));
    this.svg.addEventListener("pointerup", (e) => this.up(e));
    this.svg.addEventListener("pointercancel", (e) => this.up(e));
    this.svg.addEventListener("keydown", (e) => this.key(e));
    this.render();
  }

  snapshot() {
    return JSON.stringify({ items: this.items, tpl: this.tplId });
  }
  /** Call before every change the student can undo. */
  push() {
    this.undoStack.push(this.snapshot());
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack = [];
  }
  restore(json) {
    const s = JSON.parse(json);
    this.items = s.items;
    this.tplId = s.tpl;
    if (!this.items.some((i) => i.id === this.selId)) this.selId = null;
    this.render();
    this.onChange();
  }
  undo() {
    if (!this.undoStack.length) return;
    this.redoStack.push(this.snapshot());
    this.restore(this.undoStack.pop());
  }
  redo() {
    if (!this.redoStack.length) return;
    this.undoStack.push(this.snapshot());
    this.restore(this.redoStack.pop());
  }
  get canUndo() {
    return this.undoStack.length > 0;
  }
  get canRedo() {
    return this.redoStack.length > 0;
  }
  clear() {
    if (!this.items.length) return;
    this.push();
    this.items = [];
    this.selId = null;
    this.render();
    this.onChange();
  }

  get template() {
    return this.templates.find((t) => t.id === this.tplId) || null;
  }
  setTemplate(id) {
    this.push();
    this.tplId = id || null;
    this.render();
    this.onChange();
  }
  get selected() {
    return this.items.find((i) => i.id === this.selId) || null;
  }
  select(id) {
    this.selId = id;
    this.render();
    this.onSelect(this.selected);
  }
  cardDef(item) {
    return this.cards.find((c) => c.id === item.c);
  }
  /** The text a screen reader hears for an item. */
  describe(item) {
    if (item.t === "card") return this.cardDef(item)?.[this.lang()] || this.cardDef(item)?.en || "";
    if (item.t === "text") return item.s;
    if (item.t === "shape") return this.t(`shape.${item.k}`);
    return this.t("stroke");
  }

  nextId() {
    return "i" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  }
  /** Add a picture card: into the first empty slot of the template, else the next free grid cell. */
  addCard(cardId) {
    if (this.items.length >= MAX_ITEMS) return null;
    const pos = this.freeSpot();
    const item = { id: this.nextId(), t: "card", c: cardId, x: pos.x, y: pos.y };
    this.push();
    this.items.push(item);
    this.selId = item.id;
    this.render();
    this.onChange();
    this.onSelect(item);
    return item;
  }
  addText(s) {
    const text = String(s).trim().slice(0, 80);
    if (!text || this.items.length >= MAX_ITEMS) return null;
    const item = {
      id: this.nextId(),
      t: "text",
      s: text,
      x: 40 + (this.items.length % 5) * 14,
      y: 40 + (this.items.length % 7) * 40,
    };
    this.push();
    this.items.push(item);
    this.selId = item.id;
    this.render();
    this.onChange();
    this.onSelect(item);
    return item;
  }
  addShape(kind) {
    if (this.items.length >= MAX_ITEMS) return null;
    const item = {
      id: this.nextId(),
      t: "shape",
      k: kind,
      col: this.color,
      x: 150 + (this.items.length % 4) * 16,
      y: 190 + (this.items.length % 4) * 16,
    };
    this.push();
    this.items.push(item);
    this.selId = item.id;
    this.render();
    this.onChange();
    this.onSelect(item);
    return item;
  }
  freeSpot() {
    const tpl = this.template;
    if (tpl) {
      const { rects } = slotRects(tpl);
      const counts = rects.map(
        (r) =>
          this.items.filter((i) => i.t === "card" && this.slotOf(i) === rects.indexOf(r)).length,
      );
      const k = counts.indexOf(Math.min(...counts));
      return this.slotSpot(rects[k], counts[k]);
    }
    const n = this.items.filter((i) => i.t === "card").length;
    return { x: 8 + (n % 3) * 130, y: 10 + Math.floor(n / 3) * 104 };
  }
  slotSpot(r, nth) {
    // tall boxes stack cards one under another; short boxes fan them out so each stays reachable
    const tall = r.h > 2 * CARD_H;
    const x = tall ? r.x + (r.w - CARD_W) / 2 : r.x + 6 + (nth % 3) * 10;
    const y = tall ? r.y + 32 + (nth % 4) * (CARD_H + 6) : r.y + 30 + (nth % 3) * 14;
    return { x: Math.round(clamp(x, 0, W - CARD_W)), y: Math.round(clamp(y, 0, H - CARD_H)) };
  }
  /** Which slot an item's centre is in (index) or -1. */
  slotOf(item) {
    const tpl = this.template;
    if (!tpl) return -1;
    const cx = item.x + (item.t === "card" ? CARD_W / 2 : 30);
    const cy = item.y + (item.t === "card" ? CARD_H / 2 : 14);
    return slotRects(tpl).rects.findIndex(
      (r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h,
    );
  }
  moveToSlot(id, slotIdx) {
    const item = this.items.find((i) => i.id === id);
    const tpl = this.template;
    if (!item || !tpl || item.t === "stroke") return;
    const r = slotRects(tpl).rects[slotIdx];
    if (!r) return;
    const nth = this.items.filter((i) => i !== item && this.slotOf(i) === slotIdx).length;
    this.push();
    Object.assign(item, this.slotSpot(r, nth));
    this.render();
    this.onChange();
  }
  update(id, patch) {
    const item = this.items.find((i) => i.id === id);
    if (!item) return;
    this.push();
    Object.assign(item, patch);
    if (patch.ref === "") delete item.ref;
    this.render();
    this.onChange();
  }
  remove(id) {
    this.push();
    this.items = this.items.filter((i) => i.id !== id);
    if (this.selId === id) this.selId = null;
    this.render();
    this.onChange();
    this.onSelect(null);
  }

  /* ---------- rendering ---------- */
  render() {
    const svg = this.svg;
    svg.replaceChildren();
    svg.appendChild(el("rect", { x: 0, y: 0, width: W, height: H, fill: "#fff" }));
    const tpl = this.template;
    if (tpl) this.renderTemplate(tpl);
    for (const item of this.items) svg.appendChild(this.renderItem(item));
    const focus = svg.dataset.focus;
    if (focus) {
      svg.querySelector(`[data-id="${focus}"]`)?.focus();
      delete svg.dataset.focus;
    }
  }
  renderTemplate(tpl) {
    const lang = this.lang();
    const { rects, centre } = slotRects(tpl);
    const bg = el("g", { "aria-hidden": "true", "pointer-events": "none" });
    if (centre) {
      bg.appendChild(
        el("rect", { ...centre, rx: 12, fill: "#eef6f5", stroke: "#0b6e6a", "stroke-width": 2 }),
      );
      bg.appendChild(
        el(
          "text",
          {
            x: centre.x + centre.w / 2,
            y: centre.y + 20,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 700,
            fill: "#17324d",
          },
          this.t("hubCentre"),
        ),
      );
    }
    rects.forEach((r) => {
      bg.appendChild(
        el("rect", {
          x: r.x,
          y: r.y,
          width: r.w,
          height: r.h,
          rx: 10,
          fill: "#f7f4ec",
          stroke: "#8a8470",
          "stroke-width": 1.5,
          "stroke-dasharray": "5 4",
        }),
      );
      wrap(r.title[lang] || r.title.en, Math.max(10, Math.floor(r.w / 7)), 2).forEach((line, i) =>
        bg.appendChild(
          el(
            "text",
            {
              x: r.x + 8,
              y: r.y + 18 + i * 14,
              "font-size": 12,
              "font-weight": 700,
              fill: "#24323f",
            },
            line,
          ),
        ),
      );
    });
    this.svg.appendChild(bg);
  }
  renderItem(item) {
    const sel = item.id === this.selId;
    if (item.t === "stroke") {
      const d = item.pts.map((p, i) => (i ? "L" : "M") + p[0] + " " + p[1]).join(" ");
      const g = el("g", { "data-id": item.id });
      g.appendChild(
        el("path", {
          class: "viz-stroke",
          d: item.pts.length === 1 ? d + " l0.1 0.1" : d,
          fill: "none",
          stroke: item.col,
          "stroke-width": item.w,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          "pointer-events": "none",
        }),
      );
      return g;
    }
    const g = el("g", {
      "data-id": item.id,
      transform: `translate(${item.x} ${item.y})`,
      tabindex: 0,
      role: "button",
      "aria-label": this.describe(item) + ". " + this.t("itemHelp"),
      "aria-pressed": String(sel),
    });
    g.classList.add("viz-item");
    if (item.t === "card") {
      const def = this.cardDef(item);
      g.appendChild(
        el("rect", {
          width: CARD_W,
          height: CARD_H,
          rx: 10,
          fill: "#fff",
          stroke: sel ? "#b3261e" : "#17324d",
          "stroke-width": sel ? 3 : 1.5,
        }),
      );
      g.appendChild(
        el(
          "text",
          { x: CARD_W / 2, y: 28, "text-anchor": "middle", "font-size": 24 },
          def?.icon || "?",
        ),
      );
      wrap(def?.[this.lang()] || def?.en || "", 17, 4).forEach((line, i) =>
        g.appendChild(
          el(
            "text",
            {
              x: CARD_W / 2,
              y: 46 + i * 13,
              "text-anchor": "middle",
              "font-size": 11.5,
              fill: "#24323f",
            },
            line,
          ),
        ),
      );
    } else if (item.t === "text") {
      const w = Math.max(40, item.s.length * 7.2 + 14);
      g.appendChild(
        el("rect", {
          width: w,
          height: 28,
          rx: 6,
          fill: "#fff8e1",
          stroke: sel ? "#b3261e" : "#8a4b00",
          "stroke-width": sel ? 3 : 1.5,
        }),
      );
      g.appendChild(el("text", { x: 7, y: 19, "font-size": 14, fill: "#24323f" }, item.s));
    } else {
      const c = item.col || COLORS.ink;
      g.appendChild(
        el("rect", {
          x: -4,
          y: -4,
          width: 92,
          height: 68,
          fill: "transparent",
          stroke: sel ? "#b3261e" : "none",
          "stroke-width": 2,
          "stroke-dasharray": "4 3",
        }),
      );
      if (item.k === "arrow") {
        g.appendChild(
          el("path", {
            d: "M2 30 L76 30 M62 16 L78 30 L62 44",
            fill: "none",
            stroke: c,
            "stroke-width": 4,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          }),
        );
      } else if (item.k === "circle")
        g.appendChild(
          el("circle", { cx: 40, cy: 30, r: 28, fill: "none", stroke: c, "stroke-width": 4 }),
        );
      else
        g.appendChild(
          el("rect", {
            x: 4,
            y: 6,
            width: 76,
            height: 48,
            rx: 4,
            fill: "none",
            stroke: c,
            "stroke-width": 4,
          }),
        );
    }
    if (item.ref) g.appendChild(el("circle", { cx: 6, cy: 6, r: 9, fill: "#0b6e6a" }));
    if (item.ref)
      g.appendChild(
        el(
          "text",
          {
            x: 6,
            y: 10,
            "text-anchor": "middle",
            "font-size": 11,
            "font-weight": 700,
            fill: "#fff",
          },
          String(Number(item.ref.split(".")[0]) + 1),
        ),
      );
    return g;
  }

  /* ---------- pointer ---------- */
  pt(e) {
    const r = this.svg.getBoundingClientRect();
    return [
      Math.round(((e.clientX - r.left) / r.width) * W * 10) / 10,
      Math.round(((e.clientY - r.top) / r.height) * H * 10) / 10,
    ];
  }
  itemAt(e) {
    return e.target.closest?.("[data-id]");
  }
  down(e) {
    if (e.button > 0) return;
    const hit = this.itemAt(e);
    const [x, y] = this.pt(e);
    if (this.tool === "pen") {
      e.preventDefault();
      this.svg.setPointerCapture?.(e.pointerId);
      this.push();
      const s = { id: this.nextId(), t: "stroke", col: this.color, w: this.size, pts: [[x, y]] };
      this.items.push(s);
      this.drag = { kind: "pen", item: s };
      this.render();
      return;
    }
    if (this.tool === "erase") {
      e.preventDefault();
      this.svg.setPointerCapture?.(e.pointerId);
      this.push();
      this.drag = { kind: "erase", n: 0 };
      this.eraseAt(x, y, hit);
      return;
    }
    if (hit) {
      const item = this.items.find((i) => i.id === hit.dataset.id);
      if (!item || item.t === "stroke") return;
      e.preventDefault();
      this.svg.setPointerCapture?.(e.pointerId);
      this.selId = item.id;
      this.drag = {
        kind: "move",
        item,
        dx: x - item.x,
        dy: y - item.y,
        moved: false,
        snap: this.snapshot(),
      };
      this.svg.dataset.focus = item.id;
    } else if (this.selId) {
      this.select(null);
    }
  }
  move(e) {
    const d = this.drag;
    if (!d) return;
    const [x, y] = this.pt(e);
    if (d.kind === "pen") {
      const last = d.item.pts[d.item.pts.length - 1];
      if (Math.hypot(x - last[0], y - last[1]) < 2.5 || d.item.pts.length >= MAX_POINTS) return;
      d.item.pts.push([x, y]);
      this.render();
    } else if (d.kind === "erase") this.eraseAt(x, y);
    else if (d.kind === "move") {
      d.moved = true;
      d.item.x = clamp(Math.round(x - d.dx), -10, W - 40);
      d.item.y = clamp(Math.round(y - d.dy), -10, H - 30);
      this.svg
        .querySelector(`[data-id="${d.item.id}"]`)
        ?.setAttribute("transform", `translate(${d.item.x} ${d.item.y})`);
    }
  }
  up() {
    const d = this.drag;
    if (!d) return;
    this.drag = null;
    if (d.kind === "move") {
      if (d.moved) {
        this.undoStack.push(d.snap);
        this.redoStack = [];
        this.onChange();
      }
      this.render();
      this.onSelect(this.selected);
    } else if (d.kind === "erase" && !d.n) this.undoStack.pop();
    else if (d.kind === "pen") {
      if (d.item.pts.length > 1) this.simplify(d.item);
      this.render();
      this.onChange();
    } else {
      this.render();
      this.onChange();
    }
  }
  simplify(s) {
    while (s.pts.length > MAX_POINTS) s.pts = s.pts.filter((_, i) => i % 2 === 0);
  }
  eraseAt(x, y, hit) {
    const before = this.items.length;
    this.items = this.items.filter((i) => {
      if (i.t === "stroke") return !i.pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < 12);
      return !(hit && hit.dataset.id === i.id);
    });
    if (this.items.length !== before) {
      this.drag.n += before - this.items.length;
      this.render();
    }
  }
  key(e) {
    const g = e.target.closest?.("[data-id]");
    if (!g) return;
    const item = this.items.find((i) => i.id === g.dataset.id);
    if (!item) return;
    const step = e.shiftKey ? 32 : 8;
    const move = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }[e.key];
    if (move) {
      e.preventDefault();
      this.push();
      item.x = clamp(item.x + move[0], -10, W - 40);
      item.y = clamp(item.y + move[1], -10, H - 30);
      this.selId = item.id;
      this.svg.dataset.focus = item.id;
      this.render();
      this.onChange();
      this.onSelect(item);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.svg.dataset.focus = item.id;
      this.select(item.id);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      this.remove(item.id);
    } else if (e.key === "Escape") this.select(null);
  }

  /** Board content as plain sentences, for the "Describe my picture" list and screen readers. */
  summary() {
    const tpl = this.template;
    const lang = this.lang();
    const lines = [];
    const placed = this.items.filter((i) => i.t !== "stroke");
    if (tpl) {
      const { rects } = slotRects(tpl);
      rects.forEach((r, k) => {
        const inside = placed.filter((i) => this.slotOf(i) === k).map((i) => this.describe(i));
        if (inside.length) lines.push(`${r.title[lang] || r.title.en}: ${inside.join(", ")}`);
      });
      const outside = placed.filter((i) => this.slotOf(i) < 0).map((i) => this.describe(i));
      if (outside.length) lines.push(outside.join(", "));
    } else if (placed.length) lines.push(placed.map((i) => this.describe(i)).join(", "));
    const strokes = this.items.filter((i) => i.t === "stroke").length;
    if (strokes) lines.push(this.t("strokes").replace("{n}", strokes));
    return lines;
  }
}
