// Interface text, English + Spanish. Student lines use tú; family "why this works" lines use ustedes.
// New Spanish is machine-drafted and marks itself for review (ES_STATUS), like the radar registry.

import radar from "../../data/misconception-radar/registry.json" with { type: "json" };
import taxonomy from "../../data/misconception-taxonomy.json" with { type: "json" };

export const ES_STATUS = "needs_review";
const T = (en, es) => ({ en, es });

export const UI = {
  title: T("Expression & Equation Lab", "Laboratorio de expresiones y ecuaciones"),
  skip: T("Skip to the practice", "Saltar a la práctica"),
  tagline: T(
    "Practice for your lesson. Try, notice, revise.",
    "Práctica para tu lección. Intenta, observa, revisa.",
  ),
  optional: T(
    "Optional practice · not graded · nothing leaves this device",
    "Práctica opcional · sin calificación · nada sale de este dispositivo",
  ),
  lesson: T("Lesson", "Lección"),
  practiceType: T("Practice type", "Tipo de práctica"),
  family: T("Family mode", "Modo familia"),
  familyOn: T(
    "Family mode is on: bigger buttons and plain-word help.",
    "El modo familia está activo: botones grandes y ayuda con palabras sencillas.",
  ),
  lang: T("Español", "English"),
  check: T("Check", "Revisar"),
  hint: T("Hint", "Pista"),
  next: T("Next problem", "Siguiente problema"),
  clear: T("Start over", "Empezar de nuevo"),
  solved: T("Solved", "Resueltos"),
  stage_practice: T("Practice", "Práctica"),
  stage_analog: T("Try one like it", "Intenta uno parecido"),
  stage_transfer: T(
    "Transfer check: same idea, new situation",
    "Prueba de transferencia: la misma idea, otra situación",
  ),
  fromLesson: T("From the lesson", "De la lección"),
  noticed: T("What we noticed", "Lo que notamos"),
  notice: T("Notice", "Observa"),
  modelBtn: T(
    "Show a worked example with different numbers",
    "Ver un ejemplo resuelto con otros números",
  ),
  modelHead: T("Worked example (different numbers)", "Ejemplo resuelto (otros números)"),
  revise: T(
    "Now revise your answer and check again.",
    "Ahora revisa tu respuesta y vuelve a revisar.",
  ),
  notYet: T("Not yet. Look again at your work.", "Todavía no. Vuelve a mirar tu trabajo."),
  unreadable: T(
    "I can't read that yet. Use numbers, letters and + − × ÷.",
    "Todavía no puedo leer eso. Usa números, letras y + − × ÷.",
  ),
  correct: T("Correct!", "¡Correcto!"),
  correctAfter: T(
    "Correct! You noticed and fixed it. Next: one like it.",
    "¡Correcto! Lo notaste y lo corregiste. Ahora: uno parecido.",
  ),
  correctAnalog: T(
    "Correct! Next: the same idea in a new situation.",
    "¡Correcto! Ahora: la misma idea en otra situación.",
  ),
  why: T("Why this works", "Por qué funciona"),
  saved: T("Your place is saved on this device.", "Tu lugar se guarda en este dispositivo."),
  answerLabel: T("Your answer", "Tu respuesta"),
};

export const MODES = {
  parts: T("Parts of an expression", "Partes de una expresión"),
  evaluate: T("Evaluate by substituting", "Evaluar sustituyendo"),
  order: T("Order of operations", "Orden de las operaciones"),
  distribute: T("Distributive property", "Propiedad distributiva"),
  equivalent: T("Equivalent expressions", "Expresiones equivalentes"),
  balance: T("Equations on a balance", "Ecuaciones en una balanza"),
  inequality: T("Inequalities on a number line", "Desigualdades en una recta numérica"),
};

export const KIND_NAMES = {
  sort: T("sort", "clasificar"),
  simplify: T("simplify", "simplificar"),
  property: T("properties", "propiedades"),
  numeric: T("area model", "modelo de área"),
  variable: T("with a variable", "con variable"),
  factor: T("factor", "factorizar"),
  test: T("test a value", "probar un valor"),
  addsub: T("add or subtract", "sumar o restar"),
  muldiv: T("multiply or divide", "multiplicar o dividir"),
  write: T("write", "escribir"),
  graph: T("graph", "graficar"),
  solve: T("solve and graph", "resolver y graficar"),
};

export const ROLE = {
  coefficient: T("coefficient", "coeficiente"),
  variable: T("variable", "variable"),
  constant: T("constant", "constante"),
  term: T("term", "término"),
  operator: T("operation sign", "signo de operación"),
};

export const ASK = {
  coefficient: T(
    "Tap every coefficient (the number multiplied by a variable).",
    "Toca cada coeficiente (el número que multiplica a una variable).",
  ),
  variable: T(
    "Tap every variable (the letter for an unknown number).",
    "Toca cada variable (la letra que representa un número desconocido).",
  ),
  constant: T(
    "Tap every constant (a number with no variable).",
    "Toca cada constante (un número sin variable).",
  ),
  term: T(
    "Tap every term. Terms are the parts joined by + or −.",
    "Toca cada término. Los términos son las partes unidas por + o −.",
  ),
  operator: T(
    "Tap every operation sign that joins terms.",
    "Toca cada signo de operación que une términos.",
  ),
};

export const REASONS = {
  grouping: T("Grouping symbols first", "Primero los símbolos de agrupación"),
  exponent: T("Exponents (powers) next", "Después los exponentes (potencias)"),
  multdiv: T("Multiply or divide, left to right", "Multiplicar o dividir, de izquierda a derecha"),
  addsub: T("Add or subtract, left to right", "Sumar o restar, de izquierda a derecha"),
};

export const PROPERTY_NAMES = {
  commutative: T("Commutative (order changes)", "Conmutativa (cambia el orden)"),
  associative: T("Associative (grouping changes)", "Asociativa (cambia la agrupación)"),
  distributive: T("Distributive (multiply each part)", "Distributiva (multiplica cada parte)"),
  identity: T("Identity (adding 0 or multiplying by 1)", "Identidad (sumar 0 o multiplicar por 1)"),
};

/** Labels for tags this page names that are not in the shared taxonomy or radar registry. */
const LOCAL = {
  "parts-coefficient-vs-variable": T(
    "Mixed up the coefficient and the variable",
    "Confundió el coeficiente con la variable",
  ),
  "parts-coefficient-vs-constant": T(
    "Mixed up a coefficient and a constant",
    "Confundió un coeficiente con una constante",
  ),
  "parts-missed-one": T("Found some of the parts, not all", "Encontró algunas partes, no todas"),
  "order-ignored-grouping": T(
    "Worked outside the parentheses first",
    "Trabajó primero fuera de los paréntesis",
  ),
  "order-skipped-exponent": T("Multiplied before the power", "Multiplicó antes de la potencia"),
  "order-not-left-to-right": T("Skipped left to right", "No siguió de izquierda a derecha"),
  "distribute-not-expanded": T("Still has parentheses", "Todavía tiene paréntesis"),
  "distribute-not-factored": T("Not written as a product", "No está escrito como producto"),
  "simplify-not-finished": T(
    "Equivalent, but not simplest yet",
    "Equivalente, pero todavía no es lo más simple",
  ),
  "inequality-boundary-misplaced": T(
    "Circle on the wrong number",
    "Círculo en el número equivocado",
  ),
  "solve-not-isolated": T("The variable is not alone yet", "La variable todavía no está sola"),
};

/** The noticing question for each tag: a question, never the answer. */
const NOTICE = {
  "parts-coefficient-vs-variable": T(
    "A coefficient is a number. Which part touching the letter is a number?",
    "Un coeficiente es un número. ¿Qué parte pegada a la letra es un número?",
  ),
  "parts-coefficient-vs-constant": T(
    "Does that number have a letter next to it? A constant stands alone.",
    "¿Ese número tiene una letra al lado? Una constante va sola.",
  ),
  "parts-missed-one": T(
    "Read the whole expression from left to right. Is there one more?",
    "Lee toda la expresión de izquierda a derecha. ¿Hay uno más?",
  ),
  "expr-add-before-multiply": T(
    "Which comes first, multiplying or adding? Which numbers does the multiplication touch?",
    "¿Qué va primero, multiplicar o sumar? ¿Qué números toca la multiplicación?",
  ),
  "op-added-instead-of-multiplied": T(
    "A number written next to a letter means multiply. What operation did you use?",
    "Un número escrito junto a una letra significa multiplicar. ¿Qué operación usaste?",
  ),
  "expr-substitute-concatenate": T(
    "What operation is hiding between the coefficient and the letter?",
    "¿Qué operación está escondida entre el coeficiente y la letra?",
  ),
  "order-ignored-grouping": T(
    "What do the parentheses ask you to do first?",
    "¿Qué te piden hacer primero los paréntesis?",
  ),
  "order-skipped-exponent": T(
    "Is there a power touching one of those numbers?",
    "¿Hay una potencia pegada a uno de esos números?",
  ),
  "order-not-left-to-right": T(
    "These two operations are the same level. Which one is farther left?",
    "Estas dos operaciones son del mismo nivel. ¿Cuál está más a la izquierda?",
  ),
  "exponent-as-multiplication": T(
    "The exponent tells how many times the base is a factor. Write it as repeated multiplication.",
    "El exponente dice cuántas veces la base es un factor. Escríbelo como multiplicación repetida.",
  ),
  "algebra-distributive-partial": T(
    "In the area model, does the outside number touch BOTH parts?",
    "En el modelo de área, ¿el número de afuera toca las DOS partes?",
  ),
  "distribute-not-expanded": T(
    "Expanded means no parentheses. What is each part of the area?",
    "Desarrollado significa sin paréntesis. ¿Cuánto mide cada parte del área?",
  ),
  "distribute-not-factored": T(
    "Can you write it as (width)(length) like the area model?",
    "¿Puedes escribirlo como (ancho)(largo) como el modelo de área?",
  ),
  "factorization-stopped-early": T(
    "Is there a bigger number that divides both parts?",
    "¿Hay un número más grande que divida las dos partes?",
  ),
  "expr-combine-unlike-terms": T(
    "Is a term with a letter the same kind of thing as a plain number?",
    "¿Un término con letra es el mismo tipo de cosa que un número solo?",
  ),
  "expr-constant-sign-flip": T(
    "Look at the sign in front of the constant. Did it stay the same?",
    "Mira el signo delante de la constante. ¿Se quedó igual?",
  ),
  "expr-equivalent-by-one-value": T(
    "They matched for one value. Try a different value. Do they still match?",
    "Coincidieron con un valor. Prueba otro valor. ¿Siguen coincidiendo?",
  ),
  "expr-property-by-surface": T(
    "They look different. Test two values in both. What happens?",
    "Se ven distintas. Prueba dos valores en las dos. ¿Qué pasa?",
  ),
  "simplify-not-finished": T(
    "Are there still like terms you can combine?",
    "¿Todavía hay términos semejantes que puedes combinar?",
  ),
  "property-order-vs-grouping": T(
    "Did the order of the numbers change, or did the parentheses move?",
    "¿Cambió el orden de los números o se movieron los paréntesis?",
  ),
  "equation-not-inverse-operation": T(
    "What operation is acting on the variable? Which operation undoes it?",
    "¿Qué operación actúa sobre la variable? ¿Qué operación la deshace?",
  ),
  "eq-one-side-only": T(
    "If you change one side of a balance only, does it stay level?",
    "Si cambias solo un lado de la balanza, ¿se queda equilibrada?",
  ),
  "sign-dropped": T(
    "Check each sign you wrote. Did a minus disappear?",
    "Revisa cada signo que escribiste. ¿Desapareció un signo menos?",
  ),
  "equation-answered-with-given-number": T(
    "Is that number already in the equation? Substitute it. Is the equation true?",
    "¿Ese número ya está en la ecuación? Sustitúyelo. ¿La ecuación es verdadera?",
  ),
  "inequality-direction-flipped": T(
    "Read the words again. Are the numbers bigger or smaller than the boundary?",
    "Vuelve a leer las palabras. ¿Los números son mayores o menores que el límite?",
  ),
  "inequality-boundary-inclusion": T(
    "Is the boundary number itself a solution? Then is the circle open or closed?",
    "¿El número límite es una solución? Entonces, ¿el círculo es abierto o cerrado?",
  ),
  "inequality-graph-direction": T(
    "Pick a number on your shaded side. Does it make the inequality true?",
    "Elige un número del lado sombreado. ¿Hace verdadera la desigualdad?",
  ),
  "inequality-boundary-misplaced": T(
    "Which number is in the inequality? That is where the circle goes.",
    "¿Qué número está en la desigualdad? Ahí va el círculo.",
  ),
  "solve-not-isolated": T(
    "Is the variable alone on one side yet?",
    "¿La variable ya está sola en un lado?",
  ),
};

export function tagInfo(tag, lang = "en") {
  if (!tag) return null;
  const k = lang === "es" ? "labelEs" : "label";
  const label = taxonomy.taxonomy[tag]?.[k] ?? radar.patterns[tag]?.[k] ?? LOCAL[tag]?.[lang];
  const ask = NOTICE[tag]?.[lang];
  return label && ask ? { label, ask } : null;
}
export const KNOWN_TAGS = Object.keys(NOTICE);

/** Three-step hint ladder per mode. Hints point at the next move; none states a result. */
export const HINTS = {
  parts: [
    T(
      "Read the expression out loud, one piece at a time.",
      "Lee la expresión en voz alta, pieza por pieza.",
    ),
    T(
      "Terms are split by + and −. Inside a term, a number next to a letter is multiplied.",
      "Los términos se separan con + y −. Dentro de un término, un número junto a una letra se multiplica.",
    ),
    T(
      "Use the word list: coefficient, variable, constant. Match each piece to one word.",
      "Usa la lista de palabras: coeficiente, variable, constante. Une cada pieza con una palabra.",
    ),
  ],
  evaluate: [
    T(
      "Replace the letter with its value. Keep the multiplication sign.",
      "Reemplaza la letra por su valor. Mantén el signo de multiplicar.",
    ),
    T("Multiply first. Then add or subtract.", "Primero multiplica. Luego suma o resta."),
    T(
      "Check: does your total make sense for the situation?",
      "Revisa: ¿tu total tiene sentido en la situación?",
    ),
  ],
  order: [
    T("Look for parentheses first, then powers.", "Busca primero paréntesis, luego potencias."),
    T(
      "Next comes multiplying and dividing, left to right. Adding and subtracting come last.",
      "Luego multiplicar y dividir, de izquierda a derecha. Sumar y restar van al final.",
    ),
    T(
      "A step is ready only when both of its numbers are plain numbers.",
      "Un paso está listo solo cuando sus dos números son números solos.",
    ),
  ],
  distribute: [
    T(
      "Each part of the rectangle is width × length.",
      "Cada parte del rectángulo es ancho × largo.",
    ),
    T(
      "The outside number multiplies EACH part inside the parentheses.",
      "El número de afuera multiplica CADA parte dentro del paréntesis.",
    ),
    T("Add the two areas to get the whole area.", "Suma las dos áreas para obtener el área total."),
  ],
  equivalent: [
    T(
      "Equivalent means equal for every value of the variable.",
      "Equivalente significa igual para todos los valores de la variable.",
    ),
    T(
      "Use the value checker. Try two different values.",
      "Usa el probador de valores. Prueba dos valores distintos.",
    ),
    T(
      "Combine like terms: terms with the same letter, or plain numbers.",
      "Combina términos semejantes: términos con la misma letra, o números solos.",
    ),
  ],
  balance: [
    T("What is being done to the variable?", "¿Qué se le está haciendo a la variable?"),
    T("Do the opposite operation, to both sides.", "Haz la operación opuesta, en los dos lados."),
    T(
      "After each move, write what is left on each side.",
      "Después de cada paso, escribe lo que queda en cada lado.",
    ),
  ],
  inequality: [
    T("Find the boundary number first.", "Primero encuentra el número límite."),
    T(
      "Is the boundary included? ≥ and ≤ include it (closed circle).",
      "¿Se incluye el límite? ≥ y ≤ lo incluyen (círculo cerrado).",
    ),
    T("Test a number on each side of the boundary.", "Prueba un número de cada lado del límite."),
  ],
};

/** Family mode: what the idea is, in plain words, addressed to the grown-ups (ustedes). */
export const WHY = {
  parts: T(
    "An expression is like a receipt. Each term is one line. The letter stands for a number you don't know yet, and the number in front tells how many.",
    "Una expresión es como un recibo. Cada término es una línea. La letra representa un número que todavía no conocen, y el número de adelante dice cuántos hay.",
  ),
  evaluate: T(
    "When you know the number, put it in place of the letter. Then multiply before you add, just like the price of 3 tickets before the fee.",
    "Cuando sepan el número, pónganlo en lugar de la letra. Luego multipliquen antes de sumar, como el precio de 3 boletos antes del cargo.",
  ),
  order: T(
    "Everyone agrees on one order so everyone gets the same answer: parentheses, powers, multiply and divide, then add and subtract.",
    "Todos usan el mismo orden para obtener la misma respuesta: paréntesis, potencias, multiplicar y dividir, y luego sumar y restar.",
  ),
  distribute: T(
    "3 bundles of a ticket and a snack cost the same as 3 tickets plus 3 snacks. The rectangle shows both parts.",
    "3 paquetes de boleto y merienda cuestan lo mismo que 3 boletos más 3 meriendas. El rectángulo muestra las dos partes.",
  ),
  equivalent: T(
    "Two expressions are equivalent when they give the same result for every number. Testing a few numbers can show they are different.",
    "Dos expresiones son equivalentes cuando dan el mismo resultado con todos los números. Probar algunos números puede mostrar que son distintas.",
  ),
  balance: T(
    "An equation is a balanced scale. Whatever you do to one side, do to the other side, and it stays balanced.",
    "Una ecuación es una balanza en equilibrio. Lo que hagan en un lado, háganlo en el otro, y sigue en equilibrio.",
  ),
  inequality: T(
    "An inequality has many answers. The circle shows the boundary; the shading shows every number that works.",
    "Una desigualdad tiene muchas respuestas. El círculo muestra el límite; la parte sombreada muestra todos los números que funcionan.",
  ),
};

export const pickLang = (t, lang) => (t ? (t[lang] ?? t.en) : "");
