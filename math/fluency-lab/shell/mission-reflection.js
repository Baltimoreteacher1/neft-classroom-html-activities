// Each prompt asks for the invariant behind the constructions, not a remembered answer.
export const reflections = {
  array: {
    en: ["Why can different rectangles have the same area?", ["They contain the same number of unit squares.", "Their side lengths must match.", "Turning a rectangle changes its area."], 0],
    es: ["¿Por qué distintos rectángulos pueden tener la misma área?", ["Tienen la misma cantidad de cuadrados unitarios.", "Sus lados deben medir lo mismo.", "Girar un rectángulo cambia su área."], 0],
  },
  frame: {
    en: ["How does the frame help you count?", ["Every space holds two counters.", "A full row shows five; then I count the rest.", "Empty spaces count as counters."], 1],
    es: ["¿Cómo te ayuda el marco a contar?", ["Cada espacio contiene dos fichas.", "Una fila completa muestra cinco; luego cuento el resto.", "Los espacios vacíos cuentan como fichas."], 1],
  },
  fraction: {
    en: ["What makes the shaded lengths fair to compare?", ["Both numerators are odd.", "Both fractions have the same denominator.", "The bars represent equal wholes."], 2],
    es: ["¿Qué permite comparar las partes sombreadas?", ["Ambos numeradores son impares.", "Las fracciones tienen el mismo denominador.", "Las barras representan enteros iguales."], 2],
  },
  ratio: {
    en: ["What stays true when you scale the ratio 2:3?", ["Both parts increase by the same amount.", "Both parts are multiplied by the same factor.", "The two parts become equal."], 1],
    es: ["¿Qué se mantiene al ampliar la razón 2:3?", ["Ambas partes aumentan la misma cantidad.", "Ambas partes se multiplican por el mismo factor.", "Las dos partes se vuelven iguales."], 1],
  },
  line: {
    en: ["What does adding a negative number do on the number line?", ["It moves left by the number's distance from zero.", "It always lands at zero.", "It moves right by the number's distance from zero."], 0],
    es: ["¿Qué pasa al sumar un número negativo en la recta?", ["Te mueves a la izquierda la distancia del número al cero.", "Siempre terminas en cero.", "Te mueves a la derecha la distancia del número al cero."], 0],
  },
};
