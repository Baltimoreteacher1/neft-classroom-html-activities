// A real artwork for the studio tasks that had no picture: Language Museum (sound, word machine), TWR Writing Studio,
// and the art museum's Word Match and journal. Each artwork goes with the words of its task, and asks one look-closely
// question the student answers with those words. Images, titles and alt text come from Meet the Artists (masters-model.js),
// so credits live in one place. Spanish is a draft for native-speaker review.
import { imageOf, workOf } from "../art-museum/masters-model.js";
import { BASE, html } from "../util.js";

const a = (work, en, es, frame) => ({ work, ask: { en, es }, frame });

/** task key -> artwork, look question and a sentence starter. Keys: sound track id, "root:<id>", TWR prompt id. */
export const STUDIO_ART = Object.freeze({
  // Sound Signal Studio
  "ss-k1": a("monet-bridge", "Butterflies drink nectar from flowers. Where could a hungry butterfly stop in this painting?", "Las mariposas beben néctar de las flores. ¿Dónde podría parar una mariposa con hambre en esta pintura?", "The butterfly could stop at the ___."),
  "ss-23": a("fan-travelers", "Find the thin white waterfall. What pulls the water down?", "Busca la cascada blanca y delgada. ¿Qué hace bajar el agua?", "The water falls because ___."),
  "ss-45": a("nebamun-tomb", "This painting shows a marsh in ancient Egypt. Which plants and animals live there?", "Esta pintura muestra un pantano del antiguo Egipto. ¿Qué plantas y animales viven allí?", "In this marsh, I see ___ and ___."),
  "ss-68": a("seurat-jatte", "You ask only three people in this park a question. Do you now know what the whole park thinks? Why?", "Les haces una pregunta a solo tres personas de este parque. ¿Ya sabes lo que piensa todo el parque? ¿Por qué?", "Three people are not a representative sample because ___."),
  // Academic Word Machine, by root
  "root:none": a("vangogh-starry", "Say three words for what you see. Then build a word in the machine.", "Di tres palabras sobre lo que ves. Luego forma una palabra en la máquina.", "I see ___, ___ and ___."),
  "root:port": a("qingming-street", "Port means carry. Find people who carry things. What do they transport?", "Port significa llevar. Busca personas que llevan cosas. ¿Qué transportan?", "The people transport ___."),
  "root:struct": a("hiroshige-shower", "Struct means build. What did people build over this river?", "Struct significa construir. ¿Qué construyeron las personas sobre este río?", "The construction of the ___ helped people ___."),
  "root:dict": a("rousseau-tiger", "Dict means say. Predict: what will the tiger do next?", "Dict significa decir. Predice: ¿qué hará el tigre después?", "I predict the tiger will ___ because ___."),
  "root:scop": a("durer-hare", "Scop means look. Look closely at the fur. What tiny details can you see?", "Scop significa mirar. Mira de cerca el pelaje. ¿Qué detalles pequeños ves?", "When I look closely, I see ___."),
  "root:graph": a("leonardo-mona", "Graph means write. What would you ask this woman before you write her biography?", "Graph significa escribir. ¿Qué le preguntarías a esta mujer antes de escribir su biografía?", "For her biography, I would ask ___."),
  "root:vis": a("friedrich-wanderer", "Vis means see. What is visible above the fog? What could be invisible below it?", "Vis significa ver. ¿Qué es visible sobre la niebla? ¿Qué podría ser invisible debajo?", "The ___ is visible, but the ___ is invisible."),
  // TWR Writing Studio
  "bbs:2–3": a("hiroshige-shower", "People built this city next to a river. How do the people use the river and the bridge?", "Las personas construyeron esta ciudad junto a un río. ¿Cómo usan el río y el puente?", "People use the river to ___."),
  "bbs:4–5": a("nebamun-tomb", "This is a wetland in ancient Egypt. Which living things need it?", "Este es un humedal del antiguo Egipto. ¿Qué seres vivos lo necesitan?", "The ___ needs the wetland because ___."),
  "bbs:6–8": a("leonardo-mona", "She has a small, quiet smile. What might she not want to share?", "Tiene una sonrisa pequeña y tranquila. ¿Qué podría no querer contar?", "She hesitates because ___."),
  "expansion:2–3": a("durer-hare", "How could you measure this hare? Which parts would you measure?", "¿Cómo podrías medir esta liebre? ¿Qué partes medirías?", "I would measure the ___ with a ___."),
  "expansion:4–5": a("havell-duck", "Many birds migrate. Who, where and why? Use this picture to add details to your sentence.", "Muchas aves migran. ¿Quién, dónde y por qué? Usa esta imagen para agregar detalles a tu oración.", "The ducks migrated to ___ because ___."),
  "expansion:6–8": a("gayumars-court", "People gather around a king. What might someone petition him for?", "La gente se reúne alrededor de un rey. ¿Qué podría pedirle alguien?", "She petitioned the king for ___ because ___."),
  "combining:2–3": a("monet-bridge", "Chlorophyll makes leaves green. Where do you see green in this painting?", "La clorofila hace verdes las hojas. ¿Dónde ves verde en esta pintura?", "The ___, a green plant, ___."),
  "combining:4–5": a("monet-bridge", "Chlorophyll makes leaves green. Where do you see green in this painting?", "La clorofila hace verdes las hojas. ¿Dónde ves verde en esta pintura?", "The ___, a green plant, ___."),
  "combining:6–8": a("hiroshige-shower", "Find the man with the raft. How did rivers and canals help people move goods?", "Busca al hombre con la balsa. ¿Cómo ayudaron los ríos y canales a mover mercancías?", "Although it rained, the man ___."),
  "spo:2–3": a("nebamun-tomb", "Name two living things in this marsh. They can be details in your paragraph.", "Nombra dos seres vivos de este pantano. Pueden ser detalles de tu párrafo.", "A marsh protects ___ and ___."),
  "spo:4–5": a("nebamun-tomb", "Name two living things in this marsh. They can be details in your paragraph.", "Nombra dos seres vivos de este pantano. Pueden ser detalles de tu párrafo.", "A marsh protects ___ and ___."),
  "spo:6–8": a("hokusai-wave", "Look at the people in the boats. How does this place test their courage?", "Mira a las personas en las barcas. ¿Cómo pone a prueba su valor este lugar?", "The setting tests their courage because ___."),
  // Art Museum: Word Match rounds and the journal
  "match:r1": a("arcimboldo-vertumnus", "Warm up with real art. Which things can you name?", "Empieza con arte real. ¿Qué cosas puedes nombrar?", "I see ___ and ___."),
  "match:r2": a("caillebotte-rain", "Warm up with real art. What are the people doing?", "Empieza con arte real. ¿Qué hacen las personas?", "The people are ___."),
  "match:r3": a("powers-quilt", "Warm up with real art. Which shapes and animals can you name?", "Empieza con arte real. ¿Qué formas y animales puedes nombrar?", "I can name ___ and ___."),
  "journal": a("cassatt-armchair", "Pick one thing you see. Write a sentence about it in your journal.", "Elige una cosa que ves. Escribe una oración sobre ella en tu diario.", "I notice ___ because ___."),
});

/**
 * The artwork for a task. `I` is optional: the two English studios have no language switch, so they show English.
 * `grades` goes into the Meet the Artists link.
 */
export function studioArtHTML(key, { I = null, grades = "3-5" } = {}) {
  const row = STUDIO_ART[key];
  const work = row && workOf(row.work);
  if (!work) return "";
  const T = (o) => (I ? I.T(o.en, o.es) : o.en);
  const S = (o) => (I ? I.S(o.en, o.es) : o.en);
  return html`<figure class="sart" data-studio-art="${row.work}">
    <img src="${BASE}/${imageOf(work)}" width="${work.w}" height="${work.h}" alt="${S(work.alt)}" decoding="async" />
    <figcaption>
      <p class="sart-title"><strong>${T(work.title)}</strong><br />${work.artist}, ${T(work.year)}</p>
      <p class="sart-ask"><strong>${I ? I.T("Look at the art:", "Mira la obra:") : "Look at the art:"}</strong> ${T(row.ask)}</p>
      <p class="sart-frame" lang="en">${row.frame}</p>
      <a class="sart-more" href="${BASE}/art-museum/artists/${row.work}?grades=${encodeURIComponent(grades)}">${I ? I.T("Meet this artwork", "Conoce esta obra") : "Meet this artwork"}</a>
    </figcaption>
  </figure>`;
}
