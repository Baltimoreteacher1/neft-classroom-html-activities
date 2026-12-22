// City Claim: take turns covering a 10 by 10 city. Placing well is the strategy; the area is the mathematics.
import { THREE } from "../engine/stage3.js";
import { Box, Cone, burst, cloud, group, island, mat, mesh, tree } from "../art/props.js";
import { CITY, claim, emptyCity, fittingRoll, fits, footprints, places, robotMove, rollArea, score, turnsFor } from "../models/claim-model.js";
import { L, esc, pick } from "../kit.js";

const COLORS = ["", "#f07a3a", "#2f78d0"];

export function play(ctx) {
  const TURNS = turnsFor(ctx.grade);
  let skipped = 0;
  let friend = null;
  let city = emptyCity();
  let turn = 0;
  let who = 1;
  let roll = null;
  let shape = null;
  let spot = null;
  let phase = "place";
  let misses = 0;
  let tries = 0;
  const built = [];
  const stage = ctx.openStage({ label: pick(L("A city grid seen from above", "Una cuadrícula de ciudad vista desde arriba")), sky: ["#a5d8f0", "#fff1dc"], fog: ["#f3f1e4", 40, 90], fov: 32 }, { board: true });
  const C = (i) => i - (CITY - 1) / 2;
  const world = stage ? build() : null;

  function build() {
    const { scene } = stage;
    const land = island(9.6, { depth: 4, sides: 12 });
    land.position.y = -0.2;
    scene.add(land, mesh(new Box(CITY + 0.7, 0.2, CITY + 0.7), "#b9b3a6", [0, -0.12, 0], { cast: false, receive: true }));
    const shapeOf = new Box(0.92, 0.08, 0.92);
    const tiles = [];
    for (let x = 0; x < CITY; x += 1) for (let z = 0; z < CITY; z += 1) {
      const t = mesh(shapeOf, new THREE.MeshStandardMaterial({ color: (x + z) % 2 ? "#e9f0dc" : "#dbe7cb", roughness: 0.95 }), [C(x), 0.02, C(z)], { cast: false, receive: true });
      t.userData = { x, z };
      tiles.push(t);
      scene.add(t);
    }
    for (const [x, z, s] of [[-7.2, -4, 1.7], [-7.4, 2, 1.4], [7.3, -3, 1.8], [7.1, 3, 1.3], [0, -7.3, 1.6]]) { const t = tree(s); t.position.set(x, 0, z); scene.add(t); }
    for (let i = 0; i < 4; i += 1) { const c = cloud(1.8); c.position.set(-15 + i * 10, 4 + (i % 2) * 2, -22); scene.add(c); }
    const plan = mesh(new Box(1, 0.3, 1), new THREE.MeshBasicMaterial({ color: COLORS[1], transparent: true, opacity: 0.6 }), [0, 0.2, 0], { cast: false });
    plan.visible = false;
    scene.add(plan);
    const w = { tiles, plan, homes: [] };
    stage.fit((aspect) => {
      const back = aspect < 0.9 ? 27 : aspect < 1.3 ? 23 : 19.5;
      stage.camera.position.set(0, back * 0.96, back * 0.42);
      stage.camera.lookAt(0, 0, 0.5);
    });
    stage.onHover(() => tiles, (h) => { if (h && phase === "place" && human()) { move(h.object.userData.x, h.object.userData.z); } });
    stage.onTap(() => tiles, (h) => { if (phase === "place" && human()) { move(h.object.userData.x, h.object.userData.z); place(); } });
    return w;
  }
  const human = () => friend !== null && (who === 1 || friend);
  const nameOf = (n) => (n === 1 ? (friend ? L("Orange", "Naranja") : L("You", "Tú")) : friend ? L("Blue", "Azul") : L("Robot", "Robot"));
  const keepIn = (v, size) => Math.max(0, Math.min(CITY - size, v));
  // The plan is held near its middle, so it sits under the finger or the pointer.
  function move(x, z) {
    if (!shape) return;
    spot = [keepIn(x - Math.floor((shape[0] - 1) / 2), shape[0]), keepIn(z - Math.floor((shape[1] - 1) / 2), shape[1])];
    show();
  }
  function show() {
    const ready = shape && spot && phase === "place" && human();
    const ok = ready && fits(city, ...spot, ...shape);
    if (world) {
      world.plan.visible = Boolean(ready);
      if (ready) {
        world.plan.scale.set(shape[0] - 0.08, 1, shape[1] - 0.08);
        world.plan.position.set(C(spot[0]) + (shape[0] - 1) / 2, 0.24, C(spot[1]) + (shape[1] - 1) / 2);
        world.plan.material.color.set(ok ? COLORS[who] : "#5d6675");
        world.plan.material.opacity = ok ? 0.72 : 0.4;
      }
      stage.draw();
    }
    if (ctx.flat) {
      const inPlan = (x, z) => ready && x >= spot[0] && x < spot[0] + shape[0] && z >= spot[1] && z < spot[1] + shape[1];
      const focus = document.activeElement?.closest?.("[data-lot]")?.dataset.lot;
      ctx.board.innerHTML = `<div class="ar-grid ten" role="grid" aria-label="${esc(pick(L("City seen from above", "Ciudad vista desde arriba")))}">${Array.from({ length: CITY }, (_, z) => `<div role="row">${Array.from({ length: CITY }, (_, x) => `<button type="button" role="gridcell" tabindex="${(spot || [0, 0])[0] === x && (spot || [0, 0])[1] === z ? 0 : -1}" data-lot="${x},${z}" class="p${city[x][z]}${inPlan(x, z) ? (ok ? " plan" : " bad") : ""}" aria-label="${esc(pick(L(`Row ${z + 1}, column ${x + 1}, ${city[x][z] ? "built" : "empty"}`, `Fila ${z + 1}, columna ${x + 1}, ${city[x][z] ? "construido" : "vacío"}`)))}">${city[x][z] === 1 ? "▲" : city[x][z] === 2 ? "■" : ""}</button>`).join("")}</div>`).join("")}</div>`;
      if (focus) ctx.board.querySelector(`[data-lot="${focus}"]`)?.focus({ preventScroll: true });
    }
  }
  // Orange roofs come to a point and blue roofs are flat, so the owner never depends on colour alone.
  async function raise(x, z, l, w, owner) {
    city = claim(city, x, z, l, w, owner);
    built.push({ l, w, owner });
    if (!world) return ctx.wait(300);
    const h = 0.4 + Math.min(0.7, (l * w) / 28);
    const g = group();
    for (let i = 0; i < l; i += 1) for (let j = 0; j < w; j += 1) {
      const tall = h * (0.75 + (((x + i) * 7 + (z + j) * 5) % 5) * 0.09);
      const at = [i - (l - 1) / 2, 0, j - (w - 1) / 2];
      g.add(mesh(new Box(0.86, tall, 0.86), mat(COLORS[owner], { flatShading: true }), [at[0], tall / 2, at[2]], { receive: true }));
      const panes = mesh(new Box(0.9, 0.12, 0.5), new THREE.MeshStandardMaterial({ color: "#fff4c9", emissive: "#ffe08a", emissiveIntensity: 0.4 }), [at[0], tall * 0.6, at[2]], { cast: false });
      g.add(panes);
      if (owner === 1) { const roof = mesh(new Cone(0.6, 0.42, 4), "#b9481d", [at[0], tall + 0.2, at[2]]); roof.rotation.y = Math.PI / 4; g.add(roof); }
      else g.add(mesh(new Box(0.6, 0.12, 0.6), "#cfe2fb", [at[0], tall + 0.06, at[2]]));
    }
    g.position.set(C(x) + (l - 1) / 2, 0, C(z) + (w - 1) / 2);
    stage.scene.add(g);
    world.homes.push(g);
    if (owner === 1 || friend) burst(stage, [g.position.x, 1.5, g.position.z], undefined, 16, 1.8);
    await stage.tween(700, (t) => { g.scale.y = Math.max(0.01, t); });
  }

  function choose() {
    ctx.panel.innerHTML = `<h2>${esc(pick(L("Who is playing?", "¿Quién juega?")))}</h2><div class="ar-choices two"><button type="button" class="ar-btn primary" data-mode="0">${esc(pick(L("Me and the robot", "Yo y el robot")))}</button><button type="button" class="ar-btn" data-mode="1">${esc(pick(L("Two players", "Dos jugadores")))}</button></div><p>${esc(pick(L(`Each side gets up to ${TURNS} turns. Cover the most squares. The game ends early if nobody can build.`, `Cada lado tiene hasta ${TURNS} turnos. Cubre más cuadrados. El juego termina antes si nadie puede construir.`)))}</p>`;
    ctx.panel.querySelectorAll("[data-mode]").forEach((b) => b.addEventListener("click", () => { friend = b.dataset.mode === "1"; ctx.progress(0, TURNS); begin(true); }));
    show();
  }
  const scoreHtml = () => `<div class="ar-score"><div class="p1${who === 1 ? " on" : ""}"><span><i aria-hidden="true">▲</i> ${esc(pick(nameOf(1)))}</span><b data-s1>${score(city, 1)}</b></div><div class="p2${who === 2 ? " on" : ""}"><span><i aria-hidden="true">■</i> ${esc(pick(nameOf(2)))}</span><b data-s2>${score(city, 2)}</b></div></div>`;

  async function begin(focus = false) {
    phase = "place";
    tries = 0;
    roll = fittingRoll(ctx.grade, city, ctx.rng);
    if (!roll) {
      // Only when neither side can build does the game stop early.
      phase = "skip";
      skipped += 1;
      if (skipped > 1) return end();
      ctx.say(L(`${nameOf(who).en}: nothing fits this turn.`, `${nameOf(who).es}: no cabe nada en este turno.`));
      await ctx.wait(1200);
      return ctx.alive ? pass() : undefined;
    }
    skipped = 0;
    const area = roll.mode === "area";
    shape = area ? [2, 2] : footprints(roll)[0];
    if (!places(city, ...shape).length && !area) shape = footprints(roll).at(-1);
    spot = [keepIn(4, shape[0]), keepIn(4, shape[1])];
    if (!human()) return robot();
    controls();
    show();
    ctx.say(friend ? L(`${nameOf(who).en}: choose where to build.`, `${nameOf(who).es}: elige dónde construir.`) : L("Your turn. Choose where to build.", "Tu turno. Elige dónde construir."));
    if (focus) ctx.panel.querySelector("[data-turn], [data-side]")?.focus({ preventScroll: true });
  }
  function task() {
    if (roll.mode === "strip") return L(`Build a row for ${roll.a} + ${roll.b} squares`, `Construye una fila para ${roll.a} + ${roll.b} cuadrados`);
    if (roll.mode === "array") return L(`Build ${roll.a} ${roll.a === 1 ? "row" : "rows"} of ${roll.b}`, `Construye ${roll.a} ${roll.a === 1 ? "fila" : "filas"} de ${roll.b}`);
    return L(`Build a rectangle with an area of ${roll.area}`, `Construye un rectángulo con un área de ${roll.area}`);
  }
  const moveKeys = () => `<div class="ar-pad" role="group" aria-label="${esc(pick(L("Move the plan", "Mover el plano")))}">${[["ArrowLeft", "←", L("Left", "Izquierda")], ["ArrowUp", "↑", L("Up", "Arriba")], ["ArrowDown", "↓", L("Down", "Abajo")], ["ArrowRight", "→", L("Right", "Derecha")]].map(([k, s, n]) => `<button type="button" class="ar-btn" data-nudge="${k}" aria-label="${esc(pick(n))}">${s}</button>`).join("")}</div>`;
  function controls() {
    const area = roll.mode === "area";
    ctx.panel.innerHTML = `${scoreHtml()}<p class="ar-q" data-q>${esc(pick(task()))}</p>
      ${area ? `<div class="ar-sides">${[0, 1].map((k) => `<div role="group" aria-label="${esc(pick(k ? L("Second side", "Segundo lado") : L("First side", "Primer lado")))}"><button type="button" class="ar-btn" data-side="${k},-1" aria-label="${esc(pick(L("Shorter", "Más corto")))}">−</button><b data-len="${k}">${shape[k]}</b><button type="button" class="ar-btn" data-side="${k},1" aria-label="${esc(pick(L("Longer", "Más largo")))}">+</button></div>`).join(`<span aria-hidden="true">×</span>`)}</div>` : `<div class="ar-row"><button type="button" class="ar-btn" data-turn>⟳ ${esc(pick(L("Turn it", "Girarlo")))}</button></div>`}
      ${moveKeys()}
      <div class="ar-row"><button type="button" class="ar-btn primary" data-place>${esc(pick(L("Build here", "Construir aquí")))}</button></div>
      <p class="ar-small">${esc(pick(L("Tap the city to place it, or use the arrows.", "Toca la ciudad para colocarlo o usa las flechas.")))}</p>`;
    ctx.panel.querySelector("[data-turn]")?.addEventListener("click", turnIt);
    ctx.panel.querySelectorAll("[data-side]").forEach((b) => b.addEventListener("click", () => {
      const [k, by] = b.dataset.side.split(",").map(Number);
      shape = [...shape];
      shape[k] = Math.max(1, Math.min(CITY, shape[k] + by));
      spot = [keepIn(spot[0], shape[0]), keepIn(spot[1], shape[1])];
      ctx.panel.querySelector(`[data-len="${k}"]`).textContent = shape[k];
      ctx.say(L(`${shape[0]} by ${shape[1]}`, `${shape[0]} por ${shape[1]}`));
      show();
    }));
    ctx.panel.querySelectorAll("[data-nudge]").forEach((b) => b.addEventListener("click", () => nudge(b.dataset.nudge)));
    ctx.panel.querySelector("[data-place]").addEventListener("click", place);
  }
  function turnIt() {
    if (phase !== "place" || !shape || shape[0] === shape[1]) return;
    shape = [shape[1], shape[0]];
    spot = [keepIn(spot[0], shape[0]), keepIn(spot[1], shape[1])];
    show();
  }
  function nudge(key) {
    const [dx, dz] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
    spot = [keepIn(spot[0] + dx, shape[0]), keepIn(spot[1] + dz, shape[1])];
    show();
    ctx.say(fits(city, ...spot, ...shape) ? L(`Row ${spot[1] + 1}, column ${spot[0] + 1}. It fits.`, `Fila ${spot[1] + 1}, columna ${spot[0] + 1}. Cabe.`) : L(`Row ${spot[1] + 1}, column ${spot[0] + 1}. Something is in the way.`, `Fila ${spot[1] + 1}, columna ${spot[0] + 1}. Hay algo en el camino.`));
  }
  function place() {
    if (phase !== "place" || !human()) return;
    const [l, w] = shape;
    if (roll.mode === "area" && l * w !== roll.area) {
      misses += 1;
      ctx.sound("incorrect");
      return ctx.say(L(`${l} × ${w} covers ${l * w} squares. You need ${roll.area}. Change a side.`, `${l} × ${w} cubre ${l * w} cuadrados. Necesitas ${roll.area}. Cambia un lado.`), "try");
    }
    if (!fits(city, ...spot, l, w)) return ctx.say(L("Something is in the way. Move it or turn it.", "Hay algo en el camino. Muévelo o gíralo."), "try");
    if (roll.mode === "area") return finishTurn();
    phase = "count";
    ctx.panel.innerHTML = `${scoreHtml()}<p class="ar-q" data-q>${esc(pick(L("How many squares does it cover?", "¿Cuántos cuadrados cubre?")))}</p>
      <p class="ar-kicker">${esc(roll.mode === "strip" ? `${roll.a} + ${roll.b} = ?` : `${roll.a} × ${roll.b} = ?`)}</p>
      <form class="ar-answer" data-form><label for="ar-in">${esc(pick(L("Squares", "Cuadrados")))}</label><input id="ar-in" inputmode="numeric" autocomplete="off" maxlength="4"/><button class="ar-btn primary">${esc(pick(L("Build it", "Construir")))}</button></form>
      <button type="button" class="ar-btn quiet" data-help>${esc(pick(L("Help me think", "Ayúdame a pensar")))}</button>`;
    const input = ctx.panel.querySelector("#ar-in");
    input.focus({ preventScroll: true });
    ctx.panel.querySelector("[data-help]").addEventListener("click", () => { help(); input.focus(); });
    ctx.panel.querySelector("[data-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!/^\d+$/.test(input.value.trim())) return ctx.say(L("Type a number first.", "Primero escribe un número."));
      if (Number(input.value) === rollArea(roll)) return finishTurn();
      misses += 1;
      tries += 1;
      ctx.sound("incorrect");
      input.select();
      if (tries > 1) return help();
      ctx.say(L(`Not ${Number(input.value)}. Count the squares in one row first.`, `No son ${Number(input.value)}. Cuenta primero los cuadrados de una fila.`), "try");
    });
    if (world) { world.plan.visible = true; stage.draw(); }
  }
  function help() {
    if (roll.mode === "strip") return ctx.say(L(`Start at ${Math.max(roll.a, roll.b)}. Count on ${Math.min(roll.a, roll.b)} more.`, `Empieza en ${Math.max(roll.a, roll.b)}. Cuenta ${Math.min(roll.a, roll.b)} más.`));
    if (roll.a === 1) return ctx.say(L("There is only one row. Count the squares in it.", "Hay una sola fila. Cuenta sus cuadrados."));
    const part = roll.a - 1;
    ctx.say(L(`${part} ${part === 1 ? "row" : "rows"} of ${roll.b} is ${part * roll.b}. Now add one more row of ${roll.b}.`, `${part} ${part === 1 ? "fila" : "filas"} de ${roll.b} son ${part * roll.b}. Ahora suma una fila más de ${roll.b}.`));
  }
  async function finishTurn() {
    phase = "building";
    const [l, w] = shape;
    if (world) world.plan.visible = false;
    ctx.panel.querySelectorAll("button, input").forEach((b) => (b.disabled = true));
    ctx.sound("good");
    // Arrays read rows × squares in a row, matching the task.
    const made = roll.mode === "strip" ? `${roll.a} + ${roll.b} = ${rollArea(roll)}` : roll.mode === "array" ? `${w} × ${l} = ${l * w}` : `${l} × ${w} = ${l * w}`;
    ctx.banner(made);
    ctx.say(L(`Built! ${made} squares.`, `¡Construido! ${made} cuadrados.`), "good");
    await raise(...spot, l, w, who);
    show();
    await ctx.wait(500);
    if (ctx.alive) pass();
  }
  async function robot() {
    ctx.panel.innerHTML = `${scoreHtml()}<p class="ar-q" data-q>${esc(pick(L("The robot is building.", "El robot está construyendo.")))}</p>`;
    phase = "robot";
    show();
    await ctx.wait(900);
    if (!ctx.alive) return;
    const m = robotMove(city, roll, ctx.rng);
    const made = roll.mode === "strip" ? `${roll.a} + ${roll.b} = ${rollArea(roll)}` : roll.mode === "array" ? `${m.w} × ${m.l} = ${m.l * m.w}` : `${m.l} × ${m.w} = ${m.l * m.w}`;
    ctx.say(L(`The robot built ${made} squares.`, `El robot construyó ${made} cuadrados.`));
    await raise(m.x, m.z, m.l, m.w, 2);
    show();
    await ctx.wait(1000);
    if (ctx.alive) pass();
  }
  function pass() {
    if (who === 2) turn += 1;
    who = who === 1 ? 2 : 1;
    ctx.progress(turn, TURNS);
    if (turn >= TURNS) return end();
    begin(true);
  }
  function end() {
    phase = "done";
    shape = null;
    show();
    ctx.progress(TURNS, TURNS);
    const [a, b] = [score(city, 1), score(city, 2)];
    const result = a === b ? L("It is a tie!", "¡Es un empate!") : friend
      ? L(`${nameOf(a > b ? 1 : 2).en} covers more of the city.`, `${nameOf(a > b ? 1 : 2).es} cubre más ciudad.`)
      : a > b ? L("You cover more of the city.", "Tú cubres más ciudad.") : L("The robot covers more this time. Try blocking its open spaces.", "Esta vez el robot cubre más. Intenta bloquear sus espacios.");
    ctx.finish({ misses, story: L(`${a} squares to ${b}. ${result.en}`, `${a} cuadrados contra ${b}. ${result.es}`) });
  }

  ctx.listen(ctx.board, "click", (e) => {
    const lot = e.target.closest("[data-lot]");
    if (!lot || phase !== "place" || !human()) return;
    const [x, z] = lot.dataset.lot.split(",").map(Number);
    lot.focus();
    move(x, z);
    place();
  });
  ctx.listen(document, "keydown", (e) => {
    if (phase !== "place" || !shape || !human() || e.target.closest?.("input, dialog") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      nudge(e.key);
      if (e.target.closest?.("[data-lot]")) ctx.board.querySelector(`[data-lot="${spot[0]},${spot[1]}"]`)?.focus({ preventScroll: true });
    } else if (e.key.toLowerCase() === "r") turnIt();
  });
  choose();
  return { redraw: show, state: () => ({ phase, turn, who, roll, shape, spot, misses, area: roll && rollArea(roll), scores: [score(city, 1), score(city, 2)], open: shape ? places(city, ...shape)[0] : null, footprints: roll ? footprints(roll).filter(([l, w]) => places(city, l, w).length) : [] }) };
}
