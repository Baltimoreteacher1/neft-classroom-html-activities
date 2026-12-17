// The one source of truth for lesson metadata. Titles and objectives restate lessons/7-N/config.json
// (English) and data/family-homework-titles-es.json (Spanish); tools/unit-7-museum.test.mjs fails if they drift.
export const SAVE_KEY = "nt-unit7-museum-v1";
export const ROUTE = "/curriculum/unit-7-museum/";

export const GALLERIES = [
  { id: "7-1", floor: 0, axis: "v", name: "g1.name", challenge: "g1.challenge", words: ["integer", "opposite"], standard: "6.NOS.5",
    title: "Explore Integers and Their Opposites", titleEs: "Explorar los números enteros y sus opuestos" },
  { id: "7-2", floor: -1, axis: "h", name: "g2.name", challenge: "g2.challenge", words: ["rational", "opposite"], standard: "6.NOS.6",
    title: "Represent Rational Numbers and Their Opposites on the Number Line", titleEs: "Representar números racionales y sus opuestos en la recta numérica" },
  { id: "7-3", floor: -2, axis: "h", name: "g3.name", challenge: "g3.challenge", words: ["absolute", "opposite"], standard: "6.NOS.8",
    title: "Understand Absolute Value of Rational Numbers", titleEs: "Comprender el valor absoluto de números racionales" },
  { id: "7-4", floor: -3, axis: "v", name: "g4.name", challenge: "g4.challenge", words: ["integer", "rational"], standard: "6.NOS.8",
    title: "Compare and Order Integers and Rational Numbers", titleEs: "Comparar y ordenar números enteros y racionales" },
  { id: "7-5", floor: 1, axis: "xy", name: "g5.name", challenge: "g5.challenge", words: ["pair", "origin", "xaxis", "yaxis"], standard: "6.NOS.6",
    title: "Represent Rational Numbers on the Coordinate Plane", titleEs: "Representar números racionales en el plano de coordenadas" },
  { id: "7-6", floor: 2, axis: "xy", name: "g6.name", challenge: "g6.challenge", words: ["absolute", "pair"], standard: "6.NOS.9",
    title: "Determine Distance on the Coordinate Plane", titleEs: "Determinar distancias en el plano de coordenadas" },
  { id: "7-7", floor: 3, axis: "xy", name: "g7.name", challenge: "g7.challenge", words: ["pair", "quadrant"], standard: "6.GR.3",
    title: "Represent Polygons on the Coordinate Plane", titleEs: "Representar polígonos en el plano de coordenadas" },
  { id: "7-8", floor: 4, axis: "xy", name: "g8.name", challenge: "g8.challenge", words: ["quadrant", "pair", "xaxis", "yaxis"], standard: "6.NOS.7",
    title: "Ordered Pairs in All Four Quadrants", titleEs: "Pares ordenados en los cuatro cuadrantes" },
  { id: "7-9", floor: 5, axis: "xy", name: "g9.name", challenge: "g9.challenge", words: ["reflection", "xaxis", "yaxis"], standard: "6.NOS.7",
    title: "Reflect Points Across Axes", titleEs: "Reflejar puntos respecto a los ejes" },
];
export const VAULT = { id: "vault", floor: -4, name: "vault.name" };
export const LOWER = GALLERIES.slice(0, 4).map((g) => g.id);
export const UPPER = GALLERIES.slice(4).map((g) => g.id);
export const gallery = (id) => GALLERIES.find((g) => g.id === id);
export const atFloor = (n) => (n === VAULT.floor ? VAULT : GALLERIES.find((g) => g.floor === n));
export const FLOORS = [5, 4, 3, 2, 1, 0, -1, -2, -3, -4];
export const lessonNo = (id) => Number(id.split("-")[1]);

export const WORDS = ["integer", "opposite", "rational", "absolute", "quadrant", "pair", "origin", "reflection", "xaxis", "yaxis"];
