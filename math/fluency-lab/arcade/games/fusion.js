// Fusion Drop: place each number block beside its partner. When two touching blocks make the target, they fuse.
import { THREE, drop as remove, ease } from "../engine/stage3.js";
import { Box, burst, crystal, group, mat, mesh, textTexture } from "../art/props.js";
import { COLS, NEED, ROWS, canDrop, drop, emptyBoard, isFull, melt, nextBlock, roundsFor } from "../models/fusion-model.js";
import { L, esc, pick } from "../kit.js";

const HUES = ["#e8663c", "#d99a14", "#2f9e78", "#2f78d0", "#b8508f", "#6b8f1f", "#1c97a8", "#c2473f", "#4f6d7a"];

export function play(ctx) {
  const rounds = roundsFor(ctx.grade);
  let round = 0;
  let board = emptyBoard();
  let made = 0;
  let melts = 0;
  let col = 2;
  let busy = false;
  let rule = rounds[0];
  let current = null;
  let next = null;
  const facts = [];
  const stage = ctx.openStage({ label: pick(L("Number blocks stacked in five columns", "Bloques de números apilados en cinco columnas")), sky: ["#14204a", "#2c4a86", "#3a7c96"], fov: 34 }, { board: true });
  const world = stage ? build() : null;
  const X = (c) => (c - (COLS - 1) / 2) * 1.12;
  const Y = (r) => r * 1.06 + 0.5;

  function build() {
    const { scene } = stage;
    stage.hemi.color.set("#cfd9ff");
    const base = mesh(new Box(COLS * 1.12 + 0.6, 0.4, 1.7), "#31457f", [0, -0.24, 0], { receive: true });
    const back = mesh(new Box(COLS * 1.12 + 0.6, ROWS * 1.06 + 0.5, 0.16), new THREE.MeshStandardMaterial({ color: "#33477f", roughness: 0.9 }), [0, (ROWS * 1.06) / 2, -0.72], { cast: false, receive: true });
    scene.add(base, back);
    const lanes = Array.from({ length: COLS }, (_, c) => {
      const lane = mesh(new Box(1.04, ROWS * 1.06 + 0.2, 0.05), new THREE.MeshStandardMaterial({ color: "#5570b8", roughness: 1 }), [(c - 2) * 1.12, (ROWS * 1.06) / 2, -0.6], { cast: false, receive: true });
      lane.userData.col = c;
      scene.add(lane);
      return lane;
    });
    for (let i = 0; i < 16; i += 1) {
      const c = crystal(["#35c4c0", "#5aa9e6", "#ffc53d", "#ff8a4c"][i % 4], 0.3 + (i % 4) * 0.16);
      const side = i % 2 ? 1 : -1;
      c.position.set(side * (4.3 + ((i * 5) % 7) * 0.75), 0.2 + ((i * 3) % 8) * 0.2, -1.5 - (i % 3) * 1.4);
      c.rotation.z = side * ((i % 5) * 0.12);
      scene.add(c);
    }
    const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(Array.from({ length: 360 }, (_, i) => [Math.sin(i * 91.7) * 26, ((i * 37) % 200) / 8 - 6, -16 - ((i * 13) % 9)][i % 3]), 3)), new THREE.PointsMaterial({ color: "#dfe8ff", size: 0.1 }));
    scene.add(stars);
    const guide = mesh(new Box(1.04, 0.06, 1), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.4 }), [0, 0, 0], { cast: false });
    scene.add(guide);
    const w = { lanes, guide, blocks: new Map(), held: null };
    stage.fit((aspect) => {
      const tall = ROWS * 1.06 + 2.6;
      const half = Math.tan((stage.camera.fov * Math.PI) / 360);
      const back = Math.max(tall / (2 * half), (COLS * 1.12 + 1.4) / (2 * half * aspect));
      stage.camera.position.set(0, 4.1, back + 1);
      stage.camera.lookAt(0, 3.75, 0);
    });
    stage.onHover(() => [...w.lanes, ...[...w.blocks.values()]], (h) => { if (h && !busy && current) { const c = colOf(h.object); if (c !== col) { col = c; hold(); } } });
    stage.onTap(() => [...w.lanes, ...[...w.blocks.values()]], (h) => release(colOf(h.object)));
    stage.onFrame((t) => { if (w.held && !busy) w.held.position.y = Y(ROWS) + 0.35 + Math.sin(t * 2.4) * 0.07; });
    return w;
  }
  const colOf = (o) => { while (o && o.userData.col === undefined) o = o.parent; return o?.userData.col ?? col; };
  function cube(block) {
    const color = HUES[rule.pieces.findIndex((p) => p.label === block.label) % HUES.length];
    const face = new THREE.MeshStandardMaterial({ map: textTexture(block.label, { color: "#ffffff", bg: color, wide: 1, radius: 0.12, size: block.label.length > 3 ? 0.4 : 0.56, line: "rgba(255,255,255,.55)" }), roughness: 0.45 });
    // The number lights itself a little, so the night scene never dims it.
    Object.assign(face, { emissive: new THREE.Color("#ffffff"), emissiveMap: face.map, emissiveIntensity: 0.3 });
    const side = mat(color, { roughness: 0.45 });
    const m = new THREE.Mesh(new Box(1, 1, 1), [side, side, side, side, face, side]);
    m.castShadow = true;
    stage.scene.add(m);
    return m;
  }
  function hold() {
    if (!world || !current) return;
    if (!world.held) world.held = cube(current);
    world.held.userData.col = col;
    world.held.position.set(X(col), Y(ROWS) + 0.35, 0);
    world.guide.position.set(X(col), Y(board[col].length) - 0.5, 0);
    world.guide.visible = canDrop(board, col);
    stage.draw();
  }
  const ruleText = () => (rule.op === "+" ? L(`Make ${rule.goalText} by adding two blocks`, `Forma ${rule.goalText} sumando dos bloques`) : L(`Make ${rule.goalText} by multiplying two blocks`, `Forma ${rule.goalText} multiplicando dos bloques`));

  function controls() {
    ctx.panel.innerHTML = `<p class="ar-kicker">${esc(pick(L(`Round ${round + 1} of ${rounds.length}`, `Ronda ${round + 1} de ${rounds.length}`)))}</p>
      <p class="ar-q" data-q>${esc(pick(ruleText()))}</p>
      <div class="ar-nextup"><div><span>${esc(pick(L("Now", "Ahora")))}</span><b data-now></b></div><div><span>${esc(pick(L("Next", "Sigue")))}</span><b data-next></b></div><div><span>${esc(pick(L("Fused", "Fusiones")))}</span><b data-made></b></div></div>
      <div class="ar-cols" role="group" aria-label="${esc(pick(L("Drop in a column", "Soltar en una columna")))}">${board.map((_, i) => `<button type="button" class="ar-btn" data-col="${i}"></button>`).join("")}</div>
      <p class="ar-small">${esc(pick(L("Partners fuse when they touch side by side or one on top of the other.", "Las parejas se funden cuando se tocan de lado o una encima de la otra.")))}</p>
      <div data-facts-host></div>`;
    ctx.panel.querySelectorAll("[data-col]").forEach((b) => b.addEventListener("click", () => release(Number(b.dataset.col))));
    refresh();
  }
  function refresh() {
    const set = (k, v) => { const el = ctx.panel.querySelector(`[data-${k}]`); if (el) el.textContent = v; };
    set("now", current?.label ?? "");
    set("next", next?.label ?? "");
    set("made", `${made} / ${NEED}`);
    ctx.panel.querySelectorAll("[data-col]").forEach((b, i) => {
      const top = board[i].at(-1)?.label;
      b.innerHTML = `${i + 1}<span>${esc(top ? pick(L(`on ${top}`, `sobre ${top}`)) : pick(L("empty", "vacía")))}</span>`;
      b.setAttribute("aria-label", pick(L(`Column ${i + 1}, ${top ? `top block ${top}` : "empty"}`, `Columna ${i + 1}, ${top ? `bloque de arriba ${top}` : "vacía"}`)));
    });
    const host = ctx.panel.querySelector("[data-facts-host]");
    if (host) host.innerHTML = facts.length ? `<ul class="ar-made" aria-label="${esc(pick(L("What you made", "Lo que formaste")))}">${facts.slice(-6).map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : "";
    if (ctx.flat) {
      ctx.board.innerHTML = `<div class="ar-wells">${board.map((c, i) => `<button type="button" data-well="${i}" aria-label="${esc(pick(L(`Column ${i + 1}, from the bottom: ${c.map((b) => b.label).join(", ") || "empty"}`, `Columna ${i + 1}, desde abajo: ${c.map((b) => b.label).join(", ") || "vacía"}`)))}">${Array.from({ length: ROWS }, (_, r) => { const b = c[ROWS - 1 - r]; return `<span class="${b ? "on" : ""}">${b ? esc(b.label) : ""}</span>`; }).join("")}</button>`).join("")}</div>`;
      ctx.board.querySelectorAll("[data-well]").forEach((b) => b.addEventListener("click", () => release(Number(b.dataset.well))));
    }
  }
  const equation = ([a, b]) => `${a.block.label} ${rule.op} ${b.block.label.startsWith("−") ? `(${b.block.label})` : b.block.label} = ${rule.goalText}`;

  async function release(c) {
    if (busy || !current) return;
    if (!canDrop(board, c)) return ctx.say(L("That column is full. Choose another one.", "Esa columna está llena. Elige otra."), "try");
    busy = true;
    col = c;
    const block = current;
    const from = board[c].length;
    const result = drop(board, c, block, rule);
    if (world) {
      hold();
      const m = world.held;
      world.held = null;
      world.guide.visible = false;
      world.blocks.set(block.id, m);
      const top = m.position.y;
      await stage.tween(420, (t) => { m.position.set(X(c), top + (Y(from) - top) * t, 0); }, ease.bounce);
    }
    ctx.sound("flip");
    let live = board.map((x) => [...x]);
    live[c].push(block);
    for (const pair of result.fusions) {
      made += 1;
      facts.push(equation(pair));
      ctx.sound("good");
      ctx.banner(equation(pair), 1400);
      ctx.say(equation(pair), "good");
      const gone = new Set(pair.map((p) => p.block));
      if (world) await fuse(pair);
      else await ctx.wait(450);
      live = live.map((x) => x.filter((b) => !gone.has(b)));
      if (world) await settle(live);
      if (!ctx.alive) return;
    }
    board = result.board;
    if (!result.fusions.length) ctx.say(L(`${block.label} is on column ${c + 1}. What would complete it?`, `${block.label} está en la columna ${c + 1}. ¿Qué lo completaría?`));
    if (made >= NEED) return nextRound();
    if (isFull(board)) await meltDown();
    if (!ctx.alive) return;
    deal();
    busy = false;
  }
  async function fuse(pair) {
    const parts = pair.map((p) => world.blocks.get(p.block.id));
    const starts = parts.map((m) => m.position.clone());
    const mid = starts[0].clone().add(starts[1]).multiplyScalar(0.5);
    await stage.tween(420, (t) => parts.forEach((m, i) => { m.position.lerpVectors(starts[i], mid, t); m.position.z = Math.sin(t * Math.PI) * 0.5 + 0.2 * t; m.scale.setScalar(1 - 0.35 * t); }));
    burst(stage, [mid.x, mid.y, 0.7]);
    pair.forEach((p, i) => { remove(parts[i]); parts[i].material.forEach?.((x) => { x.map?.dispose(); x.dispose(); }); world.blocks.delete(p.block.id); });
  }
  function settle(cols) {
    const moves = cols.flatMap((c, x) => c.map((b, r) => ({ m: world.blocks.get(b.id), x, to: Y(r) }))).filter(({ m, to }) => m && Math.abs(m.position.y - to) > 0.01).map((o) => ({ ...o, from: o.m.position.y }));
    return moves.length ? stage.tween(300, (t) => moves.forEach(({ m, from, to }) => { m.position.y = from + (to - from) * t; }), ease.bounce) : Promise.resolve();
  }
  // A full board is not the end: the two lowest rows melt and play goes on.
  async function meltDown() {
    melts += 1;
    ctx.say(L("The board filled up, so the bottom rows melted. Look for partners before you drop.", "El tablero se llenó y las filas de abajo se derritieron. Busca parejas antes de soltar."), "try");
    const gone = board.flatMap((c) => c.slice(0, 2));
    board = melt(board);
    if (!world) return;
    await stage.tween(500, (t) => gone.forEach((b) => { const m = world.blocks.get(b.id); m.scale.setScalar(1 - t); }));
    gone.forEach((b) => { remove(world.blocks.get(b.id)); world.blocks.delete(b.id); });
    await settle(board);
  }
  function deal() {
    current = next || nextBlock(board, rule, [], ctx.rng);
    next = nextBlock(board, rule, [current], ctx.rng);
    if (!canDrop(board, col)) col = board.findIndex((_, i) => canDrop(board, i));
    hold();
    refresh();
  }
  function start() {
    rule = rounds[round];
    board = emptyBoard();
    made = 0;
    next = null;
    current = null;
    facts.length = 0;
    if (world) { world.blocks.forEach(remove); world.blocks.clear(); if (world.held) remove(world.held); world.held = null; }
    ctx.progress(round, rounds.length);
    controls();
    deal();
    ctx.say(ruleText());
  }
  async function nextRound() {
    refresh();
    ctx.banner(L("Round complete!", "¡Ronda completa!"));
    ctx.sound("win");
    await ctx.wait(1500);
    if (!ctx.alive) return;
    busy = false;
    round += 1;
    if (round < rounds.length) {
      start();
      return ctx.panel.querySelector("[data-col]").focus({ preventScroll: true });
    }
    current = null;
    ctx.progress(round, rounds.length);
    if (world) world.guide.visible = false;
    ctx.finish({ misses: melts * 2, story: L(`You fused ${rounds.length * NEED} pairs or more across three rounds.`, `Fundiste ${rounds.length * NEED} parejas o más en tres rondas.`) });
  }
  ctx.listen(document, "keydown", (e) => {
    if (busy || !current || e.target.closest?.("input, dialog") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      col = Math.max(0, Math.min(COLS - 1, col + (e.key === "ArrowLeft" ? -1 : 1)));
      hold();
      ctx.panel.querySelectorAll("[data-col]")[col]?.focus({ preventScroll: true });
    } else if (e.key === "ArrowDown") { e.preventDefault(); release(col); }
    else if (/^[1-5]$/.test(e.key)) release(Number(e.key) - 1);
  });
  start();
  return { redraw: refresh, state: () => ({ round, made, melts, busy, col, now: current, next, board: board.map((c) => c.map((b) => b.value)), goal: rule.goal, op: rule.exponents ? "+" : rule.op }) };
}
