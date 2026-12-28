// Island Hopper: plan a path of jumps along a number line of islands, then watch the frog try it.
import { THREE } from "../engine/stage3.js";
import { Ico, Tube, burst, cloud, flag, frog, group, island, mat, mesh, palm, rock, sign, tree } from "../art/props.js";
import { LEVELS, cardSpoken, jumpTold, makeLevel, solutions, travel } from "../models/hopper-model.js";
import { L, esc, pick } from "../kit.js";

const GAP = 1.75;

export function play(ctx) {
  let number = 0;
  let level = null;
  let path = [];
  let misses = 0;
  let tries = 0;
  let busy = false;
  let hopper = 0;
  let wide = true;
  const stage = ctx.openStage({ label: pick(L("A row of numbered islands with a frog and a flag", "Una fila de islas numeradas con una rana y una bandera")), sky: ["#66c3e6", "#fdf1d6"], fog: ["#cfeef0", 46, 110], fov: 32 }, { board: true });
  const world = stage ? build() : null;
  const X = (p) => (p - (level.min + level.max) / 2) * GAP;

  function build() {
    const { scene } = stage;
    const sea = mesh(new THREE.PlaneGeometry(260, 160), new THREE.MeshStandardMaterial({ color: "#23a0b4", roughness: 0.3 }), [0, -0.5, 0], { cast: false, receive: true });
    sea.rotation.x = -Math.PI / 2;
    sea.material.userData.surface = "water";
    scene.add(sea);
    const shine = Array.from({ length: 26 }, (_, i) => {
      const m = mesh(new THREE.PlaneGeometry(1.6 + (i % 3), 0.07), new THREE.MeshBasicMaterial({ color: "#c9f2f1", transparent: true, opacity: 0.55 }), [((i * 17) % 60) - 30, -0.48, 5 - ((i * 7) % 22)], { cast: false });
      m.rotation.x = -Math.PI / 2;
      scene.add(m);
      return m;
    });
    for (let i = 0; i < 9; i += 1) {
      const land = island(2.2 + (i % 3) * 0.9, { depth: 1.2 });
      land.add(i % 2 ? tree(2) : palm(2.6));
      land.position.set(-34 + i * 8.6, -0.1, -17 - (i % 3) * 6);
      scene.add(land);
      const c = cloud(1.8 + (i % 2));
      c.position.set(-36 + i * 9, 9 + (i % 3) * 1.6, -34);
      scene.add(c);
    }
    const hero = frog();
    hero.scale.setScalar(1.35);
    scene.add(hero);
    const goal = flag();
    goal.scale.setScalar(1.25);
    scene.add(goal);
    const row = group();
    scene.add(row);
    const w = { hero, goal, row, shine, cam: 0 };
    stage.fit((aspect) => { wide = aspect > 1.5; w.aspect = aspect; if (level) view(w); });
    stage.onFrame((t) => {
      shine.forEach((m, i) => { m.position.x += Math.sin(t * 0.8 + i) * 0.004; });
      goal.userData.cloth.rotation.y = Math.sin(t * 2.4) * 0.22;
      if (!busy) hero.scale.y = 1.35 + Math.sin(t * 2.6) * 0.03;
      for (const s of row.userData.storms || []) s.children[0].position.y = 1.35 + Math.sin(t * 1.5 + s.position.x) * 0.08;
    });
    return w;
  }
  // Wide screens show the whole line; narrow ones look from the frog towards the flag and follow each jump.
  function view(w, x = X(hopper)) {
    const span = (level.max - level.min + 2) * GAP;
    const half = Math.tan((stage.camera.fov * Math.PI) / 360);
    const all = span / (2 * half * w.aspect);
    const back = wide ? all : Math.min(all, 17);
    const focus = wide ? 0 : x + Math.sign(X(level.goal) - x) * Math.min(3.2, Math.abs(X(level.goal) - x) / 2);
    stage.camera.position.set(focus, back * 0.34 + 1.5, back * 0.94);
    stage.camera.lookAt(focus, wide ? 0.9 : 0.6, 0);
    stage.sun.position.set(focus - 7, 16, 10);
    stage.sun.target.position.set(focus, 0, 0);
    const reach = stage.sun.shadow.camera;
    [reach.left, reach.right, reach.top, reach.bottom] = [-24, 24, 12, -12];
    reach.updateProjectionMatrix();
    stage.draw();
  }
  function setIslands() {
    const { row } = world;
    row.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } });
    row.clear();
    row.userData.storms = [];
    for (let p = level.min; p <= level.max; p += 1) {
      const storm = level.storms.includes(p);
      const top = mesh(new Tube(0.74, 0.62, 0.42, 10), storm ? "#7b8796" : p === 0 && level.min < 0 ? "#ffe2a0" : (p - level.min) % 2 ? "#78c470" : "#8fd07f", [X(p), -0.2, 0], { receive: true });
      const text = level.text(p);
      const plate = sign(text, { height: 0.8, wide: text.length > 3 ? 2.05 : 1.5, size: 0.74 });
      plate.position.set(X(p), 0.02, 0.98);
      plate.rotation.x = -0.5;
      if (text.length > 3) plate.position.z += (p - level.min) % 2 ? 0.72 : 0;
      row.add(top, plate);
      if (storm) {
        const puff = group(mesh(new Ico(0.4, 1), mat("#4d586b")), mesh(new Ico(0.3, 1), mat("#5b677c")), mesh(new Ico(0.3, 1), mat("#5b677c")));
        puff.children[1].position.set(0.36, -0.05, 0);
        puff.children[2].position.set(-0.36, -0.05, 0);
        const bolt = mesh(new THREE.ConeGeometry(0.12, 0.6, 3), new THREE.MeshBasicMaterial({ color: "#ffd34d" }), [0, 0.62, 0]);
        bolt.rotation.x = Math.PI;
        const cell = group(puff, bolt);
        cell.position.set(X(p), 0.15, 0);
        puff.position.y = 1.35;
        row.userData.storms.push(cell);
        row.add(cell);
      } else if (p % 7 === 3 && p !== level.goal && p !== level.start) {
        const r = rock(0.16);
        r.position.set(X(p) + 0.42, 0.05, -0.35);
        row.add(r);
      }
    }
    world.goal.position.set(X(level.goal) + 0.2, 0, -0.25);
    world.hero.position.set(X(level.start), 0, 0.1);
    world.hero.rotation.set(0, 0, 0);
    view(world);
  }

  function begin() {
    level = makeLevel(ctx.grade, number, ctx.rng);
    path = [];
    tries = 0;
    hopper = level.start;
    ctx.progress(number, LEVELS);
    if (world) setIslands();
    render();
    ctx.say(L(`The frog is on ${level.text(level.start)}. Get it to ${level.text(level.goal)}.`, `La rana está en ${level.text(level.start)}. Llévala a ${level.text(level.goal)}.`));
  }
  const summary = () => `${pick(L("Number line. Frog on", "Recta numérica. Rana en"))} ${level.text(hopper)}. ${pick(L("Flag on", "Bandera en"))} ${level.text(level.goal)}. ${pick(L("Storms on", "Tormentas en"))}: ${level.storms.map(level.text).join(", ") || pick(L("none", "ninguna"))}.`;
  // A small picture of the whole line beside the cards. It labels only the places that matter, so the text stays large.
  function strip() {
    const n = level.max - level.min;
    const x = (p) => 24 + ((p - level.min) / n) * 352;
    const marks = Array.from({ length: n + 1 }, (_, i) => level.min + i);
    const ends = [level.min, level.max, ...(level.min < 0 ? [0] : [])].filter((p) => [level.start, level.goal].every((o) => Math.abs(x(o) - x(p)) > 46));
    const text = (p, y, cls = "") => `<text x="${x(p)}" y="${y}" class="${cls}">${esc(level.text(p))}</text>`;
    return `<svg class="ar-strip" viewBox="0 0 400 126" role="img" aria-label="${esc(summary())}">
      <line x1="12" x2="388" y1="52" y2="52"/>${marks.map((p) => `<line x1="${x(p)}" x2="${x(p)}" y1="44" y2="60"/>${level.storms.includes(p) ? `<path class="storm" d="M${x(p) - 6} 36l12 -12M${x(p) - 6} 24l12 12"/>` : ""}`).join("")}
      ${ends.map((p) => text(p, 86)).join("")}${text(level.start, 86, "start")}${text(level.goal, 116, "goal")}
      <circle class="frog" cx="${x(hopper)}" cy="52" r="10"/><path class="flag" d="M${x(level.goal)} 46V6h20l-6 7 6 7h-20"/></svg>`;
  }
  // The flat board: every island as a numbered tile, so the line can be read on any screen.
  function tiles() {
    const marks = Array.from({ length: level.max - level.min + 1 }, (_, i) => level.min + i);
    const what = (p) => (p === hopper ? L("Frog", "Rana") : p === level.goal ? L("Flag", "Bandera") : level.storms.includes(p) ? L("Storm", "Tormenta") : null);
    return `<ol class="ar-isles" aria-label="${esc(summary())}">${marks.map((p) => `<li class="${p === hopper ? "frog" : p === level.goal ? "goal" : level.storms.includes(p) ? "storm" : ""}"><b>${esc(level.text(p))}</b>${what(p) ? `<span>${esc(pick(what(p)))}</span>` : ""}</li>`).join("")}</ol>`;
  }
  function render() {
    const at = travelLabel();
    ctx.panel.innerHTML = `<p class="ar-q" data-q>${esc(pick(L(`From ${level.text(level.start)} to ${level.text(level.goal)}`, `De ${level.text(level.start)} a ${level.text(level.goal)}`)))}</p>
      ${ctx.flat ? "" : strip()}
      <p class="ar-kicker">${esc(pick(L("Your path", "Tu camino")))}</p>
      <ol class="ar-path" aria-label="${esc(pick(L("Your path", "Tu camino")))}">${at.map((c) => `<li>${esc(c)}</li>`).join("") || `<li class="empty">${esc(pick(L("Pick a jump card to start.", "Elige una carta de salto para empezar.")))}</li>`}</ol>
      <div class="ar-cards" role="group" aria-label="${esc(pick(L("Jump cards", "Cartas de salto")))}">${level.cards.map((c, i) => `<button type="button" class="ar-card" data-card="${i}" ${path.includes(i) ? "disabled" : ""} aria-label="${esc(pick(cardSpoken(c, level)))}">${esc(c.label)}</button>`).join("")}</div>
      <div class="ar-row"><button type="button" class="ar-btn primary" data-go ${path.length ? "" : "disabled"}>${esc(pick(L("Hop!", "¡Saltar!")))}</button><button type="button" class="ar-btn quiet" data-undo ${path.length ? "" : "disabled"}>${esc(pick(L("Undo", "Deshacer")))}</button><button type="button" class="ar-btn quiet" data-hint>${esc(pick(L("Hint", "Pista")))}</button></div>`;
    if (ctx.flat) ctx.board.innerHTML = tiles();
    ctx.panel.querySelectorAll("[data-card]").forEach((b) => b.addEventListener("click", () => {
      if (busy) return;
      path.push(Number(b.dataset.card));
      ctx.sound("flip");
      render();
      (ctx.panel.querySelector("[data-card]:not(:disabled)") || ctx.panel.querySelector("[data-go]")).focus({ preventScroll: true });
    }));
    ctx.panel.querySelector("[data-undo]").addEventListener("click", () => { if (busy) return; path.pop(); render(); ctx.panel.querySelector("[data-card]:not(:disabled)")?.focus({ preventScroll: true }); });
    ctx.panel.querySelector("[data-go]").addEventListener("click", go);
    ctx.panel.querySelector("[data-hint]").addEventListener("click", hint);
  }
  const travelLabel = () => path.map((i) => level.cards[i].label);
  function hint() {
    const need = solutions(level)[0].length;
    const right = level.goal > level.start;
    ctx.say(tries < 2
      ? L(`The flag is to the ${right ? "right" : "left"}. How far is it from the frog?`, `La bandera está a la ${right ? "derecha" : "izquierda"}. ¿A qué distancia está de la rana?`)
      : L(`There is a way that uses ${need} cards. If a jump lands on a storm, try the cards in another order.`, `Hay un camino que usa ${need} cartas. Si un salto cae en una tormenta, prueba otro orden.`));
  }
  async function go() {
    if (busy || !path.length) return;
    busy = true;
    ctx.panel.querySelectorAll("button").forEach((b) => (b.disabled = true));
    const { stops, end } = travel(level, path);
    for (let i = 1; i < stops.length; i += 1) {
      await hop(stops[i - 1], stops[i], i === stops.length - 1 ? end : "");
      if (!ctx.alive) return;
    }
    const last = stops.at(-1);
    if (end === "goal") {
      ctx.sound("good");
      ctx.banner(L("Landed!", "¡Llegó!"));
      // One equation per jump: cards apply in order, so they are never strung into one expression.
      const told = path.map((card, i) => jumpTold(level, stops[i], level.cards[card], stops[i + 1]));
      const line = (code) => told.map((t) => t[code]).join("; ");
      ctx.say(L(`${line("en")}. The frog reached the flag.`, `${line("es")}. La rana llegó a la bandera.`), "good");
      if (world) await burst(stage, [X(last), 1, 0]);
      await ctx.wait(1100);
      if (!ctx.alive) return;
      busy = false;
      number += 1;
      if (number >= LEVELS) {
        ctx.progress(LEVELS, LEVELS);
        return ctx.finish({ misses, story: L("You planned six routes across the sea.", "Planeaste seis rutas por el mar.") });
      }
      begin();
      ctx.panel.querySelector("[data-card]").focus({ preventScroll: true });
      return;
    }
    misses += 1;
    tries += 1;
    ctx.sound("incorrect");
    ctx.say(
      end === "water" ? L("Splash! That jump went past the last island. Change a card.", "¡Chapuzón! Ese salto pasó la última isla. Cambia una carta.")
        : end === "storm" ? L(`A storm on ${level.text(last)}! Try the cards in another order, or a different card.`, `¡Tormenta en ${level.text(last)}! Prueba otro orden u otra carta.`)
          : L(`The frog stopped on ${level.text(last)}. The flag is on ${level.text(level.goal)}.`, `La rana paró en ${level.text(last)}. La bandera está en ${level.text(level.goal)}.`), "try");
    await ctx.wait(1300);
    if (!ctx.alive) return;
    hopper = level.start;
    if (world) {
      const { hero } = world;
      hero.position.set(X(level.start), 0, 0.1);
      hero.scale.setScalar(1.35);
      view(world);
    }
    busy = false;
    render();
    ctx.panel.querySelector("[data-undo]").focus({ preventScroll: true });
  }
  async function hop(from, to, end) {
    hopper = to;
    ctx.sound("slice");
    if (!world) { hopper = Math.max(level.min, Math.min(level.max, to)); ctx.board.innerHTML = tiles(); return ctx.wait(500); }
    const { hero } = world;
    const [a, b] = [X(from), X(Math.max(level.min - 2, Math.min(level.max + 2, to)))];
    const high = 1.3 + Math.min(3, Math.abs(b - a) * 0.16);
    hero.rotation.y = b > a ? 0.9 : -0.9;
    await stage.tween(520 + Math.min(500, Math.abs(b - a) * 26), (t) => {
      hero.position.set(a + (b - a) * t, Math.sin(t * Math.PI) * high, 0.1);
      hero.scale.set(1.35, 1.35 + Math.sin(t * Math.PI) * 0.25, 1.35);
      if (!wide) view(world, hero.position.x);
    });
    if (end === "water") await stage.tween(500, (t) => { hero.position.y = -1.4 * t; });
    if (end === "storm") await stage.tween(500, (t) => { hero.rotation.z = Math.sin(t * Math.PI * 4) * 0.25; });
    hero.rotation.set(0, 0, 0);
    if (ctx.flat) ctx.board.innerHTML = tiles();
    await ctx.wait(160);
  }
  ctx.listen(document, "keydown", (e) => {
    if (busy || e.target.closest?.("input, dialog") || !/^[1-9]$/.test(e.key)) return;
    ctx.panel.querySelector(`[data-card="${Number(e.key) - 1}"]:not(:disabled)`)?.click();
  });
  begin();
  return { redraw: render, state: () => ({ number, misses, busy, path: [...path], best: solutions(level)[0], cards: level.cards.map((c) => c.label) }) };
}
