/* "data-bars" (Statistics: Class Data Detective). The student types a dataset and watches it
   rise as bars. A glass MEAN plane cuts across every bar, the MEDIAN bar(s) glow green, and
   the readout shows Mean, Median and Range. */
import * as THREE from "three";
import { holoMaterial, roundedBox } from "../arena3d/kit.mjs";
import {
  arButton,
  createWorld,
  empty,
  glass,
  glowLine,
  outline,
  wirePrint,
} from "./build3d-stage.js";

const PITCH = 1.3;

export default function dataBars(mount, data, P3D) {
  const isEs = P3D.lang() === "es";
  const MAXBARS = data.maxBars || 12;
  const MAXVAL = data.maxVal || 10;
  const CO = {
    label: isEs
      ? "Tu conjunto de datos (números separados por comas)"
      : "Your dataset (comma-separated numbers)",
    mean: isEs ? "Media" : "Mean",
    median: isEs ? "Mediana" : "Median",
    range: isEs ? "Rango" : "Range",
    meanPlane: isEs ? "= plano de la media" : "= mean plane",
    hint: isEs
      ? "Escribe hasta 12 números (0–10). El plano azul es la media; las barras verdes son la mediana."
      : "Type up to 12 numbers (0–10). The blue plane is the mean; the green bar(s) are the median.",
    alt: isEs ? "Tus datos en 3D" : "Your data in 3D",
  };

  const { holder, hero, side, actions } = P3D.shell(mount, CO.alt);
  const field = P3D.el("div", "p3d-field");
  const input = P3D.el("input");
  input.type = "text";
  input.value = data.default || "4, 7, 7, 9, 5, 8, 6";
  input.setAttribute("aria-label", CO.label);
  input.style.cssText =
    "width:100%;font-size:1rem;font-weight:700;padding:.5em;border:2px solid var(--tp-line,#e4ebf2);border-radius:10px";
  field.append(P3D.el("label", null, CO.label), input);
  const meanOut = P3D.el("div", "p3d-readout");
  meanOut.setAttribute("aria-live", "polite");
  const medOut = P3D.el("div", "p3d-note");
  const rangeOut = P3D.el("div", "p3d-note");
  side.append(field, meanOut, medOut, rangeOut, actions, P3D.el("p", "p3d-hint", CO.hint));

  const world = createWorld(holder, P3D, { label: CO.alt, azimuth: 0.32, elevation: 0.34 });
  wirePrint(world, hero);

  const parseData = () => {
    const nums = (input.value.match(/-?\d+(\.\d+)?/g) || [])
      .map(Number)
      .filter((n) => Number.isFinite(n))
      .map((n) => Math.max(0, Math.min(MAXVAL, n)))
      .slice(0, MAXBARS);
    return nums.length ? nums : [0];
  };
  function stats(a) {
    const sorted = a.slice().sort((x, y) => x - y);
    const mean = a.reduce((p, c) => p + c, 0) / a.length;
    const mid = Math.floor(sorted.length / 2);
    const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return { mean, median, range: sorted[sorted.length - 1] - sorted[0], sorted };
  }
  const round = (n) => Math.round(n * 100) / 100;

  const scale = new THREE.Group(); // ruler wall, rebuilt when the bar count changes
  const bars = new THREE.Group();
  const meanPlane = new THREE.Group();
  world?.group.add(scale, bars, meanPlane);
  let list = [];
  let meanY = 0;
  let count = -1;

  function ruler(n) {
    empty(scale);
    const half = Math.max(n * PITCH, 6) / 2 + 0.3;
    for (let v = 0; v <= MAXVAL; v++) {
      const geometry = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-half, v, -0.9),
        new THREE.Vector3(half, v, -0.9),
      ]);
      scale.add(new THREE.Line(geometry, glowLine(v % 2 ? 0x1d3560 : 0x35649c, 1)));
      if (v % 2) continue;
      const tick = world.label(String(v), { px: 18, bg: null, color: "#9fc6ee" });
      tick.position.set(-half - 0.45, v, -0.9);
      scale.add(tick);
    }
    world.frame(
      new THREE.Box3(
        new THREE.Vector3(-half - 0.7, 0, -1.1),
        new THREE.Vector3(half + 1.9, MAXVAL + 1.2, 1),
      ),
      { margin: 1.05 },
    );
  }

  function makeBar() {
    const bar = new THREE.Group();
    const column = new THREE.Mesh(roundedBox(0.85, 1, 0.85, 0.06, 2), glass(0x2f6fe0));
    column.castShadow = true;
    column.receiveShadow = true;
    const cap = outline(
      new THREE.Mesh(new THREE.BoxGeometry(0.87, 0.04, 0.87), glass(0x9fd8ff)),
      0xcfefff,
      1.6,
    );
    bar.add(column, cap);
    bar.userData = { column, cap, height: 0 };
    return bar;
  }
  const setHeight = (bar, h) => {
    const { column, cap, tag } = bar.userData;
    bar.userData.height = h;
    column.scale.y = Math.max(h, 0.001);
    column.position.y = h / 2;
    cap.position.y = h;
    if (tag) tag.position.y = h + 0.55;
  };

  function draw3d(vals, st) {
    const n = vals.length;
    if (n !== count) {
      count = n;
      ruler(n);
    }
    while (list.length < n) {
      const bar = makeBar();
      list.push(bar);
      bars.add(bar);
    }
    for (const extra of list.splice(n)) {
      bars.remove(extra);
      empty(extra);
    }
    const x0 = (-(n - 1) * PITCH) / 2;
    const changed = [];
    vals.forEach((v, i) => {
      const bar = list[i];
      const isMedian =
        v === st.median || (n % 2 === 0 && (v === st.sorted[n / 2 - 1] || v === st.sorted[n / 2]));
      const color = isMedian
        ? new THREE.Color(0x22c96a)
        : new THREE.Color(0x1f4fb0).lerp(new THREE.Color(0x6fa8ff), v / MAXVAL);
      const material = bar.userData.column.material;
      material.color.copy(color);
      material.emissive.copy(color);
      material.emissiveIntensity = isMedian ? 0.45 : 0.14;
      bar.position.x = x0 + i * PITCH;
      if (bar.userData.tag) {
        bar.remove(bar.userData.tag);
        bar.userData.tag.material.map.dispose();
        bar.userData.tag.material.dispose();
      }
      bar.userData.tag = world.label(String(v), { px: 21, edge: isMedian ? "#4dffa0" : "#6fa8ff" });
      bar.add(bar.userData.tag);
      const from = bar.userData.height;
      setHeight(bar, from);
      if (from !== v) changed.push(bar);
      world.tweens.add({
        key: `bar${i}`,
        duration: 0.7,
        delay: from ? 0 : i * 0.09,
        curve: world.ease.outBack,
        update: (t) => setHeight(bar, t === 1 ? v : Math.max(0, THREE.MathUtils.lerp(from, v, t))),
      });
    });

    empty(meanPlane);
    const width = n * PITCH + 0.6;
    if (st.mean > 0.01) {
      const sheet = new THREE.Mesh(
        new THREE.PlaneGeometry(width, 1.7),
        holoMaterial(0x2f8bff, { opacity: 0.42, lines: 8 }),
      );
      sheet.rotation.x = -Math.PI / 2;
      outline(sheet, 0x58c4ff, 2.2);
      const tag = world.label(`${CO.mean} ${round(st.mean)}`, { px: 20, edge: "#58c4ff" });
      tag.position.set(width / 2 + 1.1, 0, 0.9);
      meanPlane.add(sheet, tag);
      const from = meanY;
      world.tweens.add({
        key: "mean",
        duration: 0.8,
        curve: world.ease.inOutCubic,
        update: (t) => {
          meanY = THREE.MathUtils.lerp(from, st.mean, t);
          meanPlane.position.y = meanY;
        },
      });
      meanPlane.position.y = from;
    }
    if (changed.length === 1)
      world.cheer(new THREE.Vector3(changed[0].position.x, vals[list.indexOf(changed[0])], 0));
    world.invalidate();
  }

  function update() {
    const vals = parseData();
    const st = stats(vals);
    meanOut.innerHTML = `${CO.mean}: <b>${round(st.mean)}</b> <span style='font-weight:600;opacity:.85'>${CO.meanPlane}</span>`;
    medOut.textContent = `${CO.median}: ${round(st.median)}`;
    rangeOut.textContent = `${CO.range}: ${round(st.range)}`;
    if (world) draw3d(vals, st);
  }
  input.addEventListener("input", update);

  arButton(actions, P3D.t(P3D.copy.ar), P3D, () => {
    const g = new THREE.Group();
    const vals = parseData();
    vals.forEach((v, i) => {
      const h = Math.max(v, 0.001) * 0.03;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), glass(0x2f6fe0));
      box.position.set((i - vals.length / 2) * 0.09, h / 2, 0);
      g.add(box);
    });
    return g;
  });

  update();
}
