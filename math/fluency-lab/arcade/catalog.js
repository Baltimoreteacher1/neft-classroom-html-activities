// The six 3D worlds: what each one is, in the hub's words. Game code loads only when a game opens.
import { L } from "./kit.js";

export const WORLDS = [
  {
    id: "glider", kind: L("Flying", "Vuelo"), name: L("Sky Glider", "Planeador del cielo"),
    blurb: L("Fly through the gate with the right answer. Scoop up crystals on the way.", "Vuela por la puerta con la respuesta correcta. Recoge cristales en el camino."),
    math: () => L("Any skill you pick", "Cualquier habilidad que elijas"), skills: true,
    how: [L("Solve the problem.", "Resuelve el problema."), L("Pick the gate with your answer.", "Elige la puerta con tu respuesta."), L("Steer left and right to catch crystals.", "Muévete a la izquierda y a la derecha para atrapar cristales.")],
    load: () => import("./games/glider.js"),
  },
  {
    id: "builder", kind: L("Building", "Construcción"), name: L("Block Builder", "Constructor de bloques"),
    blurb: L("Stack cubes to finish each blueprint. There is more than one way to build it.", "Apila cubos para completar cada plano. Hay más de una forma de construirlo."),
    math: (g) => (g < 3 ? L("Counting, adding, rows", "Contar, sumar, filas") : g < 5 ? L("Area and perimeter", "Área y perímetro") : L("Volume and surface area", "Volumen y área de superficie")),
    how: [L("Read the blueprint.", "Lee el plano."), L("Tap a square to stack a cube. Drag to fill a rectangle.", "Toca un cuadrado para apilar un cubo. Arrastra para llenar un rectángulo."), L("Press Check when your build is ready.", "Oprime Revisar cuando tu construcción esté lista.")],
    load: () => import("./games/builder.js"),
  },
  {
    id: "hopper", kind: L("Puzzle", "Rompecabezas"), name: L("Island Hopper", "Saltaislas"),
    blurb: L("Plan the jumps that land the frog on the flag. Watch out for storms.", "Planea los saltos que llevan a la rana a la bandera. Cuidado con las tormentas."),
    math: (g) => (g < 3 ? L("Adding and subtracting", "Sumar y restar") : g === 3 ? L("Multiplying", "Multiplicar") : g < 6 ? L("Adding fractions", "Sumar fracciones") : L("Positive and negative numbers", "Números positivos y negativos")),
    how: [L("Find the frog and the flag.", "Busca la rana y la bandera."), L("Choose jump cards in order.", "Elige las cartas de salto en orden."), L("Press Hop. Land on the flag, not on a storm or in the water.", "Oprime Saltar. Llega a la bandera, no a una tormenta ni al agua.")],
    load: () => import("./games/hopper.js"),
  },
  {
    id: "fusion", kind: L("Blocks", "Bloques"), name: L("Fusion Drop", "Fusión de bloques"),
    blurb: L("Drop number blocks. Two that make the target fuse into light.", "Suelta bloques de números. Dos que forman la meta se funden en luz."),
    math: (g) => (g < 3 ? L("Number partners", "Parejas de números") : g === 3 ? L("Factor pairs", "Pares de factores") : g < 6 ? L("Fractions and decimals", "Fracciones y decimales") : g < 8 ? L("Percents and integers", "Porcentajes y enteros") : L("Exponents and roots", "Exponentes y raíces")),
    how: [L("Look at the target.", "Mira la meta."), L("Choose a column for the falling block.", "Elige una columna para el bloque."), L("Put it next to its partner so they make the target.", "Ponlo junto a su pareja para formar la meta.")],
    load: () => import("./games/fusion.js"),
  },
  {
    id: "island", kind: L("Exploring", "Exploración"), name: L("Crystal Island", "Isla de cristal"),
    blurb: L("Walk the island, open the chests and light the beacon.", "Camina por la isla, abre los cofres y enciende el faro."),
    math: () => L("Any skill you pick", "Cualquier habilidad que elijas"), skills: true,
    how: [L("Walk with the arrow keys, or tap where you want to go.", "Camina con las flechas o toca el lugar adonde quieres ir."), L("Stop at a chest and solve its lock.", "Párate junto a un cofre y resuelve su candado."), L("Open all six to light the beacon.", "Abre los seis para encender el faro.")],
    load: () => import("./games/island.js"),
  },
  {
    id: "claim", kind: L("Strategy", "Estrategia"), name: L("City Claim", "Conquista la ciudad"), players: true,
    blurb: L("Take turns covering the city with buildings. Play the robot or a friend.", "Por turnos, cubre la ciudad con edificios. Juega contra el robot o con alguien."),
    math: (g) => (g < 3 ? L("Adding", "Sumar") : g < 6 ? L("Multiplying and area", "Multiplicar y área") : L("Factor pairs and area", "Pares de factores y área")),
    how: [L("See what you can build this turn.", "Mira lo que puedes construir en este turno."), L("Turn it and choose where it goes.", "Gíralo y elige dónde va."), L("Tell how many squares it covers. Most squares wins the city.", "Di cuántos cuadrados cubre. Quien cubre más gana la ciudad.")],
    load: () => import("./games/claim.js"),
  },
];
export const worldById = (id) => WORLDS.find((w) => w.id === id) || null;
