import {
  THREE,
  castShadows,
  copyFor,
  createStage,
  disposeLabel,
  listenForTap,
  makeLabel,
  pickFromCanvas,
  spring,
  stageBase,
  standardMaterial,
} from "./runtime.js";

const CAPACITY = 48;
const selectedColor = new THREE.Color("#22e0cf");
const openColor = new THREE.Color("#8ea3d8");
const REST_Y = 0.08;
const LIFT = 0.08;

export function mount(slot, { lang = "en", onAction = () => {} } = {}) {
  const stage = createStage(slot, {
    id: "fraction-construction",
    lang,
    label: copyFor(lang, "Fraction construction studio: a rotatable bar made of equal pieces", "Estudio de construcción de fracciones: una barra giratoria formada por partes iguales"),
    help: copyFor(lang, "Tap a piece to shade it. Rotate the table with one finger or mouse drag. Use the piece buttons for keyboard control.", "Toca una parte para sombrearla. Gira la mesa con un dedo o arrastrando el ratón. Usa los botones para controlar las partes con el teclado."),
    extraControls: [
      { id: "fraction-refine", label: copyFor(lang, "Split each part ×2", "Dividir cada parte ×2") },
      { id: "fraction-simplify", label: copyFor(lang, "Group equal parts", "Agrupar partes iguales") },
    ],
    onStageAction(action) {
      if (action === "fraction-refine") onAction({ type: "refine", by: 2 });
      if (action === "fraction-simplify") onAction({ type: "simplify" });
    },
  });

  const { scene } = stage;
  const owned = stageBase(scene, { width: 6.8, depth: 2.7 });
  const bar = new THREE.Group();
  scene.add(bar);
  const pieceGeometry = new THREE.BoxGeometry(1, 0.32, 0.78);
  const pieces = new THREE.InstancedMesh(
    pieceGeometry,
    standardMaterial("#ffffff", { roughness: 0.24, metalness: 0.22 }),
    CAPACITY,
  );
  pieces.count = CAPACITY;
  pieces.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bar.add(pieces);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const rails = new THREE.Group();
  bar.add(rails);
  const railMaterial = standardMaterial("#4fd8ff", { emissive: "#1579a6", roughness: 0.3 });
  const railGeometry = new THREE.BoxGeometry(0.08, 0.18, 0.96);
  const railsOwned = [railMaterial, railGeometry];
  for (const x of [-2.5, 2.5]) {
    const rail = new THREE.Mesh(railGeometry, railMaterial);
    rail.position.set(x, 0.05, 0);
    rails.add(rail);
  }
  const tray = new THREE.Mesh(
    new THREE.BoxGeometry(5.3, 0.13, 1.12),
    standardMaterial("#22346a", { roughness: 0.4, metalness: 0.5 }),
  );
  tray.position.y = -0.19;
  scene.add(tray);
  const centerMarker = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.025, 0.9),
    standardMaterial("#ffc44d", { emissive: "#7a5200", roughness: 0.4 }),
  );
  centerMarker.position.set(0, -0.11, 0);
  scene.add(centerMarker);

  const glow = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 0.04, 0.96),
    new THREE.MeshBasicMaterial({ color: "#6ffcef", toneMapped: false }),
    CAPACITY,
  );
  glow.frustumCulled = false;
  bar.add(glow);
  // The whole: a bracket the length of the bar, so every part is read against 1.
  const whole = new THREE.Mesh(new THREE.BoxGeometry(5, 0.035, 0.035), railMaterial);
  whole.position.set(0, -0.2, 0.85);
  scene.add(whole);
  for (const x of [-2.5, 2.5]) {
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, 0.28), railMaterial);
    end.position.set(x, -0.2, 0.75);
    scene.add(end);
  }
  const wholeLabel = makeLabel(copyFor(lang, "1 whole", "1 entero"), "#ffe2a3", { accent: "#ffc44d" });
  wholeLabel.position.set(0, -0.12, 1.25);
  wholeLabel.scale.set(1.3, 0.33, 1);
  scene.add(wholeLabel);
  let badge = null;
  const lifts = Array.from({ length: CAPACITY }, () => ({ x: 0, v: 0 }));

  const place = () => {
    const width = 5 / current.d;
    let lit = 0;
    for (let index = 0; index < current.d; index += 1) {
      const x = -2.5 + width * (index + 0.5);
      position.set(x, REST_Y + lifts[index].x, 0);
      scale.set(Math.max(0.075, width * 0.92), 1, 0.82);
      matrix.compose(position, quaternion, scale);
      pieces.setMatrixAt(index, matrix);
      if (index < current.n) {
        position.set(x, -0.1, 0);
        scale.set(Math.max(0.075, width * 0.92), 1, 1);
        matrix.compose(position, quaternion, scale);
        glow.setMatrixAt(lit, matrix);
        lit += 1;
      }
    }
    glow.count = lit;
    pieces.instanceMatrix.needsUpdate = true;
    glow.instanceMatrix.needsUpdate = true;
    pieces.computeBoundingSphere();
  };

  const pieceList = document.createElement("details");
  pieceList.className = "e8ml-three-parts";
  pieceList.innerHTML = `<summary>${copyFor(lang, "Choose a piece with buttons", "Elige una parte con botones")}</summary><div class="e8ml-three-piece-list" role="group" aria-label="${copyFor(lang, "Fraction pieces", "Partes de la fracción")}"></div>`;
  stage.wrapper.append(pieceList);
  const pieceButtons = pieceList.querySelector(".e8ml-three-piece-list");
  let current = { n: 1, d: 2 };
  let lastAction = "";

  const paintParts = () => {
    pieceButtons.replaceChildren();
    for (let index = 0; index < current.d; index += 1) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "e8ml-three-piece";
      button.dataset.fractionPiece = String(index);
      button.textContent = String(index + 1);
      button.setAttribute("aria-label", copyFor(lang, `Part ${index + 1} of ${current.d}${index < current.n ? ", shaded" : ", not shaded"}`, `Parte ${index + 1} de ${current.d}${index < current.n ? ", sombreada" : ", sin sombrear"}`));
      button.setAttribute("aria-pressed", String(index < current.n));
      button.addEventListener("click", () => onAction({ type: "toggle", index }));
      pieceButtons.append(button);
    }
  };

  const update = ({ state = current, derived, description } = {}) => {
    current = state;
    if (!Number.isInteger(current.d) || current.d < 1 || current.d > CAPACITY || current.n < 0 || current.n > current.d)
      throw new Error("Fraction state is outside the 3D model's supported range");
    pieces.count = current.d;
    for (let index = 0; index < current.d; index += 1)
      pieces.setColorAt(index, index < current.n ? selectedColor : openColor);
    if (pieces.instanceColor) pieces.instanceColor.needsUpdate = true;
    place();
    if (derived?.facts?.n !== undefined && derived.facts.n !== current.n) throw new Error("Fraction model and exact state disagree");
    const fractionText = `${current.n}/${current.d}`;
    stage.setHelp(copyFor(lang, `${fractionText}: tap a piece to shade it. The equation updates from the lesson model.`, `${fractionText}: toca una parte para sombrearla. La ecuación se actualiza desde el modelo de la lección.`));
    stage.wrapper.setAttribute("aria-label", description || copyFor(lang, `Fraction bar showing ${fractionText}`, `Barra de fracciones que muestra ${fractionText}`));
    if (lastAction !== fractionText) {
      if (badge) disposeLabel(badge);
      badge = makeLabel(fractionText);
      badge.position.set(0, 1.15, 0);
      badge.scale.set(1.5, 0.48, 1);
      scene.add(badge);
      if (lastAction) stage.celebrate(-2.5 + (5 * current.n) / current.d, 0.5, 0);
      lastAction = fractionText;
      paintParts();
    }
    stage.draw(performance.now());
  };

  const unlisten = listenForTap(stage.renderer.domElement, (event) => {
    const hit = pickFromCanvas(stage, event, [pieces]);
    if (hit?.instanceId !== undefined && hit.instanceId < current.d)
      onAction({ type: "toggle", index: hit.instanceId });
  });
  stage.setTick((_time, delta) => {
    let moving = false;
    for (let index = 0; index < current.d; index += 1) {
      const target = index < current.n ? LIFT : 0;
      if (lifts[index].x === target && !lifts[index].v) continue;
      spring(lifts[index], target, delta, { stiffness: 220, damping: 14 });
      moving = true;
    }
    if (moving) place();
  });
  castShadows(bar, tray);
  update();
  return {
    attach: stage.attach,
    update,
    destroy() {
      unlisten();
      stage.destroy(owned.concat(railsOwned));
    },
  };
}
