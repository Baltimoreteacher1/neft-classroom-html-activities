// Idea Architect, drawn: the structure architect-model.js reads from a draft, as a small 3D model the student can
// turn. This file only draws; every piece comes from the model, so the 3D never claims more than the blueprint list.
//
//   bridge (Argue)   claim tower · deck span per supporting sentence · teal pillar (reason or example) · stone pillar
//                    (a number) · sagging plank (says more, not why) · cloud for the other side · amber stay cable
//                    for its answer · closing tower with a beacon
//   tower  (Inform)  foundation · one floor per detail · amber windows for task words · balcony for an example · roof
//   gears  (Explain) one gear per sentence; a cause or order word meshes it with the last one and the chain turns;
//                    the lamp at the end glows with how much of the chain is linked
//   trail  (Narrate) stepping stones up a hill · signposts for order words · lanterns for feelings · speech cards for
//                    dialogue · the house at the end lights when the story ends
//
// Ghost parts (not written yet) are translucent with a dashed outline. Pieces that are new since the last draft rise
// into place; under calm motion they simply appear.
import { glow, kit, part, rod } from "./kit3d.js";
import { PALETTE as P } from "./stage3d.js";

/** Short labels drawn in the scene, in English and Spanish. The student's own words stay in the text panel. */
export const SCENE_TEXT = {
  claim: { en: "Claim", es: "Opinión" },
  close: { en: "Closing", es: "Cierre" },
  other: { en: "Other side", es: "El otro lado" },
  answered: { en: "Answered", es: "Respondido" },
  topic: { en: "Topic", es: "Tema" },
  start: { en: "Start", es: "Inicio" },
  end: { en: "The end", es: "El final" },
};

/* ---------- the four structures: each returns pieces [{key, sentence, obj, anchor:[x,y,z]}] ---------- */

function bridge(st, K, arch, say) {
  const { T } = st;
  const pieces = [];
  const n = Math.max(2, arch.spans.length);
  const W = 2.4;
  const L = n * W;
  const deck = 3.2;
  const scenery = new T.Group();
  for (const side of [-1, 1]) {
    scenery.add(part(T, K.g.box, K.mat(P.stoneDeep), [5, 3, 7], [side * (L / 2 + 2.5), 1.5, 0]));
    scenery.add(
      part(T, K.g.box, K.mat(P.tealLight), [5, 0.18, 7], [side * (L / 2 + 2.5), 3.09, 0]),
    );
  }
  scenery.add(
    part(
      T,
      K.g.box,
      K.mat(P.teal, { roughness: 0.25, transparent: true, opacity: 0.88 }),
      [L + 0.2, 0.2, 7],
      [0, 0.1, 0],
    ),
  );
  pieces.push({ key: "scenery", obj: scenery });

  const tower = (x, color, ghost, top) => {
    const t = new T.Group();
    t.add(part(T, K.g.box, K.mat(color), [1.7, 4.2, 1.7], [x, deck + 2.1, 0], ghost, K));
    if (!ghost) {
      for (const [dx, dz] of [
        [-0.6, -0.6],
        [0.6, -0.6],
        [-0.6, 0.6],
        [0.6, 0.6],
      ])
        t.add(part(T, K.g.box, K.mat(color), [0.42, 0.45, 0.42], [x + dx, deck + 4.42, dz]));
      top(t);
    }
    return t;
  };
  const claimX = -L / 2 - 1.5;
  const closeX = L / 2 + 1.5;
  const claimT = tower(claimX, P.navy, !arch.claim, (t) => {
    t.add(rod(T, K, [claimX, deck + 4.6, 0], [claimX, deck + 6.3, 0], 0.05, P.ink));
    t.add(part(T, K.g.box, K.mat(P.amber), [1.1, 0.62, 0.06], [claimX + 0.58, deck + 5.95, 0]));
    if (arch.claim?.reasonInside)
      t.add(part(T, K.g.box, K.mat(P.amber), [1.78, 0.22, 1.78], [claimX, deck + 1.2, 0]));
  });
  const claimLabel = st.label(say("claim"), { bg: P.amber, fg: P.navy, size: 0.85 });
  claimLabel.position.set(claimX, deck + 7.1, 0);
  claimT.add(claimLabel);
  pieces.push({
    key: arch.claim ? "claim" : "claim-ghost",
    sentence: arch.claim?.sentence,
    obj: claimT,
    anchor: [claimX, deck + 4, 0],
  });

  const closeT = tower(closeX, P.tealDeep, !arch.close, (t) => {
    t.add(
      part(
        T,
        K.g.sphere,
        K.mat(P.amber, { emissive: P.amber, emissiveIntensity: 1.4 }),
        [0.7, 0.7, 0.7],
        [closeX, deck + 5.1, 0],
      ),
    );
    const halo = glow(T, P.amber, 3.2);
    halo.position.set(closeX, deck + 5.1, 0);
    t.add(halo);
  });
  const closeLabel = st.label(say("close"), {
    bg: arch.close ? P.tealDeep : P.white,
    fg: arch.close ? P.white : P.tealDeep,
    size: 0.85,
    border: P.tealDeep,
  });
  closeLabel.position.set(closeX, deck + 7.1, 0);
  closeT.add(closeLabel);
  pieces.push({
    key: arch.close ? "close" : "close-ghost",
    sentence: arch.close?.sentence,
    obj: closeT,
    anchor: [closeX, deck + 4, 0],
  });

  arch.spans.forEach((s, k) => {
    const x = -L / 2 + W * (k + 0.5);
    const g = new T.Group();
    const plank = s.kind === "plank";
    const y = plank ? deck - 0.32 : deck;
    const seg = part(
      T,
      K.g.box,
      K.mat(plank ? P.amber : P.amberDeep),
      [W - 0.1, 0.28, 2.1],
      [x, y, 0],
    );
    if (plank) seg.rotation.z = k % 2 ? 0.05 : -0.05;
    g.add(seg);
    for (const z of [-1, 1])
      g.add(part(T, K.g.box, K.mat(P.navy2), [W - 0.1, 0.12, 0.08], [x, y + 0.55, z]));
    if (s.kind === "pillar")
      g.add(part(T, K.g.cyl, K.mat(P.teal), [0.72, deck, 0.72], [x, deck / 2, 0]));
    if (s.kind === "stone")
      for (let b = 0; b < 3; b++)
        g.add(
          part(
            T,
            K.g.box,
            K.mat(b % 2 ? P.stone : P.stoneDeep),
            [1.05, deck / 3 - 0.04, 1.05],
            [x + (b % 2 ? 0.06 : -0.06), (deck / 3) * (b + 0.5), 0],
          ),
        );
    if (s.answer != null)
      g.add(rod(T, K, [claimX, deck + 4.3, 0], [x, deck + 0.2, 0.95], 0.045, P.amber));
    s.terms.slice(0, 3).forEach((_, i) => {
      g.add(
        part(
          T,
          K.g.sphere,
          K.mat(P.amber, { emissive: P.amber, emissiveIntensity: 1.2 }),
          [0.22, 0.22, 0.22],
          [x - 0.7 + i * 0.7, y + 0.78, 1],
        ),
      );
    });
    if (s.joins[0]) {
      const l = st.label(s.joins[0], { bg: P.white, fg: P.tealDeep, size: 0.62, border: P.teal });
      l.position.set(x, deck + 1.35, 0);
      g.add(l);
    }
    pieces.push({
      key: `span-${s.sentence}-${s.kind}`,
      sentence: s.sentence,
      obj: g,
      anchor: [x, deck + 0.5, 0],
    });
  });

  arch.counters.forEach((c, k) => {
    const g = new T.Group();
    const x = -L / 2 + ((c.sentence + 0.5) / Math.max(1, arch.sentences.length)) * L;
    const color = c.answered ? P.white : "#f6d3c9";
    for (const [dx, dy, r] of [
      [0, 0, 1.1],
      [0.9, 0.15, 0.85],
      [-0.9, 0.1, 0.8],
      [0.35, 0.55, 0.75],
    ])
      g.add(
        part(
          T,
          K.g.sphere,
          K.mat(color, { roughness: 1 }),
          [r * 1.6, r * 1.2, r * 1.4],
          [x + dx, 9.4 + dy + k * 0.5, -5.2],
        ),
      );
    const l = st.label(say(c.answered ? "answered" : "other"), {
      bg: c.answered ? P.tealMist : P.coral,
      fg: P.navy,
      size: 0.7,
    });
    l.position.set(x, 11.1 + k * 0.5, -5.2);
    g.add(l);
    pieces.push({
      key: `wind-${c.sentence}-${c.answered}`,
      sentence: c.sentence,
      obj: g,
      anchor: [x, 9.4, -5.2],
    });
  });
  return pieces;
}

function tower(st, K, arch, say) {
  const { T } = st;
  const pieces = [];
  const base = new T.Group();
  base.add(part(T, K.g.box, K.mat(P.stoneDeep), [5, 0.9, 5], [0, 0.45, 0], !arch.base, K));
  const tl = st.label(say("topic"), { bg: P.amber, fg: P.navy, size: 0.75 });
  tl.position.set(0, 1.3, 2.9);
  base.add(tl);
  pieces.push({ key: "base", sentence: arch.base?.sentence, obj: base, anchor: [0, 1, 0] });
  let y = 0.9;
  arch.floors.forEach((f, k) => {
    const g = new T.Group();
    const h = 1.15;
    const floor = part(
      T,
      K.g.box,
      K.mat(k % 2 ? P.paper : P.teal),
      [3.4, h, 3.4],
      [0, y + h / 2, 0],
    );
    floor.rotation.y = k * 0.13;
    g.add(floor);
    for (let w = 0; w < Math.min(4, f.windows); w++) {
      const win = part(
        T,
        K.g.box,
        K.mat(P.amber, { emissive: P.amber, emissiveIntensity: 1.3 }),
        [0.42, 0.5, 0.06],
        [-1.05 + w * 0.7, 0, 1.72],
      );
      floor.add(win);
      win.scale.set(0.42 / 3.4, 0.5 / h, 0.06 / 3.4);
      win.position.set((-1.05 + w * 0.7) / 3.4, 0, 0.51);
    }
    if (f.balcony) {
      const ledge = part(T, K.g.box, K.mat(P.navy2), [1.7, 0.14, 1], [0, y + 0.1, 2.2]);
      ledge.rotation.y = k * 0.13;
      g.add(ledge);
    }
    if (f.stair) g.add(part(T, K.g.box, K.mat(P.amberDeep), [0.5, 0.18, 1.1], [2.05, y + 0.1, 0]));
    if (f.joins[0]) {
      const l = st.label(f.joins[0], { bg: P.white, fg: P.tealDeep, size: 0.6, border: P.teal });
      l.position.set(-2.6, y + h / 2, 0.6);
      g.add(l);
    }
    pieces.push({
      key: `floor-${f.sentence}-${f.balcony}-${f.windows}`,
      sentence: f.sentence,
      obj: g,
      anchor: [0, y + h / 2, 0],
    });
    y += h + 0.06;
  });
  const roof = new T.Group();
  const cone = part(T, K.g.cone, K.mat(P.navy), [3.9, 2, 3.9], [0, y + 1, 0], !arch.roof, K);
  cone.rotation.y = Math.PI / 4;
  roof.add(cone);
  if (arch.roof) {
    roof.add(rod(T, K, [0, y + 1.9, 0], [0, y + 3.2, 0], 0.05, P.ink));
    roof.add(part(T, K.g.box, K.mat(P.amber), [0.9, 0.5, 0.06], [0.47, y + 2.9, 0]));
  }
  pieces.push({
    key: arch.roof ? "roof" : "roof-ghost",
    sentence: arch.roof?.sentence,
    obj: roof,
    anchor: [0, y + 1, 0],
  });
  return pieces;
}

function gearMesh(T, K, r, color, teeth) {
  const g = new T.Group();
  const body = new T.Mesh(K.g.cyl, K.mat(color, { metalness: 0.2, roughness: 0.45 }));
  body.scale.set(r * 2, 0.5, r * 2);
  body.castShadow = body.receiveShadow = true;
  g.add(body);
  const hub = new T.Mesh(K.g.cyl, K.mat(P.navy));
  hub.scale.set(0.5, 0.56, 0.5);
  g.add(hub);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new T.Mesh(K.g.box, K.mat(color, { metalness: 0.2, roughness: 0.45 }));
    t.scale.set(0.3, 0.5, 0.34);
    t.position.set(Math.cos(a) * (r + 0.12), 0, Math.sin(a) * (r + 0.12));
    t.rotation.y = -a;
    t.castShadow = true;
    g.add(t);
  }
  g.rotation.x = Math.PI / 2;
  return g;
}

function gears(st, K, arch, say, spin) {
  const { T } = st;
  const pieces = [];
  const n = arch.gears.length;
  const R = [1.15, 0.82];
  let x = 0;
  const xs = [];
  arch.gears.forEach((gr, k) => {
    if (k) x += R[(k - 1) % 2] + R[k % 2] + (gr.meshed ? 0.12 : 1.1);
    xs.push(x);
  });
  const width = Math.max(4, x + 6);
  const left = -width / 2 + 1.6;
  const board = new T.Group();
  board.add(part(T, K.g.box, K.mat(P.navy2), [width, 4.6, 0.3], [0, 2.6, -0.65]));
  board.add(part(T, K.g.box, K.mat(P.stoneDeep), [width + 0.6, 0.5, 2.4], [0, 0.25, 0]));
  pieces.push({ key: "board", obj: board });
  // Which gears turn: the first gear is the starting point; every gear linked to a turning gear turns too, the other
  // way round. A gear with no linking word sits still, and so does everything after it until a link starts again.
  let turning = true;
  arch.gears.forEach((gr, k) => {
    if (k) turning = turning && gr.meshed;
    const r = R[k % 2];
    const color = turning ? P.amberDeep : P.stoneDeep;
    const g = new T.Group();
    const mesh = gearMesh(T, K, r, color, k % 2 ? 10 : 14);
    mesh.position.set(left + xs[k], 2.6, 0);
    g.add(mesh);
    if (gr.inside) {
      const small = gearMesh(T, K, 0.5, P.teal, 8);
      small.position.set(left + xs[k], 2.6, 0.45);
      g.add(small);
    }
    if (turning && !st.calm) {
      const dir = k % 2 ? -1 : 1;
      spin.push((dt) => {
        mesh.rotation.y += (dir * dt * 0.0011) / r;
      });
    }
    const word = gr.step || (gr.meshed ? gr.joins[0] : "");
    if (word) {
      const l = st.label(word, { bg: P.white, fg: P.tealDeep, size: 0.62, border: P.teal });
      l.position.set(left + xs[k] - (gr.meshed && !gr.step ? r : 0), 2.6 + r + 0.75, 0.4);
      g.add(l);
    }
    pieces.push({
      key: `gear-${gr.sentence}-${turning}-${gr.meshed}`,
      sentence: gr.sentence,
      obj: g,
      anchor: [left + xs[k], 2.6, 0],
    });
  });
  const lampX = left + (n ? xs[n - 1] : 0) + 2.3;
  const lamp = new T.Group();
  lamp.add(rod(T, K, [lampX, 0.5, 0], [lampX, 3.3, 0], 0.08, P.ink));
  const strength = arch.lit ? 1.6 : arch.power * 0.7;
  lamp.add(
    part(
      T,
      K.g.sphere,
      K.mat(strength > 0.05 ? P.amber : P.stone, {
        emissive: P.amber,
        emissiveIntensity: strength,
      }),
      [0.9, 0.9, 0.9],
      [lampX, 3.7, 0],
    ),
  );
  if (strength > 0.05) {
    const halo = glow(T, P.amber, 1.5 + strength * 2);
    halo.position.set(lampX, 3.7, 0);
    lamp.add(halo);
  }
  pieces.push({
    key: `lamp-${arch.lit}-${Math.round(arch.power * 4)}`,
    obj: lamp,
    anchor: [lampX, 3.7, 0],
  });
  return pieces;
}

function trail(st, K, arch, say) {
  const { T } = st;
  const pieces = [];
  const n = arch.stones.length;
  const hill = new T.Group();
  const dome = new T.Mesh(K.g.sphere, K.mat(P.tealLight, { roughness: 0.95 }));
  dome.scale.set(18, 5, 18);
  dome.position.y = -1.2;
  dome.receiveShadow = true;
  hill.add(dome);
  pieces.push({ key: "hill", obj: hill });
  const at = (k) => {
    const t = n > 1 ? k / (n - 1) : 0;
    const a = -Math.PI * 0.85 + t * Math.PI * 1.55;
    const r = 7.2 - t * 4.4;
    const y = -1.2 + 2.5 * Math.sqrt(Math.max(0, 1 - (r / 9) ** 2)) + 0.12;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };
  arch.stones.forEach((s, k) => {
    const [x, y, z] = at(k);
    const g = new T.Group();
    g.add(part(T, K.g.cyl, K.mat(k % 2 ? P.stone : P.paper), [1.5, 0.3, 1.5], [x, y, z]));
    if (k) {
      const [px, py, pz] = at(k - 1);
      for (let d = 1; d < 4; d++)
        g.add(
          part(
            T,
            K.g.sphere,
            K.mat(P.stoneDeep),
            [0.24, 0.12, 0.24],
            [px + ((x - px) * d) / 4, py + ((y - py) * d) / 4 + 0.05, pz + ((z - pz) * d) / 4],
          ),
        );
    }
    if (k === 0) {
      for (const dx of [-0.9, 0.9])
        g.add(rod(T, K, [x + dx, y, z], [x + dx, y + 2, z], 0.09, P.wood));
      g.add(part(T, K.g.box, K.mat(P.wood), [2.1, 0.22, 0.22], [x, y + 2, z]));
      const l = st.label(say("start"), { bg: P.amber, fg: P.navy, size: 0.7 });
      l.position.set(x, y + 2.6, z);
      g.add(l);
    }
    if (s.sign) {
      // The first stone has the gate on its sides, so its signpost stands behind it.
      const [sx, sz] = k === 0 ? [x, z - 1.1] : [x + 0.95, z];
      g.add(rod(T, K, [sx, y, sz], [sx, y + 1.6, sz], 0.06, P.wood));
      const l = st.label(s.sign, { bg: P.amber, fg: P.navy, size: 0.62 });
      l.position.set(sx, y + (k === 0 ? 3.3 : 1.85), sz);
      g.add(l);
    }
    if (s.lantern) {
      g.add(rod(T, K, [x - 0.95, y, z], [x - 0.95, y + 1.2, z], 0.05, P.ink));
      g.add(
        part(
          T,
          K.g.box,
          K.mat(P.amber, { emissive: P.amber, emissiveIntensity: 1.5 }),
          [0.3, 0.38, 0.3],
          [x - 0.95, y + 1.35, z],
        ),
      );
      const halo = glow(T, P.amber, 1.4);
      halo.position.set(x - 0.95, y + 1.35, z);
      g.add(halo);
    }
    if (s.bubble) {
      const b = st.label("“ … ”", { bg: P.white, fg: P.navy, size: 0.7, border: P.navy2 });
      b.position.set(x, y + 1.3, z);
      g.add(b);
    }
    for (let f = 0; f < Math.min(3, s.flowers); f++)
      g.add(
        part(
          T,
          K.g.sphere,
          K.mat(f % 2 ? P.coral : P.amber),
          [0.22, 0.22, 0.22],
          [x + 0.6 - f * 0.5, y + 0.25, z + 0.75],
        ),
      );
    pieces.push({
      key: `stone-${s.sentence}-${s.sign}-${s.lantern}-${s.bubble}-${s.flowers}`,
      sentence: s.sentence,
      obj: g,
      anchor: [x, y + 0.4, z],
    });
  });
  const [hx, hy, hz] = n ? at(n - 1) : [0, 1, 0];
  const home = new T.Group();
  const ox = hx * 0.55;
  const oz = hz * 0.55;
  const lit = !!arch.home;
  home.add(part(T, K.g.box, K.mat(P.paper), [1.8, 1.4, 1.6], [ox, hy + 0.7, oz], !lit, K));
  const roof = part(T, K.g.cone, K.mat(P.coral), [2.4, 1.1, 2.2], [ox, hy + 1.95, oz], !lit, K);
  roof.rotation.y = Math.PI / 4;
  home.add(roof);
  if (lit) {
    home.add(
      part(
        T,
        K.g.box,
        K.mat(P.amber, { emissive: P.amber, emissiveIntensity: 1.6 }),
        [0.5, 0.5, 0.05],
        [ox, hy + 0.8, oz + 0.82],
      ),
    );
    const l = st.label(say("end"), { bg: P.amber, fg: P.navy, size: 0.7 });
    l.position.set(ox, hy + 3, oz);
    home.add(l);
  }
  pieces.push({
    key: lit ? "home" : "home-ghost",
    sentence: arch.home?.sentence,
    obj: home,
    anchor: [ox, hy + 1, oz],
  });
  return pieces;
}

const LAYOUT = { bridge, tower, gears, trail };

/**
 * A world that redraws itself from each new model. Returns { update(arch), highlight(sentence), anchorOf(sentence),
 * dispose() }. `say(key)` gives a SCENE_TEXT label in the page language.
 */
export function createArchitectWorld(stage, { say }) {
  const { T } = stage;
  const K = kit(T);
  let group = null;
  let keys = new Set();
  let anchors = new Map();
  let spinOff = null;
  let framedSize = 0;
  const marker = new T.Group();
  const cone = new T.Mesh(K.g.cone, K.mat(P.coral, { emissive: P.coral, emissiveIntensity: 0.6 }));
  cone.scale.set(0.55, 0.8, 0.55);
  cone.rotation.x = Math.PI;
  marker.add(cone);
  marker.visible = false;
  stage.scene.add(marker);

  function disposeGroup(g) {
    g.traverse((o) => {
      if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats)
        if (!m.userData.shared) {
          m.map?.dispose();
          m.dispose();
        }
    });
  }

  function update(arch) {
    const spin = [];
    const pieces = LAYOUT[arch.layout](stage, K, arch, say, spin);
    const next = new T.Group();
    const nextKeys = new Set();
    anchors = new Map();
    stage.clearPickables();
    for (const p of pieces) {
      next.add(p.obj);
      nextKeys.add(p.key);
      if (p.sentence != null) {
        anchors.set(p.sentence, new T.Vector3(...p.anchor));
        stage.pickable(p.obj, { sentence: p.sentence });
      }
      if (group && !keys.has(p.key) && p.anchor) {
        // New since the last draft: it grows up from the ground (pieces are placed in world space, so scaling
        // the height alone keeps each one in its own spot).
        const o = p.obj;
        o.scale.y = 0.001;
        stage.tween(650, (t) => {
          o.scale.y = Math.max(0.001, t);
        });
      }
    }
    if (group) {
      stage.root.remove(group);
      disposeGroup(group);
    }
    group = next;
    keys = nextKeys;
    stage.root.add(group);
    spinOff?.();
    spinOff = spin.length ? stage.onFrame((_, dt) => spin.forEach((f) => f(dt))) : null;
    // Re-frame only when the structure grew or shrank a lot, so the view does not jump while the student types.
    const box = new T.Box3().setFromObject(group);
    const size = box.getSize(new T.Vector3()).length();
    if (!framedSize || Math.abs(size - framedSize) / framedSize > 0.22) {
      framedSize = size;
      stage.frame(box);
    }
    stage.invalidate();
  }

  function highlight(sentence) {
    const a = anchors.get(sentence);
    marker.visible = !!a;
    if (a) marker.position.set(a.x, a.y + 2.2, a.z);
    stage.invalidate();
  }

  return {
    update,
    highlight,
    anchorOf: (s) => anchors.get(s) || null,
    dispose() {
      spinOff?.();
      if (group) disposeGroup(group);
      K.dispose();
    },
  };
}
