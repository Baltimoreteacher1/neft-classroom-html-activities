// Listening Room, drawn: the conversation's people in a small classroom around the thing they are talking about.
// The speaker gets a ring of light at their feet and sound arcs (a still ring under calm motion); everyone else turns
// to face them; each line heard adds its number above the person who said it. No words of a line are ever drawn.
import { glow, kit, part, rod } from "./kit3d.js";
import { PALETTE as P } from "./stage3d.js";

const SHIRTS = [P.teal, P.coral, P.amberDeep, P.navy2, P.tealDeep, P.amber];
const SKIN = ["#e8b98f", "#c68b5e", "#9b6a46", "#f1cfaa", "#7a4f33", "#d9a27a"];
const HAIR = [P.ink, P.wood, "#3b2a20", P.navy, "#5a3a24", P.ink];

function person(st, K, seat, i) {
  const { T } = st;
  const g = new T.Group();
  const adult = seat.role === "adult";
  const h = adult ? 1.55 : 1.15;
  const body = new T.Mesh(K.g.cyl, K.mat(SHIRTS[seat.n % SHIRTS.length]));
  body.scale.set(adult ? 0.95 : 0.82, h, adult ? 0.7 : 0.62);
  body.position.y = h / 2 + 0.05;
  body.castShadow = true;
  g.add(body);
  const head = new T.Group();
  head.position.y = h + 0.42;
  const skull = new T.Mesh(K.g.sphere, K.mat(SKIN[(seat.n + i) % SKIN.length], { roughness: 0.8 }));
  skull.scale.setScalar(adult ? 0.78 : 0.72);
  skull.castShadow = true;
  head.add(skull);
  const hair = new T.Mesh(
    K.g.sphere,
    K.mat(HAIR[(seat.n * 2 + i) % HAIR.length], { roughness: 0.9 }),
  );
  hair.scale.set(0.8, 0.5, 0.8);
  hair.position.set(0, 0.17, -0.05);
  head.add(hair);
  for (const dx of [-0.13, 0.13]) {
    const eye = new T.Mesh(K.g.sphere, K.mat(P.ink));
    eye.scale.setScalar(0.09);
    eye.position.set(dx, 0.04, 0.33);
    head.add(eye);
  }
  g.add(head);
  g.position.set(seat.x, 0.2, seat.z);
  g.rotation.y = seat.face;
  const name = st.label(seat.name, { bg: P.white, fg: P.navy, size: 0.5, border: P.stoneDeep });
  name.position.set(seat.x, h + 1.45, seat.z);
  return { g, head, body, name, h, seat };
}

/** The thing the conversation is about, on a table in the middle. Simple shapes in palette colours. */
function prop(st, K, id) {
  const { T } = st;
  const g = new T.Group();
  const top = 1.05;
  g.add(part(T, K.g.cyl, K.mat(P.wood), [1.9, 0.12, 1.9], [0, top, 0.4]));
  g.add(part(T, K.g.cyl, K.mat(P.amberDeep), [0.18, top, 0.18], [0, top / 2, 0.4]));
  const on = (geo, m, s, p) => g.add(part(T, geo, m, s, [p[0], top + p[1], 0.4 + p[2]]));
  const pot = () => {
    on(K.g.cyl, K.mat(P.coral), [0.5, 0.45, 0.5], [0, 0.28, 0]);
    on(K.g.cyl, K.mat(P.tealDeep), [0.06, 0.8, 0.06], [0, 0.85, 0]);
    for (const [x, y] of [
      [-0.18, 0.9],
      [0.2, 1.05],
      [-0.12, 1.2],
    ])
      on(K.g.sphere, K.mat(P.teal), [0.32, 0.14, 0.2], [x, y, 0]);
  };
  const props = {
    plant: () => {
      pot();
      on(K.g.box, K.mat(P.paper), [0.5, 0.02, 0.38], [0.6, 0.07, 0.25]);
    },
    chart: () =>
      [0.5, 0.9, 0.65, 1.15].forEach((v, i) =>
        on(
          K.g.box,
          K.mat(i % 2 ? P.teal : P.amber),
          [0.22, v, 0.22],
          [-0.45 + i * 0.3, v / 2 + 0.06, 0],
        ),
      ),
    book: () => {
      on(K.g.box, K.mat(P.paper), [0.62, 0.06, 0.8], [-0.31, 0.1, 0]);
      on(K.g.box, K.mat(P.paper), [0.62, 0.06, 0.8], [0.31, 0.1, 0]);
      on(K.g.box, K.mat(P.tealDeep), [1.3, 0.04, 0.86], [0, 0.05, 0]);
      const kite = part(T, K.g.box, K.mat(P.amber), [0.42, 0.42, 0.03], [0.1, top + 1.3, 0.2]);
      kite.rotation.z = Math.PI / 4;
      g.add(kite);
      g.add(rod(T, K, [0.1, top + 1.05, 0.2], [0.1, top + 0.2, 0.4], 0.01, P.ink));
    },
    town: () => {
      on(K.g.box, K.mat(P.tealLight), [1.5, 0.05, 1.2], [0, 0.05, 0]);
      [
        [-0.4, 0.4, P.paper],
        [0.1, 0.6, P.amber],
        [0.45, 0.3, P.coral],
      ].forEach(([x, hgt, c]) => on(K.g.box, K.mat(c), [0.3, hgt, 0.3], [x, hgt / 2 + 0.08, -0.2]));
      on(K.g.cone, K.mat(P.teal), [0.35, 0.5, 0.35], [-0.2, 0.32, 0.35]);
    },
    magnet: () => {
      on(K.g.box, K.mat(P.coral), [0.18, 0.6, 0.18], [-0.22, 0.36, 0]);
      on(K.g.box, K.mat(P.coral), [0.18, 0.6, 0.18], [0.22, 0.36, 0]);
      on(K.g.box, K.mat(P.coral), [0.62, 0.18, 0.18], [0, 0.72, 0]);
      on(K.g.box, K.mat(P.stone), [0.2, 0.1, 0.2], [-0.22, 0.05, 0]);
      on(K.g.box, K.mat(P.stone), [0.2, 0.1, 0.2], [0.22, 0.05, 0]);
      on(
        K.g.sphere,
        K.mat(P.stoneDeep, { metalness: 0.6, roughness: 0.3 }),
        [0.16, 0.16, 0.16],
        [0.55, 0.08, 0.3],
      );
    },
    recycle: () =>
      [P.teal, P.amber, P.navy2].forEach((c, i) =>
        on(K.g.box, K.mat(c), [0.42, 0.6, 0.42], [-0.5 + i * 0.5, 0.32, 0]),
      ),
    prices: () => {
      [P.teal, P.coral, P.amber].forEach((c, i) =>
        on(K.g.box, K.mat(c), [0.38, 0.06, 0.5], [-0.45 + i * 0.45, 0.06 + i * 0.07, 0]),
      );
      on(K.g.box, K.mat(P.white), [0.3, 0.18, 0.02], [0.55, 0.32, 0.28]);
    },
    maps: () =>
      [-0.5, 0, 0.5].forEach((x, i) => {
        on(K.g.box, K.mat(P.paper), [0.42, 0.03, 0.55], [x, 0.04, 0]);
        on(
          K.g.box,
          K.mat(i === 1 ? P.teal : P.tealLight),
          [0.08, 0.04, 0.5],
          [x - 0.05 + i * 0.04, 0.06, 0],
        );
      }),
    stations: () =>
      [P.teal, P.amber, P.coral, P.navy2].forEach((c, i) =>
        on(K.g.cone, K.mat(c), [0.3, 0.5, 0.3], [-0.6 + i * 0.4, 0.31, i % 2 ? 0.2 : -0.2]),
      ),
    cups: () => {
      on(K.g.cyl, K.mat(P.tealDeep), [0.36, 0.5, 0.36], [-0.35, 0.28, 0]);
      on(K.g.cyl, K.mat(P.stone), [0.36, 0.5, 0.36], [0.35, 0.28, 0]);
      on(K.g.cyl, K.mat(P.coral), [0.05, 0.75, 0.05], [0.45, 0.6, 0.06]);
    },
    board: () => pot(),
  };
  (props[id] || props.board)();
  return g;
}

/** The room itself: platform, rug, back wall and board. */
function room(st, K) {
  const { T } = st;
  const g = new T.Group();
  const floor = part(T, K.g.cyl, K.mat(P.paper, { roughness: 0.95 }), [15, 0.4, 11], [0, 0, 0.2]);
  g.add(floor);
  g.add(part(T, K.g.cyl, K.mat(P.tealMist, { roughness: 1 }), [7.2, 0.05, 5.4], [0, 0.22, 0.6]));
  g.add(part(T, K.g.box, K.mat(P.tealMist), [12, 4.6, 0.3], [0, 2.3, -3.6]));
  g.add(part(T, K.g.box, K.mat(P.navy), [5.2, 2.4, 0.12], [0, 2.7, -3.4]));
  g.add(part(T, K.g.box, K.mat(P.white), [4.9, 2.1, 0.14], [0, 2.7, -3.38]));
  g.add(part(T, K.g.box, K.mat(P.amber), [0.9, 0.12, 0.2], [-1.8, 1.5, -3.3]));
  return g;
}

/**
 * The room for a model from room-model.js. Returns { speak(n), stop(), heard(n, lineNumber), dispose() }.
 */
export function createRoomWorld(stage, model) {
  const { T } = stage;
  const K = kit(T);
  const world = new T.Group();
  world.add(room(stage, K));
  world.add(prop(stage, K, model.prop));
  const people = model.seats.map((s, i) => person(stage, K, s, i));
  for (const p of people) {
    world.add(p.g, p.name);
    stage.pickable(p.g, { speaker: p.seat.n });
  }
  // The speaker's ring and three sound arcs, moved to whoever is talking.
  const ring = new T.Mesh(
    new T.TorusGeometry(0.75, 0.07, 10, 48),
    new T.MeshStandardMaterial({ color: P.amber, emissive: P.amber, emissiveIntensity: 1.2 }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.visible = false;
  world.add(ring);
  const arcs = [0, 1, 2].map(() => {
    const m = new T.Mesh(
      new T.TorusGeometry(0.5, 0.035, 8, 32, Math.PI * 0.7),
      new T.MeshBasicMaterial({ color: P.amber, transparent: true, opacity: 0, depthWrite: false }),
    );
    m.visible = false;
    world.add(m);
    return m;
  });
  const halo = glow(T, P.amber, 2.2);
  halo.visible = false;
  world.add(halo);
  stage.root.add(world);
  stage.frame(new T.Box3().setFromObject(world), { pad: 0.98 });

  const chips = new Map(); // castN -> [sprite]
  let speaker = null;
  let off = null;

  function face(p, target) {
    const want = target
      ? Math.atan2(target.seat.x - p.seat.x, target.seat.z - p.seat.z)
      : p.seat.face;
    const from = p.g.rotation.y;
    stage.tween(320, (t) => {
      p.g.rotation.y = from + (want - from) * t;
    });
  }

  function speak(n) {
    const who = people.find((p) => p.seat.n === n) || null;
    if (!who) return stop();
    speaker = who;
    ring.position.set(who.seat.x, 0.28, who.seat.z);
    ring.visible = true;
    halo.position.set(who.seat.x, who.h + 0.6, who.seat.z);
    halo.visible = true;
    for (const p of people) face(p, p === who ? null : who);
    for (const a of arcs) a.visible = !stage.calm;
    off?.();
    off = stage.onFrame((now) => {
      if (!speaker) return;
      const s = speaker;
      s.body.scale.y = (s.seat.role === "adult" ? 1.55 : 1.15) * (1 + Math.sin(now / 140) * 0.025);
      arcs.forEach((a, i) => {
        const t = (((now / 900 + i / 3) % 1) + 1) % 1;
        a.position.set(s.seat.x, s.h + 0.45, s.seat.z);
        a.rotation.set(0, s.g.rotation.y + Math.PI / 2, -Math.PI * 0.35);
        a.scale.setScalar(0.7 + t * 1.6);
        a.material.opacity = 0.85 * (1 - t);
      });
    });
    stage.invalidate();
  }

  function stop() {
    speaker = null;
    off?.();
    off = null;
    ring.visible = halo.visible = false;
    for (const a of arcs) a.visible = false;
    for (const p of people) {
      p.body.scale.y = p.seat.role === "adult" ? 1.55 : 1.15;
      face(p, null);
    }
    stage.invalidate();
  }

  /** A numbered chip above the speaker for a line the student heard. */
  function heard(n, lineNumber) {
    const who = people.find((p) => p.seat.n === n);
    if (!who) return;
    const list = chips.get(n) || [];
    if (list.some((c) => c.userData.line === lineNumber)) return;
    const chip = stage.label(String(lineNumber), { bg: P.amber, fg: P.navy, size: 0.42 });
    chip.userData.line = lineNumber;
    list.push(chip);
    list.sort((a, b) => a.userData.line - b.userData.line);
    chips.set(n, list);
    list.forEach((c, i) =>
      c.position.set(who.seat.x - (list.length - 1) * 0.28 + i * 0.56, who.h + 2.15, who.seat.z),
    );
    world.add(chip);
    chip.scale.multiplyScalar(0.001);
    const full = chip.scale.clone().multiplyScalar(1000);
    stage.tween(380, (t) => chip.scale.copy(full).multiplyScalar(Math.max(0.001, t)));
  }

  return {
    speak,
    stop,
    heard,
    dispose() {
      off?.();
      K.dispose();
    },
  };
}
