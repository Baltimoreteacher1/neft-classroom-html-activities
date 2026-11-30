// Math Literacy Studio: the two Kindergarten manipulatives (inventory.json, band "K"), built with defineManip (manip-kit.js).
// Every control is a select, so the whole tool works with a keyboard or a switch; nothing is dragged. The live summary states
// what the picture shows in words a teacher can read aloud.
import { defineManip } from "./manip-kit.js";

const OBJECTS = [["ball", "Ball"], ["cat", "Cat"], ["bird", "Bird"], ["bear", "Bear"], ["car", "Car"], ["star", "Star"]];
const PLACES = [["above", "Above"], ["below", "Below"], ["next to", "Next to"], ["beside", "Beside"], ["in front of", "In front of"], ["behind", "Behind"]];
const REFS = [["box", "Box"], ["tree", "Tree"], ["house", "House"], ["table", "Table"], ["chair", "Chair"]];
const HIDES = ["box", "tree", "house"];
const pick = (v, list, d) => (list.some(([x]) => x === v) ? v : d);

const positionboard = defineManip({
  id: "positionboard",
  title: "Position board",
  band: "K",
  purpose: "Put an object above, below, next to, in front of or behind another object and say where it is.",
  notice: ["Move the object to a new place. Which word changes? Which word stays the same?", "Is 'next to' the same as 'beside'?", "Say a full sentence: The ___ is ___ the ___."],
  controls: [
    { id: "obj", label: "Object", type: "choice", options: OBJECTS, value: "ball" },
    { id: "where", label: "Where it is", type: "choice", options: PLACES, value: "above" },
    { id: "ref", label: "Next to what", type: "choice", options: REFS, value: "box" },
    { id: "side", label: "Which side (for next to and beside)", type: "choice", options: [["left", "Left"], ["right", "Right"]], value: "right" },
  ],
  model(s) {
    const obj = pick(s.obj, OBJECTS, "ball");
    const where = pick(s.where, PLACES, "above");
    const ref = pick(s.ref, REFS, "box");
    if ((where === "in front of" || where === "behind") && !HIDES.includes(ref))
      return { error: `A ${ref} is open, so the picture cannot show "${where}". Choose a box, a tree or a house.`, summary: "" };
    const side = s.side === "left" ? "left" : "right";
    const sideways = where === "next to" || where === "beside";
    return {
      spec: { kind: "position", ref, items: [{ obj, where, ...(sideways ? { side } : {}) }] },
      summary: `The ${obj} is ${where} the ${ref}${sideways ? `, on the ${side}` : ""}.`,
    };
  },
});

const SHAPES = [["circle", "Circle"], ["square", "Square"], ["triangle", "Triangle"], ["star", "Star"], ["heart", "Heart"], ["none", "(nothing)"]];
const patternbuilder = defineManip({
  id: "patternbuilder",
  title: "Pattern builder",
  band: "K",
  purpose: "Choose the part that repeats, then see the pattern grow and say what comes next.",
  notice: ["Say the pattern out loud. Where does it start again?", "Change one shape in the part that repeats. What happens to the whole pattern?", "How many times does the part repeat?"],
  controls: [
    { id: "s1", label: "First shape", type: "choice", options: SHAPES.slice(0, 5), value: "circle" },
    { id: "s2", label: "Second shape", type: "choice", options: SHAPES.slice(0, 5), value: "square" },
    { id: "s3", label: "Third shape", type: "choice", options: SHAPES, value: "none" },
    { id: "s4", label: "Fourth shape", type: "choice", options: SHAPES, value: "none" },
    { id: "times", label: "Times it repeats", type: "stepper", min: 2, max: 4, value: 3 },
  ],
  model(s) {
    const unit = [s.s1, s.s2, s.s3, s.s4].map((v) => pick(v, SHAPES, "none")).filter((v, i) => i < 2 || v !== "none");
    if (unit.includes("none")) return { error: "Leave no empty place in the middle of the part that repeats.", summary: "" };
    const times = Math.max(2, Math.min(4, Number(s.times) || 3));
    const items = Array.from({ length: Math.min(12, unit.length * times) }, (_, i) => unit[i % unit.length]);
    const next = unit[items.length % unit.length];
    return {
      spec: { kind: "pictures", rows: [{ items }], summary: "order" },
      summary: `The part that repeats is ${unit.join(", ")}. The pattern shows it ${Math.floor(items.length / unit.length)} times. Next comes a ${next}.`,
    };
  },
});

export const MANIPS = { positionboard, patternbuilder };
