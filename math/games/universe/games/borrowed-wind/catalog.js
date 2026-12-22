// Borrowed Wind — the fifteen levels, as the title screen and the reports know them.
// The acts themselves are in acts.js.

const FOUND = {
  "5-1": { en: "A slanted edge only steers. Base times straight-up height is the lift.", es: "El borde inclinado solo guía. La base por la altura recta es lo que levanta." },
  "5-2": { en: "A triangle lifts half of what its parallelogram lifts.", es: "Un triángulo levanta la mitad que su paralelogramo." },
  "5-3": { en: "Two equal trapezoids make one parallelogram, so one of them lifts half.", es: "Dos trapecios iguales forman un paralelogramo; uno solo levanta la mitad." },
  "5-4": { en: "Cut any sail into pieces you know. Add the cloth and take away the holes.", es: "Corta cualquier vela en piezas que conoces. Suma la tela y resta los huecos." },
  "5-9": { en: "A regular polygon is equal triangles around a middle. Find one, then use them all.", es: "Un polígono regular son triángulos iguales alrededor de un centro. Halla uno y usa todos." },
};
const NAMES = [
  ["5-1", "First Light", "Primera luz", "The Stone Chimney", "La chimenea de piedra", "The Painted Pole", "El palo pintado"],
  ["5-2", "Half a Sail", "Media vela", "The Furling Cord", "El cordón", "The Long Reach", "El tramo largo"],
  ["5-3", "The Straggler", "La rezagada", "Two Kinds of Edge", "Dos clases de borde", "The Missing Twin", "La gemela ausente"],
  ["5-4", "Patchwork", "Retazos", "A Window in the Cloth", "Una ventana en la tela", "What the Gulls Bit", "Lo que mordieron las gaviotas"],
  ["5-9", "The Wheel Sail", "La vela de rueda", "Open Panels", "Paños abiertos", "The Last Water", "La última travesía"],
];
/** Acts of each level, in order. */
export const PLAN = [
  ["riseH", "slant"], ["routes", "rhombus"], ["pole", "poleRoof"],
  ["torn", "triRise"], ["triRoutes", "triFurl"], ["triPole", "triBase"],
  ["linked", "parted", "pairCut"], ["trapOther", "trapRoutes", "trapFurl"], ["trapPole", "trapLong"],
  ["house", "sewOn"], ["window", "houseFurl"], ["bite", "roofHole"],
  ["wheelFirst", "skirt"], ["panels", "twoWheels"], ["wheelLast", "star"],
];
const PART = ["meet", "stretch", "catch"];
export const CATALOG = NAMES.flatMap(([lesson, ...n]) =>
  [0, 1, 2].map((k) => ({ id: `${lesson}-${PART[k]}`, lesson, standard: "6.GR.1", title: { en: n[k * 2], es: n[k * 2 + 1] }, discovery: FOUND[lesson] })),
);
export const LESSONS = Object.keys(FOUND);
