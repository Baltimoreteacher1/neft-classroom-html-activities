// Episode Maker: the words for every name in names.js, in both languages, and the picture description built from them.
// names.js lists what the art kit can draw; this file says what each thing is called. tools/validate-bridge-files.mjs fails when a name has no label.
import { CAST, PLACES, POSES, PROPS, TIMES } from "./names.js";

const pair = (en, es) => Object.freeze([en, es]);
export const PLACE_LABEL = Object.freeze({
  bridge: pair("the bridge", "el puente"), river: pair("the river", "el río"), market: pair("the market", "el mercado"), radio: pair("the radio room", "la sala de radio"),
  library: pair("the library", "la biblioteca"), school: pair("the school", "la escuela"), garden: pair("the garden", "el jardín"), plaza: pair("the plaza", "la plaza"),
  workshop: pair("the workshop", "el taller"), harbor: pair("the harbor", "el puerto"), bakery: pair("the bakery", "la panadería"), clinic: pair("the clinic", "la clínica"),
  park: pair("the park", "el parque"), rooftop: pair("the rooftop", "la azotea"), museum: pair("the museum", "el museo"), kitchen: pair("the kitchen", "la cocina"),
  busstop: pair("the bus stop", "la parada de autobús"), theater: pair("the theater", "el teatro"), council: pair("the council hall", "el ayuntamiento"), lighthouse: pair("the lighthouse", "el faro"),
});
export const TIME_LABEL = Object.freeze({
  day: pair("day", "día"), morning: pair("morning", "mañana"), evening: pair("evening", "tarde"), night: pair("night", "noche"), rain: pair("rain", "lluvia"), snow: pair("snow", "nieve"),
});
export const CAST_LABEL = Object.freeze({
  amara: "Amara", mateo: "Mateo", linh: "Linh", yusuf: "Yusuf", nia: "Nia", rosa: "Doña Rosa", okafor: "Mr. Okafor", june: "Captain June", haddad: "Ms. Haddad", bell: "Mayor Bell", tran: "Ông Tran", tilo: "Tilo the fox",
});
/** Verb forms for the picture description: "Amara waves." */
export const POSE_LABEL = Object.freeze({
  stand: pair("stands", "está de pie"), wave: pair("waves", "saluda"), point: pair("points", "señala"), think: pair("thinks", "piensa"),
  cheer: pair("cheers", "celebra"), hold: pair("holds something", "sostiene algo"), talk: pair("talks", "habla"), sad: pair("looks sad", "se ve triste"),
});
/** Tilo has no pose rule beyond these four (CITY-CONTENT.md). */
export const TILO_POSES = Object.freeze(["stand", "cheer", "think", "point"]);
export const PROP_LABEL = Object.freeze({
  apple: pair("apple", "manzana"), bag: pair("bag", "bolsa"), ball: pair("ball", "pelota"), bandage: pair("bandage", "venda"), basket: pair("basket", "canasta"), bee: pair("bee", "abeja"),
  bell: pair("bell", "campana"), bird: pair("bird", "pájaro"), boat: pair("boat", "barco"), book: pair("book", "libro"), box: pair("box", "caja"), bread: pair("bread", "pan"),
  brick: pair("brick", "ladrillo"), bucket: pair("bucket", "balde"), bulb: pair("light bulb", "bombilla"), camera: pair("camera", "cámara"), cart: pair("cart", "carreta"), cat: pair("cat", "gato"),
  chart: pair("chart", "gráfica"), clock: pair("clock", "reloj"), coat: pair("coat", "abrigo"), cup: pair("cup", "taza"), dog: pair("dog", "perro"), drum: pair("drum", "tambor"),
  fish: pair("fish", "pez"), flag: pair("flag", "bandera"), flower: pair("flower", "flor"), hammer: pair("hammer", "martillo"), hat: pair("hat", "sombrero"), key: pair("key", "llave"),
  kite: pair("kite", "cometa"), ladder: pair("ladder", "escalera"), lantern: pair("lantern", "linterna"), leaf: pair("leaf", "hoja"), letter: pair("letter", "carta"), magnifier: pair("magnifying glass", "lupa"),
  map: pair("map", "mapa"), microphone: pair("microphone", "micrófono"), notebook: pair("notebook", "cuaderno"), paint: pair("paint", "pintura"), phone: pair("phone", "teléfono"), plant: pair("plant", "planta"),
  radio: pair("radio", "radio"), rock: pair("rock", "roca"), rope: pair("rope", "cuerda"), scarf: pair("scarf", "bufanda"), seed: pair("seed", "semilla"), shell: pair("shell", "concha"),
  shoe: pair("shoe", "zapato"), sign: pair("sign", "letrero"), soup: pair("soup", "sopa"), star: pair("star", "estrella"), stone: pair("stone", "piedra"), sun: pair("sun", "sol"),
  ticket: pair("ticket", "boleto"), tree: pair("tree", "árbol"), umbrella: pair("umbrella", "paraguas"), wheel: pair("wheel", "rueda"),
});

/** Every name the kit knows has a label in both languages. Used by the gate. */
export const missingLabels = () => [
  ...PLACES.filter((x) => !PLACE_LABEL[x]).map((x) => `place ${x}`),
  ...TIMES.filter((x) => !TIME_LABEL[x]).map((x) => `time ${x}`),
  ...CAST.filter((x) => !CAST_LABEL[x]).map((x) => `cast ${x}`),
  ...POSES.filter((x) => !POSE_LABEL[x]).map((x) => `pose ${x}`),
  ...PROPS.filter((x) => !PROP_LABEL[x]).map((x) => `prop ${x}`),
];

/** What the picture shows, in words: the alt text of a panel. lang is 0 (English) or 1 (Español). Built from the choices, so the picture, the form and the words always agree. */
export function altOf(panel, lang = 0) {
  const where = PLACE_LABEL[panel.at]?.[lang] || "";
  const when = TIME_LABEL[panel.time]?.[lang] || "";
  const who = (panel.cast || []).map(([c, p]) => `${CAST_LABEL[c] || c} ${POSE_LABEL[p]?.[lang] || p}.`).join(" ");
  const things = (panel.props || []).map((x) => PROP_LABEL[x]?.[lang] || x);
  const head = lang ? `Un dibujo: ${where}, ${when}.` : `A picture: ${where}, ${when}.`;
  const tail = things.length ? (lang ? ` Cosas: ${things.join(", ")}.` : ` Things: ${things.join(", ")}.`) : "";
  return `${head} ${who}${tail}`.replace(/\s+/g, " ").trim();
}
