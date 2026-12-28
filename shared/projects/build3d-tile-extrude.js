/* "tile-extrude" (Unit 6 Scoring Engine and Unit 1). An a × (b + c) array of score blocks,
   split by color into the a·b slab and the a·c slab, which makes the distributive property
   physical. */
import * as THREE from "three";
import { roundedBox } from "../arena3d/kit.mjs";
import { arButton, createWorld, empty, glass, wirePrint } from "./build3d-stage.js";

const BLUE = 0x2f7bff;
const AMBER = 0xffa91f;
const GAP = 0.6; // extra space between the two slabs

export default function tileExtrude(mount, data, P3D) {
  const isEs = P3D.lang() === "es";
  const min = 1;
  const max = data.max || 8;
  const def = Array.isArray(data.default) ? data.default : [3, 4, 2];
  const clamp = (v) => Math.max(min, Math.min(max, v | 0 || min));
  let [a, b, c] = def.map(clamp);

  const CO = {
    a: isEs ? "a (multiplicador)" : "a (multiplier)",
    expr: isEs ? "Expresión" : "Expression",
    expand: isEs ? "Distribuida" : "Distributed",
    equal: isEs ? "Iguales" : "Both equal",
    hint: isEs
      ? "El bloque azul es a·b y el ámbar es a·c. Juntos llenan a·(b + c) — así funciona la propiedad distributiva."
      : "The blue slab is a·b and the amber slab is a·c. Together they fill a·(b + c) — that's the distributive property.",
    alt: isEs ? "Tu modelo de área en 3D" : "Your area model in 3D",
  };

  const { holder, hero, side, actions } = P3D.shell(mount, CO.alt);
  let ready = false;
  const fields = P3D.el("div", "p3d-fields");
  fields.append(
    P3D.stepper(CO.a, a, min, max, (v) => {
      a = v;
      update();
    }),
    P3D.stepper("b", b, min, max, (v) => {
      b = v;
      update();
    }),
    P3D.stepper("c", c, min, max, (v) => {
      c = v;
      update();
    }),
  );
  const exprOut = P3D.el("div", "p3d-readout");
  exprOut.setAttribute("aria-live", "polite");
  const expandOut = P3D.el("div", "p3d-note");
  const equalOut = P3D.el("div", "p3d-note");
  side.append(fields, exprOut, expandOut, equalOut, actions, P3D.el("p", "p3d-hint", CO.hint));

  const world = createWorld(holder, P3D, { label: CO.alt, azimuth: 0.25, elevation: 0.82 });
  const tiles = new THREE.Group();
  const tags = new THREE.Group();
  world?.group.add(tiles, tags);
  wirePrint(world, hero);
  const live = new Map(); // "row,slab,col" -> mesh, so only new blocks drop in
  const geometry = world && roundedBox(0.88, 0.65, 0.88, 0.1, 2);
  const materials = world && {
    b: glass(BLUE, { emissiveIntensity: 0.28 }),
    c: glass(AMBER, { emissiveIntensity: 0.22 }),
  };

  function draw3d() {
    const cols = b + c;
    const width = cols + GAP;
    const x0 = -width / 2 + 0.5;
    const z0 = -a / 2 + 0.5;
    const wanted = new Set();
    let fresh = 0;
    for (let row = 0; row < a; row++) {
      for (let col = 0; col < cols; col++) {
        const slab = col < b ? "b" : "c";
        const id = `${row},${slab},${slab === "b" ? col : col - b}`;
        wanted.add(id);
        const x = x0 + col + (slab === "c" ? GAP : 0);
        const z = z0 + row;
        let tile = live.get(id);
        const isNew = !tile;
        if (isNew) {
          tile = new THREE.Mesh(geometry, materials[slab]);
          tile.castShadow = true;
          tile.receiveShadow = true;
          tile.position.set(x, 9, z);
          tiles.add(tile);
          live.set(id, tile);
        }
        const from = tile.position.clone();
        const to = new THREE.Vector3(x, 0.34, z);
        const delay = isNew ? Math.min(1.1, fresh++ * 0.025) : 0;
        if (isNew) tile.visible = false;
        world.tweens.add({
          key: id,
          duration: isNew ? 0.6 : 0.45,
          delay,
          curve: world.ease.outBack,
          update: (t) => {
            tile.visible = true;
            tile.position.lerpVectors(from, to, t);
          },
        });
      }
    }
    for (const [id, tile] of live) {
      if (wanted.has(id)) continue;
      tiles.remove(tile);
      live.delete(id);
    }

    empty(tags);
    const put = (text, x, y, z, edge) => {
      const tag = world.label(text, { px: 21, edge });
      tag.position.set(x, y, z);
      tags.add(tag);
    };
    const midB = x0 - 0.5 + b / 2;
    const midC = x0 - 0.5 + b + GAP + c / 2;
    put(`a = ${a}`, -width / 2 - 0.9, 0.7, 0, "#ffffff");
    put(`b = ${b}`, midB, 0.5, a / 2 + 0.8, "#6fb6ff");
    put(`c = ${c}`, midC, 0.5, a / 2 + 0.8, "#ffc04d");
    put(`a·b = ${a * b}`, midB, 1.6, 0, "#6fb6ff");
    put(`a·c = ${a * c}`, midC, c < 3 && b < 3 ? 2.7 : 1.6, 0, "#ffc04d");
    world.frame(
      new THREE.Box3(
        new THREE.Vector3(-width / 2 - 1.6, 0, -a / 2 - 0.4),
        new THREE.Vector3(width / 2 + 0.6, 2, a / 2 + 1.3),
      ),
      { margin: 0.92 },
    );
    if (fresh && fresh < a * cols)
      world.cheer(new THREE.Vector3(0, 1.4, 0), [BLUE, AMBER, 0xffffff]);
    world.invalidate();
  }

  function update() {
    if (!ready) return;
    const ab = a * b;
    const ac = a * c;
    const total = a * (b + c);
    exprOut.innerHTML = `${CO.expr}: <b>${a} × (${b} + ${c}) = ${total}</b>`;
    expandOut.textContent = `${CO.expand}: (${a}×${b}) + (${a}×${c}) = ${ab} + ${ac}`;
    equalOut.textContent = `${CO.equal}: ${total} = ${ab + ac}`;
    if (world) draw3d();
  }

  arButton(actions, P3D.t(P3D.copy.ar), P3D, () => {
    const g = new THREE.Group();
    const s = 0.035;
    const box = new THREE.BoxGeometry(0.03, 0.02, 0.03);
    for (let row = 0; row < a; row++)
      for (let col = 0; col < b + c; col++) {
        const tile = new THREE.Mesh(box, glass(col < b ? BLUE : AMBER));
        tile.position.set((col - (b + c) / 2) * s, 0.01, (row - a / 2) * s);
        g.add(tile);
      }
    return g;
  });

  ready = true;
  update();
}
