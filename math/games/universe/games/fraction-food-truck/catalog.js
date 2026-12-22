// Fraction Food Truck — the fifteen levels as the menus and the report see them. No DOM.
//
// Three for each lesson: meet it, stretch it, catch the mistake. The three levels of the
// first edition (soup-station, pizza-line, catering) keep their ids and open their
// lessons. Every level added since is `extra`: more to play, never more to owe in Canvas.

const level = (lesson, id, en, es, discoveryEn, discoveryEs, extra = true) => ({
  id,
  lesson,
  standard: "6.NOS.1",
  title: { en, es },
  discovery: { en: discoveryEn, es: discoveryEs },
  ...(extra ? { extra: true } : {}),
});

export const CATALOG = [
  level("6-1", "soup-station", "Soup Station", "Estación de sopa",
    "Dividing can ask how many fit: 3 cups ÷ 3/4 cup = 4 bowls. It can also ask how much each one gets: 3/4 cup ÷ 3 bowls = 1/4 cup.",
    "Dividir puede preguntar cuántos caben: 3 tazas ÷ 3/4 de taza = 4 tazones. También cuánto recibe cada uno: 3/4 de taza ÷ 3 tazones = 1/4 de taza.", false),
  level("6-1", "ladle-rack", "Pick a Ladle", "Elige un cucharón",
    "A smaller ladle needs more scoops for the same soup. 2 cups is 4 ladles of 1/2 cup, or 8 ladles of 1/4 cup.",
    "Un cucharón más pequeño se usa más veces para la misma sopa. 2 tazas son 4 cucharones de 1/2 de taza u 8 de 1/4 de taza."),
  level("6-1", "half-served", "The Cook Stopped", "El cocinero paró",
    "Dividing by a fraction smaller than 1 gives a bigger number. 2 cups ÷ 1/3 cup = 6 bowls, because every cup fills 3.",
    "Dividir entre una fracción menor que 1 da un número mayor. 2 tazas ÷ 1/3 de taza = 6 tazones, porque cada taza llena 3."),
  level("6-2", "pizza-line", "Pizza Line", "Línea de pizza",
    "Use the same size of piece. 2 1/4 pizzas is 9/4, and 9 fourths make 3 servings of 3/4 pizza.",
    "Usa piezas del mismo tamaño. 2 1/4 pizzas son 9/4, y 9 cuartos hacen 3 porciones de 3/4 de pizza.", false),
  level("6-2", "party-platter", "Two Sizes", "Dos tamaños",
    "One batch can be shared in more than one way. Each big slice you choose changes how many small ones are left.",
    "Una tanda se puede repartir de más de una manera. Cada porción grande que eliges cambia cuántas pequeñas quedan."),
  level("6-2", "flipped-card", "The Flipped Card", "La tarjeta volteada",
    "Keep what you have and flip the size of one serving. 3/4 ÷ 3/8 = 3/4 × 8/3 = 2.",
    "Deja lo que tienes y voltea el tamaño de una porción. 3/4 ÷ 3/8 = 3/4 × 8/3 = 2."),
  level("6-9", "first-cup", "The Test Cup", "La taza de prueba",
    "The flipped fraction tells what 1 cup does. 1 cup fills 4/3 glasses of 3/4 cup, so 6 cups fill 6 × 4/3 = 8 glasses.",
    "La fracción volteada dice qué hace 1 taza. 1 taza llena 4/3 de vaso de 3/4 de taza, así que 6 tazas llenan 6 × 4/3 = 8 vasos."),
  level("6-9", "fill-the-cooler", "Fill the Cooler", "Llena la jarra",
    "Dividing can also find the whole. If 6 cups fill 3/4 of the cooler, then 6 ÷ 3/4 = 8 cups fill all of it.",
    "Dividir también halla el entero. Si 6 tazas llenan 3/4 de la jarra, entonces 6 ÷ 3/4 = 8 tazas la llenan toda."),
  level("6-9", "cook-counts", "Check the Cook", "Revisa al cocinero",
    "Check a division by multiplying. 8 glasses × 3/4 cup = 6 cups, so 6 cups really do fill 8 glasses.",
    "Comprueba una división multiplicando. 8 vasos × 3/4 de taza = 6 tazas, así que 6 tazas sí llenan 8 vasos."),
  level("6-10", "small-scoop", "One Small Scoop", "Un cucharón pequeño",
    "A mixed number is a count of equal pieces. 2 1/4 cups is 9 scoops of 1/4 cup, and 3 scoops fill a 3/4-cup jar.",
    "Un número mixto es una cuenta de piezas iguales. 2 1/4 tazas son 9 cucharones de 1/4 de taza, y 3 llenan un frasco de 3/4 de taza."),
  level("6-10", "drawn-order", "The Drawn Order", "El pedido dibujado",
    "A drawing shows the whole amount and its equal parts. 3 1/2 cups in 7 equal parts is 1/2 cup in each.",
    "Un dibujo muestra toda la cantidad y sus partes iguales. 3 1/2 tazas en 7 partes iguales son 1/2 de taza en cada una."),
  level("6-10", "too-many-jars", "Too Many Jars", "Demasiados frascos",
    "You cannot divide a mixed number part by part. 4 1/2 ÷ 1 1/2 is 9/2 ÷ 3/2 = 3, not 4 + 1.",
    "No se puede dividir un número mixto por partes. 4 1/2 ÷ 1 1/2 es 9/2 ÷ 3/2 = 3, no 4 + 1."),
  level("6-11", "catering", "Catering", "Catering",
    "5 cups fill 7 tins of 2/3 cup, and 1/3 cup is left. That 1/3 cup would fill 1/2 of a tin.",
    "5 tazas llenan 7 moldes de 2/3 de taza y queda 1/3 de taza. Ese 1/3 de taza llenaría 1/2 de un molde.", false),
  level("6-11", "one-more-tin", "One More Tin", "Un molde más",
    "Compare what is left with one full tin. If 1/4 cup is left and a tin takes 3/4 cup, you need 1/2 cup more.",
    "Compara lo que queda con un molde lleno. Si queda 1/4 de taza y un molde lleva 3/4 de taza, falta 1/2 de taza."),
  level("6-11", "which-comes-first", "Which Goes First?", "¿Cuál va primero?",
    "Start with everything you have and divide by one serving. 3/4 cup ÷ 1/8 cup = 6 tins, but 1/8 ÷ 3/4 is less than 1.",
    "Empieza con todo lo que tienes y divide entre una porción. 3/4 de taza ÷ 1/8 de taza = 6 moldes, pero 1/8 ÷ 3/4 es menos que 1."),
];
export const LESSONS = ["6-1", "6-2", "6-9", "6-10", "6-11"];

/** The first edition's levels, in its order. A save from then stores places 0, 1 and 2. */
export const FIRST = ["soup-station", "pizza-line", "catering"];
/** Which of those levels taught each lesson then. A lesson opens when that level is open. */
export const DOOR = { "6-1": 0, "6-9": 0, "6-2": 1, "6-10": 1, "6-11": 2 };
export const place = (id) => CATALOG.findIndex((l) => l.id === id);

/**
 * A save from the first edition: its places become ids, and what was open stays open,
 * no more and no less. A checkpoint is dropped (that edition never wrote one).
 * save.objects.open is the furthest first-edition level that is open.
 */
export function migrateSave(save) {
  save.objects ||= {};
  if (save.objects.layout === 2) return save;
  const at = (n) => Math.max(0, Math.min(FIRST.length - 1, n | 0));
  save.objects.layout = 2;
  save.objects.open = at(save.unlocked);
  save.level = place(FIRST[at(save.level)]);
  save.unlocked = place(FIRST[at(save.unlocked)]);
  save.checkpoint = null;
  return save;
}
/** The old rule, by lesson: a level is open when its door is, or when a lesson page sent the student here. */
export const isOpen = (save, lesson, launched) => DOOR[lesson] <= (save.objects?.open | 0) || lesson === launched;
/** Starting a level opens its door; finishing one opens the next. */
export function openDoor(save, lesson, finished) {
  save.objects ||= {};
  save.objects.open = Math.min(FIRST.length - 1, Math.max(save.objects.open | 0, DOOR[lesson] + (finished ? 1 : 0)));
}
