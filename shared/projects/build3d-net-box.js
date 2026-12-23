/* "net-box" (Unit 10: Package Design Challenge). The student sets Length / Width / Height and
   folds the package NET into the box. Readouts: Volume (L·W·H) and Surface Area
   (2(lw+lh+wh)). The six printed faces map 1:1 onto the solid. */
import * as THREE from "three";
import { createNet } from "./build3d-net.js";
import { arButton, createWorld, empty, glass, outline, wirePrint } from "./build3d-stage.js";

const COLORS = {
  base: 0x2f6fe0,
  lid: 0x1faa59,
  top: 0xe0508a,
  bottom: 0x7a55f0,
  left: 0x14a3a0,
  right: 0xd98a00,
};
const METRES = { in: 0.0254, ft: 0.3048, cm: 0.01, u: 0.05 };

export default function netBox(mount, data, P3D) {
  const unit = METRES[data.unit] ? data.unit : "u";
  const min = data.min || 1;
  const max = data.max || 12;
  const def = Array.isArray(data.default) ? data.default : [6, 4, 3];
  const clamp = (v) => Math.max(min, Math.min(max, v | 0 || min));
  let [L, W, H] = def.map(clamp);

  const isEs = P3D.lang() === "es";
  const CO = {
    len: isEs ? "Largo" : "Length",
    wid: isEs ? "Ancho" : "Width",
    hei: isEs ? "Alto" : "Height",
    fold: isEs ? "Plegar la plantilla → caja" : "Fold the net → box",
    vol: isEs ? "Volumen" : "Volume",
    sa: isEs ? "Área de superficie" : "Surface area",
    cubic: isEs ? "unidades cúbicas" : `cubic ${unit}`,
    square: isEs ? "unidades cuadradas" : `square ${unit}`,
    faces: isEs
      ? "Las 6 caras de la plantilla son las 6 caras de la caja."
      : "The 6 faces of the net are the 6 faces of the box.",
    alt: isEs ? "Tu diseño de caja en 3D" : "Your 3D box design",
  };

  const { holder, hero, side, actions } = P3D.shell(mount, CO.alt);
  let ready = false;
  const fields = P3D.el("div", "p3d-fields");
  const steppers = [
    P3D.stepper(CO.len, L, min, max, (v) => {
      L = v;
      update();
    }),
    P3D.stepper(CO.wid, W, min, max, (v) => {
      W = v;
      update();
    }),
    P3D.stepper(CO.hei, H, min, max, (v) => {
      H = v;
      update();
    }),
  ];
  fields.append(...steppers);
  side.appendChild(fields);

  const foldField = P3D.el("div", "p3d-field");
  const fold = P3D.el("input");
  Object.assign(fold, { type: "range", min: "0", max: "1", step: "0.01", value: "1" });
  fold.style.width = "100%";
  fold.setAttribute("aria-label", CO.fold);
  foldField.append(P3D.el("label", null, CO.fold), fold);
  side.appendChild(foldField);

  const volOut = P3D.el("div", "p3d-readout");
  volOut.setAttribute("aria-live", "polite");
  const saOut = P3D.el("div", "p3d-note");
  side.append(volOut, saOut, P3D.el("p", "p3d-note", CO.faces));
  const reset = P3D.el("button", "p3d-action ghost", P3D.t(P3D.copy.reset));
  reset.type = "button";
  actions.appendChild(reset);
  side.append(actions, P3D.el("p", "p3d-hint", P3D.t(P3D.copy.hint)));

  const world = createWorld(holder, P3D, { label: CO.alt, azimuth: 0.6, elevation: 0.62 });
  const net = createNet(COLORS);
  const tags = new THREE.Group();
  // The net lies on the platform and folds upward; its local "top" wall faces the student.
  net.group.rotation.x = Math.PI / 2;
  world?.group.add(net.group, tags);
  wirePrint(world, hero);

  // shown eases toward the student's numbers; labels and readouts are exact at once.
  const shown = { l: L, w: W, h: H, f: 0 };

  function draw() {
    net.set(shown.l, shown.w, shown.h, shown.f);
    net.group.position.y = THREE.MathUtils.lerp(0.06, 0, shown.f);
    const box = net.bounds();
    box.min.y = 0;
    // Room for the measure tags, which keep one screen size on narrow screens.
    const pad = Math.max(1.8, (box.max.x - box.min.x) * 0.22);
    box.min.x -= pad;
    box.max.x += pad * 0.7;
    world.frame(box, {
      margin: 1.08,
      azimuth: 0.25 + 0.4 * shown.f,
      elevation: 1.05 - 0.55 * shown.f,
    });
    tags.visible = shown.f > 0.98;
  }

  function animate(seconds, cheer) {
    const from = { ...shown };
    const to = { l: L, w: W, h: H, f: Number(fold.value) };
    world.tweens.add({
      key: "box",
      duration: seconds,
      curve: world.ease.inOutCubic,
      update(t) {
        for (const k in to) shown[k] = THREE.MathUtils.lerp(from[k], to[k], t);
        draw();
      },
      done: () => cheer && world.cheer(new THREE.Vector3(0, H, 0)),
    });
    world.invalidate();
  }

  function labels() {
    const area = {
      base: [L, W],
      lid: [L, W],
      top: [L, H],
      bottom: [L, H],
      left: [W, H],
      right: [W, H],
    };
    net.print(
      (name) => {
        const [a, b] = area[name];
        return [`${a} × ${b}`, `${a * b} ${unit}²`];
      },
      { bottom: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 },
      Math.PI,
    );
    empty(tags);
    const put = (text, x, y, z) => {
      const tag = world.label(text, { edge: "#ffd56b" });
      tag.position.set(x, y, z);
      tags.add(tag);
    };
    put(`${CO.len}: ${L} ${unit}`, 0, 0, W / 2 + 0.7);
    put(`${CO.wid}: ${W} ${unit}`, L / 2 + 0.7, 0, 0);
    put(`${CO.hei}: ${H} ${unit}`, -L / 2 - 0.5, H / 2, W / 2 + 0.3);
  }

  function update() {
    if (!ready) return;
    const v = L * W * H;
    const sa = 2 * (L * W + L * H + W * H);
    volOut.innerHTML = `${CO.vol}: <b>${L} × ${W} × ${H} = ${v}</b> ${CO.cubic}`;
    saOut.textContent = `${CO.sa}: 2(${L * W} + ${L * H} + ${W * H}) = ${sa} ${CO.square}`;
    if (!world) return;
    labels();
    animate(0.55, true);
  }

  fold.addEventListener("input", () => {
    if (!world) return;
    world.tweens.add({ key: "box", duration: 0, update: () => {} });
    Object.assign(shown, { l: L, w: W, h: H, f: Number(fold.value) });
    draw();
    world.invalidate();
  });
  reset.addEventListener("click", () => {
    fold.value = "1";
    def.map(clamp).forEach((v, i) => steppers[i].set(v));
  });

  arButton(actions, P3D.t(P3D.copy.ar), P3D, () => {
    const s = METRES[unit];
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(L * s, H * s, W * s), glass(0x2f6fe0));
    box.position.y = (H * s) / 2;
    g.add(outline(box, 0x9fd8ff, 1));
    return g;
  });

  ready = true;
  update();
  // Entrance: the flat net folds itself closed.
  if (world) animate(1.9, true);
}
