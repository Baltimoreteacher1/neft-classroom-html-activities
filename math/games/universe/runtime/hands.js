// Math Gaming Runtime — hands on the picture.
//
// Pointing, tapping and dragging things in the scene with a finger, a pen or a mouse,
// and the coach: a ghost hand that shows the GESTURE after a quiet moment. The coach
// shows how to move things, never which value is right.
//
// In a game (connectedCallback, after super):
//   this.hands = new Hands(this, {
//     targets: (world) => [{ id, x, y, w, h, drag: true }],   world units, top one last; reuse the array
//     grab(id, p) {}, move(id, p) {}, drop(id, p, undo) {},   p = { x, y } in world units;
//                                                             undo: put it back (a tap, or a lost pointer)
//     tap(id, p) {},                                          a press that did not travel
//     gesture: (world) => ({ x, y, tx, ty }) | null,          what the coach acts out (no tx: a tap)
//   });
// and in disconnectedCallback: this.hands.dispose(). The shell draws the coach.
// Every gesture also needs a keyboard way (a native control or the game's own keys).

import { motion } from "./cast.js";
import { H, W } from "./chrome.js";

/** Travel, in CSS pixels, before a press becomes a drag. */
const SLOP = 7;
/** Smallest reach of a target, in CSS pixels: a fingertip, whatever the art's size. */
const FINGER = 44;
/** Quiet seconds before the coach first shows, and between showings. */
const FIRST = 4;
const AGAIN = 9;
const SHOW = 2.6;

/** Position along the coach's act, 0 to 1, and how firmly it is pressing. Pure, for tests. */
export function coachPose(u) {
  const ease = (/** @type {number} */ k) => k * k * (3 - 2 * k);
  const at = u < 0.25 ? 0 : u > 0.8 ? 1 : ease((u - 0.25) / 0.55);
  const press = u < 0.12 ? 0 : u < 0.25 ? (u - 0.12) / 0.13 : u > 0.92 ? 0 : u > 0.8 ? 1 - (u - 0.8) / 0.12 : 1;
  const alpha = u < 0.1 ? u / 0.1 : u > 0.9 ? (1 - u) / 0.1 : 1;
  return { at, press, alpha };
}

/**
 * The target under a point: inside first (the last drawn wins), then the nearest within reach.
 * @param {{ id: string, x: number, y: number, w: number, h: number }[]} list
 * @param {number} reach half a fingertip, in the list's own units
 */
export function hit(list, x, y, reach) {
  for (let i = list.length - 1; i >= 0; i--) {
    const t = list[i];
    if (x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h) return t;
  }
  let best = null;
  let least = Infinity;
  for (const t of list) {
    const padX = Math.max(0, reach - t.w / 2);
    const padY = Math.max(0, reach - t.h / 2);
    const dx = Math.max(t.x - x, 0, x - t.x - t.w);
    const dy = Math.max(t.y - y, 0, y - t.y - t.h);
    if (dx > padX || dy > padY) continue;
    if (dx + dy < least) {
      least = dx + dy;
      best = t;
    }
  }
  return best;
}

export class Hands {
  /** @param {import("./shell.js").UniverseGame} game @param {any} act */
  constructor(game, act) {
    this.game = game;
    this.act = act;
    /** @type {{ id: string, sx: number, sy: number, pointer: number, far: boolean, drag: boolean } | null} */
    this.held = null;
    this.over = "";
    this.quiet = 0;
    this.shown = 0;
    this.playing = -1;
    const c = game.canvas;
    c.style.touchAction = "none";
    this.off = new AbortController();
    const on = (/** @type {string} */ name, /** @type {(e: PointerEvent) => void} */ fn) =>
      c.addEventListener(name, /** @type {EventListener} */ (fn), { signal: this.off.signal });
    on("pointerdown", (e) => this.down(e));
    on("pointermove", (e) => this.move(e));
    on("pointerup", (e) => this.up(e, true));
    on("pointercancel", (e) => this.up(e, false));
    on("lostpointercapture", (e) => this.up(e, false));
    window.addEventListener("keydown", () => this.busy(), { signal: this.off.signal });
  }

  /** World units under a pointer event. */
  at(e) {
    const { canvas, camera, view } = this.game;
    const r = canvas.getBoundingClientRect();
    return {
      x: (((e.clientX - r.left) / r.width) * view.W) / camera.scale + camera.x,
      y: (((e.clientY - r.top) / r.height) * view.H) / camera.scale + camera.y,
    };
  }

  find(e) {
    const { canvas, camera, view, world } = this.game;
    const p = this.at(e);
    const unit = view.W / camera.scale / canvas.getBoundingClientRect().width;
    return { p, t: hit(this.act.targets(world), p.x, p.y, (FINGER / 2) * unit) };
  }

  /** The student did something: the coach waits again. */
  busy() {
    this.quiet = 0;
    this.playing = -1;
  }

  down(e) {
    this.busy();
    if (this.game.mode !== "play" || this.held || (e.button && e.pointerType === "mouse")) return;
    const { p, t } = this.find(e);
    if (!t) return;
    this.held = { id: t.id, sx: e.clientX, sy: e.clientY, pointer: e.pointerId, far: false, drag: !!t.drag };
    this.game.canvas.setPointerCapture?.(e.pointerId);
    if (t.drag) this.act.grab?.(t.id, p);
  }

  move(e) {
    const h = this.held;
    if (!h) {
      if (e.pointerType !== "mouse" || this.game.mode !== "play") return;
      const { t } = this.find(e);
      const over = t ? t.id : "";
      if (over !== this.over) {
        this.over = over;
        this.game.canvas.style.cursor = t ? (t.drag ? "grab" : "pointer") : "";
      }
      return;
    }
    if (e.pointerId !== h.pointer) return;
    this.busy();
    if (!h.far && Math.hypot(e.clientX - h.sx, e.clientY - h.sy) > SLOP) h.far = true;
    if (h.far && h.drag) this.act.move?.(h.id, this.at(e));
  }

  up(e, clean) {
    const h = this.held;
    if (!h || e.pointerId !== h.pointer) return;
    this.held = null;
    const p = this.at(e);
    if (clean && !h.far) {
      if (h.drag) this.act.drop?.(h.id, p, true);
      this.act.tap?.(h.id, p);
    } else if (h.drag) this.act.drop?.(h.id, p, !clean);
  }

  /** Drawn by the shell in world space, on top of the scene. */
  draw(ctx, world, dt) {
    if (this.game.mode !== "play" || this.held) return;
    this.quiet += dt;
    if (this.playing < 0) {
      if (this.shown > 3 || this.quiet < (this.shown ? AGAIN : FIRST)) return;
      this.playing = 0;
      this.shown++;
    }
    const g = this.act.gesture?.(world);
    if (!g) {
      this.playing = -1;
      return;
    }
    this.playing += dt / SHOW;
    if (this.playing >= 1) {
      this.playing = -1;
      this.quiet = 0;
      return;
    }
    // Calm motion: the hand rests at the start with an arrow to the end; nothing travels.
    const k = motion.calm ? { at: 0, press: 1, alpha: 1 } : coachPose(this.playing);
    const tx = g.tx ?? g.x;
    const ty = g.ty ?? g.y;
    const s = Math.max(1, W / 960, H / 900) / this.game.camera.scale;
    ctx.save();
    ctx.globalAlpha = k.alpha * 0.92;
    if (tx !== g.x || ty !== g.y) {
      ctx.strokeStyle = "#fff3d6";
      ctx.lineWidth = 3 * s;
      ctx.lineCap = "round";
      ctx.setLineDash([2 * s, 9 * s]);
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    hand(ctx, g.x + (tx - g.x) * k.at, g.y + (ty - g.y) * k.at, s, k.press);
    ctx.restore();
  }

  /** A new level: the coach may show again. */
  reset() {
    this.held = null;
    this.shown = 0;
    this.busy();
  }

  dispose() {
    this.off.abort();
    this.game.canvas.style.cursor = "";
  }
}

/** A pointing hand whose fingertip is at (x, y). */
function hand(ctx, x, y, s, press) {
  ctx.save();
  ctx.translate(x, y);
  if (press > 0) {
    ctx.strokeStyle = "#f2c15b";
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.arc(0, 0, (10 + 8 * press) * s, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.scale(s, s);
  ctx.translate(0, (1 - press) * 7);
  ctx.rotate(-0.18);
  ctx.fillStyle = "#fff8e8";
  ctx.strokeStyle = "#17324d";
  ctx.lineWidth = 2.5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 4);
  ctx.quadraticCurveTo(0, -4, 5, 4);
  ctx.lineTo(5, 20);
  ctx.quadraticCurveTo(12, 17, 13, 23);
  ctx.quadraticCurveTo(20, 21, 20, 28);
  ctx.quadraticCurveTo(26, 27, 26, 34);
  ctx.lineTo(24, 46);
  ctx.quadraticCurveTo(21, 54, 12, 54);
  ctx.lineTo(4, 54);
  ctx.quadraticCurveTo(-3, 53, -7, 45);
  ctx.lineTo(-16, 31);
  ctx.quadraticCurveTo(-14, 25, -5, 33);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
