// Fathom — the nine levels as the title screen and the reports see them.

const level = (id, lesson, en, es, foundEn, foundEs) => ({
  id, lesson, standard: lesson === "3-10" ? "6.AT.3c" : "6.AT.3", title: { en, es }, discovery: { en: foundEn, es: foundEs },
});

export const CATALOG = [
  level("3-6-meet", "3-6", "Harbour Steps", "Los escalones del puerto",
    "The same length takes more small units and fewer big ones.",
    "El mismo largo pide más unidades chicas y menos unidades grandes."),
  level("3-6-stretch", "3-6", "Three at Once", "Tres a la vez",
    "One amount can be made from two units, such as gallons and quarts together.",
    "Una cantidad puede armarse con dos unidades, como galones y cuartos."),
  level("3-6-catch", "3-6", "More Cable Is Not Deeper", "Más cable no es más hondo",
    "Going to a bigger unit, the number gets smaller. Do not always multiply.",
    "Al pasar a una unidad más grande, el número baja. No siempre se multiplica."),
  level("3-7-meet", "3-7", "Two Captains", "Dos capitanes",
    "Between systems most factors are rounded, so the answer is “about”.",
    "Entre sistemas casi todos los factores son redondeados: la respuesta es «aproximadamente»."),
  level("3-7-stretch", "3-7", "The Window", "La ventana",
    "1 inch is exactly 2.54 cm, so that joint can be rigid. Rounded factors cannot.",
    "1 pulgada es exactamente 2.54 cm, así que esa junta puede ser fija. Con redondeos no."),
  level("3-7-catch", "3-7", "The Bigger Number", "El número más grande",
    "A bigger number is not a bigger weight until the units match.",
    "Un número mayor no es un peso mayor hasta que las unidades coinciden."),
  level("3-10-meet", "3-10", "One Link, Two Links", "Un eslabón, dos eslabones",
    "Each link is a ratio equal to 1, and matching units cancel.",
    "Cada eslabón es una razón igual a 1, y las unidades iguales se cancelan."),
  level("3-10-stretch", "3-10", "An Old Unit", "Una unidad antigua",
    "A chain can go through any units, as long as they cancel to the one you want.",
    "La cadena puede pasar por cualquier unidad si al final queda la que buscas."),
  level("3-10-catch", "3-10", "Both Captains", "Los dos capitanes",
    "Turn a ratio over and the units stop cancelling to the truth.",
    "Si volteas una razón, las unidades ya no dicen la verdad."),
];
