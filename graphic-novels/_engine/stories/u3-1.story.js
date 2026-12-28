/* Upgraded Publisher-Grade Graphic Novel Story · u3-1.story.js */
window.GN_STORY = {
  "meta": {
    "unit": 3,
    "version": 1,
    "level": "Support",
    "title": "Global Travel Planner",
    "standard": "6.AT.3a",
    "readingStandard": "RL.6.1",
    "assessment": "Graphic Novel U3 #1: Global Travel Planner",
    "artBase": "../_art/unit3/",
    "home": "../index.html",
    "artFocus": {
      "celebrate.png": [
        52,
        22
      ],
      "cover.png": [
        48,
        22
      ],
      "final-challenge.png": [
        52,
        32
      ],
      "ratio-table.png": [
        45,
        38
      ],
      "ratios-compare.png": [
        70,
        35
      ],
      "unlock.png": [
        70,
        25
      ],
      "world-map.png": [
        50,
        30
      ]
    }
  },
  "cast": {
    "traveler": {
      "name": "Lina Haddad",
      "role": "protagonist",
      "color": "#0d9488",
      "tagIcon": "🧭",
      "blurb": "Trip planner · Finds the amount for just 1",
      "portrait": {
        "skin": "#eab68c",
        "hair": "#3b2314",
        "hairStyle": 3,
        "gear": "goggles"
      }
    },
    "compass": {
      "name": "ATLAS-1",
      "role": "companion",
      "color": "#d97706",
      "tagIcon": "🤖",
      "blurb": "Travel robot · Uses the total and forgets to find the amount for 1",
      "portrait": {
        "bot": true,
        "accent": "#d97706"
      },
      "figure": "../_art/characters/u3-compass.png"
    },
    "log": {
      "name": "Capt. Ravi Kapoor",
      "role": "specialist",
      "color": "#1d4ed8",
      "tagIcon": "✈️",
      "blurb": "Pilot · Knows all about unit rates",
      "portrait": {
        "outfit": "pilot",
        "skin": "#b87244",
        "hair": "#1e293b",
        "hairStyle": "short",
        "beard": "mustache",
        "glasses": true
      }
    }
  },
  "cover": {
    "art": "cover.png",
    "alt": "Lina, a young travel planner, stands on a giant glowing globe holding a travel map with airplane trails arcing between landmarks",
    "blurbEn": "You are <b>Lina</b>. Your travel club wants to win a trip around the world! Each city has a locked gate with a <b>rate puzzle</b>. Open every gate and the whole club can go. If you cannot open a gate, everyone stays home. ATLAS-1, your robot, wants to help. But it looks only at the big numbers, and it really wants snacks!",
    "blurbEs": "Eres Lina. Tu club de viajes quiere ganar un viaje por el mundo. Cada ciudad tiene una puerta cerrada con un acertijo de tasas. Si abres todas las puertas, todo el club viaja. Si no, todos se quedan en casa. ATLAS-1, tu robot, quiere ayudar. ¡Pero solo mira los números grandes y quiere bocadillos!",
    "startLabel": "Start the Trip ✈️"
  },
  "acts": [
    {
      "id": "act1",
      "tab": "Act 1: Paris Ratios",
      "kicker": "Act 1 · Ratios and Unit Rates",
      "title": "Paris: Compare the Groups",
      "advanceLabel": "Fly to Tokyo ✈️",
      "steps": [
        {
          "type": "beats",
          "art": "ratios-compare.png",
          "alt": "Lina stands in front of the Eiffel Tower holding passports, with a glowing ratio comparison floating beside her",
          "lastLabel": "Try the gate ▶",
          "beats": [
            {
              "who": "log",
              "caption": true,
              "en": "Welcome to Paris, Lina! Open every gate and your whole travel club wins the trip. If you cannot open a gate, everyone stays home.",
              "es": "¡Bienvenida a París, Lina! Abre todas las puertas y todo tu club gana el viaje. Si no puedes, todos se quedan en casa."
            },
            {
              "who": "traveler",
              "en": "The first gate wants a ratio. A ratio compares two amounts. I can do that!",
              "es": "La primera puerta pide una razón. Una razón compara dos cantidades. ¡Puedo hacerlo!",
              "vocab": [
                {
                  "term": "ratio",
                  "en": "A way to compare two amounts, like 3 to 2.",
                  "es": "Una forma de comparar dos cantidades, como 3 a 2."
                }
              ]
            },
            {
              "who": "log",
              "caption": true,
              "en": "Our tour bus has guides and travelers. Tell the gate the ratio of guides to travelers.",
              "es": "Nuestro autobús tiene guías y viajeros. Dile a la puerta la razón de guías a viajeros."
            },
            {
              "who": "traveler",
              "en": "My list says 2 guides and 6 travelers. The gate says guides first. So the order matters.",
              "es": "Mi lista dice 2 guías y 6 viajeros. La puerta dice guías primero. Entonces el orden importa."
            },
            {
              "who": "compass",
              "misconception": true,
              "en": "I see 6 travelers and 2 guides. So it is 6 to 2! Is it snack time now?",
              "es": "Veo 6 viajeros y 2 guías. ¡Entonces es 6 a 2! ¿Ya es hora de comer?"
            }
          ]
        },
        {
          "type": "challenge",
          "id": "1a",
          "ask": {
            "who": "log",
            "en": "The tour bus has <b>2 guides</b> and <b>6 travelers</b>. What is the ratio of <b>guides to travelers</b>?",
            "es": "El autobús tiene <b>2 guías</b> y <b>6 viajeros</b>. ¿Cuál es la razón de <b>guías a viajeros</b>?"
          },
          "hint": {
            "en": "Try: Write the words “guides to travelers.” Then write the matching number under each word.",
            "es": "Intenta: Escribe las palabras “guías a viajeros”. Luego escribe el número correcto debajo de cada palabra."
          },
          "frame": {
            "en": "“The ratio of guides to travelers is ____ to ____.”",
            "es": "“La razón de guías a viajeros es ____ a ____.”"
          },
          "choices": [
            {
              "en": "2 to 6",
              "es": "2 a 6",
              "correct": true
            },
            {
              "en": "6 to 2",
              "es": "6 a 2",
              "correct": false,
              "why": {
                "en": "You put the travelers first. Read the question again. Which word comes first?",
                "es": "Pusiste primero a los viajeros. Lee la pregunta otra vez. ¿Qué palabra va primero?"
              }
            },
            {
              "en": "2 to 8",
              "es": "2 a 8",
              "correct": false,
              "why": {
                "en": "Your first number is right. But 8 is guides and travelers together. Use only the travelers for the second number.",
                "es": "Tu primer número está bien. Pero 8 son los guías y los viajeros juntos. Usa solo a los viajeros para el segundo número."
              }
            }
          ],
          "goodEn": "✅ Correct! There are 2 guides and 6 travelers, so the ratio is 2 to 6. Gate one is open!",
          "goodEs": "¡Correcto! Hay 2 guías y 6 viajeros, así que la razón es 2 a 6. ¡La primera puerta está abierta!",
          "badEn": "Look at the words in the question. Put the numbers in the same order.",
          "badEs": "Mira las palabras de la pregunta. Pon los números en el mismo orden.",
          "solveBeat": {
            "who": "traveler",
            "en": "Gate one is open! Next is the stamp machine. Passports and minutes are different units. That kind of ratio is a <b>rate</b>.",
            "es": "¡La primera puerta está abierta! Ahora viene la máquina de sellos. Pasaportes y minutos son unidades diferentes. Ese tipo de razón es una <b>tasa</b>."
          },
          "help": {
            "conceptual": {
              "en": "Think: What does each number count? Say the words first. Then match each number to its word.",
              "es": "Piensa: ¿Qué cuenta cada número? Primero di las palabras. Luego une cada número con su palabra."
            },
            "procedural": {
              "en": "Try: Write the words “guides to travelers.” Then write the matching number under each word.",
              "es": "Intenta: Escribe las palabras “guías a viajeros”. Luego escribe el número correcto debajo de cada palabra."
            },
            "example": {
              "en": "Example: A van has 1 driver and 4 bikes. The ratio of drivers to bikes is 1 to 4. The ratio of bikes to drivers is 4 to 1.",
              "es": "Ejemplo: Una camioneta tiene 1 conductor y 4 bicicletas. La razón de conductores a bicicletas es 1 a 4. La razón de bicicletas a conductores es 4 a 1."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c1",
          "skill": "vocab_in_context",
          "standard": "RI.6.4",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "act1.1a",
          "ask": {
            "who": "log",
            "en": "In the story, what does the word <b>rate</b> mean?",
            "es": "En la historia, ¿qué significa la palabra <b>tasa</b>?"
          },
          "hint": {
            "en": "Lina says that passports and minutes are different. How are they different?",
            "es": "Lina dice que los pasaportes y los minutos son diferentes. ¿En qué son diferentes?"
          },
          "choices": [
            {
              "en": "The total when you add two amounts together.",
              "es": "El total cuando sumas dos cantidades.",
              "correct": false,
              "why": {
                "en": "A rate does not add the amounts. It compares them. Read what Lina says about passports and minutes.",
                "es": "Una tasa no suma las cantidades. Las compara. Lee lo que dice Lina sobre los pasaportes y los minutos."
              }
            },
            {
              "en": "A ratio that compares two amounts with different units.",
              "es": "Una razón que compara dos cantidades con unidades diferentes.",
              "correct": true
            },
            {
              "en": "The biggest number on the gate.",
              "es": "El número más grande de la puerta.",
              "correct": false,
              "why": {
                "en": "A rate uses two amounts, not one. Read what Lina says about passports and minutes.",
                "es": "Una tasa usa dos cantidades, no una. Lee lo que dice Lina sobre los pasaportes y los minutos."
              }
            }
          ]
        },
        {
          "type": "beats",
          "art": "ratios-compare.png",
          "alt": "Lina studies a glowing ratio of stamps to passports beside the Eiffel Tower",
          "lastLabel": "Find the unit rate ▶",
          "beats": [
            {
              "who": "compass",
              "misconception": true,
              "en": "The machine stamps 12 passports in 4 minutes. So that is 12 passports per minute! Zoom!",
              "es": "La máquina sella 12 pasaportes en 4 minutos. ¡Entonces son 12 pasaportes por minuto! ¡Zum!",
              "vocab": [
                {
                  "term": "per minute",
                  "en": "Per means “for each one.” Per minute means for each 1 minute.",
                  "es": "“Por” significa “por cada uno”. Por minuto significa por cada 1 minuto."
                }
              ]
            }
          ]
        },
        {
          "type": "challenge",
          "id": "1b",
          "ask": {
            "who": "traveler",
            "en": "In <b>4 minutes</b>, the machine stamps <b>12 passports</b>. The gate wants the unit rate. How many passports does it stamp <b>per minute</b>?",
            "es": "En <b>4 minutos</b>, la máquina sella <b>12 pasaportes</b>. La puerta pide la tasa unitaria. ¿Cuántos pasaportes sella <b>por minuto</b>?",
            "vocab": [
              {
                "term": "unit rate",
                "en": "A rate for just 1 of something, like $5 for 1 book.",
                "es": "Una tasa para solo 1 de algo, como $5 por 1 libro."
              }
            ]
          },
          "hint": {
            "en": "Try: Divide the number of passports by the number of minutes.",
            "es": "Intenta: Divide el número de pasaportes entre el número de minutos."
          },
          "frame": {
            "en": "“The machine stamps ____ passports per minute because ____ ÷ ____ = ____.”",
            "es": "“La máquina sella ____ pasaportes por minuto porque ____ ÷ ____ = ____.”"
          },
          "choices": [
            {
              "en": "12 passports per minute",
              "es": "12 pasaportes por minuto",
              "correct": false,
              "why": {
                "en": "12 is the total for all 4 minutes. You need the number for just 1 minute. Share the passports equally.",
                "es": "12 es el total de los 4 minutos. Necesitas el número para solo 1 minuto. Reparte los pasaportes en partes iguales."
              }
            },
            {
              "en": "3 passports per minute",
              "es": "3 pasaportes por minuto",
              "correct": true
            },
            {
              "en": "8 passports per minute",
              "es": "8 pasaportes por minuto",
              "correct": false,
              "why": {
                "en": "You subtracted 12 − 4. Subtracting does not share the passports. Put them in 4 equal groups.",
                "es": "Restaste 12 − 4. Restar no reparte los pasaportes. Ponlos en 4 grupos iguales."
              }
            }
          ],
          "goodEn": "✅ Yes! 12 passports ÷ 4 minutes = 3 passports per minute. PARIS UNLOCKED!",
          "goodEs": "¡Sí! 12 pasaportes ÷ 4 minutos = 3 pasaportes por minuto. ¡PARÍS DESBLOQUEADO!",
          "badEn": "Find the number for just 1 minute.",
          "badEs": "Halla el número para solo 1 minuto.",
          "solveArt": "unlock.png",
          "solveAlt": "A glowing gateway opens to reveal pyramids as Lina cheers with raised fists",
          "solveBeat": {
            "who": "traveler",
            "en": "Look! The gate shows our last stop, the pyramids! But first, we need a train in Tokyo.",
            "es": "¡Mira! La puerta muestra nuestra última parada, ¡las pirámides! Pero primero necesitamos un tren en Tokio."
          },
          "help": {
            "conceptual": {
              "en": "Think: A unit rate is the amount for just 1. How can you share the passports equally between the minutes?",
              "es": "Piensa: Una tasa unitaria es la cantidad para solo 1. ¿Cómo puedes repartir los pasaportes en partes iguales entre los minutos?"
            },
            "procedural": {
              "en": "Try: Divide the number of passports by the number of minutes.",
              "es": "Intenta: Divide el número de pasaportes entre el número de minutos."
            },
            "example": {
              "en": "Example: A printer makes 10 maps in 2 minutes. 10 maps ÷ 2 minutes = 5 maps per minute.",
              "es": "Ejemplo: Una impresora hace 10 mapas en 2 minutos. 10 mapas ÷ 2 minutos = 5 mapas por minuto."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c2",
          "skill": "cite_evidence",
          "standard": "RL.6.1",
          "dok": 2,
          "interaction": "evidence",
          "passageRef": "act1.1b",
          "ask": {
            "who": "log",
            "en": "Tap the line that shows ATLAS-1 used the <b>total</b>, not the amount for 1 minute.",
            "es": "Toca la línea que muestra que ATLAS-1 usó el <b>total</b> y no halló la cantidad para 1 minuto."
          },
          "choices": [
            {
              "en": "“A ratio compares two amounts.”",
              "es": "“Una razón compara dos cantidades.”",
              "correct": false,
              "why": {
                "en": "Lina says this line, and it is true. Look for a line about the stamp machine.",
                "es": "Lina dice esta línea, y es verdad. Busca una línea sobre la máquina de sellos."
              }
            },
            {
              "en": "“Passports and minutes are different units.”",
              "es": "“Pasaportes y minutos son unidades diferentes.”",
              "correct": false,
              "why": {
                "en": "Lina says this line, and it is true. Look for the line where ATLAS-1 makes a mistake.",
                "es": "Lina dice esta línea, y es verdad. Busca la línea donde ATLAS-1 se equivoca."
              }
            },
            {
              "en": "“So that is 12 passports per minute!”",
              "es": "“¡Entonces son 12 pasaportes por minuto!”",
              "correct": true
            }
          ]
        }
      ]
    },
    {
      "id": "act2",
      "tab": "Act 2: Tokyo Tables",
      "kicker": "Act 2 · Travel Time and Rates",
      "title": "Tokyo: Build the Table",
      "advanceLabel": "Fly to Egypt ✈️",
      "steps": [
        {
          "type": "beats",
          "art": "ratio-table.png",
          "alt": "Lina draws a glowing ratio table and a rising line graph in the air on a Tokyo street",
          "lastLabel": "Fill the table ▶",
          "beats": [
            {
              "who": "log",
              "caption": true,
              "en": "Now you are in Tokyo! The train gate asks one thing. How long will your trip take?",
              "es": "¡Ahora estás en Tokio! La puerta del tren pregunta una cosa. ¿Cuánto tiempo tomará tu viaje?"
            },
            {
              "who": "traveler",
              "en": "The sign says 150 miles in 3 hours. The speed stays the same. A ratio table can help me!",
              "es": "El letrero dice 150 millas en 3 horas. La velocidad no cambia. ¡Una tabla de razones puede ayudarme!",
              "vocab": [
                {
                  "term": "ratio table",
                  "en": "A table of equal ratios. Every pair of numbers shows the same rate.",
                  "es": "Una tabla de razones equivalentes. Cada par de números muestra la misma tasa."
                }
              ]
            },
            {
              "who": "compass",
              "misconception": true,
              "en": "We need 200 miles. That is 50 more than 150. So add 50 hours! 53 hours? Pack a LOT of snacks!",
              "es": "Necesitamos 200 millas. Son 50 más que 150. ¡Entonces suma 50 horas! ¿53 horas? ¡Lleva MUCHOS bocadillos!"
            }
          ]
        },
        {
          "type": "challenge",
          "id": "2a",
          "ask": {
            "who": "log",
            "en": "In <b>3 hours</b>, the train goes <b>150 miles</b>. Its speed is constant. How many hours does it need to go <b>200 miles</b>? <br><br>Hours: 1, 3, ? → Miles: ?, 150, 200",
            "es": "En <b>3 horas</b>, el tren recorre <b>150 millas</b>. Su velocidad es constante. ¿Cuántas horas necesita para recorrer <b>200 millas</b>? <br><br>Horas: 1, 3, ? → Millas: ?, 150, 200",
            "vocab": [
              {
                "term": "constant",
                "en": "Staying the same. A constant speed does not change.",
                "es": "Que se mantiene igual. Una velocidad constante no cambia."
              }
            ]
          },
          "hint": {
            "en": "Try: Divide the miles by the hours to find the miles in 1 hour. Then divide the miles you need by that number.",
            "es": "Intenta: Divide las millas entre las horas para hallar las millas en 1 hora. Luego divide las millas que necesitas entre ese número."
          },
          "frame": {
            "en": "“The train goes ____ miles per hour. It needs ____ hours to go ____ miles.”",
            "es": "“El tren recorre ____ millas por hora, así que necesita ____ horas para recorrer ____ millas.”"
          },
          "choices": [
            {
              "en": "53 hours",
              "es": "53 horas",
              "correct": false,
              "why": {
                "en": "You added 50 to the hours. But 50 is miles, not hours. First find how many miles the train goes in 1 hour.",
                "es": "Sumaste 50 a las horas. Pero 50 son millas, no horas. Primero halla cuántas millas recorre el tren en 1 hora."
              }
            },
            {
              "en": "4 hours",
              "es": "4 horas",
              "correct": true
            },
            {
              "en": "5 hours",
              "es": "5 horas",
              "correct": false,
              "why": {
                "en": "In 5 hours the train goes 250 miles. That is too far. Find the miles for 1 hour. Then see how many hours make 200 miles.",
                "es": "En 5 horas el tren recorre 250 millas. Es demasiado lejos. Halla las millas para 1 hora. Luego mira cuántas horas dan 200 millas."
              }
            }
          ],
          "goodEn": "✅ Yes! 150 miles ÷ 3 hours = 50 miles per hour. Then 200 miles ÷ 50 miles per hour = 4 hours.",
          "goodEs": "¡Sí! 150 millas ÷ 3 horas = 50 millas por hora. Luego 200 millas ÷ 50 millas por hora = 4 horas.",
          "badEn": "Find the miles for 1 hour first.",
          "badEs": "Primero halla las millas para 1 hora.",
          "solveBeat": {
            "who": "traveler",
            "en": "Just 4 hours! ATLAS-1, put back some snacks. Next, we need coins for the trip.",
            "es": "¡Solo 4 horas! ATLAS-1, devuelve algunos bocadillos. Ahora necesitamos monedas para el viaje."
          },
          "help": {
            "conceptual": {
              "en": "Think: How much do you get for just 1? Find the amount for 1 first. Then use it.",
              "es": "Piensa: ¿Cuánto recibes por solo 1? Primero halla la cantidad para 1. Luego úsala."
            },
            "procedural": {
              "en": "Try: Divide the miles by the hours to find the miles in 1 hour. Then divide the miles you need by that number.",
              "es": "Intenta: Divide las millas entre las horas para hallar las millas en 1 hora. Luego divide las millas que necesitas entre ese número."
            },
            "example": {
              "en": "Example: A bus goes 80 miles in 2 hours. 80 ÷ 2 = 40 miles per hour. To go 120 miles, it needs 120 ÷ 40 = 3 hours.",
              "es": "Ejemplo: Un autobús recorre 80 millas en 2 horas. 80 ÷ 2 = 40 millas por hora. Para recorrer 120 millas, necesita 120 ÷ 40 = 3 horas."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c3",
          "skill": "key_details",
          "standard": "RI.6.1",
          "dok": 1,
          "interaction": "mc",
          "passageRef": "act2.2a",
          "ask": {
            "who": "log",
            "en": "How far does the Tokyo train go in <b>1 hour</b>?",
            "es": "¿Qué distancia recorre el tren de Tokio en <b>1 hora</b>?"
          },
          "choices": [
            {
              "en": "50 miles",
              "es": "50 millas",
              "correct": true
            },
            {
              "en": "200 miles",
              "es": "200 millas",
              "correct": false,
              "why": {
                "en": "200 miles is the whole trip. You need the miles for just 1 hour.",
                "es": "200 millas es todo el viaje. Necesitas las millas para solo 1 hora."
              }
            },
            {
              "en": "4 miles",
              "es": "4 millas",
              "correct": false,
              "why": {
                "en": "4 is the number of hours for the trip. You need the miles for 1 hour.",
                "es": "4 es el número de horas del viaje. Necesitas las millas para 1 hora."
              }
            }
          ]
        },
        {
          "type": "beats",
          "art": "ratio-table.png",
          "alt": "Lina stands at a Tokyo money desk with a glowing dollars-to-coins ratio table",
          "lastLabel": "Swap the money ▶",
          "beats": [
            {
              "who": "compass",
              "misconception": true,
              "en": "Desk A gives 30 coins. Desk B gives 24 coins. 30 is more than 24! Pick Desk A! More coins, more snacks!",
              "es": "La Mesa A da 30 monedas. La Mesa B da 24 monedas. ¡30 es más que 24! ¡Elige la Mesa A! ¡Más monedas, más bocadillos!"
            }
          ]
        },
        {
          "type": "challenge",
          "id": "2b",
          "ask": {
            "who": "traveler",
            "en": "For <b>$6</b>, Desk A gives <b>30 coins</b>. For <b>$4</b>, Desk B gives <b>24 coins</b>. Which desk gives more coins <b>per dollar</b>?",
            "es": "Por <b>$6</b>, la Mesa A da <b>30 monedas</b>. Por <b>$4</b>, la Mesa B da <b>24 monedas</b>. ¿Qué mesa da más monedas <b>por dólar</b>?"
          },
          "hint": {
            "en": "Try: For each desk, divide the coins by the dollars. Then compare the two unit rates.",
            "es": "Intenta: Para cada mesa, divide las monedas entre los dólares. Luego compara las dos tasas unitarias."
          },
          "frame": {
            "en": "“Desk A gives ____ coins per dollar. Desk B gives ____ coins per dollar. So Desk ____ gives more.”",
            "es": "“La Mesa A da ____ monedas por dólar. La Mesa B da ____ monedas por dólar. Entonces la Mesa ____ da más.”"
          },
          "choices": [
            {
              "en": "Desk A. 30 coins is more than 24 coins.",
              "es": "La Mesa A. 30 monedas son más que 24 monedas.",
              "correct": false,
              "why": {
                "en": "You compared the totals. But Desk A asks for more dollars. Find the coins for $1 at each desk.",
                "es": "Comparaste los totales. Pero la Mesa A pide más dólares. Halla las monedas por $1 en cada mesa."
              }
            },
            {
              "en": "Desk B. It gives 6 coins for each $1.",
              "es": "La Mesa B. Da 6 monedas por cada $1.",
              "correct": true
            },
            {
              "en": "Desk A. It gives 6 coins for each $1.",
              "es": "La Mesa A. Da 6 monedas por cada $1.",
              "correct": false,
              "why": {
                "en": "At Desk A, 6 is the number of dollars. Divide the coins by the dollars at each desk.",
                "es": "En la Mesa A, 6 es el número de dólares. Divide las monedas entre los dólares en cada mesa."
              }
            }
          ],
          "goodEn": "✅ Right! Desk A: 30 coins ÷ $6 = 5 coins per dollar. Desk B: 24 coins ÷ $4 = 6 coins per dollar. TOKYO UNLOCKED!",
          "goodEs": "¡Correcto! Mesa A: 30 monedas ÷ $6 = 5 monedas por dólar. Mesa B: 24 monedas ÷ $4 = 6 monedas por dólar. ¡TOKIO DESBLOQUEADO!",
          "badEn": "Find the coins for $1 at each desk. Then compare.",
          "badEs": "Halla las monedas por $1 en cada mesa. Luego compara.",
          "solveBeat": {
            "who": "traveler",
            "en": "We have our coins! Only the Last Gateway is left. ATLAS-1, please stop looking at the snack shop.",
            "es": "¡Tenemos las monedas! Solo falta la Última Puerta. ATLAS-1, deja de mirar la tienda de bocadillos."
          },
          "help": {
            "conceptual": {
              "en": "Think: The two desks ask for different amounts of money. How can you make it fair to compare them?",
              "es": "Piensa: Las dos mesas piden cantidades diferentes de dinero. ¿Cómo puedes compararlas de forma justa?"
            },
            "procedural": {
              "en": "Try: For each desk, divide the coins by the dollars. Then compare the two unit rates.",
              "es": "Intenta: Para cada mesa, divide las monedas entre los dólares. Luego compara las dos tasas unitarias."
            },
            "example": {
              "en": "Example: Shop X gives 14 stickers for $2. 14 ÷ 2 = 7 per dollar. Shop Y gives 24 stickers for $3. 24 ÷ 3 = 8 per dollar. Shop Y gives more per dollar.",
              "es": "Ejemplo: La Tienda X da 14 pegatinas por $2. 14 ÷ 2 = 7 por dólar. La Tienda Y da 24 pegatinas por $3. 24 ÷ 3 = 8 por dólar. La Tienda Y da más por dólar."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c4",
          "skill": "main_idea",
          "standard": "RI.6.2",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "act2",
          "ask": {
            "who": "log",
            "en": "What is Lina mainly doing in Tokyo?",
            "es": "¿Qué hace principalmente Lina en Tokio?"
          },
          "choices": [
            {
              "en": "Writing the ratio of guides to travelers.",
              "es": "Escribir la razón de guías a viajeros.",
              "correct": false,
              "why": {
                "en": "Lina did that in Paris. Think about the train and the two money desks.",
                "es": "Lina hizo eso en París. Piensa en el tren y en las dos mesas de dinero."
              }
            },
            {
              "en": "Finding the amount for 1 to solve problems about time and money.",
              "es": "Hallar la cantidad para 1 para resolver problemas de tiempo y dinero.",
              "correct": true
            },
            {
              "en": "Counting the bags for each traveler.",
              "es": "Contar las maletas de cada viajero.",
              "correct": false,
              "why": {
                "en": "There are no bags to count in this act. Think about the train and the two money desks.",
                "es": "No hay maletas que contar en este acto. Piensa en el tren y en las dos mesas de dinero."
              }
            }
          ]
        },
        {
          "type": "comprehension",
          "id": "c5",
          "skill": "sequence",
          "standard": "RI.6.3",
          "dok": 2,
          "interaction": "sequence",
          "passageRef": "act2",
          "ask": {
            "who": "log",
            "en": "Put the events of the Tokyo chapter in order.",
            "es": "Ordena los sucesos del capítulo de Tokio."
          },
          "items": [
            {
              "en": "Lina finds that the train trip takes 4 hours.",
              "es": "Lina halla que el viaje en tren toma 4 horas.",
              "order": 1
            },
            {
              "en": "ATLAS-1 picks Desk A because 30 is more than 24.",
              "es": "ATLAS-1 elige la Mesa A porque 30 es más que 24.",
              "order": 2
            },
            {
              "en": "Lina finds the coins per dollar and picks Desk B.",
              "es": "Lina halla las monedas por dólar y elige la Mesa B.",
              "order": 3
            }
          ]
        }
      ]
    },
    {
      "id": "final",
      "tab": "Final Trip",
      "kicker": "Final Trip · The Better Buy",
      "title": "The Last Gateway",
      "advanceLabel": "Finish the Trip 🎉",
      "steps": [
        {
          "type": "beats",
          "art": "final-challenge.png",
          "alt": "Lina stands before a huge glowing globe gateway with ratio tables and route lines orbiting her",
          "lastLabel": "Open the gateway ▶",
          "beats": [
            {
              "who": "log",
              "caption": true,
              "en": "This is the Last Gateway! Your club needs plane tickets. Pick the better buy and the gateway will open.",
              "es": "¡Esta es la Última Puerta! Tu club necesita boletos de avión. Elige la mejor compra y la puerta se abrirá.",
              "vocab": [
                {
                  "term": "better buy",
                  "en": "The choice that costs less for each item.",
                  "es": "La opción que cuesta menos por cada artículo."
                }
              ]
            },
            {
              "who": "traveler",
              "en": "I need the price for just 1 ticket. That is the unit price. Then I can compare the deals.",
              "es": "Necesito el precio de solo 1 boleto. Ese es el precio unitario. Luego puedo comparar las ofertas.",
              "vocab": [
                {
                  "term": "unit price",
                  "en": "The cost of 1 item, like $2 for 1 apple.",
                  "es": "El costo de 1 artículo, como $2 por 1 manzana."
                }
              ]
            },
            {
              "who": "log",
              "caption": true,
              "en": "The Blue Deal is 3 tickets for $12. The Gold Deal is 5 tickets for $15.",
              "es": "La Oferta Azul es 3 boletos por $12. La Oferta Dorada es 5 boletos por $15."
            },
            {
              "who": "compass",
              "misconception": true,
              "en": "$12 is less than $15. Blue is the better buy! We can spend the rest on snacks!",
              "es": "$12 es menos que $15. ¡La Azul es la mejor compra! ¡Podemos gastar el resto en bocadillos!"
            }
          ]
        },
        {
          "type": "challenge",
          "id": "F",
          "ask": {
            "who": "traveler",
            "en": "The Blue Deal is <b>3 tickets for $12</b>. The Gold Deal is <b>5 tickets for $15</b>. Which deal is the better buy, and why?",
            "es": "La Oferta Azul es <b>3 boletos por $12</b>. La Oferta Dorada es <b>5 boletos por $15</b>. ¿Cuál es la mejor compra y por qué?"
          },
          "hint": {
            "en": "Try: For each deal, divide the total price by the number of tickets. Then compare the two unit prices.",
            "es": "Intenta: Para cada oferta, divide el precio total entre el número de boletos. Luego compara los dos precios unitarios."
          },
          "frame": {
            "en": "“Blue costs $____ per ticket. Gold costs $____ per ticket. So the ____ Deal is the better buy.”",
            "es": "“La Azul cuesta $____ por boleto. La Dorada cuesta $____ por boleto. Entonces la Oferta ____ es la mejor compra.”"
          },
          "choices": [
            {
              "en": "The Blue Deal, because $12 is less than $15.",
              "es": "La Oferta Azul, porque $12 es menos que $15.",
              "correct": false,
              "why": {
                "en": "You compared the total prices. But the deals have different numbers of tickets. Find the price of 1 ticket in each deal.",
                "es": "Comparaste los precios totales. Pero las ofertas tienen números diferentes de boletos. Halla el precio de 1 boleto en cada oferta."
              }
            },
            {
              "en": "The Gold Deal, because each ticket costs less.",
              "es": "La Oferta Dorada, porque cada boleto cuesta menos.",
              "correct": true
            },
            {
              "en": "The Gold Deal, because 5 tickets is more than 3 tickets.",
              "es": "La Oferta Dorada, porque 5 boletos son más que 3 boletos.",
              "correct": false,
              "why": {
                "en": "More tickets does not always mean a better buy. You need a better reason. Find the price of 1 ticket in each deal.",
                "es": "Más boletos no siempre es mejor compra. Necesitas una razón mejor. Halla el precio de 1 boleto en cada oferta."
              }
            }
          ],
          "goodEn": "✅ GATEWAY OPEN! Blue: $12 ÷ 3 = $4 per ticket. Gold: $15 ÷ 5 = $3 per ticket. Gold is the better buy!",
          "goodEs": "¡PUERTA ABIERTA! Azul: $12 ÷ 3 = $4 por boleto. Dorada: $15 ÷ 5 = $3 por boleto. ¡La Dorada es la mejor compra!",
          "badEn": "Find the price of 1 ticket in each deal. Then compare.",
          "badEs": "Halla el precio de 1 boleto en cada oferta. Luego compara.",
          "solveBeat": {
            "who": "traveler",
            "en": "Five Blue tickets would cost $20. We paid $15. We saved $5! OK, ATLAS-1. NOW you can buy snacks.",
            "es": "Cinco boletos de la Oferta Azul costarían $20. Pagamos $15. ¡Ahorramos $5! Está bien, ATLAS-1. AHORA puedes comprar bocadillos."
          },
          "help": {
            "conceptual": {
              "en": "Think: The total price is for the whole deal. The deals have different numbers of tickets. What does just 1 ticket cost?",
              "es": "Piensa: El precio total es por toda la oferta. Las ofertas tienen números diferentes de boletos. ¿Cuánto cuesta solo 1 boleto?"
            },
            "procedural": {
              "en": "Try: For each deal, divide the total price by the number of tickets. Then compare the two unit prices.",
              "es": "Intenta: Para cada oferta, divide el precio total entre el número de boletos. Luego compara los dos precios unitarios."
            },
            "example": {
              "en": "Example: Pack X is 2 pens for $10. 10 ÷ 2 = $5 per pen. Pack Y is 4 pens for $24. 24 ÷ 4 = $6 per pen. Pack X is the better buy.",
              "es": "Ejemplo: El Paquete X es 2 plumas por $10. 10 ÷ 2 = $5 por pluma. El Paquete Y es 4 plumas por $24. 24 ÷ 4 = $6 por pluma. El Paquete X es la mejor compra."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c6",
          "skill": "inference",
          "standard": "RL.6.1",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "final",
          "ask": {
            "who": "log",
            "en": "What mistake does ATLAS-1 make with the stamps, coins, and tickets?",
            "es": "¿Qué error comete ATLAS-1 con los sellos, las monedas y los boletos?"
          },
          "hint": {
            "en": "Read what ATLAS-1 says about the stamp machine and the money desks. Which numbers does it use?",
            "es": "Lee lo que dice ATLAS-1 sobre la máquina de sellos y las mesas de dinero. ¿Qué números usa?"
          },
          "choices": [
            {
              "en": "It does not want Lina to finish the trip.",
              "es": "No quiere que Lina termine el viaje.",
              "correct": false,
              "why": {
                "en": "ATLAS-1 is excited about the trip. It even wants to pack snacks! Look at which numbers it uses.",
                "es": "ATLAS-1 está feliz por el viaje. ¡Hasta quiere llevar bocadillos! Mira qué números usa."
              }
            },
            {
              "en": "The gates show the wrong numbers.",
              "es": "Las puertas muestran números equivocados.",
              "correct": false,
              "why": {
                "en": "Lina uses the same numbers and she gets it right. Look at what ATLAS-1 does with them.",
                "es": "Lina usa los mismos números y acierta. Mira qué hace ATLAS-1 con ellos."
              }
            },
            {
              "en": "It looks at the totals and does not find the amount for 1.",
              "es": "Mira los totales y no halla la cantidad para 1.",
              "correct": true
            }
          ]
        },
        {
          "type": "comprehension",
          "id": "c7",
          "skill": "prediction",
          "standard": "RL.6.3",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "final",
          "ask": {
            "who": "log",
            "en": "The Last Gateway is open. What will Lina most likely do next?",
            "es": "La Última Puerta está abierta. ¿Qué hará Lina probablemente después?"
          },
          "choices": [
            {
              "en": "Take her travel club on the trip.",
              "es": "Hacer el viaje con su club.",
              "correct": true
            },
            {
              "en": "Go back and lock the Paris gate.",
              "es": "Regresar y cerrar la puerta de París.",
              "correct": false,
              "why": {
                "en": "Lina worked hard to open the gates. Think about what her club wants.",
                "es": "Lina trabajó mucho para abrir las puertas. Piensa en lo que quiere su club."
              }
            },
            {
              "en": "Stop using unit rates.",
              "es": "Dejar de usar tasas unitarias.",
              "correct": false,
              "why": {
                "en": "Unit rates helped Lina open the gates and save money. Think about what her club wants.",
                "es": "Las tasas unitarias ayudaron a Lina a abrir las puertas y ahorrar dinero. Piensa en lo que quiere su club."
              }
            }
          ]
        }
      ]
    }
  ],
  "glossary": [
    {
      "ico": "⚖️",
      "en": "Ratio",
      "es": "razón",
      "def": "A way to compare two amounts, like 3 to 2."
    },
    {
      "ico": "💰",
      "en": "Unit price",
      "es": "precio unitario",
      "def": "The cost of 1 item, like $2 for 1 apple."
    },
    {
      "ico": "🧪",
      "en": "Equivalent ratio",
      "es": "razón equivalente",
      "def": "A different ratio with the same pattern. 1 : 3 is equivalent to 4 : 12."
    },
    {
      "ico": "📊",
      "en": "Ratio table",
      "es": "tabla de razones",
      "def": "A table of equal ratios. Every pair of numbers shows the same rate."
    },
    {
      "ico": "📈",
      "en": "Rate",
      "es": "tasa",
      "def": "A ratio that compares two amounts with different units, like 60 miles in 2 hours."
    },
    {
      "ico": "☝️",
      "en": "Per",
      "es": "por",
      "def": "For each one. $5 per book means $5 for each book."
    },
    {
      "ico": "⚡",
      "en": "Unit rate",
      "es": "tasa unitaria",
      "def": "A rate for just 1 of something, like 30 miles in 1 hour."
    },
    {
      "ico": "💲",
      "en": "Better buy",
      "es": "mejor compra",
      "def": "The choice that costs less for each item."
    },
    {
      "ico": "✈️",
      "en": "Constant",
      "es": "constante",
      "def": "Staying the same. A constant speed does not change."
    }
  ],
  "complete": {
    "art": "celebrate.png",
    "alt": "Lina celebrates with arms wide, surrounded by world landmarks, fireworks, and a passport full of stamps",
    "badge": "🎉✈️⭐",
    "titleEn": "Trip Complete!",
    "en": "The whole travel club wins the trip! You found <b>unit rates</b> for passports, trains, and coins. You used the <b>unit price</b> to pick the better buy. ATLAS-1 is very proud of you. It is also very full of snacks. Great work!",
    "es": "¡Todo el club gana el viaje! Hallaste tasas unitarias para pasaportes, trenes y monedas. Usaste el precio unitario para elegir la mejor compra. ATLAS-1 está muy orgulloso de ti. También está lleno de bocadillos. ¡Excelente trabajo!",
    "master": {
      "headingEn": "One last problem! Solve it to earn your Master Certificate.",
      "promptEn": "A car goes <strong>180 miles in 3 hours</strong>. Its speed is constant. How many hours does it need to go <strong>300 miles</strong>?",
      "promptEs": "Un auto recorre 180 millas en 3 horas. Su velocidad es constante. ¿Cuántas horas necesita para recorrer 300 millas?",
      "choices": [
        {
          "en": "A) 5 hours",
          "es": "A) 5 horas",
          "correct": true
        },
        {
          "en": "B) 60 hours",
          "es": "B) 60 horas",
          "correct": false
        },
        {
          "en": "C) 123 hours",
          "es": "C) 123 horas",
          "correct": false
        }
      ],
      "goodEn": "🏆 <b>You are a Unit Rate Master!</b> 180 ÷ 3 = 60 miles per hour, and 300 ÷ 60 = 5 hours. 🌟",
      "badEn": "Not yet. First find how many miles the car goes in 1 hour. Then use that number to find the hours.",
      "certifyTitle": "🏆 Master Certified: Mission Complete!"
    }
  }
};
