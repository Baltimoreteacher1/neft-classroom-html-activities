// Sky Glider: solve, pick the gate that carries your answer, and steer through crystals to the next set of gates.
// The glider waits at every gate for as long as the learner needs.
import { THREE, drop } from "../engine/stage3.js";
import { Ball, Box, Cone, Ring, burst, cloud, crystal, group, island, mat, mesh, pip, sign, smooth, tree } from "../art/props.js";
import { L, esc, pick } from "../kit.js";

const GATES = 8;
const LEG = 62;
const SKIES = [["#7cc7ee", "#fbefd9"], ["#5a7fc4", "#ffc7a1"], ["#1d2b5c", "#7a6bb0"]];

export function play(ctx) {
  const deck = ctx.deck();
  let q = null;
  let index = 0;
  let misses = 0;
  let tries = 0;
  let crystals = 0;
  let lane = 1;
  let busy = false;
  let width = 5;
  const stage = ctx.openStage({ label: pick(L("A glider in the sky facing gates with answers", "Un planeador en el cielo frente a puertas con respuestas")), sky: SKIES[0], fog: ["#dff0f7", 60, 190], fov: 46 });
  const world = stage ? buildWorld() : null;

  const laneX = (i, n = q?.choices.length || 3) => (i - (n - 1) / 2) * width;

  function buildWorld() {
    const { scene } = stage;
    const wing = (side) => {
      const shape = new THREE.Shape([new THREE.Vector2(0, 0.9), new THREE.Vector2(side * 2.1, -0.75), new THREE.Vector2(0, -0.45)]);
      const m = mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), mat("#ff7a45", { side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    const rider = pip("#ffd34d");
    rider.scale.setScalar(0.85);
    rider.rotation.y = Math.PI;
    rider.position.set(0, 0, 0.1);
    const nose = mesh(new Cone(0.24, 1.2, 8), "#fff4e2", [0, 0.02, -1]);
    nose.rotation.x = -Math.PI / 2;
    const glider = group(wing(1), wing(-1), nose, rider, mesh(new Box(0.08, 0.6, 0.5), "#1f5fbf", [0, 0.3, 0.72]));
    scene.add(glider);
    // Islands and clouds line the whole route, so the camera simply flies past them.
    for (let i = 0; i < GATES * 3 + 6; i += 1) {
      const side = i % 2 ? 1 : -1;
      const z = -i * (LEG / 3) - 8;
      const far = 15 + ((i * 7) % 11) * 1.6;
      if (i % 3 !== 2) {
        const land = island(2.6 + (i % 4) * 0.6, { depth: 3 });
        land.add(tree(1.4), Object.assign(tree(1.1, "#57a35f"), {}));
        land.children.at(-1).position.set(1.1, 0, 0.8);
        land.position.set(side * far, -4 + ((i * 5) % 7) * 0.8, z);
        scene.add(land);
      }
      const puff = cloud(1.6 + (i % 3) * 0.5);
      puff.position.set(-side * (far + 2), 3 - ((i * 3) % 9), z - 9);
      scene.add(puff);
    }
    const state = { glider, gates: [], trail: [], x: 0, z: 0, tilt: 0 };
    stage.fit((aspect) => {
      width = aspect < 0.9 ? 3.5 : 5;
      stage.camera.fov = aspect < 0.9 ? 62 : aspect < 1.3 ? 54 : 46;
      stage.camera.updateProjectionMatrix();
      place(state);
    });
    stage.onFrame((t) => {
      glider.position.y = Math.sin(t * 1.6) * 0.14;
      for (const c of state.trail) c.rotation.y = t * 2;
      if (!busy) steer(state, 0.09);
    });
    stage.onTap(() => state.gates.flatMap((g) => (g.open ? [g.root] : [])), (h) => {
      const gate = state.gates.find((g) => { let o = h.object; while (o && o !== g.root) o = o.parent; return Boolean(o); });
      if (gate) choose(gate.i);
    });
    return state;
  }
  function place(s) {
    s.glider.position.x = s.x;
    s.glider.position.z = s.z;
    s.glider.rotation.z = s.tilt;
    stage.camera.position.set(s.x * 0.35, 3.1, s.z + 7.2);
    stage.camera.lookAt(s.x * 0.2, 1.4, s.z - 12);
    stage.sun.position.set(s.x - 7, 14, s.z + 9);
    stage.sun.target.position.set(s.x, 0, s.z);
  }
  function steer(s, pull) {
    const goal = laneX(lane);
    s.tilt += (Math.max(-0.5, Math.min(0.5, (s.x - goal) * 0.22)) - s.tilt) * 0.2;
    s.x += (goal - s.x) * pull;
    place(s);
  }
  function makeGates() {
    const colors = ["#0f7a74", "#1f5fbf", "#b4541b"];
    world.gates = q.choices.map((choice, i) => {
      const color = colors[i];
      const ring = mesh(new Ring(1.55, 0.16, 10, 32), smooth(color, { emissive: color, emissiveIntensity: 0.2 }));
      const board = sign(pick(choice.text), { height: 1.45, wide: 2.6, line: color, size: 0.6 });
      board.position.set(0, 2.5, 0.1);
      // An invisible disc makes the whole gate easy to tap.
      const pad = new THREE.Mesh(new THREE.CircleGeometry(1.7, 20), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.12, color, depthWrite: false }));
      const root = group(ring, board, pad);
      root.scale.setScalar(width < 4 ? 0.78 : 1);
      root.position.set(laneX(i), 0.6, -index * LEG - 11);
      stage.scene.add(root);
      return { i, root, open: true };
    });
  }

  function ask() {
    q = deck.next();
    tries = 0;
    lane = Math.min(lane, q.choices.length - 1);
    ctx.progress(index, GATES);
    ctx.panel.innerHTML = `${ctx.questionHtml(q)}
      <div class="ar-choices" role="group" aria-label="${esc(pick(L("Gates", "Puertas")))}">${q.choices.map((c, i) => `<button type="button" class="ar-btn gate g${i}" data-gate="${i}">${esc(pick(c.text))}</button>`).join("")}</div>
      <p class="ar-tally"><span aria-hidden="true">◆</span> <b data-crystals>${crystals}</b> ${esc(pick(L("crystals", "cristales")))}</p>`;
    ctx.bindQuestion(q);
    ctx.panel.querySelectorAll("[data-gate]").forEach((b) => b.addEventListener("click", () => choose(Number(b.dataset.gate))));
    if (world) {
      makeGates();
      stage.draw();
    }
    ctx.say(q.comeback ? L("This kind of problem is back. You have seen it before.", "Este tipo de problema volvió. Ya lo viste antes.") : L("Which gate has your answer?", "¿Qué puerta tiene tu respuesta?"));
  }

  async function choose(i) {
    const button = ctx.panel.querySelector(`[data-gate="${i}"]`);
    if (busy || !button || button.disabled) return;
    busy = true;
    lane = i;
    // Disabling the gates drops keyboard focus, so remember to hand it to the next question.
    const held = ctx.panel.contains(document.activeElement);
    const choice = q.choices[i];
    const firstTry = tries === 0;
    ctx.answered(q, { correct: choice.right, firstTry, raw: choice.text.en });
    if (!choice.right) {
      tries += 1;
      misses += 1;
      deck.missed(q);
      button.disabled = true;
      ctx.sound("incorrect");
      if (world) await bump(i);
      busy = false;
      ctx.say(L("That gate is closed. Work it out again, or press Help me think.", "Esa puerta está cerrada. Resuélvelo otra vez u oprime Ayúdame a pensar."), "try");
      ctx.panel.querySelector("[data-gate]:not(:disabled)")?.focus({ preventScroll: true });
      return;
    }
    ctx.panel.querySelectorAll("button").forEach((b) => (b.disabled = true));
    button.classList.add("right");
    ctx.sound("good");
    ctx.say(L("Yes! Steer left and right to catch crystals.", "¡Sí! Muévete a la izquierda y a la derecha para atrapar cristales."), "good");
    if (world) await fly();
    else await ctx.wait(700);
    if (!ctx.alive) return;
    busy = false;
    index += 1;
    if (index >= GATES) return end();
    ask();
    if (held) ctx.panel.querySelector("[data-gate]")?.focus({ preventScroll: true });
  }
  async function bump(i) {
    const gate = world.gates[i];
    gate.open = false;
    const z = world.z;
    await stage.tween(620, (t) => {
      steer(world, 0.2);
      world.z = z - Math.sin(t * Math.PI) * 9;
      place(world);
    });
    gate.root.children[0].material.color.set("#8a94a6");
    gate.root.children[0].material.emissiveIntensity = 0;
    const bar = mesh(new Box(2.6, 0.24, 0.2), "#8a94a6");
    bar.rotation.z = 0.7;
    gate.root.add(bar);
    stage.draw();
  }
  async function fly() {
    const from = world.z;
    const n = 3;
    const wave = Array.from({ length: 7 }, (_, k) => ({ at: 20 + k * 5.4, lane: Math.round(1 + Math.sin(k * 0.9 + index * 1.7)) }));
    world.trail = wave.map((w) => {
      const c = crystal(["#35c4c0", "#ffc53d", "#ff8a4c"][w.lane], 0.34);
      c.position.set((w.lane - 1) * width, 0.7, from - w.at);
      c.userData = w;
      stage.scene.add(c);
      return c;
    });
    if (index === 2 || index === 5) stage.setSky(SKIES[index === 2 ? 1 : 2]);
    const free = q;
    let passed = false;
    // During the flight there are always three lanes to steer in.
    q = { ...free, choices: Array(n).fill(free.choices[0]) };
    lane = Math.max(0, Math.min(2, Math.round(laneX(lane, free.choices.length) / width + 1)));
    await stage.tween(4600, (t) => {
      world.z = from - t * LEG;
      steer(world, 0.13);
      if (!passed && world.z < from - 15) {
        passed = true;
        burst(stage, [world.x, 0.8, world.z - 3]);
        lane = 1;
      }
      for (const c of world.trail)
        if (!c.userData.got && world.z < from - c.userData.at + 0.8) {
          c.userData.got = true;
          if (Math.abs(world.x - c.position.x) < width * 0.42 || ctx.reduced()) {
            crystals += 1;
            c.visible = false;
            ctx.sound("flip");
            const tally = ctx.panel.querySelector("[data-crystals]");
            if (tally) tally.textContent = crystals;
          }
        }
    }, (t) => t);
    world.gates.forEach((g) => drop(g.root));
    world.trail.forEach(drop);
    world.trail = [];
  }
  function end() {
    ctx.progress(GATES, GATES);
    if (world) burst(stage, [world.x, 1, world.z - 4], undefined, 50, 4);
    ctx.finish({ misses, story: L(`You flew through ${GATES} gates and caught ${crystals} crystals.`, `Volaste por ${GATES} puertas y atrapaste ${crystals} cristales.`) });
  }

  const shift = (by) => {
    const n = q?.choices.length || 3;
    lane = Math.max(0, Math.min(n - 1, lane + by));
    stage?.draw();
  };
  ctx.listen(document, "keydown", (e) => {
    if (e.target.closest?.("input, dialog, [data-exit]") || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      shift(e.key === "ArrowLeft" ? -1 : 1);
      if (!busy) ctx.panel.querySelectorAll("[data-gate]")[lane]?.focus();
    }
  });
  if (stage) {
    // During a flight, press the left or right side of the picture to steer.
    stage.on("pointerdown", (e) => {
      if (!busy) return;
      const box = stage.canvas.getBoundingClientRect();
      shift(e.clientX - box.left < box.width / 2 ? -1 : 1);
    });
  }
  ask();
  return { state: () => ({ index, misses, crystals, lane, busy, question: q?.text.en, right: q?.choices.findIndex((c) => c.right) }) };
}
