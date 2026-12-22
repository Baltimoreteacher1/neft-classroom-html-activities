// Power Plant — the eight levels as the title screen and the report name them.

const lv = (id, lesson, extra, en, es, dEn, dEs) => ({
  id,
  lesson,
  standard: lesson === "6-3" ? "6.AT.5" : "6.AT.6c",
  ...(extra ? { extra: true } : {}),
  title: { en, es },
  discovery: { en: dEn, es: dEs },
});

export const CATALOG = [
  lv("cold-start", "6-3", 0, "First light", "Primera luz",
    "Each prism splits every beam. Four prisms of 3 make 3 × 3 × 3 × 3 lights, and that is 3⁴.",
    "Cada prisma divide todos los rayos. Cuatro prismas de 3 dan 3 × 3 × 3 × 3 luces, y eso es 3⁴."),
  lv("brass-plate", "6-3", 1, "The brass plate", "La placa de bronce",
    "The base says which prism. The exponent says how many of them stand in the row.",
    "La base dice cuál prisma. El exponente dice cuántos hay en la fila."),
  lv("coil-budget", "6-3", 0, "More than one way", "Más de una manera",
    "Different powers can have the same value: 2⁶, 4³ and 8² are all 64.",
    "Potencias distintas pueden tener el mismo valor: 2⁶, 4³ y 8² son 64."),
  lv("swapped", "6-3", 1, "Open the windows", "Abre las ventanas",
    "Swap the base and the exponent and the value changes: 2⁵ is 32, but 5² is 25.",
    "Si cambias la base por el exponente, el valor cambia: 2⁵ es 32, pero 5² es 25."),
  lv("sequencer-hall", "6-4", 0, "Parts on the rail", "Piezas en el riel",
    "The rail runs powers first, then × and ÷, then + and −.",
    "El riel hace primero las potencias, luego × y ÷, luego + y −."),
  lv("bracket-ring", "6-4", 1, "The ring goes first", "El anillo va primero",
    "Whatever stands inside the ring happens first. Moving the ring changes the value.",
    "Lo que está dentro del anillo se hace primero. Mover el anillo cambia el valor."),
  lv("harbor-orders", "6-4", 1, "Orders from the harbor", "Pedidos del puerto",
    "An expression can tell a story: how many groups, how many in each, and what is added or taken away.",
    "Una expresión puede contar una historia: cuántos grupos, cuántos en cada uno y qué se suma o se quita."),
  lv("helix-core", "6-4", 0, "How many lights?", "¿Cuántas luces?",
    "One expression has one value, because everyone uses the same order.",
    "Una expresión tiene un solo valor, porque todos usan el mismo orden."),
];
