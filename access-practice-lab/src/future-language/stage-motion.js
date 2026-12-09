// Future Language Lab — persistent stage patching and calm WAAPI choreography (shared foundation, Wave 0).
//
// Every stage in the lab is an HTML/SVG picture that already carries its meaning. This module only moves what is
// already there: it patches attributes and CSS custom properties in place (so a slider drag never rebuilds the
// SVG), and it plays short, one-idea animations when the student's words change the world. Every primitive is a
// no-op under reduced motion (the OS setting or the site's Comfort setting, <html data-a11y-motion="reduce">): the
// final state is already drawn, so nothing is lost. No timers drive learning, nothing is scored on speed.

const NS = "http://www.w3.org/2000/svg";

/** The site's calm-motion setting (lp/assets/a11y-profile.js) or the OS setting. */
export function reducedMotion() {
  if (typeof document !== "undefined" && document.documentElement?.dataset?.a11yMotion === "reduce")
    return true;
  return typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const canAnimate = (el) => Boolean(el && typeof el.animate === "function") && !reducedMotion();
const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));

/**
 * Patch a stage in place. `vars` keys starting with "--" become CSS custom properties on `el` (e.g. --sun, --water,
 * --shade, --oxygen, --progress, --tilt); `attrs` maps a CSS selector inside `el` to attributes to set. Numbers are
 * written as-is; null removes an attribute. Returns `el` so calls can chain. Never touches innerHTML.
 */
export function patchStageProps(el, vars = {}, attrs = {}) {
  if (!el) return el;
  for (const [k, v] of Object.entries(vars || {})) {
    if (v === null || v === undefined) el.style?.removeProperty(k);
    else if (k.startsWith("--")) el.style?.setProperty(k, String(v));
    else if (v === false) el.removeAttribute(k);
    else el.setAttribute(k, String(v));
  }
  for (const [sel, map] of Object.entries(attrs || {})) {
    for (const node of el.querySelectorAll(sel)) {
      for (const [a, v] of Object.entries(map || {})) {
        if (a === "textContent") {
          if (node.textContent !== String(v)) node.textContent = String(v);
        } else if (v === null || v === false) node.removeAttribute(a);
        else node.setAttribute(a, String(v));
      }
    }
  }
  return el;
}

/** Overlay layer for tokens and beams: fixed to the viewport, never intercepts input, hidden from assistive tech. */
function overlay() {
  let layer = document.querySelector("[data-fl-fx-layer]");
  if (layer) return layer;
  layer = document.createElement("div");
  layer.setAttribute("data-fl-fx-layer", "");
  layer.setAttribute("aria-hidden", "true");
  layer.className = "fl-fx-layer";
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden";
  document.body.appendChild(layer);
  return layer;
}

const centre = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
};

/**
 * FLIP arc flight: a small chip carrying `label` flies from `fromEl` to `toEl` along a gentle arc, then is removed.
 * The real change (the word in the blank, the card on the scale) is already in the DOM; this only shows the path.
 */
export function flyToken(fromEl, toEl, label = "", color = "#0d7a74") {
  if (!fromEl || !toEl || !canAnimate(document.body)) return Promise.resolve();
  const a = centre(fromEl);
  const b = centre(toEl);
  if (!a.w || !b.w) return Promise.resolve();
  const chip = document.createElement("span");
  chip.className = "fl-fx-token";
  chip.textContent = label;
  chip.style.cssText = `position:absolute;left:0;top:0;padding:6px 12px;border-radius:999px;background:${color};color:#fff;font:700 15px/1.2 "Atkinson Hyperlegible",system-ui,sans-serif;box-shadow:0 6px 18px rgba(21,50,74,.25);white-space:nowrap;will-change:transform`;
  overlay().appendChild(chip);
  const cw = chip.offsetWidth / 2;
  const ch = chip.offsetHeight / 2;
  const lift = Math.min(140, 40 + Math.hypot(b.x - a.x, b.y - a.y) * 0.25);
  const mx = (a.x + b.x) / 2;
  const my = Math.min(a.y, b.y) - lift;
  const frames = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const x = (1 - t) ** 2 * a.x + 2 * (1 - t) * t * mx + t ** 2 * b.x;
    const y = (1 - t) ** 2 * a.y + 2 * (1 - t) * t * my + t ** 2 * b.y;
    const s = t < 1 ? 1 + 0.12 * Math.sin(Math.PI * t) : 0.9;
    return {
      transform: `translate(${x - cw}px, ${y - ch}px) scale(${s})`,
      opacity: t === 1 ? 0.2 : 1,
    };
  });
  const anim = chip.animate(frames, { duration: 520, easing: "cubic-bezier(.3,.7,.3,1)" });
  return anim.finished.catch(() => {}).finally(() => chip.remove());
}

/** A host-relative effects layer inside a stage card, so beams and particles never cover text outside the picture. */
function hostLayer(host) {
  let layer = host.querySelector(":scope > [data-fl-fx-host]");
  if (layer) return layer;
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  layer = document.createElementNS(NS, "svg");
  layer.setAttribute("data-fl-fx-host", "");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("focusable", "false");
  layer.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:hidden;z-index:3";
  host.appendChild(layer);
  return layer;
}

const STAGE_HOST = ".fl-stage-card, .fl-ws, [data-fl-ws], .fl-live, .fl-complete";
const beamed = new Set();

/** Forget which concepts already fired a beam (call when the draft is cleared or a new mission opens). */
export function resetCausalBeams() {
  beamed.clear();
}

/**
 * Word-to-World causal beam: a thin (2 px) arc with a travelling light, drawn INSIDE the stage card, from the edge
 * nearest the word (or goal) the student used to the part of the stage it powers, then a 450 ms fade. `target` is an
 * element or a selector. `key` (e.g. "mission:concept") makes it fire at most once per newly met concept.
 */
export function fireCausalBeam(fromEl, target, color = "#1fa6a2", { key = "" } = {}) {
  const to = typeof target === "string" ? document.querySelector(target) : target;
  if (!fromEl || !to || !canAnimate(document.body)) return Promise.resolve();
  if (key) {
    if (beamed.has(key)) return Promise.resolve();
    beamed.add(key);
  }
  const host = to.closest(STAGE_HOST) || to.parentElement;
  if (!host) return Promise.resolve();
  const hr = host.getBoundingClientRect();
  const f = centre(fromEl);
  const t = centre(to);
  if (!hr.width || !t.w) return Promise.resolve();
  // Start where the line from the word would enter the card; end at the zone it powers.
  const sx = Math.max(8, Math.min(hr.width - 8, f.x - hr.left));
  const sy = Math.max(8, Math.min(hr.height - 8, f.y - hr.top));
  const ex = t.x - hr.left;
  const ey = t.y - hr.top;
  const layer = hostLayer(host);
  const g = document.createElementNS(NS, "g");
  const mx = (sx + ex) / 2;
  const my = Math.max(6, Math.min(sy, ey) - Math.min(90, 30 + Math.abs(ex - sx) * 0.15));
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", `M${sx},${sy} Q${mx},${my} ${ex},${ey}`);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", color);
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("opacity", "0.8");
  const dot = document.createElementNS(NS, "circle");
  dot.setAttribute("r", "4");
  dot.setAttribute("fill", "#fde18c");
  dot.setAttribute("stroke", color);
  dot.setAttribute("stroke-width", "1.5");
  g.append(path, dot);
  layer.appendChild(g);
  const len = path.getTotalLength?.() || 200;
  path.style.strokeDasharray = String(len);
  const draw = path.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: 300, easing: "ease-out", fill: "forwards" });
  const pts = [0, 0.25, 0.5, 0.75, 1].map((k) => {
    const p = path.getPointAtLength?.(len * k) || { x: sx + (ex - sx) * k, y: sy + (ey - sy) * k };
    return { transform: `translate(${p.x}px, ${p.y}px)` };
  });
  const travel = dot.animate(pts, { duration: 450, easing: "ease-in-out", fill: "forwards" });
  return Promise.all([draw.finished, travel.finished])
    .catch(() => {})
    .then(() => g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, fill: "forwards" }).finished.catch(() => {}))
    .finally(() => g.remove());
}

/** Animate a number in an element from `from` to `to` (integers, with a % suffix when asked). */
function countUp(el, from, to, suffix = "%", duration = 400) {
  if (!el) return;
  if (!canAnimate(el)) {
    el.textContent = `${to}${suffix}`;
    return;
  }
  const start = performance.now();
  const step = (now) => {
    const t = clamp01((now - start) / duration);
    const eased = 1 - (1 - t) ** 3;
    el.textContent = `${Math.round(from + (to - from) * eased)}${suffix}`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** Spring a meter fill from the previous width to its rendered width and show a delta pill (e.g. "+25%"). */
export function animateMeter(meterEl, from, to, { instant = false } = {}) {
  const fill = meterEl?.querySelector?.(".fl-meter-fill");
  const val = meterEl?.querySelector?.(".fl-meter-val");
  const delta = Math.round((to || 0) - (from || 0));
  if (delta && meterEl && !meterEl.querySelector(".fl-meter-delta")) {
    const pill = document.createElement("span");
    pill.className = `fl-meter-delta${delta < 0 ? " is-down" : ""}`;
    pill.setAttribute("aria-hidden", "true");
    pill.textContent = `${delta > 0 ? "+" : ""}${delta}%`;
    meterEl.appendChild(pill);
  }
  if (!fill || instant || !canAnimate(fill)) {
    if (val) val.textContent = `${Math.round(to || 0)}%`;
    return null;
  }
  countUp(val, Math.round(from || 0), Math.round(to || 0));
  return fill.animate(
    [
      { inlineSize: `${from || 0}%` },
      { inlineSize: `${Math.min(100, (to || 0) + 4)}%`, offset: 0.75 },
      { inlineSize: `${to || 0}%` },
    ],
    { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" },
  );
}

/**
 * Three beats after "Test my idea", played on the freshly rendered page (the result is already in the DOM and in
 * the polite announcement, so this is presentation only). Total 1.2 s, and interruptible: any click, key or focus
 * change by the student snaps every beat to its final state at once, so the page never locks.
 *   1. 0-300 ms    Language scan: a soft teal light sweeps the response box; the effect and strength lines rise in.
 *   2. 300-900 ms  World: the stage plays its reaction (`onWorld` hook: an sfx cue, a stage class, a burst).
 *   3. 900-1200 ms Partner and meters: the partner nods; Ideas and Language meters spring from the old score.
 * Resolves when the sequence ends (immediately under reduced motion).
 */
export function choreographEval(root, evalRes, prevEval, { onWorld, onPartner } = {}) {
  if (!root || !evalRes) return Promise.resolve();
  const meters = [...root.querySelectorAll(".fl-fb-meters .fl-meter-bar")];
  const prev = [prevEval?.contentScore || 0, prevEval?.languageScore || 0];
  const now = [evalRes.contentScore || 0, evalRes.languageScore || 0];
  const finishAll = () => {
    meters.forEach((m, i) => animateMeter(m, prev[i], now[i], { instant: true }));
  };
  if (!canAnimate(root)) {
    finishAll();
    onWorld?.();
    onPartner?.();
    return Promise.resolve();
  }
  const running = [];
  const timers = [];
  let done = false;
  let resolveSeq;
  const seq = new Promise((r) => {
    resolveSeq = r;
  });
  const resp = root.querySelector(".fl-response-box");
  const stop = () => {
    if (done) return;
    done = true;
    for (const t of timers) clearTimeout(t);
    for (const a of running) a.finish?.();
    resp?.classList.remove("is-scanning");
    if (!beat2) onWorld?.();
    if (!beat3) {
      onPartner?.();
      finishAll();
    }
    off();
    resolveSeq();
  };
  const onUser = () => stop();
  const off = () => {
    for (const ev of ["pointerdown", "keydown", "focusin"]) document.removeEventListener(ev, onUser, true);
  };
  for (const ev of ["pointerdown", "keydown", "focusin"]) document.addEventListener(ev, onUser, true);
  let beat2 = false;
  let beat3 = false;
  resp?.classList.add("is-scanning");
  root.querySelectorAll(".fl-fb-effects li, .fl-fb-strengths li").forEach((c, i) => {
    running.push(
      c.animate(
        [
          { opacity: 0, transform: "translateY(6px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 240, delay: 80 + Math.min(i, 4) * 50, fill: "backwards", easing: "ease-out" },
      ),
    );
  });
  timers.push(
    setTimeout(() => {
      if (done) return;
      beat2 = true;
      resp?.classList.remove("is-scanning");
      onWorld?.();
      const stage = root.querySelector(".fl-stage-card, [data-fl-ws]");
      const a = stage?.animate?.([{ transform: "scale(.99)" }, { transform: "scale(1.005)" }, { transform: "none" }], {
        duration: 500,
        easing: "ease-out",
      });
      if (a) running.push(a);
    }, 300),
  );
  timers.push(
    setTimeout(() => {
      if (done) return;
      beat3 = true;
      const partner = root.querySelector("[data-fl-char]");
      const a = partner?.animate?.(
        [{ transform: "none" }, { transform: "translateY(-5px) scale(1.03)" }, { transform: "none" }],
        { duration: 300, easing: "cubic-bezier(.3,1.6,.5,1)" },
      );
      if (a) running.push(a);
      onPartner?.();
      meters.forEach((m, i) => {
        const anim = animateMeter(m, prev[i], now[i]);
        if (anim) running.push(anim);
      });
    }, 900),
  );
  timers.push(
    setTimeout(() => {
      done = true;
      off();
      resolveSeq();
    }, 1200),
  );
  return seq;
}

/**
 * Calm while composing: while focus is inside the response box (writing, tiles, transfer) or the student is
 * dictating or recording, `.fl-page` carries `is-composing`, and the stylesheet pauses every ambient stage loop.
 * Binds once per page (document-level listeners survive re-renders) and returns `update`, which the view calls when
 * dictation or recording starts or stops. `isBusy()` reports active dictation or recording.
 */
export function bindAmbientPause(isBusy = () => false) {
  if (typeof document === "undefined" || bindAmbientPause.bound) return bindAmbientPause.update || (() => {});
  const update = () => {
    const page = document.querySelector(".fl-page");
    if (!page) return;
    const a = document.activeElement;
    const typing = Boolean(a?.closest?.(".fl-response-box, .fl-transfer-box, [data-fl-forge]"));
    page.classList.toggle("is-composing", typing || Boolean(isBusy()));
  };
  const onFocus = () => requestAnimationFrame(update);
  document.addEventListener("focusin", onFocus);
  document.addEventListener("focusout", onFocus);
  bindAmbientPause.bound = true;
  bindAmbientPause.update = update;
  update();
  return update;
}

const BURST_STYLES = {
  pollen: { colors: ["#f0b443", "#fde18c", "#2fa36c"], shape: "circle" },
  bubbles: { colors: ["#e3f2ee", "#1fa6a2", "#ffffff"], shape: "ring" },
  starlight: { colors: ["#fde18c", "#f0b443", "#ffffff"], shape: "star" },
  leaves: { colors: ["#2a7f56", "#2fa36c", "#f0b443"], shape: "leaf" },
};

/**
 * A short burst of particles matched to the world (pollen, bubbles, starlight, leaves), never confetti. Drawn inside
 * `hostEl` (a stage card or the completion card) and clipped to it, so nothing floats over text elsewhere.
 */
export function burstCelebration(hostEl, variant = "starlight") {
  if (!hostEl || !canAnimate(hostEl)) return Promise.resolve();
  const style = BURST_STYLES[variant] || BURST_STYLES.starlight;
  const r = hostEl.getBoundingClientRect();
  if (!r.width) return Promise.resolve();
  const layer = hostLayer(hostEl);
  const g = document.createElementNS(NS, "g");
  layer.appendChild(g);
  const cx = r.width / 2;
  const cy = Math.min(r.height / 2, 160);
  const anims = [];
  for (let i = 0; i < 14; i += 1) {
    const ang = (i / 14) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 40 + (i % 5) * 14;
    const color = style.colors[i % style.colors.length];
    let node;
    if (style.shape === "ring") {
      node = document.createElementNS(NS, "circle");
      node.setAttribute("r", String(4 + (i % 3) * 2));
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", color === "#ffffff" ? "#1fa6a2" : color);
      node.setAttribute("stroke-width", "2");
    } else if (style.shape === "leaf") {
      node = document.createElementNS(NS, "ellipse");
      node.setAttribute("rx", "6");
      node.setAttribute("ry", "3");
      node.setAttribute("fill", color);
    } else if (style.shape === "star") {
      node = document.createElementNS(NS, "path");
      node.setAttribute("d", "M0,-6 L1.6,-1.6 L6,0 L1.6,1.6 L0,6 L-1.6,1.6 L-6,0 L-1.6,-1.6 Z");
      node.setAttribute("fill", color);
      node.setAttribute("stroke", "#c98f1c");
      node.setAttribute("stroke-width", "0.6");
    } else {
      node = document.createElementNS(NS, "circle");
      node.setAttribute("r", String(3 + (i % 3)));
      node.setAttribute("fill", color);
    }
    g.appendChild(node);
    const dx = Math.cos(ang) * dist;
    const dy = Math.sin(ang) * dist - (style.shape === "ring" ? 24 : 0);
    anims.push(
      node.animate(
        [
          { transform: `translate(${cx}px, ${cy}px) scale(.4) rotate(0deg)`, opacity: 0.95 },
          { transform: `translate(${cx + dx}px, ${cy + dy}px) scale(1) rotate(${(i % 2 ? 1 : -1) * 90}deg)`, opacity: 0 },
        ],
        { duration: 700 + (i % 4) * 60, easing: "cubic-bezier(.2,.7,.3,1)", fill: "forwards" },
      ).finished,
    );
  }
  return Promise.all(anims)
    .catch(() => {})
    .finally(() => g.remove());
}

/** Which burst fits a mission's world (scene ids and model ids). */
export function burstFor(mission) {
  const key =
    `${mission?.sceneId || ""} ${mission?.modelId || ""} ${mission?.interaction?.scene || ""} ${mission?.system || ""}`.toLowerCase();
  if (/ocean|reef|wetland|ecosystem|water|harbor|coral/.test(key)) return "bubbles";
  if (/garden|plant|park|forest|farm|leaf/.test(key)) return "pollen";
  if (/city|urban|shade|playground|energy/.test(key)) return "leaves";
  return "starlight";
}
