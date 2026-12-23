/* The Cyber-Packer's 3D view: the same net as the blueprint, hinged, folding into the prism.
   It reads STATE (w, h, d) from the page and draws it. It never grades anything. */
// biome-ignore-all lint/correctness/noUndeclaredVariables: STATE is the page's own single source of truth.
import * as THREE from "three";
import { createNet } from "../../shared/projects/build3d-net.js";
import { createWorld, empty } from "../../shared/projects/build3d-stage.js";

const CYAN = 0x0891b2;
const PURPLE = 0x9333ea;
const ROSE = 0xe11d48;
const NAMES = { base: "Front", lid: "Back", top: "Top", bottom: "Bottom", left: "Left", right: "Right" };
const COPY = {
  hint: {
    en: "Drag to rotate • scroll or pinch to zoom • arrow keys also rotate.",
    es: "Arrastra para girar • desplaza o pellizca para acercar • las flechas también giran.",
  },
  noWebGL: {
    en: "3D preview needs WebGL — the net and totals still work.",
    es: "La vista 3D necesita WebGL — la plantilla y los totales funcionan.",
  },
};

const page = () => (STATE.lang === "es" ? "es" : "en");
const ui = {
  lang: page,
  t: (text) => text[page()],
  copy: COPY,
  el(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  },
};

const holder = document.getElementById("packerStage");
const fold = document.getElementById("sliderFold");
const world = createWorld(holder, ui, { label: document.getElementById("lbl3dView").textContent, azimuth: 0.65, elevation: 0.38 });

function start() {
  const net = createNet({ base: CYAN, lid: CYAN, top: PURPLE, bottom: PURPLE, left: ROSE, right: ROSE });
  const tags = new THREE.Group();
  world.group.add(net.group, tags);
  const shown = { w: STATE.w, h: STATE.h, d: STATE.d, f: 0 };
  let printed = "";
  let dims = [];

  function print() {
    const { w, h, d } = STATE;
    const key = `${w},${h},${d}`;
    if (key === printed) return false;
    printed = key;
    const area = { base: w * h, lid: w * h, top: w * d, bottom: w * d, left: d * h, right: d * h };
    net.print((face) => [NAMES[face], `${area[face]} cm²`]);
    empty(tags);
    dims = [
      ["w", w, "#22d3ee"],
      ["h", h, "#c084fc"],
      ["d", d, "#fb7185"],
    ].map(([name, value, edge]) => {
      const tag = world.label(`${name}=${value}`, { px: 21, edge });
      tags.add(tag);
      return tag;
    });
    return true;
  }

  function draw() {
    const { w, h, d, f } = shown;
    net.set(w, h, d, f);
    // Each tag rides from an edge of the flat net to the matching edge of the closed prism.
    const places = [
      [[0, h / 2 + d + 0.6, 0], [0, -h / 2 - 0.55, 0.1]],
      [[-w / 2 - d - 0.9, 0, 0], [-w / 2 - 0.7, 0, 0.1]],
      [[-w / 2 - 0.8, h / 2 + d / 2, 0], [w / 2 + 0.7, h / 2 + 0.25, -d / 2]],
    ];
    dims.forEach((tag, i) => tag.position.set(...places[i][0]).lerp(new THREE.Vector3(...places[i][1]), f));
    const box = net.bounds();
    // The tags keep one screen size, so their room grows with the net.
    const size = box.getSize(new THREE.Vector3());
    const pad = Math.max(0.9, Math.max(size.x, size.y) * 0.09);
    box.expandByVector(new THREE.Vector3(pad * (1.1 - f * 0.2), pad, 0));
    world.frame(box, { margin: 1.03, azimuth: 0.65 * f, elevation: 0.06 + 0.32 * f });
  }

  function animate(seconds, { dip = 0 } = {}) {
    const from = { ...shown };
    const to = { w: STATE.w, h: STATE.h, d: STATE.d, f: Number(fold.value) };
    world.tweens.add({
      key: "net",
      duration: seconds,
      curve: world.ease.inOutCubic,
      update(t) {
        for (const k in to) shown[k] = THREE.MathUtils.lerp(from[k], to[k], t);
        // New measurements open the box partway and close it again.
        if (t < 1) shown.f = Math.max(0, shown.f - Math.sin(Math.PI * t) * dip * to.f);
        draw();
      },
    });
    world.invalidate();
  }

  document.addEventListener("packer:change", () => {
    if (print()) animate(0.9, { dip: 0.55 });
  });
  document.addEventListener("packer:celebrate", () => {
    for (const x of [-2, 2]) world.cheer(new THREE.Vector3(x, shown.h / 2, 1), [CYAN, PURPLE, 0xffffff]);
  });
  fold.addEventListener("input", () => {
    world.tweens.add({ key: "net", duration: 0, update: () => {} });
    Object.assign(shown, { w: STATE.w, h: STATE.h, d: STATE.d, f: Number(fold.value) });
    draw();
    world.invalidate();
  });

  print();
  draw();
  animate(2.2); // entrance: the blueprint folds itself shut
}

if (world) start();

// Keep the stage's own words in step with the page's language toggle.
document.addEventListener("packer:change", () => {
  if (world) holder.setAttribute("aria-label", `${document.getElementById("lbl3dView").textContent}. ${ui.t(COPY.hint)}`);
  const chip = holder.parentElement.querySelector(".motion-offer");
  for (const node of chip?.querySelectorAll("[data-en]") || []) node.textContent = node.dataset[page()];
});
