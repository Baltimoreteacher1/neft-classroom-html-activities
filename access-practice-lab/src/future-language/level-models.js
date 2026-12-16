// Future Language Lab — model answers written for each WIDA level band (see level-supports.js).
// l12 = Levels 1–2 (short, simple), l34 = Levels 3–4, l56 = Levels 5–6 (uses an academic connector).
// tools/future-language-levels.test.mjs scores every model with the mission's own engine.
// `sim` (simulation missions) names the slider settings a model describes; the test reruns the model at them.
// ES-REVIEW: Spanish is machine-assisted and needs native review.

export const LEVEL_MODELS = Object.freeze({
  "wk-sunny-garden": {
    "l12": {
      "en": "Put the seed in the sun. Make a path for friends.",
      "es": "Pon la semilla al sol. Haz un camino para los amigos."
    },
    "l34": {
      "en": "Pepita puts the seed in the sunny spot so it can grow. Then she makes a wide path so friends can walk to it.",
      "es": "Pepita pone la semilla en el lugar soleado para que pueda crecer. Luego hace un camino ancho para que sus amigos puedan caminar hasta allí."
    },
    "l56": {
      "en": "Pepita puts the seed in the sunny spot so it can grow. Also, she makes a wide path so every friend can walk to it. It has a ramp, so everyone can come.",
      "es": "Pepita pone la semilla en el lugar soleado para que pueda crecer. También hace un camino ancho para que cada amigo pueda caminar hasta allí. Tiene una rampa, así que todos pueden llegar."
    }
  },
  "sk-water-sun-plant": {
    "sim": {
      "water": 60,
      "sun": 70
    },
    "l12": {
      "en": "The plant grew tall. It got water and sun.",
      "es": "La planta creció alta. Recibió agua y sol."
    },
    "l34": {
      "en": "The plant grew tall because it got water to drink and sun to help it. When I moved the sliders, the flower bloomed.",
      "es": "La planta creció alta porque recibió agua para beber y sol para ayudarla. Cuando moví los controles, la flor se abrió."
    },
    "l56": {
      "en": "When I moved the sliders, the sprout got more water and more sunlight, so it grew tall and the flower bloomed. The plant grew because it needs both water and sun.",
      "es": "Cuando moví los controles, el brote recibió más agua y más luz del sol, así que creció alto y la flor se abrió. La planta creció porque necesita agua y sol."
    }
  },
  "ek-lost-teddy": {
    "l12": {
      "en": "Your hat is red. Look on the bench.",
      "es": "Tu gorro es rojo. Mira en el banco."
    },
    "l34": {
      "en": "Bear, your hat is red and it is on the bench. Look on the bench and you will find it.",
      "es": "Oso, tu gorro es rojo y está en el banco. Mira en el banco y lo encontrarás."
    },
    "l56": {
      "en": "Bear, your hat is red, not blue. Also, it is on the bench, so please look there and you will find it.",
      "es": "Oso, tu gorro es rojo, no azul. También está en el banco, así que por favor mira allí y lo encontrarás."
    }
  },
  "vk-hello-school": {
    "l12": {
      "en": "Hi! I like to read at school.",
      "es": "¡Hola! Me gusta leer en la escuela."
    },
    "l34": {
      "en": "Hello! My favorite spot at school is the art room. I like to paint there because it is fun.",
      "es": "¡Hola! Mi lugar favorito de la escuela es el salón de arte. Me gusta pintar allí porque es divertido."
    },
    "l56": {
      "en": "Hello! My favorite spot at school is the library, and I like to read books there. Also, I love to learn new words with my friends.",
      "es": "¡Hola! Mi lugar favorito de la escuela es la biblioteca, y me gusta leer libros allí. También me encanta aprender palabras nuevas con mis amigos."
    }
  },
  "dk-sunny-picnic": {
    "l12": {
      "en": "We had a picnic. Rain came. We went inside.",
      "es": "Hicimos un picnic. Llegó la lluvia. Entramos a la casa."
    },
    "l34": {
      "en": "First, we packed food for a picnic. Next, rain fell, so we went inside on the porch. Finally, we ate and had fun.",
      "es": "Primero, empacamos comida para un picnic. Luego, cayó lluvia, así que entramos al porche. Al final, comimos y nos divertimos."
    },
    "l56": {
      "en": "First, we packed food and went to the picnic. Next, dark clouds came and rain fell, so everything got wet. Then we ran home, and at the end we ate inside and felt happy.",
      "es": "Primero, empacamos comida y fuimos al picnic. Luego, llegaron nubes oscuras y cayó lluvia, así que todo se mojó. Después corrimos a casa y, al final, comimos adentro y nos sentimos felices."
    }
  },
  "ck-class-pet": {
    "l12": {
      "en": "I pick the book nook. Friends can share.",
      "es": "Elijo el rincón de libros. Los amigos pueden compartir."
    },
    "l34": {
      "en": "I pick the book nook because it is calm and we can read together. Friends can share the books by taking turns.",
      "es": "Elijo el rincón de libros porque es tranquilo y podemos leer juntos. Los amigos pueden compartir los libros por turnos."
    },
    "l56": {
      "en": "I think we should pick the book nook because it is calm, so friends can read together. Friends can share by taking turns, and everyone can learn.",
      "es": "Creo que debemos elegir el rincón de libros porque es tranquilo, así que los amigos pueden leer juntos. Pueden compartir por turnos y todos pueden aprender."
    }
  },
  "w1-school-garden": {
    "l12": {
      "en": "Put the garden in the sun. Add a ramp for everyone.",
      "es": "Pon el huerto al sol. Agrega una rampa para todos."
    },
    "l34": {
      "en": "Put the garden in the sunny spot because plants need light to grow. Add a smooth path so everyone can help water.",
      "es": "Pon el huerto en el lugar soleado porque las plantas necesitan luz para crecer. Agrega un camino liso para que todos puedan ayudar a regar."
    },
    "l56": {
      "en": "First, put the garden in the sunny spot on the south side, because plants need sunlight to grow. Then add a wide, smooth path so everyone, even a student in a wheelchair, can help water the plants.",
      "es": "Primero, pon el huerto en el lugar soleado del lado sur, porque las plantas necesitan luz del sol para crecer. Luego agrega un camino ancho y liso para que todos, incluso un estudiante en silla de ruedas, puedan ayudar a regar las plantas."
    }
  },
  "s1-sun-water-lab": {
    "sim": {
      "water": 60,
      "sun": 70
    },
    "l12": {
      "en": "The plant got water and sun. It grew.",
      "es": "La planta recibió agua y sol. Creció."
    },
    "l34": {
      "en": "When I gave the plant water and sun, it grew tall because the roots drink water and the leaves use light.",
      "es": "Cuando le di agua y sol a la planta, creció alta porque las raíces beben agua y las hojas usan la luz."
    },
    "l56": {
      "en": "When I gave the sunflower more water and sunlight, it grew tall and bloomed. The roots take in water and the leaves use light, so the plant can make food and grow.",
      "es": "Cuando le di más agua y luz del sol al girasol, creció alto y floreció. Las raíces absorben agua y las hojas usan la luz, así que la planta puede producir alimento y crecer."
    }
  },
  "e1-build-tower": {
    "l12": {
      "en": "Put the big block on the bottom. It will stand.",
      "es": "Pon el bloque grande abajo. Se va a sostener."
    },
    "l34": {
      "en": "Put the big block on the bottom and the small block on top because a wide base is strong. Then the tower will not fall.",
      "es": "Pon el bloque grande abajo y el bloque pequeño arriba porque una base ancha es fuerte. Así la torre no se caerá."
    },
    "l56": {
      "en": "First, switch the blocks: put the big, wide block on the bottom and the tiny block on top. This is because a wide base can hold the weight, so the tower will stand steady and not fall.",
      "es": "Primero, cambia los bloques: pon el bloque grande y ancho abajo y el bloque pequeño arriba. Esto es porque una base ancha puede sostener el peso, así que la torre se mantendrá firme y no se caerá."
    }
  },
  "v1-animal-fact": {
    "l12": {
      "en": "A frog lives in a pond. It can jump.",
      "es": "Una rana vive en un estanque. Puede saltar."
    },
    "l34": {
      "en": "A frog lives in a pond near the water. It can jump to stay safe and it can catch bugs to eat.",
      "es": "Una rana vive en un estanque cerca del agua. Puede saltar para estar a salvo y puede atrapar insectos para comer."
    },
    "l56": {
      "en": "A frog lives in a pond, so it stays near the water. It has strong back legs, so it can jump away to stay safe. Also, it can catch bugs to eat.",
      "es": "Una rana vive en un estanque, así que se queda cerca del agua. Tiene patas traseras fuertes, así que puede saltar para estar a salvo. También puede atrapar insectos para comer."
    }
  },
  "d1-lost-kite": {
    "l12": {
      "en": "Wind blew the kite. A friend helped.",
      "es": "El viento sopló la cometa. Un amigo ayudó."
    },
    "l34": {
      "en": "First, Mia flew her kite high in the park. Next, the wind blew it and it got stuck in a tree, but her friend helped her get it down. Finally, the kite was safe, so she was happy.",
      "es": "Primero, Mia hizo volar su cometa en el parque. Luego, el viento la sopló y se quedó atorada en un árbol, pero su amiga la ayudó a bajarla. Al final, la cometa estaba a salvo, así que ella estaba feliz."
    },
    "l56": {
      "en": "First, Mia flew her kite high in the park. Next, a strong wind blew the string and the kite got stuck in a tree, but her friends worked together to help. Finally, they got it down and the kite was safe, so Mia felt happy.",
      "es": "Primero, Mia hizo volar su cometa bien alto en el parque. Luego, un viento fuerte sopló el hilo y la cometa se atoró en un árbol, pero sus amigos trabajaron juntos para ayudar. Al final, la bajaron y la cometa estaba a salvo, así que Mia se sintió feliz."
    }
  },
  "c1-playground-pick": {
    "l12": {
      "en": "I pick the swings. Kids can play.",
      "es": "Elijo los columpios. Los niños pueden jugar."
    },
    "l34": {
      "en": "I think we should pick the swings because kids can play and it is safe. To stay cool in the sun, we can build a shade.",
      "es": "Creo que debemos elegir los columpios porque los niños pueden jugar y es seguro. Para estar frescos bajo el sol, podemos construir una sombra."
    },
    "l56": {
      "en": "I think we should pick a shade sail because it helps everyone stay cool and safe in the sun. Friends can play or draw with chalk under it, so more kids can join. To stay cool in the sun, we can also drink water.",
      "es": "Creo que debemos elegir un toldo de sombra porque ayuda a todos a estar frescos y seguros bajo el sol. Los amigos pueden jugar o dibujar con tiza debajo, así que más niños pueden participar. Para estar frescos bajo el sol, también podemos tomar agua."
    }
  },
  "w23-reef-rescue": {
    "l12": {
      "en": "First, put the sensor in the water. Next, protect the coral.",
      "es": "Primero, pon el sensor en el agua. Luego, protege el coral."
    },
    "l34": {
      "en": "First, put the temperature sensor in the water to check if it is warm. Next, protect the coral from boat anchors so it stays safe.",
      "es": "Primero, pon el sensor de temperatura en el agua para revisar si está caliente. Luego, protege el coral de las anclas de los barcos para que esté a salvo."
    },
    "l56": {
      "en": "First, put the temperature sensor in the water to measure if it is too warm, because heat can hurt the coral. Next, protect the coral from boat anchors by making a safe zone. Also, tell Dr. Lin if the water gets hotter.",
      "es": "Primero, pon el sensor de temperatura en el agua para medir si está demasiado caliente, porque el calor puede dañar el coral. Luego, protege el coral de las anclas de los barcos creando una zona segura. También, avisa a la Dra. Lin si el agua se calienta más."
    }
  },
  "s23-shade-playground": {
    "sim": {
      "shade": 70,
      "reflect": 50
    },
    "l12": {
      "en": "I added shade trees and light paint. It got cooler.",
      "es": "Agregué árboles de sombra y pintura clara. Se enfrió."
    },
    "l34": {
      "en": "When I added shade trees and light paint, the playground got cooler because the trees block the sun and light colors reflect it. The temperature dropped to 87 degrees.",
      "es": "Cuando agregué árboles de sombra y pintura clara, el patio se enfrió porque los árboles bloquean el sol y los colores claros lo reflejan. La temperatura bajó a 87 grados."
    },
    "l56": {
      "en": "When I added shade trees and light paint, the playground got cooler. The trees block the sun, so the shade keeps the ground from heating up, and light paint reflects sunlight because it does not absorb as much heat. As a result, the temperature dropped to 87 degrees.",
      "es": "Cuando agregué árboles de sombra y pintura clara, el patio se enfrió. Los árboles bloquean el sol, así que la sombra evita que el suelo se caliente, y la pintura clara refleja la luz del sol porque no absorbe tanto calor. Como resultado, la temperatura bajó a 87 grados."
    }
  },
  "e23-bridge-helper": {
    "l12": {
      "en": "Fold the paper. It will hold cars.",
      "es": "Dobla el papel. Va a sostener los carros."
    },
    "l34": {
      "en": "Actually, we should fold the paper instead of using flat paper because a folded bridge is stronger and can hold the toy cars.",
      "es": "En realidad, deberíamos doblar el papel en lugar de usarlo plano porque un puente doblado es más fuerte y puede sostener los carritos."
    },
    "l56": {
      "en": "Actually, Sam, I think we should fold the paper into a fan instead of leaving it flat. The folds make a stronger shape, so the bridge can support the weight of the toy cars. First, we can test it with one car, and then add more.",
      "es": "En realidad, Sam, creo que deberíamos doblar el papel como un abanico en lugar de dejarlo plano. Los dobleces forman una figura más fuerte, así que el puente puede soportar el peso de los carritos. Primero, podemos probarlo con un carrito y luego agregar más."
    }
  },
  "v23-school-guide": {
    "l12": {
      "en": "Welcome to the library. You can read books.",
      "es": "Bienvenido a la biblioteca. Puedes leer libros."
    },
    "l34": {
      "en": "Welcome to the library. First, you can read books. Also, you can sit with friends because it is calm and fun.",
      "es": "Bienvenido a la biblioteca. Primero, puedes leer libros. También puedes sentarte con amigos porque es tranquila y divertida."
    },
    "l56": {
      "en": "Welcome to the library. First, you can read books and learn new things. Also, I love this room because it is calm, so friends can study together. Next, you can ask the librarian for help.",
      "es": "Bienvenido a la biblioteca. Primero, puedes leer libros y aprender cosas nuevas. También me encanta este salón porque es tranquilo, así que los amigos pueden estudiar juntos. Luego, puedes pedir ayuda a la bibliotecaria."
    }
  },
  "d23-garden-mystery": {
    "l12": {
      "en": "We saw footprints. A bunny ate the strawberries.",
      "es": "Vimos huellas. Un conejito se comió las fresas."
    },
    "l34": {
      "en": "First, we noticed small footprints near the strawberries. Next, we searched, but we only saw tracks. Finally, we found a bunny, so we built a fence to keep the garden safe.",
      "es": "Primero, notamos huellas pequeñas cerca de las fresas. Luego, buscamos, pero solo vimos rastros. Al final, encontramos un conejito, así que construimos una cerca para proteger el jardín."
    },
    "l56": {
      "en": "First, we noticed that some strawberries were missing and saw small footprints in the soil. Next, we looked for more clues, but the tracks led to a hole under the fence. Then we found a bunny, so we solved the mystery and put up a fence to share the garden safely.",
      "es": "Primero, notamos que faltaban algunas fresas y vimos huellas pequeñas en la tierra. Luego, buscamos más pistas, pero los rastros llevaban a un hoyo debajo de la cerca. Después encontramos un conejito, así que resolvimos el misterio y pusimos una cerca para compartir el jardín de forma segura."
    }
  },
  "c23-library-corner": {
    "l12": {
      "en": "I recommend a bench. People can rest.",
      "es": "Recomiendo una banca. La gente puede descansar."
    },
    "l34": {
      "en": "I recommend a flower garden because bees and butterflies like flowers. To keep shoes dry in the rain, we can add a stone path.",
      "es": "Recomiendo un jardín de flores porque a las abejas y las mariposas les gustan las flores. Para mantener los zapatos secos con la lluvia, podemos agregar un camino de piedra."
    },
    "l56": {
      "en": "I recommend a tree for shade and a bench because neighbors can rest in the cool shade. I think that is good for everyone, so more people will use the park. To keep shoes dry in the rain, we can also add a stone path.",
      "es": "Recomiendo un árbol para dar sombra y una banca porque los vecinos pueden descansar en la sombra fresca. Creo que eso es bueno para todos, así que más personas usarán el parque. Para mantener los zapatos secos con la lluvia, también podemos agregar un camino de piedra."
    }
  },
  "ek-rainy-boots": {
    "l12": {
      "en": "It is rainy. Wear your boots.",
      "es": "Está lloviendo. Ponte tus botas."
    },
    "l34": {
      "en": "It is rainy and there are puddles, so wear your boots. Your feet will stay dry.",
      "es": "Está lloviendo y hay charcos, así que ponte tus botas. Tus pies se quedarán secos."
    },
    "l56": {
      "en": "Frog, it is rainy today, so the ground is wet and there are puddles. Also, wear your boots and a raincoat because sandals will get wet.",
      "es": "Rana, hoy está lloviendo, así que el suelo está mojado y hay charcos. También ponte tus botas y un impermeable porque las sandalias se van a mojar."
    }
  },
  "dk-bubble-day": {
    "l12": {
      "en": "I blew a bubble. It popped.",
      "es": "Soplé una burbuja. Se reventó."
    },
    "l34": {
      "en": "First, I blew a big bubble. Next, it floated up in the sky. Finally, it popped and I laughed.",
      "es": "Primero, soplé una burbuja grande. Luego, flotó hacia el cielo. Al final, se reventó y me reí."
    },
    "l56": {
      "en": "First, I blew a big bubble and it grew bigger. Next, the wind lifted it high into the sky, and it floated up. Then it popped, and at the end I laughed and wanted to blow again.",
      "es": "Primero, soplé una burbuja grande y se hizo más grande. Luego, el viento la levantó hacia el cielo y flotó hacia arriba. Después se reventó y, al final, me reí y quise soplar otra vez."
    }
  },
  "ck-walk-pick": {
    "l12": {
      "en": "I pick the pond. We can feed ducks.",
      "es": "Elijo el estanque. Podemos darles de comer a los patos."
    },
    "l34": {
      "en": "I pick the duck pond because it is fun to feed the ducks. We can help tired friends by walking slowly and resting.",
      "es": "Elijo el estanque de patos porque es divertido darles de comer a los patos. Podemos ayudar a los amigos cansados caminando despacio y descansando."
    },
    "l56": {
      "en": "I think we should pick the pond because we can feed the ducks together. It is a good place to rest, so tired friends can sit and watch. We can also help them by walking slowly.",
      "es": "Creo que debemos elegir el estanque porque podemos darles de comer a los patos juntos. Es un buen lugar para descansar, así que los amigos cansados pueden sentarse y mirar. También podemos ayudarlos caminando despacio."
    }
  },
  "e1-melting-ice": {
    "l12": {
      "en": "The ice melted. The sun is hot.",
      "es": "El hielo se derritió. El sol está caliente."
    },
    "l34": {
      "en": "The ice melted because the sun is hot, so it turned into water.",
      "es": "El hielo se derritió porque el sol está caliente, así que se convirtió en agua."
    },
    "l56": {
      "en": "Mia, your ice cube melted. When ice gets warm from the sunny step, it turns into water, so you see a puddle. The ice did not disappear because the heat changed it into liquid.",
      "es": "Mia, tu cubo de hielo se derritió. Cuando el hielo se calienta en el escalón soleado, se convierte en agua, así que ves un charco. El hielo no desapareció porque el calor lo cambió a líquido."
    }
  },
  "d1-sleepy-bear": {
    "l12": {
      "en": "Bear slept in the cave. Then he ate.",
      "es": "Oso durmió en la cueva. Luego comió."
    },
    "l34": {
      "en": "First, Bear slept in his cave all winter. Next, spring came and the sun was warm, but Bear woke up hungry. Finally, Bear found berries, so he ate and was happy.",
      "es": "Primero, Oso durmió en su cueva todo el invierno. Luego, llegó la primavera y el sol estaba cálido, pero Oso despertó con hambre. Al final, Oso encontró moras, así que comió y estuvo feliz."
    },
    "l56": {
      "en": "First, Bear slept in his cave through the long, cold winter. Next, the warm spring sun woke him up, but his tummy was empty and he was very hungry. Then he found berries and honey, so at the end he ate and felt happy.",
      "es": "Primero, Oso durmió en su cueva durante el largo y frío invierno. Luego, el cálido sol de primavera lo despertó, pero su pancita estaba vacía y tenía mucha hambre. Después encontró moras y miel, así que al final comió y se sintió feliz."
    }
  },
  "c1-read-aloud": {
    "l12": {
      "en": "I pick the space book. It is fun.",
      "es": "Elijo el libro del espacio. Es divertido."
    },
    "l34": {
      "en": "I think we should pick the space book because it has fun pictures and we can learn about planets. To help everyone see, we can hold up the pictures.",
      "es": "Creo que debemos elegir el libro del espacio porque tiene dibujos divertidos y podemos aprender sobre los planetas. Para ayudar a todos a ver, podemos levantar los dibujos."
    },
    "l56": {
      "en": "I think we should pick the book about space because we can learn about planets and stars. The pictures are big, so everyone can see and listen. To help everyone see, we can sit in a circle and hold the book up high.",
      "es": "Creo que debemos elegir el libro sobre el espacio porque podemos aprender sobre los planetas y las estrellas. Los dibujos son grandes, así que todos pueden ver y escuchar. Para ayudar a todos a ver, podemos sentarnos en círculo y sostener el libro en alto."
    }
  },
  "e23-recycling-sort": {
    "l12": {
      "en": "Actually, the plastic bottle goes in the plastic bin because we recycle it.",
      "es": "En realidad, la botella de plástico va en el bote de plástico porque la reciclamos."
    },
    "l34": {
      "en": "Actually, Nia, the bottle goes in the plastic bin, not the paper bin. We sort because plastic is a different material, so it can be recycled.",
      "es": "En realidad, Nia, la botella va en el bote de plástico, no en el de papel. Separamos porque el plástico es otro material, así que se puede reciclar."
    },
    "l56": {
      "en": "Actually, Nia, the bottle should go in the plastic bin instead of the paper bin. We sort because plastic is a different material, so it can be recycled. When we separate it, the plastic can be made into something new.",
      "es": "En realidad, Nia, la botella debe ir en el bote de plástico en vez del de papel. Separamos porque el plástico es un material diferente, así que se puede reciclar. Cuando lo separamos, el plástico se puede convertir en algo nuevo."
    }
  },
  "d23-new-friend": {
    "l12": {
      "en": "First, Omar is new and shy. Then a friend asks him to play.",
      "es": "Primero, Omar es nuevo y tímido. Luego un amigo lo invita a jugar."
    },
    "l34": {
      "en": "First, Omar felt shy and alone because he was new at school. Next, he wanted to play, but he was nervous. Finally, a friend asked him to join the game, so he smiled.",
      "es": "Primero, Omar se sintió tímido y solo porque era nuevo en la escuela. Luego quería jugar, pero estaba nervioso. Finalmente, un amigo le pidió que se uniera al juego, así que sonrió."
    },
    "l56": {
      "en": "First, Omar felt shy and alone because he was new at school and did not know anyone. Next, he wanted to play with the other kids, but he was too nervous to ask. Finally, a friend invited him to join the game, so Omar smiled and they played together.",
      "es": "Primero, Omar se sintió tímido y solo porque era nuevo en la escuela y no conocía a nadie. Luego quería jugar con los otros niños, pero estaba demasiado nervioso para pedirlo. Finalmente, un amigo lo invitó a unirse al juego, así que Omar sonrió y jugaron juntos."
    }
  },
  "c23-safe-way-school": {
    "l12": {
      "en": "I recommend the bus because it is safe. Far families can ride too.",
      "es": "Recomiendo el autobús porque es seguro. Las familias lejanas también pueden ir."
    },
    "l34": {
      "en": "I recommend walking with an adult because it is safe and good exercise. To include families who live far away, we can also have a bus, so everyone can come.",
      "es": "Recomiendo caminar con un adulto porque es seguro y buen ejercicio. Para incluir a las familias que viven lejos, también podemos tener un autobús, así que todos pueden venir."
    },
    "l56": {
      "en": "I think we should walk together with an adult because it is safe and gives us exercise. However, some families live far away, so the best way is to include a bus too. Then everyone can get to school safely.",
      "es": "Creo que debemos caminar juntos con un adulto porque es seguro y nos da ejercicio. Sin embargo, algunas familias viven lejos, así que lo mejor es incluir también un autobús. Así todos pueden llegar a la escuela de manera segura."
    }
  },
  "w35-neighborhood-garden": {
    "l12": {
      "en": "Put the garden in the sunny clearing. We need a smooth path for everyone.",
      "es": "Pongan el jardín en el claro soleado. Necesitamos un camino liso para todos."
    },
    "l34": {
      "en": "We should place the garden in the sunny south clearing because plants need seven hours of sun. To make it accessible for everyone, we need a wide, smooth path so that wheelchairs can get in.",
      "es": "Debemos poner el jardín en el claro soleado del sur porque las plantas necesitan siete horas de sol. Para que sea accesible para todos, necesitamos un camino ancho y liso para que entren las sillas de ruedas."
    },
    "l56": {
      "en": "We should place the garden in the south clearing because it gets seven hours of sunlight, which plants need to grow. Therefore, this site is better than the shady spots. To make it accessible for everyone, we need a wide, smooth path and a ramp so that wheelchairs can reach the beds.",
      "es": "Debemos poner el jardín en el claro del sur porque recibe siete horas de luz solar, que las plantas necesitan para crecer. Por lo tanto, este lugar es mejor que los lugares con sombra. Para que sea accesible para todos, necesitamos un camino ancho y liso y una rampa para que las sillas de ruedas lleguen a los huertos."
    }
  },
  "w35-ocean-station": {
    "l12": {
      "en": "First, deploy a sensor to measure the warm water. Next, protect the coral.",
      "es": "Primero, coloquen un sensor para medir el agua tibia. Luego, protejan el coral."
    },
    "l34": {
      "en": "First, the crew should deploy a sensor buoy to measure the water temperature. Next, we must protect the coral by setting a safe zone, so boats stay away.",
      "es": "Primero, la tripulación debe colocar una boya con sensor para medir la temperatura del agua. Luego, debemos proteger el coral con una zona segura, así los barcos se mantienen lejos."
    },
    "l56": {
      "en": "First, the crew should deploy a sensor buoy to measure and track the water temperature, because warm water is damaging the coral. Next, we must protect the reef by marking a safe zone and using an anchor, not a boat, so nothing else hurts it. In addition, the data will show when the heat is too high.",
      "es": "Primero, la tripulación debe colocar una boya con sensor para medir y registrar la temperatura del agua, porque el agua tibia está dañando el coral. Luego, debemos proteger el arrecife marcando una zona segura y usando un ancla, no un barco, para que nada más lo dañe. Además, los datos mostrarán cuándo el calor es demasiado alto."
    }
  },
  "s35-plant-lab": {
    "sim": {
      "water": 60,
      "sun": 70
    },
    "l12": {
      "en": "I gave the plant water and sunlight. It grew tall.",
      "es": "Le di agua y luz del sol a la planta. Creció mucho."
    },
    "l34": {
      "en": "When I changed water to 60% and sunlight to 70%, the plant grew to 26 cm because the roots had enough water and the leaves got enough light.",
      "es": "Cuando cambié el agua a 60% y la luz a 70%, la planta creció a 26 cm porque las raíces tenían suficiente agua y las hojas recibieron suficiente luz."
    },
    "l56": {
      "en": "When I changed water to 60% and sunlight to 70%, the plant grew to 26 cm because the roots had enough moisture and the leaves got enough light energy. If I overwater it, the roots cannot get air, and if the plant is too dry, it stops growing. Therefore, balance causes the healthiest growth.",
      "es": "Cuando cambié el agua a 60% y la luz del sol a 70%, la planta creció a 26 cm porque las raíces tenían suficiente humedad y las hojas recibieron suficiente energía de la luz. Si le pongo demasiada agua, las raíces no reciben aire, y si está muy seca, deja de crecer. Por lo tanto, el equilibrio causa el crecimiento más sano."
    }
  },
  "s35-cool-playground": {
    "sim": {
      "shade": 70,
      "reflect": 50
    },
    "l12": {
      "en": "Shade and a light surface made the playground cooler. It is 87 degrees.",
      "es": "La sombra y una superficie clara enfriaron el patio. Hay 87 grados."
    },
    "l34": {
      "en": "Adding 70% shade and 50% light surface lowered the temperature to 87°F because the canopy blocks the sun and the lighter paint reflects heat.",
      "es": "Agregar 70% de sombra y 50% de superficie clara bajó la temperatura a 87°F porque el toldo bloquea el sol y la pintura más clara refleja el calor."
    },
    "l56": {
      "en": "Adding 70% shade and 50% light surface lowered the temperature to 87°F, because the canopy and trees block sunlight and the lighter paint reflects heat instead of absorbing it. As a result, the surface cools by about 27 degrees and is safe for recess. Shade cover worked best, so I would add it first.",
      "es": "Agregar 70% de sombra y 50% de superficie clara bajó la temperatura a 87°F, porque el toldo y los árboles bloquean la luz del sol y la pintura más clara refleja el calor en lugar de absorberlo. Como resultado, la superficie se enfría unos 27 grados y es segura para el recreo. La sombra funcionó mejor, así que la agregaría primero."
    }
  },
  "e35-science-fair-repair": {
    "l12": {
      "en": "Wait, I meant fold the paper. Folded paper is strong.",
      "es": "Espera, quise decir doblar el papel. El papel doblado es fuerte."
    },
    "l34": {
      "en": "Actually, Sam, I meant we should fold the paper into triangles instead of leaving it flat, because folded paper is stronger and can hold more weight.",
      "es": "En realidad, Sam, quise decir que debemos doblar el papel en triángulos en vez de dejarlo plano, porque el papel doblado es más fuerte y puede sostener más peso."
    },
    "l56": {
      "en": "Actually, Sam, I meant we should fold the paper into an accordion of triangles instead of leaving it flat, because flat paper bends right away. Therefore, the folded ridges spread the weight and support more coins. Please clarify the plan before you build.",
      "es": "En realidad, Sam, quise decir que debemos doblar el papel como acordeón de triángulos en vez de dejarlo plano, porque el papel plano se dobla de inmediato. Por lo tanto, los pliegues reparten el peso y sostienen más monedas. Por favor, aclara el plan antes de construir."
    }
  },
  "e35-library-helper": {
    "l12": {
      "en": "In autumn, monarchs go south to Mexico. It is warmer there.",
      "es": "En otoño, las monarca van al sur, a México. Allí hace más calor."
    },
    "l34": {
      "en": "In autumn, monarch butterflies migrate south to a warmer forest in Mexico because the winter in the north is too cold, and they need food to survive.",
      "es": "En otoño, las mariposas monarca migran al sur hacia un bosque más cálido en México porque el invierno en el norte es muy frío y necesitan alimento para sobrevivir."
    },
    "l56": {
      "en": "In autumn, monarch butterflies migrate south to the warm forests of Mexico. For example, they fly thousands of miles because the cold winter would freeze them and there would be no food. This shows that migration helps them survive until spring.",
      "es": "En otoño, las mariposas monarca migran al sur hacia los bosques cálidos de México. Por ejemplo, vuelan miles de millas porque el invierno frío las congelaría y no habría comida. Esto muestra que la migración les ayuda a sobrevivir hasta la primavera."
    }
  },
  "v35-neighborhood-audio-guide": {
    "l12": {
      "en": "Welcome to the school library. You can read here. It is fun.",
      "es": "Bienvenidos a la biblioteca de la escuela. Aquí puedes leer. Es divertido."
    },
    "l34": {
      "en": "Welcome to our school library. First, you can see many books. Also, people come here to read and learn. I recommend it because it is quiet and helpful.",
      "es": "Bienvenidos a nuestra biblioteca. Primero, puedes ver muchos libros. También, la gente viene a leer y a aprender. La recomiendo porque es tranquila y útil."
    },
    "l56": {
      "en": "Welcome to our school library, a quiet room in the middle of the school. First, you can see shelves full of books, and next to them are comfortable chairs. In addition, students come here to read, learn, and work together. I recommend that you visit because it is helpful and important for every student.",
      "es": "Bienvenidos a nuestra biblioteca, un salón tranquilo en el centro de la escuela. Primero, puedes ver estantes llenos de libros y, junto a ellos, sillas cómodas. Además, los estudiantes vienen a leer, aprender y trabajar juntos. Te recomiendo visitarla porque es útil e importante para todos los estudiantes."
    }
  },
  "v35-weather-reporter": {
    "l12": {
      "en": "Today's forecast shows rain and wind. Bring an umbrella.",
      "es": "El pronóstico de hoy muestra lluvia y viento. Traigan un paraguas."
    },
    "l34": {
      "en": "Today's forecast shows heavy rain and strong wind before dismissal. Because the ground will be wet, students should wear a coat and bring an umbrella.",
      "es": "El pronóstico de hoy muestra lluvia fuerte y viento fuerte antes de la salida. Como el suelo estará mojado, los estudiantes deben usar abrigo y llevar paraguas."
    },
    "l56": {
      "en": "Today's forecast shows heavy rain and gusty wind moving in before dismissal. Since a storm is coming, students and families should wear a coat, bring an umbrella, and be careful on wet sidewalks. In addition, please prepare now so everyone stays safe.",
      "es": "El pronóstico de hoy muestra lluvia fuerte y vientos con ráfagas antes de la salida. Como viene una tormenta, los estudiantes y las familias deben usar abrigo, llevar paraguas y tener cuidado en las aceras mojadas. Además, prepárense ahora para que todos estén seguros."
    }
  },
  "d35-lost-compass": {
    "l12": {
      "en": "First, the compass broke in the fog. Finally, they found the way home.",
      "es": "Primero, la brújula se rompió en la niebla. Finalmente, encontraron el camino a casa."
    },
    "l34": {
      "en": "First, two friends walked into the dark forest. Suddenly, the compass spun because it broke, but they were lost in the fog. Finally, they noticed a light, so they found the way home.",
      "es": "Primero, dos amigos caminaron por el bosque oscuro. De repente, la brújula giró porque se rompió, pero ellos estaban perdidos en la niebla. Finalmente, vieron una luz, así que encontraron el camino a casa."
    },
    "l56": {
      "en": "First, two friends walked into the dark forest as the fog rolled in. Suddenly, the compass spun wildly because it broke, but they were lost and stuck with no path. Finally, one friend noticed a light through the trees, so they followed it and reached home safe.",
      "es": "Primero, dos amigos caminaron por el bosque oscuro mientras llegaba la niebla. De repente, la brújula giró sin control porque se rompió, pero estaban perdidos y atrapados sin camino. Finalmente, uno de ellos vio una luz entre los árboles, así que la siguieron y llegaron a casa a salvo."
    }
  },
  "d35-time-capsule-story": {
    "l12": {
      "en": "The students dug a flowerbed. They found a box from 1995. Inside was a letter.",
      "es": "Los estudiantes cavaron un jardín. Encontraron una caja de 1995. Adentro había una carta."
    },
    "l34": {
      "en": "While the students were digging, they found a metal box from 1995. Inside, they saw a letter and a photo because it was a time capsule. Finally, they decided to share it at the museum.",
      "es": "Mientras los estudiantes cavaban, encontraron una caja de metal de 1995. Adentro vieron una carta y una foto porque era una cápsula del tiempo. Finalmente, decidieron compartirla en el museo."
    },
    "l56": {
      "en": "While the students were digging a new flowerbed, they found a rusty metal box from 1995. Inside, they saw a letter, a photo, and a map because it was a time capsule buried by kids long ago. Finally, they wrote a new note, added it to the box, and decided to share everything in a school display for the future.",
      "es": "Mientras los estudiantes cavaban un nuevo jardín, encontraron una caja de metal oxidada de 1995. Adentro vieron una carta, una foto y un mapa porque era una cápsula del tiempo enterrada por niños hace mucho. Finalmente, escribieron una nota nueva, la agregaron a la caja y decidieron compartir todo en una exhibición de la escuela para el futuro."
    }
  },
  "c35-vacant-lot-council": {
    "l12": {
      "en": "I recommend the garden. Kids and families can get fresh food.",
      "es": "Recomiendo el jardín. Los niños y las familias pueden tener comida fresca."
    },
    "l34": {
      "en": "I recommend the community garden because it gives families fresh food. This helps kids by giving them a safe place to learn, and we can add a drain for the rain.",
      "es": "Recomiendo el jardín comunitario porque da comida fresca a las familias. Esto ayuda a los niños porque tienen un lugar seguro para aprender, y podemos agregar un desagüe para la lluvia."
    },
    "l56": {
      "en": "I believe the best plan is the community garden because it gives families fresh food and shade from trees. For example, kids can learn in a safe place, and neighbors can share raised beds. To handle the rain puddles, we can also add a drain, which shows the plan can adapt.",
      "es": "Creo que el mejor plan es el jardín comunitario porque da comida fresca a las familias y sombra de los árboles. Por ejemplo, los niños pueden aprender en un lugar seguro y los vecinos pueden compartir camas elevadas. Para manejar los charcos de lluvia, también podemos agregar un desagüe, lo que muestra que el plan se puede adaptar."
    }
  },
  "c35-school-cafeteria": {
    "l12": {
      "en": "I propose sharing tables. It reduces food waste.",
      "es": "Propongo compartir mesas. Reduce el desperdicio de comida."
    },
    "l34": {
      "en": "I propose a share table because it reduces food waste and trash. To keep the lunch fast, we can add a sign and a helper, so the line moves quickly.",
      "es": "Propongo una mesa para compartir porque reduce el desperdicio de comida y la basura. Para mantener rápido el almuerzo, podemos poner un letrero y un ayudante, así la fila avanza rápido."
    },
    "l56": {
      "en": "I recommend a share table and compost bins because they reduce food waste and trash. For example, unopened food can go to a garden instead of the garbage. To keep the 22-minute lunch fast, we can add a clear sign and a helper, so the line stays quick and clean.",
      "es": "Recomiendo una mesa para compartir y botes de compostaje porque reducen el desperdicio de comida y la basura. Por ejemplo, la comida sin abrir puede ir a un huerto en vez de a la basura. Para mantener rápido el almuerzo de 22 minutos, podemos poner un letrero claro y un ayudante, así la fila se mantiene rápida y limpia."
    }
  },
  "w68-sustainable-city": {
    "l12": {
      "en": "Dark asphalt absorbs heat. The city needs trees and permeable roads.",
      "es": "El asfalto oscuro absorbe calor. La ciudad necesita árboles y calles permeables."
    },
    "l34": {
      "en": "Because dark asphalt absorbs heat, the district should plant trees for shade and install reflective roofs to cool the area. In addition, permeable pavement will drain rain water so it can soak in.",
      "es": "Debido a que el asfalto oscuro absorbe calor, el distrito debe plantar árboles para dar sombra e instalar techos reflectantes para enfriar la zona. Además, el pavimento permeable drenará el agua de lluvia para que se filtre."
    },
    "l56": {
      "en": "Because dark asphalt absorbs solar heat, the district should install a tree canopy for shade and reflective roofs to mitigate the heat. In addition, permeable pavement and bioswales will address stormwater because rain can soak into the ground instead of causing a flood. Consequently, the district becomes cooler and handles heavy storms better.",
      "es": "Debido a que el asfalto oscuro absorbe el calor solar, el distrito debe instalar un dosel de árboles para dar sombra y techos reflectantes para mitigar el calor. Además, el pavimento permeable y los biocanales abordarán el agua de tormenta porque la lluvia puede filtrarse en el suelo en lugar de causar una inundación. En consecuencia, el distrito se vuelve más fresco y resiste mejor las tormentas fuertes."
    }
  },
  "w68-lunar-habitat": {
    "l12": {
      "en": "Put the base near the sunny crater rim. Ice gives water. Use soil to shield it.",
      "es": "Pongan la base cerca del borde soleado del cráter. El hielo da agua. Usen suelo para protegerla."
    },
    "l34": {
      "en": "Based on the site data, the habitat should anchor near the crater rim because it gets sunlight for solar power and has water ice nearby. Furthermore, the crew must shield the base with regolith to protect against radiation.",
      "es": "Según los datos, el hábitat debe ubicarse cerca del borde del cráter porque recibe luz solar para la energía solar y tiene hielo de agua cerca. Además, la tripulación debe proteger la base con regolito para resistir la radiación."
    },
    "l56": {
      "en": "Based on the site data, the habitat should anchor near the crater rim because it receives sunlight about 86% of the time, which provides solar power, and nearby ice supplies water and oxygen. In addition, the crew must shield the base with about 2 meters of regolith to block radiation. Consequently, the crew can live safely and keep power on.",
      "es": "Según los datos, el hábitat debe ubicarse cerca del borde del cráter porque recibe luz solar cerca del 86% del tiempo, lo que da energía solar, y el hielo cercano suministra agua y oxígeno. Además, la tripulación debe proteger la base con unos 2 metros de regolito para bloquear la radiación. En consecuencia, la tripulación puede vivir con seguridad y mantener la energía."
    }
  },
  "s68-wetland-ecosystem": {
    "sim": {
      "wetland": 60,
      "runoff": 30
    },
    "l12": {
      "en": "More wetlands and less runoff gave more oxygen. The fish survive.",
      "es": "Más humedales y menos escorrentía dieron más oxígeno. Los peces sobreviven."
    },
    "l34": {
      "en": "As restored wetlands increased to 60% and runoff decreased to 30%, dissolved oxygen rose to 72%. Consequently, the fish population reached 147 because wetlands filter pollution and fish need oxygen.",
      "es": "Al aumentar los humedales restaurados a 60% y bajar la escorrentía a 30%, el oxígeno disuelto subió a 72%. En consecuencia, la población de peces llegó a 147 porque los humedales filtran la contaminación y los peces necesitan oxígeno."
    },
    "l56": {
      "en": "As restored wetlands increased to 60% and runoff decreased to 30%, dissolved oxygen rose to 72%. Consequently, the fish population reached 147 because marsh plants filter pollution and reduce the nutrients that use up oxygen. Therefore, a stable food web resulted, since fish can breathe and survive when the water is healthy.",
      "es": "Al aumentar los humedales restaurados a 60% y bajar la escorrentía a 30%, el oxígeno disuelto subió a 72%. En consecuencia, la población de peces llegó a 147 porque las plantas del pantano filtran la contaminación y reducen los nutrientes que gastan el oxígeno. Por lo tanto, resultó una red alimentaria estable, ya que los peces pueden respirar y sobrevivir cuando el agua está sana."
    }
  },
  "s68-energy-tradeoffs": {
    "sim": {
      "solar": 60,
      "storage": 40
    },
    "l12": {
      "en": "Solar cuts emissions, but we need battery storage at night.",
      "es": "La energía solar reduce emisiones, pero necesitamos baterías de noche."
    },
    "l34": {
      "en": "Although high solar cuts emissions, the grid also requires 40% battery storage to keep reliability at 88% at night. With 60% solar, this balance costs $64 million and cuts emissions by 51%.",
      "es": "Aunque mucha energía solar reduce emisiones, la red también requiere 40% de baterías para mantener 88% de confiabilidad de noche. Con 60% de energía solar, este equilibrio cuesta 64 millones de dólares y reduce las emisiones en 51%."
    },
    "l56": {
      "en": "Although high solar cuts emissions, the grid also requires 40% battery storage to keep reliability at 88% when the sun goes down at night. However, batteries add cost, so there is a trade-off. As a result, we must balance them. With 60% solar and 40% storage, the model reads sustainable and reliable for $64 million, and emissions fall by 51%.",
      "es": "Aunque mucha energía solar reduce emisiones, la red también requiere 40% de baterías para mantener 88% de confiabilidad cuando el sol se pone de noche. Sin embargo, las baterías aumentan el costo, así que hay un equilibrio entre ventajas y desventajas. Como resultado, debemos equilibrarlas. Con 60% de energía solar y 40% de baterías, el modelo indica un sistema sostenible y confiable por 64 millones de dólares, y las emisiones bajan un 51%."
    }
  },
  "e68-journalist-factcheck": {
    "l12": {
      "en": "One rainy day is small data. Rain can change sales. Check more shops.",
      "es": "Un día lluvioso son pocos datos. La lluvia puede cambiar las ventas. Revisa más tiendas."
    },
    "l34": {
      "en": "While I understand why you asked that owner, one rainy day is not enough evidence because weather can change sales. Before publishing, we should verify with more shops over a month.",
      "es": "Aunque entiendo por qué le preguntaste a ese dueño, un día lluvioso no es evidencia suficiente porque el clima puede cambiar las ventas. Antes de publicar, debemos verificar con más tiendas durante un mes."
    },
    "l56": {
      "en": "While I understand why you interviewed that owner, one rainy day is not enough evidence, because the weather could explain the drop in sales and a small sample cannot prove the bike lanes caused it. However, we should verify the claim before publishing. The evidence shows we need data from multiple shops over a month, so please revise the headline.",
      "es": "Aunque entiendo por qué entrevistaste a ese dueño, un día lluvioso no es evidencia suficiente, porque el clima podría explicar la caída de ventas y una muestra pequeña no puede probar que las ciclovías la causaron. Sin embargo, debemos verificar la afirmación antes de publicar. La evidencia muestra que necesitamos datos de varias tiendas durante un mes, así que por favor revisa el titular."
    }
  },
  "e68-historical-perspective": {
    "l12": {
      "en": "The pamphlet shows only the owner's side. Add workers' diaries to compare.",
      "es": "El folleto muestra solo el lado del dueño. Agreguemos los diarios de los obreros para comparar."
    },
    "l34": {
      "en": "Although the pamphlet is a real primary source, it only shows the owner's perspective because he wanted to promote his factory. On the other hand, adding workers' diaries allows visitors to compare both sides.",
      "es": "Aunque el folleto es una fuente primaria real, solo muestra la perspectiva del dueño porque quería promover su fábrica. Por otro lado, agregar los diarios de los obreros permite a los visitantes comparar ambos lados."
    },
    "l56": {
      "en": "Although the pamphlet is a real primary source, it only shows the owner's perspective because he wrote it to promote his factory, so it is one-sided and incomplete. On the other hand, adding workers' diaries and an inspector's letter allows visitors to compare multiple accounts side by side. However, a balanced exhibit lets us corroborate each claim.",
      "es": "Aunque el folleto es una fuente primaria real, solo muestra la perspectiva del dueño porque lo escribió para promover su fábrica, así que es parcial e incompleto. Por otro lado, agregar los diarios de los obreros y la carta de un inspector permite a los visitantes comparar varios relatos lado a lado. Sin embargo, una exhibición equilibrada nos permite corroborar cada afirmación."
    }
  },
  "v68-policy-pitch": {
    "l12": {
      "en": "I propose a longer recess. Students need time to play. A survey shows it helps.",
      "es": "Propongo un recreo más largo. Los estudiantes necesitan tiempo para jugar. Una encuesta muestra que ayuda."
    },
    "l34": {
      "en": "I propose a longer recess because students need time to move and focus. A survey shows that most students want it. Although some may worry about class time, ten extra minutes is small.",
      "es": "Propongo un recreo más largo porque los estudiantes necesitan tiempo para moverse y concentrarse. Una encuesta muestra que la mayoría de los estudiantes lo quiere. Aunque algunos se preocupen por el tiempo de clase, diez minutos más es poco."
    },
    "l56": {
      "en": "I propose adding ten minutes to recess because students need time to move and focus afterward. Evidence shows that most students in our survey want it, and the data also shows better attention. Although some may worry about losing class time, the schedule can still fit all lessons. Therefore, this change is a small cost for a clear benefit.",
      "es": "Propongo agregar diez minutos al recreo porque los estudiantes necesitan tiempo para moverse y concentrarse después. La evidencia muestra que la mayoría de los estudiantes de nuestra encuesta lo quiere, y los datos también muestran mejor atención. Aunque algunos se preocupen por perder tiempo de clase, el horario aún puede incluir todas las lecciones. Por lo tanto, este cambio es un costo pequeño para un beneficio claro."
    }
  },
  "v68-science-explainer": {
    "l12": {
      "en": "Cities stay warm because asphalt stores heat. Forests are cooler.",
      "es": "Las ciudades siguen calientes porque el asfalto guarda calor. Los bosques son más frescos."
    },
    "l34": {
      "en": "Cities stay warm at night because asphalt and concrete absorb heat during the day and release it slowly. In contrast, forests stay cool because trees give shade and water evaporates.",
      "es": "Las ciudades siguen calientes de noche porque el asfalto y el concreto absorben calor de día y lo liberan despacio. En contraste, los bosques se mantienen frescos porque los árboles dan sombra y el agua se evapora."
    },
    "l56": {
      "en": "Cities stay warm at night because roads, concrete, and buildings absorb heat during the day and store it, then release it slowly after sunset. In contrast, forests cool down quickly because trees provide shade and water evaporates from leaves and soil. As a result, the city can feel several degrees hotter than the woods.",
      "es": "Las ciudades siguen calientes de noche porque las calles, el concreto y los edificios absorben calor durante el día y lo almacenan, y luego lo liberan despacio después del atardecer. En contraste, los bosques se enfrían rápido porque los árboles dan sombra y el agua se evapora de las hojas y del suelo. Como resultado, la ciudad puede sentirse varios grados más caliente que el bosque."
    }
  },
  "d68-two-perspectives": {
    "l12": {
      "en": "Elena saw art. Marcus saw trouble. Finally, they understood together.",
      "es": "Elena vio arte. Marcus vio problemas. Finalmente, comprendieron juntos."
    },
    "l34": {
      "en": "Although it was a quiet morning, Elena, a curious student, noticed a mural on the bridge. While Marcus thought it was trouble, she believed it was art, but finally they realized the artist wanted to share history.",
      "es": "Aunque era una mañana tranquila, Elena, una estudiante curiosa, notó un mural en el puente. Mientras Marcus pensaba que era un problema, ella creía que era arte, pero finalmente comprendieron que el artista quería compartir historia."
    },
    "l56": {
      "en": "Although the morning was quiet, Elena, a curious student, noticed a mural that had appeared overnight on the old bridge. While Marcus argued that it was vandalism, she believed it was art with a different perspective on the town. Eventually, they realized the artist wanted to share the community's history, so they agreed to protect it together.",
      "es": "Aunque la mañana era tranquila, Elena, una estudiante curiosa, notó un mural que había aparecido de la noche a la mañana en el viejo puente. Mientras Marcus argumentaba que era vandalismo, ella creía que era arte con una perspectiva distinta sobre el pueblo. Con el tiempo, comprendieron que el artista quería compartir la historia de la comunidad, así que acordaron protegerlo juntos."
    }
  },
  "d68-documentary-script": {
    "l12": {
      "en": "Every Sunday, our community plays music in the plaza. This tradition matters.",
      "es": "Cada domingo, nuestra comunidad toca música en la plaza. Esta tradición importa."
    },
    "l34": {
      "en": "Every Sunday, our community gathers in the plaza to share food and music. When elders tell stories, young people learn our heritage. This tradition matters because it keeps our family connected.",
      "es": "Cada domingo, nuestra comunidad se reúne en la plaza para compartir comida y música. Cuando los abuelos cuentan historias, los jóvenes aprenden nuestra herencia. Esta tradición importa porque mantiene unida a nuestra familia."
    },
    "l56": {
      "en": "Every Sunday, our community gathers in the plaza, where the smell of food and the sound of music fill the air. Specifically, when elders tell stories in our language, each generation learns the heritage it must preserve. In addition, this tradition matters because it connects our identity to the future.",
      "es": "Cada domingo, nuestra comunidad se reúne en la plaza, donde el olor de la comida y el sonido de la música llenan el aire. En concreto, cuando los mayores cuentan historias en nuestro idioma, cada generación aprende la herencia que debe preservar. Además, esta tradición importa porque conecta nuestra identidad con el futuro."
    }
  },
  "c68-heat-action-council": {
    "l12": {
      "en": "I recommend the cooling center plan because seniors need help now.",
      "es": "Recomiendo el plan de centros de enfriamiento porque los adultos mayores necesitan ayuda ahora."
    },
    "l34": {
      "en": "I recommend a hybrid plan that splits the money between cooling centers and trees because seniors need help now and trees help in the future. The trade-off is that trees take years to grow.",
      "es": "Recomiendo un plan híbrido que divide el dinero entre centros de enfriamiento y árboles, porque los adultos mayores necesitan ayuda ahora y los árboles ayudan en el futuro. El inconveniente es que los árboles tardan años en crecer."
    },
    "l56": {
      "en": "I recommend a hybrid plan that allocates most of the $2M to cooling centers and the rest to shade trees. Although trees are a long-term investment, the evidence shows that the hottest blocks, which are 11°F warmer, need immediate relief. Therefore, we must prioritize equity by sending cooling centers to those neighborhoods first.",
      "es": "Recomiendo un plan híbrido que asigna la mayor parte de los $2 millones a centros de enfriamiento y el resto a árboles de sombra. Aunque los árboles son una inversión a largo plazo, la evidencia muestra que las cuadras más calientes, con 11 °F más de temperatura, necesitan alivio inmediato. Por lo tanto, debemos priorizar la equidad y llevar primero los centros de enfriamiento a esos vecindarios."
    }
  },
  "c68-research-supply-council": {
    "l12": {
      "en": "I recommend a 2:1 ratio. The storm limit is 960 kg.",
      "es": "Recomiendo una proporción de 2 a 1. El límite por la tormenta es de 960 kg."
    },
    "l34": {
      "en": "I recommend a weighted ratio, not an equal split, because the core science team and safety gear need more space. After the 20% storm cut, the limit is 960 kg, so the core team keeps 450 kg and the other teams share the rest.",
      "es": "Recomiendo una proporción ponderada, no una división igual, porque el equipo científico principal y el equipo de seguridad necesitan más espacio. Después del recorte del 20% por la tormenta, el límite es de 960 kg, así que el equipo principal conserva 450 kg y los demás equipos comparten el resto."
    },
    "l56": {
      "en": "I recommend a weighted ratio rather than an equal split because the core science team and safety supplies need priority. Although the 20% storm cut lowers the limit from 1,200 kg to 960 kg, the core team still keeps 450 kg, and the other teams share the remaining 510 kg. Therefore, this proportion satisfies both science priorities and the safety limit.",
      "es": "Recomiendo una proporción ponderada en lugar de una división igual, porque el equipo científico principal y los suministros de seguridad necesitan prioridad. Aunque el recorte del 20% por la tormenta baja el límite de 1,200 kg a 960 kg, el equipo principal sigue con 450 kg y los demás equipos comparten los 510 kg restantes. Por lo tanto, esta proporción cumple con ambas prioridades científicas y con el límite de seguridad."
    }
  },
  "d68b-blackout-night": {
    "l12": {
      "en": "When the power went out, I heard thunder. Suddenly, a neighbor knocked.",
      "es": "Cuando se fue la luz, oí truenos. De repente, un vecino tocó la puerta."
    },
    "l34": {
      "en": "When the power went out, I felt nervous in the dark and heard thunder shaking the stairwell. Until a neighbor knocked on my door, I had thought I was alone. After that, I decided to help.",
      "es": "Cuando se fue la luz, me sentí nervioso en la oscuridad y oí el trueno sacudir la escalera. Hasta que un vecino tocó a mi puerta, yo había pensado que estaba solo. Después, decidí ayudar."
    },
    "l56": {
      "en": "When the power went out, I felt the silence press in, and all I heard was thunder rolling past the dark stairwell. Meanwhile, I had thought I was alone until a neighbor suddenly knocked on my door. As a result, I realized that the night had changed, and I decided to share my flashlight.",
      "es": "Cuando se fue la luz, sentí cómo el silencio me envolvía, y lo único que oía era el trueno retumbando en la escalera oscura. Mientras tanto, yo había pensado que estaba solo hasta que de repente un vecino tocó a mi puerta. Como resultado, me di cuenta de que la noche había cambiado, y decidí compartir mi linterna."
    }
  },
  "d68b-wrong-stop": {
    "l12": {
      "en": "Dani wondered where she was. She asked the driver for help.",
      "es": "Dani se preguntó dónde estaba. Le pidió ayuda al conductor."
    },
    "l34": {
      "en": "Dani wondered how she would get home, and she felt nervous. Although she was afraid, she decided to ask the driver for help. By the end, she had a plan.",
      "es": "Dani se preguntó cómo llegaría a casa, y se sintió nerviosa. Aunque tenía miedo, decidió pedirle ayuda al conductor. Al final, tenía un plan."
    },
    "l56": {
      "en": "Dani wondered whether anyone would notice she was lost, and she felt nervous and unsure. Although she wanted to panic, she took a breath and decided to ask the driver for help. In the end, with a map and a calm plan, she realized she could find her way home.",
      "es": "Dani se preguntó si alguien notaría que estaba perdida, y se sintió nerviosa e insegura. Aunque quería entrar en pánico, respiró hondo y decidió pedirle ayuda al conductor. Al final, con un mapa y un plan tranquilo, se dio cuenta de que podía encontrar el camino a casa."
    }
  },
  "fw35-transit-hub": {
    "l12": {
      "en": "First, go straight to the ticket booth. Then take the elevator to the platform.",
      "es": "Primero, ve derecho a la taquilla. Luego toma el elevador a la plataforma."
    },
    "l34": {
      "en": "First, go straight past the ticket booth and the fountain. Next, turn right and take the elevator up. Finally, walk across to the Sky Train platform.",
      "es": "Primero, ve derecho, pasando la taquilla y la fuente. Luego, dobla a la derecha y sube en el elevador. Finalmente, camina hasta la plataforma del Sky Train."
    },
    "l56": {
      "en": "First, go straight past the ticket booth and turn left at the fountain. Next, take the elevator up, because Grandma Rosa cannot use steps. For example, the lift is next to the food court. Finally, walk across to the Sky Train platform.",
      "es": "Primero, ve derecho, pasando la taquilla, y dobla a la izquierda en la fuente. Luego, sube en el elevador, porque la abuela Rosa no puede usar escalones. Por ejemplo, el ascensor está junto a la zona de comidas. Finalmente, camina hasta la plataforma del Sky Train."
    }
  },
  "fs35-robot-lab": {
    "l12": {
      "en": "Bolt drops the cans. The grip sensor is dirty. Wipe it clean.",
      "es": "Bolt deja caer las latas. El sensor de agarre está sucio. Límpialo."
    },
    "l34": {
      "en": "Bolt drops the cans because the grip sensor is dirty. The readout shows zero, so the claw cannot feel the cans. If we clean the sensor, the claw will hold them.",
      "es": "Bolt deja caer las latas porque el sensor de agarre está sucio. El dato muestra cero, así que la garra no siente las latas. Si limpiamos el sensor, la garra las sujetará."
    },
    "l56": {
      "en": "Bolt drops the cans because mud covers its grip sensor. The readout shows zero, which means the sensor cannot feel the cans. As a result, the claw lets go too soon. Therefore, we should wipe the sensor clean, and the claw will hold the cans.",
      "es": "Bolt deja caer las latas porque el lodo cubre su sensor de agarre. El dato muestra cero, lo que significa que el sensor no siente las latas. Como resultado, la garra las suelta demasiado pronto. Por lo tanto, debemos limpiar el sensor, y la garra sujetará las latas."
    }
  },
  "fs35-eco-station": {
    "l12": {
      "en": "The frogs went down. The trash went up. We should pick up trash.",
      "es": "Las ranas bajaron. La basura subió. Debemos recoger la basura."
    },
    "l34": {
      "en": "The data shows the frogs went down from 40 to 14 in four weeks. At the same time, the trash went up. We should pick up the trash so the pond is clean.",
      "es": "Los datos muestran que las ranas bajaron de 40 a 14 en cuatro semanas. Al mismo tiempo, la basura subió. Debemos recoger la basura para que el estanque esté limpio."
    },
    "l56": {
      "en": "The data table shows the number of frogs dropped from 40 to 14 over four weeks, while the trash in Willow Pond increased. This causes a problem because frogs need a clean home. Therefore, we should remove the trash and clean the water, so the frogs can come back.",
      "es": "La tabla de datos muestra que el número de ranas bajó de 40 a 14 en cuatro semanas, mientras que la basura en Willow Pond aumentó. Esto causa un problema porque las ranas necesitan un hogar limpio. Por lo tanto, debemos quitar la basura y limpiar el agua, para que las ranas puedan volver."
    }
  },
  "fc35-market": {
    "l12": {
      "en": "We should sell water bottles. People get thirsty on a hot day.",
      "es": "Debemos vender botellas de agua. La gente tiene sed en un día caluroso."
    },
    "l34": {
      "en": "Our stall should sell water bottles because people get thirsty on a hot day. The evidence shows that last year the water sold out by noon.",
      "es": "Nuestro puesto debe vender botellas de agua porque la gente tiene sed en un día caluroso. La evidencia muestra que el año pasado el agua se agotó antes del mediodía."
    },
    "l56": {
      "en": "I believe our stall should sell water bottles because people forgot to bring water and get thirsty on a hot day. For example, the evidence shows that last year the bottles sold out by noon. That is why bottles are a better choice than veggie snack cups, which can wilt.",
      "es": "Creo que nuestro puesto debe vender botellas de agua porque la gente olvidó traer agua y tiene sed en un día caluroso. Por ejemplo, la evidencia muestra que el año pasado las botellas se agotaron antes del mediodía. Por eso las botellas son mejor opción que los vasitos de verduras, que se pueden marchitar."
    }
  },
  "fs35-comms-center": {
    "l12": {
      "en": "First, Amara speaks into the microphone. Her voice becomes a signal. Then a satellite sends it to Tobi's speaker.",
      "es": "Primero, Amara habla al micrófono. Su voz se convierte en una señal. Luego un satélite la envía al altavoz de Tobi."
    },
    "l34": {
      "en": "First, Amara speaks into the microphone. Next, her voice becomes a digital signal. Then the signal goes up to a satellite in space. Finally, Tobi's speaker plays her voice.",
      "es": "Primero, Amara habla al micrófono. Luego, su voz se convierte en una señal digital. Después, la señal sube a un satélite en el espacio. Finalmente, el altavoz de Tobi reproduce su voz."
    },
    "l56": {
      "en": "At first, Amara speaks into the microphone on her phone in Baltimore. After that, her voice becomes a digital signal, and the signal travels to a tower and up to a satellite in space. Finally, the signal reaches Lagos, and Tobi's speaker plays her voice.",
      "es": "Al principio, Amara habla al micrófono de su teléfono en Baltimore. Después, su voz se convierte en una señal digital, y la señal viaja a una torre y sube a un satélite en el espacio. Finalmente, la señal llega a Lagos, y el altavoz de Tobi reproduce su voz."
    }
  },
  "fw35-space-station": {
    "l12": {
      "en": "First, align the capsule. Next, fire the thrusters. Finally, close the latches.",
      "es": "Primero, alinea la cápsula. Luego, enciende los propulsores. Finalmente, cierra los cierres."
    },
    "l34": {
      "en": "First, align the capsule with the docking port. Next, fire the thrusters to slow down. Finally, close the latches to lock the capsule in place.",
      "es": "Primero, alinea la cápsula con el puerto de acoplamiento. Luego, enciende los propulsores para frenar. Finalmente, cierra los cierres para fijar la cápsula en su lugar."
    },
    "l56": {
      "en": "First, align the capsule with the docking port so it points straight at the station. Next, fire the thrusters to slow down, because a fast capsule could damage the station. Finally, close the latches to lock the capsule safely. This shows that each step needs an exact word.",
      "es": "Primero, alinea la cápsula con el puerto de acoplamiento para que apunte directo a la estación. Luego, enciende los propulsores para frenar, porque una cápsula rápida podría dañar la estación. Finalmente, cierra los cierres para fijar la cápsula con seguridad. Esto muestra que cada paso necesita una palabra exacta."
    }
  },
  "fc35-green-city": {
    "l12": {
      "en": "We should build a bus stop. People wait in the rain.",
      "es": "Debemos construir una parada de autobús. La gente espera bajo la lluvia."
    },
    "l34": {
      "en": "I think we should build a covered bus stop because riders get wet when they wait in the rain. The evidence card says 120 people wait there every day.",
      "es": "Creo que debemos construir una parada de autobús con techo porque los pasajeros se mojan cuando esperan bajo la lluvia. La tarjeta de evidencia dice que 120 personas esperan allí cada día."
    },
    "l56": {
      "en": "I believe we should build a covered bus stop because people wait in the rain and get wet. For example, the evidence card says about 120 riders use this stop. That is why a roof helps more people than trees would.",
      "es": "Creo que debemos construir una parada de autobús con techo porque la gente espera bajo la lluvia y se moja. Por ejemplo, la tarjeta de evidencia dice que unos 120 pasajeros usan esta parada. Por eso un techo ayuda a más personas que los árboles."
    }
  },
  "fc35-museum": {
    "l12": {
      "en": "I think it was a lamp. It has black soot.",
      "es": "Creo que era una lámpara. Tiene hollín negro."
    },
    "l34": {
      "en": "I think we should say it was an oil lamp because there is black soot inside the bowl. The evidence card says it also has a spout.",
      "es": "Creo que debemos decir que era una lámpara de aceite porque hay hollín negro dentro del tazón. La tarjeta de evidencia dice que también tiene un pico."
    },
    "l56": {
      "en": "I believe the object was an oil lamp because black soot covers the inside of the bowl. For example, the evidence card says the object has a spout for a wick. Some people think it was a whistle because it was found next to toy animals, but soot shows that it burned oil.",
      "es": "Creo que el objeto era una lámpara de aceite porque hay hollín negro dentro del tazón. Por ejemplo, la tarjeta de evidencia dice que el objeto tiene un pico para una mecha. Algunas personas piensan que era un silbato porque lo encontraron junto a animales de juguete, pero el hollín muestra que quemaba aceite."
    }
  },
  "fc35-emergency": {
    "l12": {
      "en": "We should go to the second floor. The road is under water.",
      "es": "Debemos ir al segundo piso. La calle está bajo el agua."
    },
    "l34": {
      "en": "I think we should go to the second floor because the road is under water. The evidence card says the second floor is 4 meters above the street, so students are safe tonight.",
      "es": "Creo que debemos ir al segundo piso porque la calle está bajo el agua. La tarjeta de evidencia dice que el segundo piso está a 4 metros sobre la calle, así que los estudiantes están seguros esta noche."
    },
    "l56": {
      "en": "I believe students should move to the second floor because the roads are under water and buses could get stuck. For example, the evidence card says the second floor is 4 meters above the street. That is why this plan keeps students safe tonight.",
      "es": "Creo que los estudiantes deben subir al segundo piso porque las calles están bajo el agua y los autobuses podrían quedarse atascados. Por ejemplo, la tarjeta de evidencia dice que el segundo piso está a 4 metros sobre la calle. Por eso este plan protege a los estudiantes esta noche."
    }
  },
  "fw68-transit-hub": {
    "l12": {
      "en": "First, go through security. Take the skybridge, then the elevator to Platform 3.",
      "es": "Primero, pasa por seguridad. Toma el puente aéreo y luego el elevador al Andén 3."
    },
    "l34": {
      "en": "First, pass through security and cross the concourse. Because Tunnel B is closed, take the skybridge instead. Next, ride the step-free elevator to the maglev at Platform 3.",
      "es": "Primero, pasa por seguridad y cruza el vestíbulo. Como el Túnel B está cerrado, toma el puente aéreo. Luego, usa el elevador sin escalones hasta el maglev en el Andén 3."
    },
    "l56": {
      "en": "First, pass through security and continue across the concourse toward the elevator. Because Tunnel B is closed for repairs, Dev should take the accessible skybridge instead, which avoids the closure. Specifically, the step-free elevator leads to the maglev at Platform 3, so he can arrive within eight minutes.",
      "es": "Primero, pasa por seguridad y sigue por el vestíbulo hacia el elevador. Como el Túnel B está cerrado por reparaciones, Dev debe tomar el puente aéreo accesible, que evita el cierre. En concreto, el elevador sin escalones lleva al maglev en el Andén 3, así que puede llegar en ocho minutos."
    }
  },
  "fs68-robot-lab": {
    "l12": {
      "en": "The fan stalled, so heat builds up. The temperature rises to 78.",
      "es": "El ventilador se detuvo, así que el calor se acumula. La temperatura sube a 78."
    },
    "l34": {
      "en": "ARC-7 shuts down because its cooling fan stalls. The log shows the temperature rises from 40 to 78 degrees, so heat builds up inside the arm. The fix is to repair the fan.",
      "es": "ARC-7 se apaga porque su ventilador de enfriamiento se detiene. El registro muestra que la temperatura sube de 40 a 78 grados, así que el calor se acumula dentro del brazo. La solución es reparar el ventilador."
    },
    "l56": {
      "en": "ARC-7 shuts down because its cooling fan stalls, and the log shows the fan reading at zero RPM while the temperature rises from 40 to 78 degrees. This happens because the fan no longer removes heat, so heat builds up and stays trapped inside the arm. Consequently, ARC-7 overheats and shuts down until the fan is repaired.",
      "es": "ARC-7 se apaga porque su ventilador de enfriamiento se detiene, y el registro muestra la lectura del ventilador en cero RPM mientras la temperatura sube de 40 a 78 grados. Esto pasa porque el ventilador ya no elimina el calor, así que el calor se acumula y queda atrapado dentro del brazo. En consecuencia, ARC-7 se sobrecalienta y se apaga hasta que se repare el ventilador."
    }
  },
  "fs68-eco-station": {
    "l12": {
      "en": "When nitrogen rises, oxygen drops. Storm runoff causes this.",
      "es": "Cuando sube el nitrógeno, baja el oxígeno. La escorrentía de las tormentas causa esto."
    },
    "l34": {
      "en": "When nitrogen increased, dissolved oxygen decreased to below 5 mg/L. Storm runoff carries fertilizer from farms into the bay. We should plant buffer strips along the shore to stop it.",
      "es": "Cuando el nitrógeno aumentó, el oxígeno disuelto bajó a menos de 5 mg/L. La escorrentía de las tormentas lleva fertilizante de las granjas a la bahía. Debemos plantar franjas de amortiguación a lo largo de la orilla para detenerlo."
    },
    "l56": {
      "en": "According to the data, when nitrogen increased after storms, dissolved oxygen decreased to below 5 mg/L, which shows an inverse relationship. This happens because storm runoff carries fertilizer from farms into the bay. Consequently, we should build wetland buffer strips along the shore, which will filter the runoff before it reaches the water.",
      "es": "Según los datos, cuando el nitrógeno aumentó después de las tormentas, el oxígeno disuelto bajó a menos de 5 mg/L, lo que muestra una relación inversa. Esto pasa porque la escorrentía de las tormentas lleva fertilizante de las granjas a la bahía. En consecuencia, debemos crear franjas de amortiguación con humedales a lo largo de la orilla, que filtrarán la escorrentía antes de que llegue al agua."
    }
  },
  "fc68-market": {
    "l12": {
      "en": "The council should give the stall to the repair café. It keeps trash out of the landfill.",
      "es": "El consejo debe dar el puesto al café de reparaciones. Mantiene la basura fuera del vertedero."
    },
    "l34": {
      "en": "The council should give the stall to the repair café because it keeps 340 items out of the landfill. A survey also shows many residents want it. Although a food truck is popular, repairs help more people over time.",
      "es": "El consejo debe dar el puesto al café de reparaciones porque mantiene 340 objetos fuera del vertedero. Una encuesta también muestra que muchos residentes lo quieren. Aunque un camión de comida es popular, las reparaciones ayudan a más personas con el tiempo."
    },
    "l56": {
      "en": "The council should give the last stall to the repair café because, according to the evidence, it keeps 340 items out of the landfill, and a survey shows that 62 percent of residents would use it. In addition, repairs save families money. Although the food truck would shorten lunch lines, a repair stall offers a lasting benefit. Therefore, the repair café is the better choice.",
      "es": "El consejo debe dar el último puesto al café de reparaciones porque, según la evidencia, mantiene 340 objetos fuera del vertedero, y una encuesta muestra que el 62 por ciento de los residentes lo usaría. Además, las reparaciones ahorran dinero a las familias. Aunque el camión de comida acortaría las filas del almuerzo, un puesto de reparaciones ofrece un beneficio duradero. Por lo tanto, el café de reparaciones es la mejor opción."
    }
  },
  "fs68-comms-center": {
    "l12": {
      "en": "First, the office writes the alert. Next, translators change it into languages. Then towers send it to phones.",
      "es": "Primero, la oficina escribe la alerta. Luego, los traductores la pasan a otros idiomas. Después, las torres la envían a los teléfonos."
    },
    "l34": {
      "en": "First, the office drafts the alert. Next, translators write it in 12 languages so every family can read it. Then the system encodes it into packets, and towers transmit the packets. Finally, each phone displays the alert.",
      "es": "Primero, la oficina redacta la alerta. Luego, los traductores la escriben en 12 idiomas para que cada familia pueda leerla. Después, el sistema la codifica en paquetes, y las torres transmiten los paquetes. Finalmente, cada teléfono muestra la alerta."
    },
    "l56": {
      "en": "First, the office drafts the alert. Next, translators and interpreters check it in 12 languages so that every family understands it. After that, the system encodes the message into digital packets in order to send it, and towers transmit the packets through the network. Finally, as a result, each phone decodes the data and displays the alert on its screen in the family's language.",
      "es": "Primero, la oficina redacta la alerta. Luego, los traductores e intérpretes la revisan en 12 idiomas para que cada familia la entienda. Después, el sistema codifica el mensaje en paquetes digitales para poder enviarlo, y las torres transmiten los paquetes por la red. Finalmente, como resultado, cada teléfono decodifica los datos y muestra la alerta en su pantalla en el idioma de la familia."
    }
  },
  "fw68-space-station": {
    "l12": {
      "en": "First, confirm telemetry. Then align with the docking port. Reduce velocity below 0.1 m/s.",
      "es": "Primero, confirma la telemetría. Luego, alinea con el puerto de acoplamiento. Reduce la velocidad a menos de 0.1 m/s."
    },
    "l34": {
      "en": "First, confirm the telemetry readings. Next, align the vehicle with the docking port. Then fire the retro thrusters to reduce velocity below 0.1 m/s. Finally, close the capture latches and pressurize the airlock.",
      "es": "Primero, confirma las lecturas de telemetría. Luego, alinea el vehículo con el puerto de acoplamiento. Después, enciende los retropropulsores para reducir la velocidad a menos de 0.1 m/s. Finalmente, cierra los cierres de captura y presuriza la esclusa."
    },
    "l56": {
      "en": "First, confirm the telemetry readings so that Flight Control can verify the approach. Next, align the vehicle with the docking port along the approach axis. Then fire the retro thrusters to reduce velocity from 2 m/s to below 0.1 m/s, because docking is only safe below that limit. Specifically, after the capture latches close, the crew can pressurize the airlock.",
      "es": "Primero, confirma las lecturas de telemetría para que Control de Vuelo pueda verificar la aproximación. Luego, alinea el vehículo con el puerto de acoplamiento a lo largo del eje de aproximación. Después, enciende los retropropulsores para reducir la velocidad de 2 m/s a menos de 0.1 m/s, porque el acoplamiento solo es seguro por debajo de ese límite. En concreto, cuando se cierran los cierres de captura, la tripulación puede presurizar la esclusa."
    }
  },
  "fc68-green-city": {
    "l12": {
      "en": "The council should build a solar canopy because it makes energy for homes.",
      "es": "El consejo debe construir un techo solar porque produce energía para las casas."
    },
    "l34": {
      "en": "The council should build the solar canopy because it would power 45 homes. It also keeps 200 parking spaces. Although a forest would cool the lot, the canopy gives shade too.",
      "es": "El consejo debe construir el techo solar porque daría energía a 45 hogares. También conserva 200 espacios de estacionamiento. Aunque un bosque enfriaría el lote, el techo también da sombra."
    },
    "l56": {
      "en": "The council should build the solar canopy because, according to the evidence, it would power 45 homes with clean energy. In addition, it keeps all 200 parking spaces and still shades the cars. Although a pocket forest would lower the surface temperature and absorb runoff, a canopy also provides shade and clean energy. Therefore, the canopy is the more practical choice.",
      "es": "El consejo debe construir el techo solar porque, según la evidencia, daría energía limpia a 45 hogares. Además, conserva los 200 espacios de estacionamiento y aun así da sombra a los autos. Aunque un bosque de bolsillo bajaría la temperatura de la superficie y absorbería la escorrentía, un techo también da sombra y energía limpia. Por lo tanto, el techo solar es la opción más práctica."
    }
  },
  "fc68-museum": {
    "l12": {
      "en": "The museum should return the paddle. The elders need it for ceremonies.",
      "es": "El museo debe devolver el remo. Los ancianos lo necesitan para las ceremonias."
    },
    "l34": {
      "en": "The museum should return the paddle and display a 3D scan because the Ashwood elders asked for it in 2019. Although some visitors prefer the original, the scan can still reach people online.",
      "es": "El museo debe devolver el remo y mostrar un escaneo 3D porque los ancianos de Ashwood lo pidieron en 2019. Aunque algunos visitantes prefieren el original, el escaneo todavía puede llegar a las personas en línea."
    },
    "l56": {
      "en": "The museum should return the original paddle and display a 3D scan because, according to the evidence, the Ashwood elders asked for its return in 2019 and still use it in ceremonies. In addition, a scan online lets visitors keep learning about the paddle. However, some people want the original on display. Therefore, the scan lets visitors learn while the community keeps its heritage.",
      "es": "El museo debe devolver el remo original y mostrar un escaneo 3D porque, según la evidencia, los ancianos de Ashwood pidieron su devolución en 2019 y todavía lo usan en ceremonias. Además, un escaneo en línea permite que los visitantes sigan aprendiendo sobre el remo. Sin embargo, algunas personas quieren el original en exhibición. Por lo tanto, el escaneo permite que los visitantes aprendan mientras la comunidad conserva su herencia."
    }
  },
  "fc68-emergency": {
    "l12": {
      "en": "The city should send mobile cooling vans. They help older adults living alone.",
      "es": "La ciudad debe enviar camionetas de enfriamiento móviles. Ayudan a los adultos mayores que viven solos."
    },
    "l34": {
      "en": "The council should send mobile cooling vans because older adults living alone cannot always walk to a library. Although libraries are a 10-minute walk for many people, vans go to them.",
      "es": "El consejo debe enviar camionetas de enfriamiento móviles porque los adultos mayores que viven solos no siempre pueden caminar a una biblioteca. Aunque las bibliotecas están a 10 minutos a pie para muchas personas, las camionetas van hasta ellos."
    },
    "l56": {
      "en": "The council should send mobile cooling vans door to door because, according to the evidence, many older adults living alone cannot walk to a cooling center. In addition, in a pilot, the vans reached 600 homes per day. Although libraries are within a 10-minute walk for most residents, those who most need help may never arrive. Therefore, vans protect the most vulnerable.",
      "es": "El consejo debe enviar camionetas de enfriamiento móviles de puerta en puerta porque, según la evidencia, muchos adultos mayores que viven solos no pueden caminar a un centro de enfriamiento. Además, en un programa piloto, las camionetas llegaron a 600 hogares por día. Aunque las bibliotecas están a 10 minutos a pie para la mayoría de los residentes, quienes más necesitan ayuda quizá nunca lleguen. Por lo tanto, las camionetas protegen a los más vulnerables."
    }
  }
});
