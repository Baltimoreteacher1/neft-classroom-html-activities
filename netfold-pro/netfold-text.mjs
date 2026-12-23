// English and Spanish strings for the net and the 3D lab, plus the way measurements are written.

const FACE_NAMES = {
  base: ["Base", "Base"],
  top: ["Top", "Arriba"],
  front: ["Front", "Frente"],
  back: ["Back", "Atrás"],
  left: ["Left", "Izquierda"],
  right: ["Right", "Derecha"],
};

export const LAB_TEXT = {
  en: {
    fold: "Fold it",
    unfold: "Unfold",
    views: "3D view",
    front: "Front",
    top: "Top",
    angle: "Angle",
    reset: "Reset",
    motionOn: "Motion: on",
    motionOff: "Motion: off",
    hint: "Drag to turn. Tap a face.",
    fallback: "The 3D view is not available on this device. The flat net, the sliders and the calculations still work.",
    net: "Flat net. Choose a face to see its area.",
  },
  es: {
    fold: "Plegar",
    unfold: "Desplegar",
    views: "Vista 3D",
    front: "Frente",
    top: "Arriba",
    angle: "Ángulo",
    reset: "Reiniciar",
    motionOn: "Movimiento: sí",
    motionOff: "Movimiento: no",
    hint: "Arrastra para girar. Toca una cara.",
    fallback: "La vista 3D no está disponible en este dispositivo. La red plana, los controles y los cálculos siguen funcionando.",
    net: "Red plana. Elige una cara para ver su área.",
  },
};

const pick = (lang) => (lang === "es" ? 1 : 0);

export const faceLabel = (id, lang) => FACE_NAMES[id]?.[pick(lang)] || id;

/** One decimal at most for lengths, two for areas, with no floating-point tails. */
export const length = (value) => Math.round(value * 10) / 10;
export const area = (value) => Math.round(value * 100) / 100;

export const markText = (mark) => `${mark.key} = ${length(mark.value)}`;

/** The numbers shown for a face: its two measurements and the area they give. */
export function faceNumbers(face) {
  const d1 = length(face.d1);
  const d2 = length(face.d2);
  const half = face.kind === "tri";
  return { d1, d2, area: area(half ? (d1 * d2) / 2 : d1 * d2), half };
}

export function faceChip(face, lang) {
  const { d1, d2, area: size, half } = faceNumbers(face);
  return `${faceLabel(face.id, lang)}: ${half ? "½ × " : ""}${d1} × ${d2} = ${size}`;
}

export function faceSentence(_shape, face, lang) {
  const { d1, d2, area: size, half } = faceNumbers(face);
  const name = faceLabel(face.id, lang);
  if (lang === "es") {
    const shape = half ? "triángulo con base" : "rectángulo de";
    return half
      ? `${name}: ${shape} ${d1} y altura ${d2}, área ${size} unidades cuadradas`
      : `${name}: ${shape} ${d1} por ${d2}, área ${size} unidades cuadradas`;
  }
  return half
    ? `${name}: triangle with base ${d1} and height ${d2}, area ${size} square units`
    : `${name}: rectangle ${d1} by ${d2}, area ${size} square units`;
}
