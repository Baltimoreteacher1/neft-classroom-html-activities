// Block Builder: stack cubes on an 8 by 8 floor to match a blueprint. Many builds can be right; the geometry decides.
import { THREE, drop as remove } from "../engine/stage3.js";
import { Box, burst, cloud, flag, group, island, mat, mesh, palm, pip, rock, tree } from "../art/props.js";
import { MAX_H, SIZE, cloneFloor, emptyFloor, measure, missionsFor } from "../models/builder-model.js";
import { L, esc, pick } from "../kit.js";

const LAYERS = ["#ff8a4c", "#ffc53d", "#35b8a6", "#3f7fd9", "#d9546b", "#8fbf4d"];

export function play(ctx) {
  const list = missionsFor(ctx.grade, ctx.rng);
  let at = 0;
  let floor = emptyFloor();
  let past = [];
  let before = null;
  let misses = 0;
  let tool = "add";
  let cursor = [3, 3];
  let turn = 0;
  let free = false;
  let locked = false;
  const stage = ctx.openStage({ label: pick(L("A building floor with stacks of cubes", "Un piso de construcción con torres de cubos")), sky: ["#9ad4f2", "#fdf3df"], fog: ["#eaf4ee", 40, 90], fov: 34 }, { board: true });
  // Dragging on the floor fills a rectangle, so a finger drag must not scroll the page here.
  if (stage) stage.canvas.style.touchAction = "none";
  const centre = (i) => i - (SIZE - 1) / 2;
  const world = stage ? buildWorld() : null;

  function buildWorld() {
    const { scene } = stage;
    const land = island(8.6, { depth: 4.5, sides: 11 });
    land.position.y = -0.14;
    scene.add(land);
    const pad = mesh(new Box(SIZE + 0.5, 0.2, SIZE + 0.5), "#d8c7a4", [0, -0.1, 0], { cast: false, receive: true });
    scene.add(pad);
    const tileA = new THREE.MeshStandardMaterial({ color: "#fff8ea", roughness: 0.9 });
    const tileB = new THREE.MeshStandardMaterial({ color: "#f1e4c9", roughness: 0.9 });
    const tileShape = new Box(0.97, 0.06, 0.97);
    const tiles = [];
    for (let x = 0; x < SIZE; x += 1)
      for (let z = 0; z < SIZE; z += 1) {
        const t = mesh(tileShape, (x + z) % 2 ? tileA : tileB, [centre(x), 0.02, centre(z)], { cast: false, receive: true });
        t.userData = { x, z };
        tiles.push(t);
        scene.add(t);
      }
    for (const [o, x, z] of [[tree(1.7), -6.4, -3], [tree(1.4, "#4c9b63"), -6, 1.6], [palm(2), 6.3, -3.6], [rock(0.6), 6.4, 2.4], [rock(0.4), 5.7, 3.3]]) { o.position.set(x, 0, z); scene.add(o); }
    const helper = pip("#35b8a6");
    helper.position.set(6, 0, 0);
    helper.rotation.y = -1.1;
    helper.scale.setScalar(1.2);
    scene.add(helper);
    for (let i = 0; i < 5; i += 1) { const c = cloud(1.4 + (i % 2)); c.position.set(-18 + i * 9, 3 + (i % 3) * 2, -20); scene.add(c); }
    // One instanced mesh holds every cube, so a full floor is still a single draw.
    const cubes = new THREE.InstancedMesh(new Box(0.94, 0.94, 0.94), new THREE.MeshStandardMaterial({ roughness: 0.55 }), SIZE * SIZE * MAX_H);
    cubes.castShadow = true;
    cubes.receiveShadow = true;
    cubes.frustumCulled = false;
    cubes.count = 0;
    scene.add(cubes);
    const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new Box(1, 1, 1)), new THREE.LineBasicMaterial({ color: "#14284b" }));
    scene.add(ghost);
    const area = mesh(new Box(1, 0.08, 1), new THREE.MeshBasicMaterial({ color: "#1f5fbf", transparent: true, opacity: 0.35 }), [0, 0.1, 0], { cast: false });
    area.visible = false;
    scene.add(area);
    const w = { cubes, ghost, tiles, helper, area, angle: Math.PI / 5, reach: 17, spots: [], fresh: new Map() };
    stage.fit((aspect) => { w.reach = aspect < 0.8 ? 24 : aspect < 1.2 ? 20 : 17; aim(w); });
    let from = null;
    const cellAt = (e) => {
      const box = stage.canvas.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - box.left) / box.width) * 2 - 1, -((e.clientY - box.top) / box.height) * 2 + 1), stage.camera);
      const [h] = ray.intersectObjects([cubes, ...tiles]);
      if (!h) return null;
      return h.object === cubes ? w.spots[h.instanceId].slice(0, 2) : [h.object.userData.x, h.object.userData.z];
    };
    stage.on("pointerdown", (e) => { from = locked ? null : cellAt(e); if (from) stage.canvas.setPointerCapture?.(e.pointerId); });
    stage.on("pointermove", (e) => {
      const cell = cellAt(e);
      if (!cell || locked) return;
      cursor = cell;
      showCursor();
      if (from) {
        const [[a, b], [c, d]] = [from, cell];
        area.visible = a !== c || b !== d;
        area.scale.set(Math.abs(a - c) + 1, 1, Math.abs(b - d) + 1);
        area.position.set((centre(a) + centre(c)) / 2, floor[a][b] + 0.1, (centre(b) + centre(d)) / 2);
        stage.draw();
      }
    });
    stage.on("pointerup", (e) => {
      const to = cellAt(e);
      area.visible = false;
      if (from && to) act(from, to);
      from = null;
      stage.draw();
    });
    stage.on("pointercancel", () => { from = null; area.visible = false; stage.draw(); });
    stage.onFrame((t) => { helper.position.y = Math.abs(Math.sin(t * 2.2)) * 0.06; });
    return w;
  }
  function aim(w) {
    stage.camera.position.set(Math.sin(w.angle) * w.reach, w.reach * 0.68, Math.cos(w.angle) * w.reach);
    stage.camera.lookAt(0, 1, 0);
    stage.draw();
  }
  function spin(by) {
    if (!world) return;
    turn += by;
    const from = world.angle;
    const to = Math.PI / 5 + (turn * Math.PI) / 4;
    stage.tween(420, (t) => { world.angle = from + (to - from) * t; aim(world); });
  }

  const matrix = new THREE.Matrix4();
  function paint(hop = 0) {
    if (world) {
      let n = 0;
      world.spots = [];
      for (let x = 0; x < SIZE; x += 1)
        for (let z = 0; z < SIZE; z += 1)
          for (let y = 0; y < floor[x][z]; y += 1) {
            const lift = hop ? Math.max(0, Math.sin(hop * Math.PI * 3 - (x + z) * 0.35)) * 0.5 : 0;
            matrix.makeTranslation(centre(x), y + 0.52 + lift, centre(z));
            world.cubes.setMatrixAt(n, matrix);
            world.cubes.setColorAt(n, new THREE.Color(LAYERS[y]).offsetHSL(0, 0, (x + z) % 2 ? 0.03 : -0.02));
            world.spots.push([x, z, y]);
            n += 1;
          }
      world.cubes.count = n;
      world.cubes.instanceMatrix.needsUpdate = true;
      if (world.cubes.instanceColor) world.cubes.instanceColor.needsUpdate = true;
      world.cubes.computeBoundingSphere();
      stage.draw();
    }
    showCursor();
    drawBoard();
    readout();
  }
  function showCursor() {
    if (!world) return;
    const [x, z] = cursor;
    world.ghost.visible = !locked;
    world.ghost.position.set(centre(x), Math.min(floor[x][z] + (tool === "add" ? 0.5 : -0.5), MAX_H - 0.5) + 0.04, centre(z));
    if (tool === "remove" && !floor[x][z]) world.ghost.position.y = 0.05 + 0.5;
    stage.draw();
  }
  function drawBoard() {
    if (!ctx.flat) return;
    const active = document.activeElement?.closest?.("[data-cell]")?.dataset.cell;
    ctx.board.innerHTML = `<div class="ar-grid eight" role="grid" aria-label="${esc(pick(L("Building floor seen from above. Each number is how many cubes are stacked there.", "Piso visto desde arriba. Cada número dice cuántos cubos hay apilados ahí.")))}">${Array.from({ length: SIZE }, (_, z) => `<div role="row">${Array.from({ length: SIZE }, (_, x) => `<button type="button" role="gridcell" data-cell="${x},${z}" class="h${floor[x][z]}" tabindex="${cursor[0] === x && cursor[1] === z ? 0 : -1}" aria-label="${esc(pick(L(`Row ${z + 1}, column ${x + 1}: ${floor[x][z]} cubes`, `Fila ${z + 1}, columna ${x + 1}: ${floor[x][z]} cubos`)))}">${floor[x][z] || ""}</button>`).join("")}</div>`).join("")}</div>`;
    if (active) ctx.board.querySelector(`[data-cell="${active}"]`)?.focus({ preventScroll: true });
  }

  const keep = () => { past.push(cloneFloor(floor)); if (past.length > 60) past.shift(); };
  // One cell, or every cell of a dragged rectangle that is level with its first corner.
  function act(from, to = from) {
    if (locked) return;
    const level = floor[from[0]][from[1]];
    const [x0, x1] = [from[0], to[0]].sort((a, b) => a - b);
    const [z0, z1] = [from[1], to[1]].sort((a, b) => a - b);
    const next = cloneFloor(floor);
    let changed = 0;
    for (let x = x0; x <= x1; x += 1)
      for (let z = z0; z <= z1; z += 1) {
        if (next[x][z] !== level) continue;
        const h = level + (tool === "add" ? 1 : -1);
        if (h < 0 || h > MAX_H) continue;
        next[x][z] = h;
        changed += 1;
      }
    if (!changed) return ctx.say(tool === "add" ? L("That stack is as tall as it can go.", "Esa torre ya no puede ser más alta.") : L("There is no cube there to take away.", "Ahí no hay ningún cubo para quitar."));
    keep();
    floor = next;
    cursor = to;
    ctx.sound("flip");
    paint();
  }
  // Adds or removes one whole layer: each stack that is standing grows or shrinks by one.
  function layer(by) {
    const next = floor.map((row) => row.map((h) => (h ? Math.min(MAX_H, h + by) : 0)));
    if (!next.flat().some((h, i) => h !== floor.flat()[i])) return;
    keep();
    floor = next;
    ctx.sound("flip");
    paint();
  }

  const T = {
    add: L("Add", "Agregar"), remove: L("Take away", "Quitar"), undo: L("Undo", "Deshacer"), clear: L("Clear", "Borrar todo"),
    up: L("Copy the layer up", "Copiar la capa hacia arriba"), down: L("Take off the top layer", "Quitar la capa de arriba"),
    left: L("Turn left", "Girar a la izquierda"), right: L("Turn right", "Girar a la derecha"), check: L("Check", "Revisar"), hint: L("Hint", "Pista"),
  };
  function controls() {
    const m = list[at];
    ctx.panel.innerHTML = `
      ${free ? `<h2>${esc(pick(L("Free build", "Construcción libre")))}</h2><p>${esc(pick(L("Build anything. Watch what the numbers do.", "Construye lo que quieras. Observa cómo cambian los números.")))}</p><dl class="ar-facts" data-facts></dl>` : `<p class="ar-kicker">${esc(pick(L(`Blueprint ${at + 1} of ${list.length}`, `Plano ${at + 1} de ${list.length}`)))}</p><p class="ar-q" data-q>${esc(pick(m.text))}</p>`}
      <div class="ar-row" role="group" aria-label="${esc(pick(L("Tool", "Herramienta")))}">${["add", "remove"].map((k) => `<button type="button" class="ar-btn" data-tool="${k}" aria-pressed="${tool === k}">${esc(pick(T[k]))}</button>`).join("")}</div>
      <div class="ar-row">${ctx.grade >= 4 || free ? ["up", "down"].map((k) => `<button type="button" class="ar-btn" data-do="${k}">${esc(pick(T[k]))}</button>`).join("") : ""}${["undo", "clear", ...(world ? ["left", "right"] : [])].map((k) => `<button type="button" class="ar-btn quiet" data-do="${k}">${k === "left" ? "⟲ " : k === "right" ? "⟳ " : ""}${esc(pick(T[k]))}</button>`).join("")}</div>
      <div class="ar-row">${free ? `${world ? `<button type="button" class="ar-btn primary" data-do="photo">${esc(pick(L("Save a picture", "Guardar una foto")))}</button>` : ""}<button type="button" class="ar-btn" data-do="done">${esc(pick(L("I’m done", "Terminé")))}</button>` : `<button type="button" class="ar-btn primary" data-do="check">${esc(pick(T.check))}</button><button type="button" class="ar-btn quiet" data-do="hint">${esc(pick(T.hint))}</button>`}</div>`;
    ctx.panel.querySelectorAll("[data-tool]").forEach((b) => b.addEventListener("click", () => {
      tool = b.dataset.tool;
      ctx.panel.querySelectorAll("[data-tool]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      showCursor();
    }));
    const run = {
      up: () => layer(1), down: () => layer(-1), left: () => spin(-1), right: () => spin(1), check, photo, done: () => finish(),
      undo: () => { if (past.length) { floor = past.pop(); paint(); } },
      clear: () => { if (floor.flat().some(Boolean)) { keep(); floor = emptyFloor(); paint(); } },
      hint: () => ctx.say(list[at].hint),
    };
    ctx.panel.querySelectorAll("[data-do]").forEach((b) => b.addEventListener("click", () => { if (!locked) run[b.dataset.do](); }));
    readout();
  }
  function readout() {
    const host = ctx.panel.querySelector("[data-facts]");
    if (!host) return;
    const m = measure(floor);
    const rows = [[L("Cubes", "Cubos"), m.cubes], ...(m.box && ctx.grade >= 3 ? [[L("Size", "Medidas"), `${m.box.l} × ${m.box.w} × ${m.box.h}`], ...(ctx.grade >= 5 ? [[L("Volume", "Volumen"), m.cubes]] : []), ...(ctx.grade >= 6 ? [[L("Surface area", "Área de superficie"), m.surface]] : [])] : [])];
    host.innerHTML = rows.map(([k, v]) => `<div><dt>${esc(pick(k))}</dt><dd>${v}</dd></div>`).join("");
  }

  async function check() {
    const now = measure(floor);
    if (!now.cubes) return ctx.say(L("The floor is empty. Add your first cube.", "El piso está vacío. Agrega tu primer cubo."));
    const result = list[at].check(now, before);
    if (!result.ok) {
      misses += 1;
      ctx.sound("incorrect");
      return ctx.say(result.note, "try");
    }
    locked = true;
    before = now;
    ctx.sound("good");
    ctx.banner(L("Built!", "¡Construido!"));
    ctx.say(praise(now), "good");
    ctx.progress(at + 1, list.length);
    if (world) {
      const top = flag();
      const [x, z] = tallest();
      top.position.set(centre(x), floor[x][z], centre(z));
      stage.scene.add(top);
      burst(stage, [centre(x), floor[x][z] + 1, centre(z)]);
      await stage.tween(1500, (t) => paint(t), (t) => t);
      paint();
      await ctx.wait(700);
      remove(top);
    } else await ctx.wait(1200);
    if (!ctx.alive) return;
    locked = false;
    at += 1;
    if (at >= list.length) return finish();
    floor = emptyFloor();
    past = [];
    controls();
    paint();
    ctx.panel.querySelector("[data-do='check']").focus({ preventScroll: true });
  }
  const tallest = () => {
    let best = [0, 0];
    for (let x = 0; x < SIZE; x += 1) for (let z = 0; z < SIZE; z += 1) if (floor[x][z] > floor[best[0]][best[1]]) best = [x, z];
    return best;
  };
  // Says what was built as mathematics, after it is right.
  function praise(m) {
    const { box } = m;
    if (box && box.h > 1 && ctx.grade >= 4) return L(`${box.l} × ${box.w} × ${box.h} = ${m.cubes} cubes.`, `${box.l} × ${box.w} × ${box.h} = ${m.cubes} cubos.`);
    if (box && box.h === 1 && ctx.grade >= 2) return L(`${box.l} × ${box.w} = ${m.cubes} squares.`, `${box.l} × ${box.w} = ${m.cubes} cuadrados.`);
    if (m.towers.length === 2) return L(`${m.towers[0]} + ${m.towers[1]} = ${m.cubes} cubes.`, `${m.towers[0]} + ${m.towers[1]} = ${m.cubes} cubos.`);
    return L(`That is ${m.cubes} cubes.`, `Son ${m.cubes} cubos.`);
  }
  function finish() {
    ctx.progress(list.length, list.length);
    if (free) return ctx.finishAgain();
    ctx.finish({
      misses,
      story: L("You finished every blueprint. A builder checks, changes and checks again.", "Terminaste todos los planos. Quien construye revisa, cambia y vuelve a revisar."),
      extra: [{ label: L("Free build", "Construcción libre"), run: () => { free = true; floor = emptyFloor(); past = []; controls(); paint(); ctx.say(L("The floor is yours.", "El piso es tuyo.")); ctx.panel.querySelector("[data-tool]").focus(); } }],
    });
  }
  function photo() {
    world.ghost.visible = false;
    const link = document.createElement("a");
    link.href = stage.picture();
    link.download = pick(L("my-build.png", "mi-construccion.png"));
    link.click();
    showCursor();
    ctx.say(L("Your picture was saved on this device.", "Tu foto se guardó en este aparato."), "good");
  }

  ctx.listen(ctx.board, "click", (e) => {
    const cell = e.target.closest("[data-cell]");
    if (!cell) return;
    cell.focus();
    act(cell.dataset.cell.split(",").map(Number));
  });
  ctx.listen(document, "keydown", (e) => {
    const el = e.target;
    if (el.closest?.("input, dialog") || e.altKey || e.ctrlKey || e.metaKey) return;
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      e.preventDefault();
      cursor = [Math.max(0, Math.min(SIZE - 1, cursor[0] + step[0])), Math.max(0, Math.min(SIZE - 1, cursor[1] + step[1]))];
      showCursor();
      const [x, z] = cursor;
      if (ctx.flat) { drawBoard(); ctx.board.querySelector(`[data-cell="${x},${z}"]`).focus(); }
      else ctx.say(L(`Row ${z + 1}, column ${x + 1}: ${floor[x][z]} cubes`, `Fila ${z + 1}, columna ${x + 1}: ${floor[x][z]} cubos`));
    } else if ((e.key === "Enter" || e.key === " ") && !el.closest?.("button, a")) { e.preventDefault(); act(cursor); }
    else if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); const was = tool; tool = "remove"; act(cursor); tool = was; showCursor(); }
    else if (e.key.toLowerCase() === "q") spin(-1);
    else if (e.key.toLowerCase() === "e") spin(1);
  });
  ctx.progress(0, list.length);
  controls();
  paint();
  ctx.say(L("Tap the floor to add a cube. Drag to fill a rectangle.", "Toca el piso para agregar un cubo. Arrastra para llenar un rectángulo."));
  return {
    redraw: paint,
    state: () => ({ at, misses, cubes: measure(floor).cubes, kind: list[at]?.kind, free, locked }),
    // Tests place a finished build here; the check itself still runs through the Check button.
    solve: () => { floor = cloneFloor(list[at].solution(before)); paint(); },
  };
}
