// Crystal Island: a place to explore. Walk to a chest, solve its lock, and send its crystal to the beacon.
import { THREE, clear } from "../engine/stage3.js";
import { Ball, Box, Tube, burst, chest, cloud, crystal, group, island, mat, mesh, palm, pip, rock, tag, tree } from "../art/props.js";
import { checkTyped } from "../models/quest-model.js";
import { bankEs, stepsEs } from "../../shell/bank-es.js";
import { L, esc, isEs, minus, pick } from "../kit.js";

const CHESTS = [
  { at: [-6.6, 4.4], place: L("palm beach", "playa de palmas") },
  { at: [6.8, 4], place: L("rock garden", "jardín de rocas") },
  { at: [-8, -2.4], place: L("pine woods", "bosque de pinos") },
  { at: [7.6, -3.2], place: L("old camp", "campamento viejo") },
  { at: [-3.4, -8], place: L("north shore", "costa norte") },
  { at: [3.8, -7.6], place: L("mushroom ring", "círculo de hongos") },
];
const R = 11.4;
const REACH = 1.9;
// Round things the explorer walks around: [x, z, radius].
const BLOCKS = [[0, 0, 1.5], [-9, 1.4, 0.8], [-5.2, -5, 0.7], [-7, -5.4, 0.7], [-5, -1.6, 0.6], [9.2, 1, 0.9], [4.6, 6.8, 0.8], [5, -1.2, 0.7], [-3.2, 7.6, 0.6], [-9, 4.8, 0.6]];

export function play(ctx) {
  const deck = ctx.deck();
  let misses = 0;
  let near = -1;
  let gems = 0;
  let quiet = false;
  const boxes = CHESTS.map((c) => ({ ...c, open: false, q: null, tries: 0 }));
  const hero = { x: 0, z: 5, facing: 0, goal: null };
  const keys = new Set();
  const stage = ctx.openStage({ label: pick(L("An island with six treasure chests around a beacon", "Una isla con seis cofres alrededor de un faro")), sky: ["#6cc5e8", "#e9f7f2"], fog: ["#bfe6ee", 34, 80], fov: 42 });
  const world = stage ? build() : null;

  function build() {
    const { scene } = stage;
    const sea = mesh(new THREE.CircleGeometry(90, 48), new THREE.MeshStandardMaterial({ color: "#2fa9bd", roughness: 0.35 }), [0, -0.62, 0], { cast: false });
    sea.rotation.x = -Math.PI / 2;
    sea.material.userData.surface = "water";
    const sand = mesh(new Tube(R + 1.6, R + 2.6, 0.7, 40), "#f0d9a4", [0, -0.42, 0], { cast: false, receive: true });
    const grass = mesh(new Tube(R - 0.7, R - 0.2, 0.2, 34), "#74bf69", [0, -0.1, 0], { cast: false, receive: true });
    sand.material.userData.surface = grass.material.userData.surface = "ground";
    scene.add(sea, sand, grass);
    const put = (o, x, z, turn = 0) => { o.position.set(x, 0, z); o.rotation.y = turn; scene.add(o); return o; };
    put(palm(2.4), -9, 1.4); put(palm(2.1), -9, 4.8, 2); put(palm(2.2), -3.2, 7.6, 1);
    put(tree(1.9), -5.2, -5); put(tree(2.2, "#2f7d4f"), -7, -5.4); put(tree(1.7, "#4c9b63"), -5, -1.6);
    put(rock(1), 9.2, 1); put(rock(0.9, "#a49a8c"), 4.6, 6.8); put(rock(0.75), 5, -1.2);
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const cap = mesh(new Ball(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? "#d9483b" : "#f08a3c", [0, 0.32, 0]);
      put(group(mesh(new Tube(0.08, 0.11, 0.36, 6), "#fff4e2", [0, 0.16, 0]), cap), 3.8 + Math.cos(a) * 1.9, -7.6 + Math.sin(a) * 1.9);
    }
    const tent = mesh(new THREE.ConeGeometry(1.1, 1.5, 4), "#e8a33d", [9.3, 0.75, -4.6]);
    scene.add(tent);
    for (let i = 0; i < 6; i += 1) { const c = cloud(2 + (i % 3)); c.position.set(-34 + i * 14, 9 + (i % 2) * 4, -38); scene.add(c); }
    for (const [x, z, r] of [[-24, -22, 3], [22, -26, 4]]) { const far = island(r, { depth: 1 }); far.position.set(x, 0, z); far.add(tree(2)); scene.add(far); }
    // The beacon: a tower with six sockets, one for each crystal.
    const lamp = crystal("#dfe7ee", 0.75);
    lamp.position.y = 4.4;
    lamp.material.emissiveIntensity = 0;
    const tower = group(mesh(new Tube(1.15, 1.4, 0.6, 12), "#c9c3b4", [0, 0.3, 0], { receive: true }), mesh(new Tube(0.55, 0.85, 2.7, 12), "#f7f2e6", [0, 1.9, 0]), mesh(new Tube(0.95, 0.75, 0.3, 12), "#1f5fbf", [0, 3.35, 0]), lamp);
    scene.add(tower);
    const chests = boxes.map((b, i) => {
      const c = chest();
      const [x, z] = b.at;
      c.scale.setScalar(1.15);
      put(c, x, z, Math.atan2(-x, 6 - z) * 0.4);
      const label = tag(String(i + 1), { height: 0.72, wide: 1, radius: 0.5, bg: "#fff8e6" });
      label.position.set(x, 1.75, z);
      scene.add(label);
      return { c, label };
    });
    const loose = [[-2.6, 3], [2.4, 3.4], [-6, 1.6], [6.3, 1], [-7.6, -4], [-1.8, -5.4], [1.6, -5.4], [9.2, -1.2], [0, 8.6], [-2.8, -2.6], [2.9, -2.8], [-5.4, 7]].map(([x, z], i) => {
      const g = crystal(["#35c4c0", "#ffc53d", "#ff8a4c"][i % 3], 0.2);
      return put(g, x, z);
    });
    loose.forEach((g) => (g.position.y = 0.55));
    const body = pip();
    scene.add(body);
    const spot = mesh(new THREE.RingGeometry(0.28, 0.4, 24), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.8 }), [0, 0.03, 0], { cast: false });
    spot.rotation.x = -Math.PI / 2;
    spot.visible = false;
    scene.add(spot);
    let back = 9.5;
    const w = { body, chests, loose, lamp, tower, spot, ground: [grass, sand], cam: new THREE.Vector3(0, 7, 15), look: null };
    stage.fit((aspect) => { back = aspect < 0.9 ? 12.5 : 9.5; follow(w, 1, back); });
    stage.onTap(() => [grass, sand, ...chests.map((c) => c.c)], (h) => {
      const i = chests.findIndex(({ c }) => { let o = h.object; while (o && o !== c) o = o.parent; return Boolean(o); });
      if (i > -1) return goTo(i);
      walkTo(h.point.x, h.point.z);
    });
    stage.onFrame((t, dt) => {
      step(dt);
      follow(w, Math.min(1, dt * 4), back);
      const moving = hero.moving;
      body.position.set(hero.x, moving ? Math.abs(Math.sin(t * 9)) * 0.1 : 0, hero.z);
      body.rotation.y += shortest(hero.facing - body.rotation.y) * Math.min(1, dt * 9);
      body.userData.feet.forEach((f, i) => (f.position.z = 0.02 + (moving ? Math.sin(t * 9 + i * Math.PI) * 0.14 : 0)));
      loose.forEach((g, i) => { g.rotation.y = t * 1.5 + i; });
      lamp.rotation.y = t * 0.7;
      spot.visible = Boolean(hero.goal);
      if (hero.goal) spot.position.set(hero.goal[0], 0.03, hero.goal[1]);
    });
    return w;
  }
  const shortest = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function follow(w, pull, back) {
    const want = new THREE.Vector3(hero.x * 0.8, 6.4 + (back - 9.5) * 0.5, hero.z + back);
    w.cam.lerp(want, pull);
    stage.camera.position.copy(w.cam);
    w.look ??= new THREE.Vector3(hero.x, 0.9, hero.z - 1.5);
    w.look.lerp(new THREE.Vector3(hero.x * 0.85, 0.9, hero.z - 1.5), pull);
    stage.camera.lookAt(w.look);
    stage.sun.position.set(hero.x - 7, 14, hero.z + 9);
    stage.sun.target.position.set(hero.x, 0, hero.z);
  }
  function step(dt) {
    let dx = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
    let dz = Number(keys.has("ArrowDown")) - Number(keys.has("ArrowUp"));
    if (dx || dz) hero.goal = null;
    else if (hero.goal) {
      dx = hero.goal[0] - hero.x;
      dz = hero.goal[1] - hero.z;
      if (Math.hypot(dx, dz) < 0.15) { hero.goal = null; dx = 0; dz = 0; }
    }
    // A walk that stops getting closer is stuck between two things; put the explorer where it was going.
    if (hero.goal) {
      const left = Math.hypot(hero.goal[0] - hero.x, hero.goal[1] - hero.z);
      if (hero.goal !== hero.aim || left < hero.best - 0.05) [hero.aim, hero.best, hero.stall] = [hero.goal, left, 0];
      else if ((hero.stall += dt) > 0.7) { [hero.x, hero.z] = hero.goal; hero.goal = null; dx = 0; dz = 0; }
    }
    const far = Math.hypot(dx, dz);
    hero.moving = far > 0;
    if (stage) stage.live = hero.moving;
    if (!far) return look();
    const speed = Math.min(5.2 * dt, hero.goal ? far : 9);
    hero.facing = Math.atan2(dx, dz);
    hero.x += (dx / far) * speed;
    hero.z += (dz / far) * speed;
    // Slide around trees, rocks and closed chests instead of stopping at them.
    for (const [x, z, r] of [...BLOCKS, ...boxes.map((b) => [...b.at, 0.55])]) {
      const [ox, oz] = [hero.x - x, hero.z - z];
      const d = Math.hypot(ox, oz) || 0.01;
      const min = r + 0.35;
      if (d < min) {
        const side = hero.goal ? 0.05 : 0;
        hero.x = x + (ox / d) * min - (oz / d) * side;
        hero.z = z + (oz / d) * min + (ox / d) * side;
      }
    }
    const out = Math.hypot(hero.x, hero.z);
    if (out > R + 0.8) { hero.x *= (R + 0.8) / out; hero.z *= (R + 0.8) / out; hero.goal = null; }
    world?.loose.forEach((g) => {
      if (g.visible && Math.hypot(g.position.x - hero.x, g.position.z - hero.z) < 0.7) {
        g.visible = false;
        gems += 1;
        ctx.sound("flip");
        tally();
      }
    });
    look();
  }
  // Opens the lock panel when the explorer stops at a chest; walking past one does not interrupt.
  function look() {
    const passing = keys.size > 0;
    const i = passing ? -1 : boxes.findIndex((b) => Math.hypot(b.at[0] - hero.x, b.at[1] - hero.z) < REACH && (!hero.goal || Math.hypot(b.at[0] - hero.goal[0], b.at[1] - hero.goal[1]) < REACH));
    if (i === near) return;
    near = i;
    if (quiet) return;
    if (i > -1 && !boxes[i].open) lock(i);
    else map();
  }
  // A tap on a tree, rock, chest or the beacon means "go beside it", never inside it.
  const clearSpot = (x, z) => {
    for (const [bx, bz, r] of [...BLOCKS, ...boxes.map((b) => [...b.at, 0.55])]) {
      const d = Math.hypot(x - bx, z - bz);
      const min = r + 0.4;
      if (d < min) [x, z] = d > 0.01 ? [bx + ((x - bx) / d) * min, bz + ((z - bz) / d) * min] : [bx, bz + min];
    }
    return [x, z];
  };
  const walkTo = (x, z) => {
    const d = Math.hypot(x, z);
    const k = d > R + 0.6 ? (R + 0.6) / d : 1;
    hero.goal = clearSpot(x * k, z * k);
    stage?.draw();
  };
  function goTo(i) {
    const [x, z] = boxes[i].at;
    // Arrive in front of the chest. Without motion (or without 3D) the explorer is simply there.
    const spot = [x, z + 1.35];
    if (!world || ctx.reduced()) {
      [hero.x, hero.z] = spot;
      hero.goal = null;
      near = -1;
      if (world) {
        world.body.position.set(hero.x, 0, hero.z);
        world.cam.set(hero.x * 0.8, 6.4, hero.z + 9.5);
        world.look.set(hero.x * 0.85, 0.9, hero.z - 1.5);
        follow(world, 1, 9.5);
        stage.draw();
      }
      look();
      if (near === i && boxes[i].open) map();
    } else if (near === i) {
      lock(i);
    } else walkTo(...spot);
  }

  const opened = () => boxes.filter((b) => b.open).length;
  function tally() {
    const el = ctx.panel.querySelector("[data-gems]");
    if (el) el.textContent = gems;
  }
  function map() {
    if (opened() === boxes.length) return;
    ctx.panel.innerHTML = `<h2>${esc(pick(L("Where to?", "¿Adónde vamos?")))}</h2>
      <p>${esc(pick(L("Walk to a chest, or choose one here.", "Camina hasta un cofre o elige uno aquí.")))}</p>
      <div class="ar-choices two">${boxes.map((b, i) => `<button type="button" class="ar-btn" data-chest="${i}" ${b.open ? "disabled" : ""}><b>${i + 1}</b> ${esc(pick(b.place))}${b.open ? ` <span>✓ ${esc(pick(L("open", "abierto")))}</span>` : ""}</button>`).join("")}</div>
      <p class="ar-tally"><span aria-hidden="true">◆</span> <b data-gems>${gems}</b> ${esc(pick(L("crystals found on the ground", "cristales encontrados en el suelo")))}</p>`;
    ctx.panel.querySelectorAll("[data-chest]").forEach((b) => b.addEventListener("click", () => goTo(Number(b.dataset.chest))));
  }
  function lock(i) {
    const box = boxes[i];
    box.q ??= deck.next();
    const { q } = box;
    hero.goal = null;
    keys.clear();
    const typed = ["number", "fraction"].includes(q.item.kind);
    const symbols = q.item.kind === "fraction" ? ["/", "−"] : ctx.grade >= 6 ? ["−", "."] : ctx.grade >= 5 ? ["."] : [];
    ctx.panel.innerHTML = `<h2 tabindex="-1" data-lock>${esc(pick(L(`Chest ${i + 1}`, `Cofre ${i + 1}`)))} · ${esc(pick(box.place))}</h2>${ctx.questionHtml(q)}
      ${typed
        ? `<form class="ar-answer" data-form><label for="ar-in">${esc(pick(L("Your answer", "Tu respuesta")))}</label><input id="ar-in" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="${q.item.kind === "fraction" || ctx.grade >= 6 ? "text" : "decimal"}" maxlength="24" />${symbols.map((s) => `<button type="button" class="ar-btn key" data-key="${s}" aria-label="${esc(pick({ "/": L("fraction bar", "barra de fracción"), "−": L("negative sign", "signo negativo"), ".": L("decimal point", "punto decimal") }[s]))}">${s}</button>`).join("")}<button class="ar-btn primary">${esc(pick(L("Open", "Abrir")))}</button></form>`
        : `<div class="ar-choices">${q.choices.map((c, k) => `<button type="button" class="ar-btn" data-pick="${k}">${esc(pick(c.text))}</button>`).join("")}</div>`}
      <button type="button" class="ar-btn quiet" data-away>${esc(pick(L("Choose another chest", "Elegir otro cofre")))}</button><div data-shown></div>`;
    ctx.bindQuestion(q);
    const input = ctx.panel.querySelector("#ar-in");
    ctx.panel.querySelector("[data-form]")?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input.value.trim()) { ctx.say(L("Type an answer first.", "Primero escribe una respuesta.")); return input.focus(); }
      reply(i, checkTyped(input.value.replaceAll("−", "-"), q.item), input.value);
    });
    ctx.panel.querySelectorAll("[data-key]").forEach((b) => b.addEventListener("click", () => { input.setRangeText(b.dataset.key, input.selectionStart, input.selectionEnd, "end"); input.focus(); }));
    ctx.panel.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => { const c = q.choices[Number(b.dataset.pick)]; if (!c.right) b.disabled = true; reply(i, c.right, c.text.en); }));
    ctx.panel.querySelector("[data-away]").addEventListener("click", map);
    ctx.say(L("Solve the problem to open the lock.", "Resuelve el problema para abrir el candado."));
    (input || ctx.panel.querySelector("[data-lock]")).focus({ preventScroll: true });
  }
  async function reply(i, right, raw) {
    const box = boxes[i];
    if (box.open || box.done) return;
    ctx.answered(box.q, { correct: right, firstTry: box.tries === 0, raw });
    if (!right) {
      box.tries += 1;
      misses += 1;
      ctx.sound("incorrect");
      ctx.say(L(`${minus(raw)} does not open it. Check your steps and try again.`, `${minus(raw)} no lo abre. Revisa tus pasos e intenta otra vez.`), "try");
      if (box.tries >= 3) offerWorked(i);
      ctx.panel.querySelector("#ar-in")?.select();
      return;
    }
    box.done = true;
    ctx.panel.querySelectorAll("button, input").forEach((el) => (el.disabled = true));
    ctx.sound("good");
    ctx.say(L("The lock opens! A crystal flies to the beacon.", "¡Se abre el candado! Un cristal vuela al faro."), "good");
    if (world) await release(i);
    else await ctx.wait(500);
    if (!ctx.alive) return;
    box.open = true;
    ctx.progress(opened(), boxes.length);
    if (opened() === boxes.length) return light();
    map();
    ctx.panel.querySelector("[data-chest]:not(:disabled)")?.focus({ preventScroll: true });
  }
  // After three tries the worked answer is offered, and the chest then asks a new problem of the same kind.
  function offerWorked(i) {
    const host = ctx.panel.querySelector("[data-shown]");
    if (host.childElementCount) return;
    host.innerHTML = `<button type="button" class="ar-btn" data-show>${esc(pick(L("Show me how, then give me a new one", "Muéstrame cómo y dame uno nuevo")))}</button>`;
    host.firstChild.addEventListener("click", () => {
      const { q } = boxes[i];
      // Spanish only when every line has Spanish; otherwise the English is marked as English.
      const lines = q.item.steps?.length ? q.item.steps : [q.item.explanation].filter(Boolean);
      const spanish = isEs() ? (q.item.steps?.length ? stepsEs(lines) : lines.map(bankEs)) : null;
      const use = spanish?.every(Boolean) ? spanish : lines;
      const mark = isEs() && use === lines ? ' lang="en"' : "";
      host.innerHTML = `<div class="ar-help"><p>${esc(pick(q.text))}</p>${use.map((line) => `<p${mark}>${esc(minus(line))}</p>`).join("")}<p><b>${esc(pick(L("Answer", "Respuesta")))}: ${esc(minus(q.item.displayAnswer))}</b></p></div><button type="button" class="ar-btn primary" data-fresh>${esc(pick(L("New problem", "Problema nuevo")))}</button>`;
      ctx.panel.querySelectorAll("[data-form] *, [data-pick]").forEach((el) => (el.disabled = true));
      deck.missed(q);
      host.querySelector("[data-fresh]").addEventListener("click", () => { boxes[i].q = deck.next(); boxes[i].tries = 0; lock(i); });
      host.querySelector("[data-fresh]").focus();
    });
  }
  async function release(i) {
    quiet = true;
    const { c, label } = world.chests[i];
    const [x, z] = boxes[i].at;
    label.visible = false;
    await stage.tween(500, (t) => { c.userData.lid.rotation.x = -1.9 * t; });
    const gem = crystal("#35c4c0", 0.32);
    stage.scene.add(gem);
    burst(stage, [x, 1.2, z]);
    const a = (i / 6) * Math.PI * 2;
    const to = [Math.cos(a) * 1.05, 3.75, Math.sin(a) * 1.05];
    await stage.tween(1300, (t) => {
      gem.position.set(x + (to[0] - x) * t, 0.8 + (to[1] - 0.8) * t + Math.sin(t * Math.PI) * 2.4, z + (to[2] - z) * t);
      gem.rotation.y = t * 8;
    });
    quiet = false;
  }
  async function light() {
    if (world) {
      quiet = true;
      hero.goal = null;
      world.lamp.material.color.set("#ffe27a");
      world.lamp.material.emissive.set("#ffc53d");
      const beams = [0, 1].map((k) => {
        const m = mesh(new THREE.ConeGeometry(1.5, 13, 20, 1, true), new THREE.MeshBasicMaterial({ color: "#fff2b0", transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false }), [0, 4.4, 0], { cast: false });
        m.geometry.translate(0, -6.5, 0);
        m.rotation.z = k ? Math.PI / 2 : -Math.PI / 2;
        return m;
      });
      const spin = group(...beams);
      stage.scene.add(spin);
      stage.onFrame((t) => (spin.rotation.y = t * 0.6));
      stage.sun.intensity = 1.5;
      hero.x = 0; hero.z = 4.6; hero.facing = 0;
      await stage.tween(900, (t) => { world.lamp.material.emissiveIntensity = 1.6 * t; world.lamp.scale.set(1 + 0.4 * t, 1.5 + 0.5 * t, 1 + 0.4 * t); });
      burst(stage, [0, 5, 0], undefined, 60, 4);
    }
    ctx.finish({ misses, story: L(`You opened 6 chests and lit the beacon. You also found ${gems} loose crystals.`, `Abriste 6 cofres y encendiste el faro. También encontraste ${gems} cristales sueltos.`) });
  }

  const WASD = { w: "ArrowUp", a: "ArrowLeft", s: "ArrowDown", d: "ArrowRight" };
  const keyOf = (e) => WASD[e.key.toLowerCase()] || e.key;
  ctx.listen(document, "keydown", (e) => {
    if (e.target.closest?.("input, dialog") || e.altKey || e.ctrlKey || e.metaKey || !keyOf(e).startsWith("Arrow")) return;
    e.preventDefault();
    keys.add(keyOf(e));
    stage?.draw();
    // With reduced motion nothing animates, so each press takes one step.
    if (!world || ctx.reduced()) { step(0.12); keys.clear(); look(); if (world) { world.body.position.set(hero.x, 0, hero.z); follow(world, 1, 9.5); stage.draw(); } }
  });
  ctx.listen(document, "keyup", (e) => keys.delete(keyOf(e)));
  ctx.listen(globalThis, "blur", () => keys.clear());
  ctx.progress(0, boxes.length);
  map();
  ctx.say(L("Explore the island. Six chests are waiting.", "Explora la isla. Seis cofres te esperan."));
  return {
    state: () => ({ x: hero.x, z: hero.z, near, opened: opened(), misses, gems, answer: near > -1 ? boxes[near].q?.item.displayAnswer : null, choice: near > -1 ? boxes[near].q?.choices.findIndex((c) => c.right) : -1 }),
    dispose: () => world && clear(world.body),
  };
}
