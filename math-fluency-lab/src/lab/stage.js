/**
 * The picture a student works on. It keeps the same elements from start to finish, so every change slides into place.
 * Everything can be dragged, tapped or reached with the keyboard, and each change is said in words under the picture.
 */
import { app, calm } from "./core.js";
import { act, clean, cutsMatch, gridOf, isArea, status, wholesOf } from "./stage-model.js";

const pct = (x) => `${+(x * 100).toFixed(4)}%`;
const val = (x) => x.n / x.d;
const range = (n) => Array.from({ length: n }, (_, i) => i);
const SVG = (cls, body) => `<svg class="${cls}" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${body}</svg>`;
const cuts = (count, skip = 0) => range(Math.max(0, count - 1)).filter((i) => !skip || (i + 1) % skip).map((i) => `M${(((i + 1) * 1000) / count).toFixed(3)} 0V100`).join("");

/** `onChange` hears what the student did. `set` does not call it. */
export function createStage(host, onChange = () => {}) {
  let p = null;
  let s = null;
  let given = null;
  let coached = "";
  const $$ = (q) => host.querySelector(q);

  function say(no = "") {
    const { t, rich } = app;
    const [key, ...rest] = no ? [no, p.a] : status(p, s);
    const text = typeof t[key] === "function" ? t[key](...rest) : t[key];
    const box = $$(".stage-say");
    box.innerHTML = rich(given?.text || text);
    box.classList.toggle("no", Boolean(no || (given && !given.ok)));
    box.classList.toggle("ok", Boolean(given?.ok));
  }
  function doIt(what, value) {
    const was = s;
    const r = act(p, s, what, value);
    s = r.s;
    given = null;
    draw(was);
    say(r.no);
    onChange(s, was, what);
  }

  /* ---------- Bars ---------- */
  const rowHtml = (who, x) => {
    const { t, rich } = app;
    const name = `{${x.n}/${x.d}}`;
    return `<div class="srow" data-row="${who}"><p class="slabel"><span class="key ${who}" aria-hidden="true"></span><span class="sname"></span></p>
      <div class="track">${SVG("cuts", '<path class="old"/><path class="new"/>')}<button type="button" class="block ${who}" data-do="${who}">${SVG("cuts", '<path class="old"/><path class="new"/>')}</button><div class="marks" aria-hidden="true"></div></div>
      <div class="cutter" role="group" aria-label="${t.cutterFor(name).replace(/[{}]/g, "")}"><span class="cut-word" aria-hidden="true">${t.cutWord}</span><button type="button" data-cut="${who}" data-by="-1" aria-label="${t.fewer}">−</button><output></output><button type="button" data-cut="${who}" data-by="1" aria-label="${t.more}">+</button></div></div>`.replace(/\{\d+\/\d+\}/g, rich);
  };
  function buildBars() {
    const { t } = app;
    const div = p.op === "÷";
    return `<div class="board bars" data-op="${p.op}" style="--wholes:${wholesOf(p)}">${rowHtml("a", p.a)}${rowHtml("b", p.b)}
      ${div ? `<div class="stage-row"><button type="button" class="btn main" data-do="group">${t.markGroup}</button><button type="button" class="btn" data-do="ungroup">${t.unmark}</button></div>` : `<div class="srow out" data-row="out"><p class="slabel">${t.answerBar}</p><div class="track tray">${SVG("cuts", '<path class="new"/>')}<div class="pieces"></div><span class="tray-hint">${t.trayHint}</span></div></div>`}
      <div class="srow guess" hidden><p class="slabel"></p><div class="track"><span class="block g"></span></div></div></div>`;
  }
  function drawRow(who, was) {
    const { t, rich } = app;
    const x = p[who];
    const k = s[`k${who}`];
    const W = wholesOf(p);
    const row = $$(`[data-row="${who}"]`);
    const block = row.querySelector(".block");
    row.querySelector(".sname").innerHTML = rich(`{${x.n}/${x.d}}${k > 1 ? ` = {?/${x.d * k}}` : ""}${p.op === "÷" && who === "b" ? ` ${t.oneGroup}` : ""}`);
    const paint = (el, all) => {
      const [old, fine] = el.querySelectorAll("path");
      old.setAttribute("d", cuts(all));
      fine.setAttribute("d", cuts(all * k, k));
    };
    paint(row.querySelector(".track > svg"), W * x.d);
    if (x.n) paint(block, x.n);
    Object.assign(block.style, { left: "0%", width: pct(val(x) / W) });
    block.hidden = !x.n;
    const used = who === "a" ? s.inA : s.inB;
    block.classList.toggle("used", Boolean(used));
    block.setAttribute("aria-label", (p.op === "÷" ? (who === "a" ? t.theAmount(x) : t.groupBlock(x)) : used ? t.takeBack(x) : p.op === "−" && who === "b" ? t.takeAway(x) : t.moveBlock(x)).replace(/\{(\d+)\/(\d+)\}/g, `$1 ${t.over} $2`));
    const inert = p.op === "÷" && who === "a";
    block.disabled = inert;
    row.querySelector("output").textContent = k;
    row.querySelector(".cutter").classList.toggle("cut", k > 1);
    row.classList.toggle("match", cutsMatch(p, s));
    if (was && was[`k${who}`] !== k && !calm())
      for (const el of row.querySelectorAll(".new")) el.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 380, easing: "ease-out" });
  }
  function drawTray(was) {
    const W = wholesOf(p);
    const [a, b] = [val(p.a), val(p.b)];
    const box = $$(".pieces");
    const parts = [];
    const piece = (cls, who, at, len, n, d) => len && parts.push({ cls, who, at, len, n, d });
    const [da, db] = [p.a.d * s.ka, p.b.d * s.kb];
    if (p.op === "+") {
      if (s.inA) piece("a", "a", 0, a, p.a.n * s.ka, da);
      if (s.inB) piece("b", "b", s.inA ? a : 0, b, p.b.n * s.kb, db);
    } else if (s.inA) {
      piece("a", "a", 0, a, p.a.n * s.ka, da);
      if (s.inB) {
        piece("gone", "b", Math.max(0, a - b), Math.min(a, b), 0, db);
        if (b > a + 1e-9) piece("short", "b", a, b - a, 0, db);
      }
    }
    box.innerHTML = parts.map((x) => `<span class="block ${x.cls}" style="left:${pct(x.at / W)};width:${pct(x.len / W)}">${x.n > 1 ? SVG("cuts", `<path class="old" d="${cuts(x.n)}"/>`) : ""}</span>`).join("");
    $$(".tray > svg path").setAttribute("d", cutsMatch(p, s) && (s.inA || s.inB) ? cuts(W * da) : "");
    $$(".tray-hint").hidden = parts.length > 0;
    if (!was || calm()) return;
    for (const [i, x] of parts.entries()) {
      const arrived = x.who === "a" ? s.inA && !was.inA : s.inB && !was.inB;
      if (!arrived) continue;
      const el = box.children[i];
      const from = $$(`[data-row="${x.who}"] .block`).getBoundingClientRect();
      const to = el.getBoundingClientRect();
      const lift = drop || { x: from.left, y: from.top };
      el.animate([{ transform: `translate(${lift.x - to.left}px,${lift.y - to.top}px)`, opacity: 0.85 }, { transform: "none", opacity: 1 }], { duration: drop ? 220 : 520, easing: "cubic-bezier(.2,.9,.3,1.15)" });
    }
  }
  function drawGroups(was) {
    const W = wholesOf(p);
    const len = val(p.b);
    const label = s.groups <= 12;
    const box = $$('[data-row="a"] .marks');
    box.innerHTML = `${range(s.groups).map((i) => `<i class="grp g${i % 2}" style="left:${pct((i * len) / W)};width:${pct(len / W)}">${label ? `<b>${i + 1}</b>` : ""}</i>`).join("")}${s.over ? `<i class="grp ghost" style="left:${pct((s.groups * len) / W)};width:${pct(len / W)}"></i>` : ""}`;
    if (!was || calm()) return;
    const last = box.lastElementChild;
    if (last && (s.groups > was.groups || (s.over && !was.over))) last.animate([{ transform: "translateY(110%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.9,.3,1.15)" });
  }

  /* ---------- Area ---------- */
  const S = 120;
  function buildArea() {
    const { t } = app;
    const g = gridOf(p);
    const [w, h] = [g.w * S, g.h * S];
    const { a, b } = p;
    const line = (n, step, along) => range(n - 1).map((i) => (along ? `M${(i + 1) * step} 0V${h}` : `M0 ${(i + 1) * step}H${w}`)).join("");
    const wholes = range(g.w * g.h).map((i) => `<rect x="${(i % g.w) * S}" y="${Math.floor(i / g.w) * S}" width="${S}" height="${S}"/>`).join("");
    const slider = (who, label, max) => `<g class="handle ${who}" role="slider" tabindex="0" data-slide="${who}" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}"><circle class="hit" r="17"/><circle r="9"/><path d="${who === "cols" ? "M-4 -3L-7 0L-4 3M4 -3L7 0L4 3" : "M-3 -4L0 -7L3 -4M-3 4L0 7L3 4"}"/></g>`;
    return `<div class="board area-board"><svg class="area-stage" viewBox="-30 -30 ${w + 36} ${h + 36}" style="--ratio:${(w + 36) / (h + 36)}">
      <defs><pattern id="stage-st" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#f2c15b"/><rect width="3" height="8" fill="#d89a22"/></pattern></defs>
      <rect class="sheet" width="${w}" height="${h}"/><rect class="cols-fill" height="${h}"/><rect class="rows-fill" width="${w}"/><rect class="both-fill"/>
      <path class="lines" d="${line(g.cols, S / a.d, true)}${line(g.rows, S / b.d, false)}"/><g class="frames">${wholes}</g>${slider("cols", t.colsHandle, g.cols)}${slider("rows", t.rowsHandle, g.rows)}</svg>
      <ul class="area-key"><li><span class="key cols"></span><span class="cols-say"></span></li><li><span class="key b"></span><span class="rows-say"></span></li><li><span class="key both"></span>${t.keyBoth}</li></ul></div>`;
  }
  function drawArea() {
    const { t, rich } = app;
    const { a, b } = p;
    const [x, y] = [(s.cols * S) / a.d, (s.rows * S) / b.d];
    $$(".cols-fill").style.width = `${x}px`;
    $$(".rows-fill").style.height = `${y}px`;
    Object.assign($$(".both-fill").style, { width: `${x}px`, height: `${y}px` });
    $$(".handle.cols").style.transform = `translate(${x}px,-15px)`;
    $$(".handle.rows").style.transform = `translate(-15px,${y}px)`;
    for (const [who, n, d] of [["cols", s.cols, a.d], ["rows", s.rows, b.d]]) {
      const el = $$(`.handle.${who}`);
      el.setAttribute("aria-valuenow", n);
      el.setAttribute("aria-valuetext", `${n} ${t.over} ${d}`);
      $$(`.${who}-say`).innerHTML = rich(t[`${who}Say`](n, d));
    }
  }
  const areaAt = (e) => {
    const svg = $$(".area-stage");
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [at.x, at.y];
  };

  /* ---------- Both ---------- */
  /** Rings the control the current step is about. */
  function ring() {
    for (const el of host.querySelectorAll(".coach")) el.classList.remove("coach");
    if (coached) for (const el of host.querySelectorAll(coached)) el.classList.add("coach");
  }
  function draw(was) {
    if (isArea(p)) return drawArea();
    drawRow("a", was);
    drawRow("b", was);
    if (p.op === "÷") drawGroups(was);
    else drawTray(was);
    drawGiven();
    ring();
  }
  function drawGiven() {
    const { t, rich } = app;
    const row = $$(".guess");
    const W = wholesOf(p);
    const x = given?.x;
    row.hidden = !(x && (p.op === "+" || p.op === "−") && x.d && x.d <= 60 && val(x) <= W);
    if (row.hidden) return;
    row.querySelector(".slabel").innerHTML = rich(t.yourAnswer(x));
    const el = row.querySelector(".block");
    el.style.width = pct(val(x) / W);
    el.innerHTML = x.n > 1 ? SVG("cuts", `<path class="old" d="${cuts(x.n)}"/>`) : "";
  }
  function build() {
    const { t } = app;
    host.innerHTML = `${isArea(p) ? buildArea() : buildBars()}<div class="stage-foot"><p class="stage-say" role="status"></p><button type="button" class="btn small" data-do="reset">${t.startOver}</button></div>`;
    draw(null);
    say();
  }

  /* ---------- Hands and keys ---------- */
  let drag = null;
  let drop = null;
  let skipClick = false;
  host.addEventListener("click", (e) => {
    if (skipClick) {
      skipClick = false;
      return;
    }
    const cut = e.target.closest("[data-cut]");
    if (cut) return doIt(`k${cut.dataset.cut}`, s[`k${cut.dataset.cut}`] + Number(cut.dataset.by));
    const el = e.target.closest("[data-do]");
    if (!el) return;
    const what = el.dataset.do;
    doIt(p.op === "÷" && what === "b" ? "group" : what);
  });
  const slideTo = (e) => {
    const [x, y] = areaAt(e);
    // A handle goes to the nearest line. A finger on the sheet shades the piece it is on.
    const snap = drag.who.length > 1 ? Math.ceil : Math.round;
    const to = { cols: snap((x * p.a.d) / S), rows: snap((y * p.b.d) / S) };
    for (const who of drag.who) if (Math.min(gridOf(p)[who], Math.max(0, to[who])) !== s[who]) doIt(who, to[who]);
  };
  host.addEventListener("pointerdown", (e) => {
    skipClick = false;
    if (e.button || !p) return;
    const svg = e.target.closest(".area-stage");
    if (svg) {
      const who = e.target.closest("[data-slide]")?.dataset.slide;
      drag = { area: true, who: who ? [who] : ["cols", "rows"], x: e.clientX, y: e.clientY, moved: false };
      svg.setPointerCapture(e.pointerId);
      if (!who) {
        // A tap on the sheet shades up to the piece under the finger.
        const [x, y] = areaAt(e);
        doIt("cols", Math.ceil((x * p.a.d) / S));
        doIt("rows", Math.ceil((y * p.b.d) / S));
      }
      return;
    }
    const block = e.target.closest("button.block");
    if (!block || block.disabled || block.classList.contains("used")) return;
    drag = { block, x: e.clientX, y: e.clientY, moved: false };
    block.setPointerCapture(e.pointerId);
  });
  host.addEventListener("pointermove", (e) => {
    if (!drag) return;
    const [dx, dy] = [e.clientX - drag.x, e.clientY - drag.y];
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    drag.moved = true;
    if (drag.area) return slideTo(e);
    drag.block.classList.add("lifted");
    drag.block.style.transform = `translate(${dx}px,${dy}px)`;
    const target = $$(p.op === "÷" ? '[data-row="a"] .track' : ".tray");
    target.classList.toggle("ready", over(target, e));
  });
  const over = (el, e) => {
    const r = el.getBoundingClientRect();
    return e.clientY > r.top - 24 && e.clientY < r.bottom + 24 && e.clientX > r.left - 40 && e.clientX < r.right + 40;
  };
  function release(e, cancelled) {
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.area || !d.moved) return;
    const target = $$(p.op === "÷" ? '[data-row="a"] .track' : ".tray");
    const hit = !cancelled && over(target, e);
    const r = d.block.getBoundingClientRect();
    target.classList.remove("ready");
    d.block.classList.remove("lifted");
    d.block.style.transform = "";
    skipClick = true;
    setTimeout(() => (skipClick = false), 0);
    if (!hit) return;
    drop = { x: r.left, y: r.top };
    doIt(p.op === "÷" ? "group" : d.block.dataset.do);
    drop = null;
  }
  host.addEventListener("pointerup", (e) => release(e, false));
  host.addEventListener("pointercancel", (e) => release(e, true));
  host.addEventListener("keydown", (e) => {
    const who = e.target.closest?.("[data-slide]")?.dataset.slide;
    if (!who) return;
    const by = { ArrowRight: 1, ArrowDown: who === "rows" ? 1 : -1, ArrowLeft: -1, ArrowUp: who === "rows" ? -1 : 1 }[e.key];
    const to = e.key === "Home" ? 0 : e.key === "End" ? gridOf(p)[who] : by && s[who] + by;
    if (to === undefined) return;
    e.preventDefault();
    doIt(who, to);
  });

  return {
    /** Shows a problem, with saved work on it if there is any. */
    show(problem, saved) {
      p = problem;
      given = null;
      s = clean(p, saved);
      build();
    },
    /** Moves the picture to a state, sliding what changes. */
    set(next) {
      const was = s;
      s = clean(p, { ...s, ...next });
      given = null;
      draw(was);
      say();
    },
    get: () => s,
    /** A hand is still on the picture. */
    busy: () => Boolean(drag),
    coach(selector) {
      coached = selector;
      ring();
    },
    /** Points at the part of the picture this step is about. */
    point(part) {
      const board = $$(".board");
      if (part) board.dataset.point = part;
      else delete board.dataset.point;
    },
    /** Puts a wrong answer on the picture next to the problem. */
    guess(x, text, ok = false) {
      given = { x, text, ok };
      if (!isArea(p)) drawGiven();
      say();
    },
  };
}
