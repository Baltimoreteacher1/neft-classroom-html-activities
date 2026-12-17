// The 3D museum behind one small interface. The panel beside it stays the source of truth.
import * as THREE from "three";
import { createBuilding } from "./building.mjs";
import { createEffects } from "./effects.mjs";
import { createEngine } from "./engine.mjs";
import { labeller, put } from "./look.mjs";
import { createRoom } from "./rooms.mjs";
import { playTurn } from "./turn.mjs";

const VEIL = 280;

// `text` and `formatQ` are passed in, so this lazy chunk never reaches back into the page's entry chunk.
export async function createMuseum(host, { calm, onLost, text, formatQ }) {
  await Promise.race([document.fonts?.load('700 52px "Hanken Grotesk"') ?? null, new Promise((r) => setTimeout(r, 800))]).catch(() => {});
  const engine = createEngine(host, { calm, onLost });
  if (!engine) return null;
  const labels = labeller();
  const building = createBuilding(engine, labels);
  const fx = createEffects(engine);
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

  const pause = (ms) => new Promise((r) => setTimeout(r, calm() ? 0 : ms));
  const veil = async (on) => {
    host.classList.toggle("veil", on);
    await pause(VEIL);
  };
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
    building.show(false);
    roomLabels = labeller();
    room = createRoom(engine, { kind: place.kind, floor: place.kind === "gallery" ? place.floor : 0, label: roomLabels, text: (m) => text(m), format: (m) => (m.label ? text(m.label) : formatQ(m.v)) });
    room.lights(state, true);
    solvedLocks = 0;
  }
  async function go(place, { instant = false } = {}) {
    const mine = ++trip;
    const stale = () => mine !== trip;
    const inside = place.kind === "gallery" || place.kind === "collection" || place.kind === "daily";
    const to = place.kind === "gallery" ? place.floor : 0;
    queued = { view: null, vertical: false, cursor: null };
    moving = true;
    if (instant || calm()) {
      if (inside) open(place);
      else home();
      building.place(to);
    } else {
      const wasInside = !!room;
      if (wasInside) {
        await veil(true);
        if (stale()) return;
        leave();
        building.show(true);
        building.place(floor);
      }
      if (to !== floor || (inside && !wasInside)) {
        if (!wasInside) await building.zoomTo(floor);
        if (stale()) return;
        host.classList.remove("veil");
        await building.ride(to);
        if (stale()) return;
      }
      if (inside) {
        await veil(true);
        if (stale()) return;
        open(place);
      } else home();
    }
    floor = to;
    moving = false;
    host.classList.remove("veil");
    if (queued.view) show(queued.view, queued.vertical);
    if (queued.cursor) cursor(queued.cursor);
    queued = null;
    if (inside && !instant) await room.enter();
    else if (inside) room.enter();
  }
  function home() {
    leave();
    building.show(true);
    building.settle();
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
  const centre = () => room?.current()?.focus() ?? new THREE.Vector3(0, 0, 1);

  let held = false;
  const read = (e) => {
    if (!pick || moving) return;
    if (!room) {
      if (e.type === "pointerup") {
        const n = building.floorAt(e);
        if (n !== null) pick(n);
      }
      return;
    }
    const at = room.current()?.read(e);
    if (at) pick(...at);
  };
  const down = (e) => {
    held = true;
    if (room) read(e);
  };
  const move = (e) => held && room && e.pointerType !== "touch" && read(e);
  const up = (e) => {
    if (held && !room) read(e);
    held = false;
  };
  engine.canvas.addEventListener("pointerdown", down);
  engine.canvas.addEventListener("pointermove", move);
  engine.canvas.addEventListener("pointerup", up);

  building.lights(state, true);
  building.settle();
  return {
    go, show, cursor,
    pick(fn) {
      pick = fn;
      engine.canvas.style.cursor = fn ? "pointer" : "";
    },
    lights(next) {
      if (!next) return;
      state = next;
      building.lights(next, !!room);
      room?.lights(next, false);
    },
    celebrate(kind) {
      if (calm()) {
        if (kind === "lock") room?.unlock(++solvedLocks);
        if (kind === "finale") room?.unlock(9);
        engine.wake();
        return;
      }
      if (kind === "spark") fx.burst(centre());
      else if (kind === "power") for (const x of [-4, 0, 4]) fx.burst(new THREE.Vector3(x, 1.5, 2), { n: 34, spread: 3, size: 0.55, ms: 1500 });
      else if (kind === "beam") fx.column(put(new THREE.Object3D(), 0, 8, -2).position);
      else if (kind === "lock") {
        room?.unlock(++solvedLocks);
        fx.burst(new THREE.Vector3(0, 0.4, 1), { spread: 2.6 });
      } else if (kind === "finale") {
        room?.unlock(9);
        fx.column(new THREE.Vector3(0, 8, -1));
        fx.burst(new THREE.Vector3(0, 0.5, 1), { n: 70, spread: 5, size: 0.6, ms: 2200 });
      }
    },
    turn(onCaption) {
      home();
      film = playTurn(engine, building, labels, onCaption);
      return film;
    },
    debug: () => ({ ...engine.stats(), room: !!room, floor, moving }),
    dispose() {
      trip++;
      engine.canvas.removeEventListener("pointerdown", down);
      engine.canvas.removeEventListener("pointermove", move);
      engine.canvas.removeEventListener("pointerup", up);
      leave();
      fx.dispose();
      building.dispose();
      labels.dispose();
      engine.dispose();
    },
  };
}
