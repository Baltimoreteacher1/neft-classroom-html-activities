// Dimension labels and the selected-face chip, drawn as HTML over the canvas so the text stays sharp.
// Decorative for screen readers: the same numbers are in the net, the formula card and the sentence.
import * as THREE from "three";
import { applyTransform, centroid } from "./netfold-geometry.mjs";
import { markText } from "./netfold-text.mjs";

export function createLabels(layer) {
  let marks = [];
  let height = null;
  const chip = document.createElement("span");
  chip.className = "lab-chip";
  chip.hidden = true;
  layer.append(chip);

  const world = new THREE.Vector3();
  const middle = new THREE.Vector3();
  const outward = new THREE.Vector3();

  function tag(mark, className) {
    const node = document.createElement("span");
    node.className = className;
    node.textContent = markText(mark);
    layer.append(node);
    return { mark, node };
  }

  function setMarks(solid) {
    for (const item of [...marks, height].filter(Boolean)) item.node.remove();
    marks = solid.marks.map((mark) => tag(mark, "lab-dim"));
    height = solid.height ? tag({ key: "h", value: solid.height }, "lab-dim lab-height") : null;
  }

  function project(point, camera, size) {
    const screen = point.clone().project(camera);
    return { x: ((screen.x + 1) / 2) * size.width, y: ((1 - screen.y) / 2) * size.height, seen: screen.z < 1 };
  }

  function move(node, at, size) {
    const halfW = node.offsetWidth / 2 + 4;
    const halfH = node.offsetHeight / 2 + 4;
    const x = Math.min(size.width - halfW, Math.max(halfW, at.x));
    const y = Math.min(size.height - halfH, Math.max(halfH, at.y));
    node.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    return { x, y, w: halfW * 2, h: halfH * 2 };
  }

  return {
    setMarks,
    setChip(text) {
      chip.textContent = text || "";
      chip.hidden = !text;
    },
    place({ solid, transforms, netRoot, camera, size, hidden, height: showHeight, active }) {
      layer.style.opacity = hidden ? "0" : "1";
      if (hidden || !size.width) return;
      const pageToWorld = (faceId, [x, y]) => netRoot.localToWorld(world.set(...applyTransform(transforms[faceId], [x, y, 0]))).clone();
      netRoot.localToWorld(middle.set(0, 0, 0));
      const taken = [];
      const settle = (node, at) => {
        // Nudge a label down when it would sit on one already placed.
        for (const other of taken) {
          if (Math.abs(at.x - other.x) < (node.offsetWidth + other.w) / 2 && Math.abs(at.y - other.y) < other.h) at.y = other.y + other.h;
        }
        taken.push(move(node, at, size));
      };

      const face = active && solid.faces.find((item) => item.id === active);
      if (face && !chip.hidden) {
        const at = project(pageToWorld(face.id, centroid(face.polygon)), camera, size);
        settle(chip, at);
      }
      for (const { mark, node } of marks) {
        const point = pageToWorld(mark.face, [(mark.a[0] + mark.b[0]) / 2, (mark.a[1] + mark.b[1]) / 2]);
        outward.subVectors(point, middle).setY(0).normalize();
        const at = project(point.addScaledVector(outward, 0.55), camera, size);
        node.hidden = !at.seen;
        settle(node, at);
      }
      if (!height) return;
      height.node.hidden = !showHeight;
      if (showHeight) settle(height.node, project(netRoot.localToWorld(world.set(0, 0, solid.height / 2)), camera, size));
    },
    dispose() {
      layer.replaceChildren();
    },
  };
}
