// The 3D museum behind one small interface. The panel beside it stays the source of truth.
import * as THREE from "three";
import { createEffects } from "./effects.mjs";
import { createEngine } from "./engine.mjs";
import { labeller } from "./look.mjs";
import { createRoom } from "./rooms.mjs";
import { createTower } from "./tower.mjs";
import { playTurn } from "./turn.mjs";

// `text` and `formatQ` are passed in, so this lazy chunk never reaches back into the page's entry chunk.
export async function createMuseum(host, { calm, onLost, text, formatQ }) {
  await Promise.race([document.fonts?.load('700 52px "Hanken Grotesk"') ?? null, new Promise((r) => setTimeout(r, 800))]).catch(() => {});
  const engine = createEngine(host, { calm, onLost });
  if (!engine) return null;
  const labels = labeller();
  const tower = createTower(engine, labels);
  const fx = createEffects(engine);
  const canvas = engine.canvas;
  let roomLabels = null;
  let room = null;
  let film = null;
  let state = { lit: {}, finds: [], turn: false, vault: false, beam: false };
  let pick = null;
  let trip = 0;
  let floor = 0;
  let solvedLocks = 0;
  let queued = null; // the latest view asked for while the elevator was moving
  let moving = false;
  let arrived = false;

  function leave() {
    film?.dispose();
    film = null;
    room?.dispose();
    roomLabels?.dispose();
    room = null;
    roomLabels = null;
  }
  function open(place) {
    leave();
    tower.show(false);
    roomLabels = labeller();
    room = createRoom(engine, { kind: place.kind, floor: place.kind === "gallery" ? place.floor : 0, label: roomLabels, fx, text: (m) => text(m), format: (m) => (m.label ? text(m.label) : formatQ(m.v)) });
    room.lights(state, true);
    room.picking(!!pick);
    solvedLocks = 0;
  }
  function home(intro = false) {
    leave();
    tower.place(floor);
    tower.show(true);
    tower.settle(intro);
  }
  async function go(place, { instant = false } = {}) {
    const mine = ++trip;
    const stale = () => mine !== trip;
    const inside = place.kind === "gallery" || place.kind === "collection" || place.kind === "daily";
    const to = place.kind === "gallery" ? place.floor : 0;
    queued = { view: null, vertical: false, cursor: null };
    moving = true;
    pick = null;
    canvas.style.cursor = "";
    if (instant || calm()) {
      engine.fade(1, 0);
      floor = to;
      tower.place(to);
      if (inside) open(place);
      else home(!arrived);
    } else {
      const wasInside = !!room;
      if (wasInside) {
        await room.exit();
        if (stale()) return;
        await engine.fade(0, 200);
        if (stale()) return;
        leave();
        tower.show(true);
        tower.emerge(floor);
      } else {
        leave();
        tower.show(true);
      }
      engine.fade(1, 280);
      if (to !== floor) {
        if (!wasInside) await tower.zoomTo(floor);
        if (stale()) return;
        await tower.ride(to);
        floor = to;
        if (stale()) return;
      }
      if (inside) {
        await tower.dive(to);
        if (stale()) return;
        await engine.fade(0, 180);
        if (stale()) return;
        open(place);
        engine.fade(1, 380);
      } else home();
    }
    floor = to;
    arrived = true;
    moving = false;
    const late = queued;
    queued = null;
    if (late.view) show(late.view, late.vertical);
    if (late.cursor) cursor(late.cursor);
    if (!inside) return;
    const entered = room.enter();
    if (!instant) await entered;
  }
  function show(view, vertical) {
    if (moving) {
      queued.view = view;
      queued.vertical = vertical;
      return;
    }
    if (!room) return;
    if (!view) room.hide();
    else room.exhibit(view.kind, vertical).show(view);
    engine.wake();
  }
  function cursor(v) {
    if (moving) queued.cursor = v;
    else room?.current()?.cursor(v);
  }
  function setPick(fn) {
    pick = fn;
    canvas.style.cursor = fn ? "pointer" : "";
    room?.picking(!!fn);
    if (!fn) tower.hover(null);
  }

  // A press on the exhibit moves a piece. A drag anywhere else looks around.
  let press = null;
  const down = (e) => {
    if (e.button !== 0) return;
    const at = pick && !moving && room ? room.current()?.read(e) : null;
    press = { x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, placing: !!at, dragged: false };
    if (at) pick(...at);
  };
  const move = (e) => {
    if (!press) {
      if (!room && pick && !moving && e.pointerType !== "touch") tower.hover(tower.floorAt(e));
      return;
    }
    if (press.placing) {
      const at = e.pointerType !== "touch" && pick ? room?.current()?.read(e) : null;
      if (at) pick(...at);
      return;
    }
    if (!press.dragged && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 8) return;
    press.dragged = true;
    const r = canvas.getBoundingClientRect();
    engine.turnView(((e.clientX - press.px) / r.width) * 2.2, ((e.clientY - press.py) / r.height) * 1.1);
    press.px = e.clientX;
    press.py = e.clientY;
  };
  const up = (e) => {
    if (press && !press.dragged && !room && pick && !moving) {
      const n = tower.floorAt(e);
      if (n !== null) pick(n);
    }
    press = null;
  };
  const cancel = () => {
    press = null;
    tower.hover(null);
  };
  const reset = () => {
    engine.view.yaw = engine.view.pitch = 0;
    engine.wake();
  };
  const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: cancel, pointerleave: cancel, dblclick: reset };
  for (const [type, fn] of Object.entries(listeners)) canvas.addEventListener(type, fn);

  tower.lights(state, true);
  tower.show(true);
  tower.settle();
  engine.warm();
  return {
    go, show, cursor,
    pick: setPick,
    lights(next) {
      if (!next) return;
      state = next;
      tower.lights(next, !!room);
      room?.lights(next, false);
    },
    celebrate(kind) {
      if (kind === "lock") solvedLocks++;
      if (calm()) {
        if (kind === "lock") room?.unlock(solvedLocks);
        if (kind === "finale") room?.unlock(9);
        engine.wake();
        return;
      }
      room?.react(kind, solvedLocks);
      if (kind === "lock") room?.unlock(solvedLocks);
      if (kind === "finale") room?.unlock(9);
    },
    turn(onCaption) {
      home();
      film = playTurn(engine, tower, labels, fx, onCaption);
      return film;
    },
    /** Called when the motion preference changes. */
    motion() {
      const still = calm();
      engine.setCalm(still);
      if (still) return;
      if (room) room.enter();
      else if (!film) tower.settle(true);
    },
    debug: () => ({ ...engine.stats(), room: !!room, floor, moving }),
    dispose() {
      trip++;
      for (const [type, fn] of Object.entries(listeners)) canvas.removeEventListener(type, fn);
      leave();
      fx.dispose();
      tower.dispose();
      labels.dispose();
      engine.dispose();
    },
  };
}
