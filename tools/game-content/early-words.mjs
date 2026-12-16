// The word list behind the Kindergarten, Grade 1 and Grades 2-3 studio games. One row per word:
// word | Spanish | picture | clue (en) | clue (es) | sentence (en) | sentence (es) | hint (en) | hint (es)
// In the sentence, ___ is the word and {…} marks the words that give the meaning away. Spanish is a draft for
// native-speaker review. tools/generate-early-games.mjs turns these rows into content/games/*.json.
const rows = (text) =>
  text
    .trim()
    .split("\n")
    .map((line) => {
      const [word, es, pic, clueEn, clueEs, sayEn, sayEs, hintEn, hintEs] = line
        .split("|")
        .map((x) => x.trim());
      return {
        word,
        es,
        pic,
        clue: { en: clueEn, es: clueEs },
        say: { en: sayEn, es: sayEs },
        hint: { en: hintEn, es: hintEs },
      };
    });

export const WORDS = {
  K: rows(`
cat|gato|🐱|A pet that says meow.|Una mascota que dice miau.|The ___ {says meow}.|El ___ {dice miau}.|It has soft fur.|Tiene pelo suave.
dog|perro|🐶|A pet that says woof.|Una mascota que dice guau.|The ___ {says woof}.|El ___ {dice guau}.|It likes to run and play.|Le gusta correr y jugar.
pig|cerdo|🐷|A pink farm animal that says oink.|Un animal rosado de la granja que dice oinc.|The ___ {says oink}.|El ___ {dice oinc}.|It has a curly tail.|Tiene la cola rizada.
hen|gallina|🐔|A farm bird that lays eggs.|Un ave de la granja que pone huevos.|The ___ {laid an egg}.|La ___ {puso un huevo}.|It has feathers.|Tiene plumas.
bed|cama|🛏️|You sleep on it.|Duermes en ella.|I {sleep} in my ___.|Yo {duermo} en mi ___.|It has a pillow.|Tiene una almohada.
cup|taza|☕|You drink from it.|Bebes de ella.|I {drink} milk from a ___.|Yo {bebo} leche de una ___.|You hold it in your hand.|La tienes en la mano.
hat|sombrero|👒|You wear it on your head.|Lo usas en la cabeza.|I put the ___ {on my head}.|Me pongo el ___ {en la cabeza}.|It keeps the sun off your face.|Te tapa el sol de la cara.
box|caja|📦|You can put toys in it and close it.|Puedes poner juguetes adentro y cerrarla.|{Put the toys in} the ___.|{Pon los juguetes en} la ___.|It has four sides.|Tiene cuatro lados.
sun|sol|☀️|It is yellow and hot, up in the sky.|Es amarillo y caliente, y está en el cielo.|The ___ is {hot and bright}.|El ___ está {caliente y brillante}.|You see it in the day.|Lo ves de día.
bug|insecto|🐞|A very small animal with six legs.|Un animal muy pequeño con seis patas.|The ___ {has six legs}.|El ___ {tiene seis patas}.|It can be red with black dots.|Puede ser rojo con puntos negros.
bus|autobús|🚌|It is big and takes children to school.|Es grande y lleva a los niños a la escuela.|I {ride to school} on the ___.|{Voy a la escuela} en el ___.|It has many seats.|Tiene muchos asientos.
bee|abeja|🐝|It can fly, and it makes honey.|Puede volar y hace miel.|The ___ {makes honey}.|La ___ {hace miel}.|It says buzz.|Hace bzzz.
ball|pelota|⚽|You kick it or throw it.|La pateas o la lanzas.|{Kick} the ___ to me!|¡{Patea} la ___ hacia mí!|It is round.|Es redonda.
fish|pez|🐟|It swims in water.|Nada en el agua.|The ___ {swims in the water}.|El ___ {nada en el agua}.|It has fins.|Tiene aletas.
apple|manzana|🍎|A round red fruit.|Una fruta roja y redonda.|I {eat} a red ___.|Yo {como} una ___ roja.|It grows on a tree.|Crece en un árbol.
egg|huevo|🥚|A baby chick comes out of it.|Un pollito sale de él.|The {chick came out} of the ___.|El {pollito salió} del ___.|It can break.|Se puede romper.
car|carro|🚗|It has four wheels and goes on the road.|Tiene cuatro ruedas y va por la calle.|We {drive} in the ___.|{Manejamos} en el ___.|A family can ride in it.|Una familia puede ir adentro.
sock|calcetín|🧦|You wear it on your foot, in your shoe.|Lo usas en el pie, dentro del zapato.|I put a ___ {on my foot}.|Me pongo un ___ {en el pie}.|It keeps your toes warm.|Mantiene calientes los dedos.
tree|árbol|🌳|It is tall and has green leaves.|Es alto y tiene hojas verdes.|The ___ has {green leaves}.|El ___ tiene {hojas verdes}.|A bird can live in it.|Un pájaro puede vivir en él.
moon|luna|🌙|You see it in the sky at night.|La ves en el cielo de noche.|{At night} I see the ___.|{De noche} veo la ___.|It can look round.|A veces se ve redonda.
book|libro|📖|You read it.|Lo lees.|{Read} the ___ to me.|{Léeme} el ___.|It has pages.|Tiene páginas.
bird|pájaro|🐦|It has wings and sings.|Tiene alas y canta.|The ___ {can fly} and sing.|El ___ {puede volar} y cantar.|It lives in a nest.|Vive en un nido.
milk|leche|🥛|A white drink that comes from a cow.|Una bebida blanca que viene de la vaca.|I {drink} white ___.|Yo {bebo} ___ blanca.|You can put it on cereal.|La puedes poner en el cereal.
star|estrella|⭐|A tiny light in the night sky.|Una luz pequeñita en el cielo de noche.|I see a ___ {shine at night}.|Veo una ___ que {brilla de noche}.|There are many in the sky.|Hay muchas en el cielo.
`),
  1: rows(`
cow|vaca|🐮|A big farm animal that gives milk.|Un animal grande de la granja que da leche.|The ___ {gives us milk}.|La ___ {nos da leche}.|It says moo.|Dice muu.
duck|pato|🦆|A bird that swims and says quack.|Un ave que nada y dice cuac.|The ___ {swims} on the pond.|El ___ {nada} en el estanque.|It has flat, orange feet.|Tiene las patas planas y anaranjadas.
goat|cabra|🐐|A farm animal with horns that eats grass.|Un animal de la granja con cuernos que come pasto.|The ___ {has horns} on its head.|La ___ {tiene cuernos} en la cabeza.|It likes to climb.|Le gusta trepar.
sheep|oveja|🐑|We get wool from this farm animal.|De este animal de la granja sacamos lana.|The ___ {has soft wool}.|La ___ {tiene lana suave}.|It says baa.|Dice bee.
rain|lluvia|🌧️|Water that falls from the clouds.|Agua que cae de las nubes.|I {got wet} in the ___.|Me {mojé} con la ___.|You need an umbrella.|Necesitas un paraguas.
snow|nieve|❄️|It is white and cold, and it falls in winter.|Es blanca y fría, y cae en invierno.|The ___ is {white and cold}.|La ___ es {blanca y fría}.|You can make a ball with it.|Puedes hacer una bola con ella.
wind|viento|💨|Air that moves and blows the leaves.|Aire que se mueve y sopla las hojas.|The ___ {blew} my kite up high.|El ___ {sopló} mi cometa muy alto.|You feel it, but you cannot see it.|Lo sientes, pero no lo ves.
cloud|nube|☁️|It is white or gray and floats in the sky.|Es blanca o gris y flota en el cielo.|A gray ___ {floats in the sky}.|Una ___ gris {flota en el cielo}.|Rain comes from it.|La lluvia sale de ella.
clock|reloj|⏰|It tells you the time.|Te dice la hora.|Look at the ___ to {see the time}.|Mira el ___ para {ver la hora}.|It has numbers.|Tiene números.
chair|silla|🪑|You sit on it.|Te sientas en ella.|Please {sit} on your ___.|Por favor, {siéntate} en tu ___.|It has a back and legs.|Tiene respaldo y patas.
pencil|lápiz|✏️|You write with it, and you can erase.|Escribes con él y puedes borrar.|I {write my name} with a ___.|{Escribo mi nombre} con un ___.|It has a sharp point.|Tiene una punta afilada.
bell|campana|🔔|It rings when school starts.|Suena cuando empiezan las clases.|The ___ {rings}, so we line up.|La ___ {suena} y hacemos fila.|It goes ding-dong.|Hace din-don.
train|tren|🚂|It moves on tracks and has many cars.|Va sobre rieles y tiene muchos vagones.|The ___ {moves on the tracks}.|El ___ {va por los rieles}.|It says choo-choo.|Hace chu-chu.
truck|camión|🚚|It is big and carries heavy things on the road.|Es grande y lleva cosas pesadas por la calle.|The ___ {carries heavy boxes}.|El ___ {lleva cajas pesadas}.|It is bigger than a car.|Es más grande que un carro.
boat|barco|⛵|You ride in it on the water.|Viajas en él sobre el agua.|We {sail on the lake} in a ___.|{Navegamos en el lago} en un ___.|It floats.|Flota.
bike|bicicleta|🚲|It has two wheels and you pedal it.|Tiene dos ruedas y la pedaleas.|I {pedal} my ___ to the park.|{Pedaleo} mi ___ hasta el parque.|You wear a helmet on it.|Usas un casco al montarla.
plane|avión|✈️|It flies people to faraway places.|Lleva a la gente por el aire a lugares lejanos.|The ___ {flies above the clouds}.|El ___ {vuela sobre las nubes}.|It has wings, but it is not a bird.|Tiene alas, pero no es un pájaro.
bread|pan|🍞|We bake it and make sandwiches with it.|Lo horneamos y hacemos sándwiches con él.|I {made a sandwich} with ___.|{Hice un sándwich} con ___.|You can make toast with it.|Lo puedes tostar.
cheese|queso|🧀|A yellow food made from milk.|Una comida amarilla hecha de leche.|A mouse {eats yellow} ___.|Un ratón {come} ___ {amarillo}.|It can be on a pizza.|Puede estar en una pizza.
corn|maíz|🌽|A yellow vegetable with many little seeds.|Una verdura amarilla con muchos granitos.|We {ate yellow} ___ from the farm.|{Comimos} ___ {amarillo} de la granja.|Popcorn is made from it.|Las palomitas se hacen con él.
grapes|uvas|🍇|Small round fruits that grow in a bunch.|Frutas pequeñas y redondas que crecen en un racimo.|I ate a {bunch} of ___.|Me comí un {racimo} de ___.|They can be green or red.|Pueden ser verdes o rojas.
soup|sopa|🍲|A hot food you eat with a spoon.|Una comida caliente que tomas con cuchara.|I eat hot ___ {with a spoon}.|Tomo ___ caliente {con una cuchara}.|You put it in a bowl.|Se sirve en un tazón.
key|llave|🔑|You use it to open a lock.|La usas para abrir un candado.|Use the ___ to {open the door}.|Usa la ___ para {abrir la puerta}.|It is small and made of metal.|Es pequeña y de metal.
kite|cometa|🪁|A toy that flies on a string.|Un juguete que vuela con un hilo.|Hold the {string} and the ___ will {fly}.|Sujeta el {hilo} y la ___ va a {volar}.|You need wind for it.|Necesitas viento para jugar con ella.
`),
  "2-3": rows(`
frog|rana|🐸|A green animal that hops and catches flies.|Un animal verde que salta y atrapa moscas.|The ___ {hopped} into the pond.|La ___ {saltó} al estanque.|It starts life as a tadpole.|Empieza su vida como renacuajo.
turtle|tortuga|🐢|A slow animal with a hard shell.|Un animal lento con un caparazón duro.|The ___ {hid inside its shell}.|La ___ {se escondió en su caparazón}.|It can live for many years.|Puede vivir muchos años.
snail|caracol|🐌|A tiny, slow animal that carries a round shell.|Un animal pequeño y lento que lleva una concha redonda.|The ___ {moved slowly} across the leaf.|El ___ {avanzó despacio} por la hoja.|It leaves a wet trail.|Deja un rastro mojado.
beaver|castor|🦫|An animal that cuts trees and builds dams.|Un animal que corta árboles y construye represas.|The ___ {built a dam} with sticks.|El ___ {construyó una represa} con palos.|It has a flat tail.|Tiene la cola plana.
bridge|puente|🌉|People build it to cross over a river.|La gente lo construye para cruzar un río.|We {crossed the river} on a ___.|{Cruzamos el río} por un ___.|Cars can drive over it.|Los carros pueden pasar sobre él.
market|mercado|🏪|A place where people buy and sell food.|Un lugar donde la gente compra y vende comida.|We {bought fresh fruit} at the ___.|{Compramos fruta fresca} en el ___.|You take a shopping bag there.|Llevas una bolsa de compras.
doctor|doctora|👩‍⚕️|A person who helps you when you are sick.|Una persona que te ayuda cuando estás enfermo.|The ___ {helped me feel better}.|La ___ {me ayudó a sentirme mejor}.|This person listens to your heart.|Esta persona escucha tu corazón.
farmer|granjero|👨‍🌾|A person who grows food on the land.|Una persona que cultiva alimentos en la tierra.|The ___ {planted corn} in the field.|El ___ {sembró maíz} en el campo.|This person may drive a tractor.|Esta persona puede manejar un tractor.
leaf|hoja|🍃|The flat, green part of a plant.|La parte plana y verde de una planta.|A {green} ___ fell {from the tree}.|Una ___ {verde} cayó {del árbol}.|It uses sunlight to make food.|Usa la luz del sol para hacer alimento.
worm|lombriz|🪱|A long, soft animal that digs in the soil.|Un animal largo y blando que cava en la tierra.|The ___ {dug a tunnel} in the soil.|La ___ {cavó un túnel} en la tierra.|It has no legs.|No tiene patas.
flower|flor|🌷|The colorful part of a plant that bees visit.|La parte colorida de una planta que visitan las abejas.|A {bee landed on} the pink ___.|Una {abeja se posó en} la ___ rosada.|It often smells sweet.|A menudo huele bien.
carrot|zanahoria|🥕|An orange vegetable that grows under the ground.|Una verdura anaranjada que crece bajo la tierra.|I {pulled an orange} ___ from the ground.|{Saqué} una ___ {anaranjada} de la tierra.|We eat the root of this plant.|Comemos la raíz de esta planta.
volcano|volcán|🌋|A mountain that can send out hot, melted rock.|Una montaña que puede lanzar roca caliente y derretida.|{Hot lava} came out of the ___.|{Lava caliente} salió del ___.|Some sleep for hundreds of years.|Algunos duermen por cientos de años.
desert|desierto|🏜️|A very dry place with little rain.|Un lugar muy seco donde llueve poco.|A cactus can live in the {dry} ___.|Un cactus puede vivir en el ___ {seco}.|Many have a lot of sand.|Muchos tienen mucha arena.
island|isla|🏝️|Land with water all around it.|Tierra con agua por todos lados.|We took a boat to the ___ {in the middle of the sea}.|Fuimos en barco a la ___ {en medio del mar}.|You can't walk there.|No puedes llegar caminando.
mountain|montaña|⛰️|Land that is very tall, much taller than a hill.|Tierra muy alta, mucho más alta que una colina.|They {climbed to the top} of the ___.|{Subieron a la cima} de la ___.|It may have snow at the top.|Puede tener nieve arriba.
ocean|océano|🌊|A very big body of salt water.|Una gran masa de agua salada.|Whales swim in the {deep, salty} ___.|Las ballenas nadan en el ___ {profundo y salado}.|It has waves.|Tiene olas.
magnet|imán|🧲|It pulls things made of iron.|Atrae cosas hechas de hierro.|The ___ {pulled the paper clips} off the desk.|El ___ {atrajo los clips} del escritorio.|You can use it to hold a note on the fridge.|Lo puedes usar para sujetar una nota en el refrigerador.
map|mapa|🗺️|A drawing that shows where places are.|Un dibujo que muestra dónde están los lugares.|The ___ {shows the way} to the park.|El ___ {muestra el camino} al parque.|It may have a compass rose.|Puede tener una rosa de los vientos.
planet|planeta|🪐|A very large, round object that moves around a star.|Un objeto redondo y muy grande que gira alrededor de una estrella.|Earth is the ___ {where we live}.|La Tierra es el ___ {donde vivimos}.|Saturn is one, and it has rings.|Saturno es uno y tiene anillos.
robot|robot|🤖|A machine that can do a job.|Una máquina que puede hacer un trabajo.|We {programmed} the ___ to pick up trash.|{Programamos} el ___ para recoger basura.|People write code for it.|Las personas escriben código para él.
ladder|escalera|🪜|You climb its steps to reach something high.|Subes por sus peldaños para alcanzar algo alto.|She {climbed} the ___ to fix the roof.|Ella {subió} por la ___ para arreglar el techo.|Firefighters use a long one.|Los bomberos usan una muy larga.
library|biblioteca|📚|A place where you borrow books.|Un lugar donde pides libros prestados.|I {borrowed two books} from the ___.|{Pedí prestados dos libros} en la ___.|People read quietly there.|Allí la gente lee en silencio.
camera|cámara|📷|You use it to take pictures.|La usas para tomar fotos.|Smile! I will {take a picture} with my ___.|¡Sonríe! Voy a {tomar una foto} con mi ___.|A phone has one inside.|Un teléfono tiene una adentro.
`),
};

/** Word-search puzzles: each title with the words that belong to it. */
export const PUZZLES = {
  K: [
    ["animals", "🐾", "Animals", "Animales", "cat dog pig hen"],
    ["home", "🏠", "At home", "En casa", "bed cup hat box"],
    ["outside", "🌤️", "Outside", "Afuera", "sun bug bus bee"],
  ],
  1: [
    ["farm", "🚜", "On the farm", "En la granja", "cow duck goat sheep"],
    ["weather", "🌦️", "Weather", "El clima", "rain snow wind cloud"],
    ["school", "🏫", "At school", "En la escuela", "clock chair pencil bell"],
  ],
  "2-3": [
    ["pond", "🐸", "At the pond", "En el estanque", "frog turtle snail beaver"],
    ["town", "🏘️", "Around town", "Por la ciudad", "bridge market doctor farmer"],
    ["garden", "🌷", "In the garden", "En el jardín", "leaf worm flower carrot"],
  ],
};
/** Vocabulary Quest word sets (five words or more). */
export const SETS = {
  K: [
    ["day", "Things we see", "ball fish apple car tree bird"],
    ["night", "Home and night", "sock moon book milk star egg"],
  ],
  1: [
    ["go", "Things that go", "train truck boat bike plane"],
    ["eat", "Good food", "bread cheese corn grapes soup"],
  ],
  "2-3": [
    ["land", "Land and water", "volcano desert island mountain ocean"],
    ["tools", "Tools and places", "magnet map robot ladder library camera"],
  ],
};
/** Word Bingo: eight words on the card. */
export const BINGO = {
  K: "cat dog ball fish sun bed apple bus",
  1: "duck rain clock train bread key kite cow",
  "2-3": "turtle bridge leaf volcano magnet map library ocean",
};
/** Match Mania: three levels of [kind, pairs, columns, sticker, title en, title es, words]. */
export const LEVELS = {
  K: [
    ["picture", 3, 3, "star", "Word and picture", "Palabra e imagen", "pig hen bee egg car"],
    ["picture", 4, 4, "book", "More pictures", "Más imágenes", "hat box sock tree milk star"],
    ["meaning", 4, 4, "bulb", "Word and clue", "Palabra y pista", "cat dog bed book moon"],
  ],
  1: [
    [
      "picture",
      4,
      4,
      "star",
      "Word and picture",
      "Palabra e imagen",
      "goat sheep snow cloud chair",
    ],
    ["meaning", 4, 4, "book", "Word and clue", "Palabra y pista", "bell truck boat bike cheese"],
    [
      "sentence",
      4,
      4,
      "bulb",
      "Word and sentence",
      "Palabra y oración",
      "wind pencil plane corn soup",
    ],
  ],
  "2-3": [
    [
      "picture",
      4,
      4,
      "star",
      "Word and picture",
      "Palabra e imagen",
      "frog snail worm carrot beaver",
    ],
    [
      "meaning",
      5,
      4,
      "book",
      "Word and meaning",
      "Palabra y significado",
      "market doctor farmer island planet robot",
    ],
    [
      "sentence",
      6,
      4,
      "bulb",
      "Word and sentence",
      "Palabra y oración",
      "flower desert mountain ladder camera magnet",
    ],
  ],
};

/** Sound and Word Studio: syllables / type / decoys / Spanish / meaning en / meaning es. Stress is on syllable 1 unless noted. */
const syl = (text) =>
  text
    .trim()
    .split("\n")
    .map((line) => {
      const [parts, types, decoys, es, en, esDef, stress] = line.split("|").map((x) => x.trim());
      return {
        syl: parts.split(" "),
        types: types.split(" "),
        decoys: decoys.split(" "),
        es,
        meaning: { en, es: esDef },
        stress: Number(stress || 0),
      };
    });
export const SYLLABLES = {
  K: syl(`
cup cake|closed silent-e|cap cook|pastelito|a small sweet treat for a party|un dulce pequeño para una fiesta
sand box|closed closed|send fox|arenero|a place to dig and play|un lugar para cavar y jugar
back pack|closed closed|bike pick|mochila|a bag you wear to school|una bolsa que llevas a la escuela
bath tub|closed closed|both tab|bañera|you sit in it to get clean|te sientas ahí para lavarte
pan cake|closed silent-e|pin cook|panqueque|a flat, round breakfast food|una comida redonda y plana del desayuno
pop corn|closed r-controlled|pup car|palomitas de maíz|a snack you eat at a movie|algo que comes en el cine
sun set|closed closed|sit son|puesta de sol|when day turns into night|cuando el día se vuelve noche
rain coat|vowel-team vowel-team|run cat|impermeable|it keeps you dry in a storm|te mantiene seco en una tormenta
cat fish|closed closed|cut dish|bagre|an animal with whiskers that swims|un animal con bigotes que nada
snow man|vowel-team closed|now men|muñeco de nieve|you build it in winter with a carrot nose|lo haces en invierno con nariz de zanahoria
`),
  1: syl(`
nap kin|closed closed|na pkin|servilleta|you wipe your mouth with it|te limpias la boca con ella
kit ten|closed closed|ki tten|gatito|a baby cat|un gato bebé
muf fin|closed closed|mu ffin|panecillo|a small, soft, round bread|un pan pequeño, suave y redondo
bas ket|closed closed|ba sket|canasta|you carry apples in it|llevas manzanas en ella
pic nic|closed closed|pi cnic|pícnic|a meal you eat outside on the grass|una comida afuera, sobre el pasto
pup pet|closed closed|pu ppet|títere|a toy you move with your hand|un juguete que mueves con la mano
hel met|closed closed|he lmet|casco|it keeps your head safe|protege tu cabeza
pil low|closed vowel-team|pi llow|almohada|you put your head on it in bed|pones la cabeza en ella en la cama
pen cil|closed closed|pe ncil|lápiz|you write with it|escribes con él
win dow|closed vowel-team|wi ndow|ventana|you look outside through it|miras afuera por ella
`),
  "2-3": syl(`
gar den|r-controlled closed|ga rden|jardín|a place where you grow plants|un lugar donde cultivas plantas
win ter|closed r-controlled|wi nter|invierno|the coldest season|la estación más fría
tur tle|r-controlled consonant-le|tu rtle|tortuga|a slow animal with a shell|un animal lento con caparazón
spi der|open r-controlled|spid er|araña|an animal with eight legs that spins a web|un animal de ocho patas que teje una red
pa per|open r-controlled|pap er|papel|you write or draw on it|escribes o dibujas en él
ro bot|open closed|rob ot|robot|a machine that does a job|una máquina que hace un trabajo
can dle|closed consonant-le|ca ndle|vela|you light it on a birthday cake|la enciendes en un pastel de cumpleaños
rock et|closed closed|ro cket|cohete|it flies into space|vuela al espacio
mar ket|r-controlled closed|ma rket|mercado|a place to buy food|un lugar para comprar comida
mu sic|open closed|mus ic|música|sounds you sing and dance to|sonidos para cantar y bailar
`),
};
