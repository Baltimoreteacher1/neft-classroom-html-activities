// The Long Nap — the nine levels as the title screen and the report name them.

const lv = (id, lesson, en, es, dEn, dEs) => ({ id, lesson, standard: "6.NOS.4", title: { en, es }, discovery: { en: dEn, es: dEs } });

export const CATALOG = [
  lv("moonflower", "6-7", "Awake for the moonflower", "Despiertos para la flor de luna",
    "Many different sleeps reach the same year. Every one of them is a factor of it.",
    "Muchos sueños diferentes llegan al mismo año. Cada uno es un factor de ese año."),
  lv("two-flowers", "6-7", "One group, two flowers", "Un grupo, dos flores",
    "The longest sleep that reaches both years is their greatest common factor.",
    "El sueño más largo que llega a los dos años es su máximo común divisor (MCD)."),
  lv("two-jobs", "6-7", "Same two numbers, two jobs", "Los mismos números, dos tareas",
    "A year both groups reach is a shared multiple, never smaller than either sleep. A sleep that fits both years is a shared factor, never bigger than either year.",
    "Un año al que llegan los dos es un múltiplo común, nunca menor que los sueños. Un sueño que cabe en los dos años es un factor común, nunca mayor que los años."),
  lv("first-duet", "6-12", "First duet", "El primer dueto",
    "The first year that groups share is the least common multiple of their sleeps, for two groups or for three.",
    "El primer año que comparten es el mínimo común múltiplo (mcm) de sus sueños, sean dos grupos o tres."),
  lv("the-owl", "6-12", "The owl", "El búho",
    "Sleeps that share a factor meet early. Sleeps that share nothing but 1 meet as late as possible.",
    "Los sueños que comparten un factor se encuentran pronto. Los que solo comparten el 1 se encuentran lo más tarde posible."),
  lv("too-late", "6-12", "Too late for the party", "Tarde para la fiesta",
    "Multiplying the two numbers always gives a shared year. It is the first one only when they share no factor but 1.",
    "Multiplicar los dos números siempre da un año compartido. Es el primero solo cuando no comparten más factor que el 1."),
  lv("queens-nest", "6-13", "The queen's nest", "El nido de la reina",
    "A number is finished splitting when every part is prime. Then frost cannot break it.",
    "Un número se termina de partir cuando cada parte es prima. Entonces el hielo no puede romperlo."),
  lv("two-nests", "6-13", "One tree, two nests", "Un árbol, dos nidos",
    "Split a number any way you like: the same primes always hang at the ends. An exponent counts how many of one prime.",
    "Parte un número como quieras: al final siempre cuelgan los mismos primos. Un exponente cuenta cuántas veces está un primo."),
  lv("missed-seam", "6-13", "Two trees, one nest", "Dos árboles, un nido",
    "Split both numbers into primes. For each prime, the first shared year needs the larger of the two counts.",
    "Parte los dos números en primos. Para cada primo, el primer año compartido necesita la mayor de las dos cantidades."),
];
