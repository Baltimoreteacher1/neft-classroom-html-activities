/* Upgraded Publisher-Grade Graphic Novel Story · u8-1.story.js */
window.GN_STORY = {
  "meta": {
    "unit": 8,
    "version": 1,
    "level": "Support",
    "title": "Court Vision: The Data Analyst",
    "standard": "6.DS.1",
    "readingStandard": "RL.6.1",
    "assessment": "Graphic Novel U8 #1: Court Vision: The Data Analyst",
    "artBase": "../_art/unit8/",
    "home": "../index.html",
    "artFocus": {
      "celebrate.png": [
        50,
        50
      ],
      "cover.png": [
        45,
        25
      ],
      "data-room.png": [
        45,
        30
      ],
      "final-analysis.png": [
        45,
        45
      ],
      "mean-median.png": [
        50,
        45
      ],
      "spread-mad.png": [
        50,
        45
      ]
    }
  },
  "cast": {
    "analyst": {
      "name": "Jada Brooks",
      "role": "protagonist",
      "color": "#047857",
      "tagIcon": "🏀",
      "blurb": "Team data helper · Always puts the numbers in order first",
      "portrait": {
        "skin": "#8d522c",
        "hair": "#0f172a",
        "hairStyle": 5,
        "gear": "headband"
      }
    },
    "stats": {
      "name": "BUZZER-3",
      "role": "companion",
      "color": "#ea580c",
      "tagIcon": "🤖",
      "blurb": "Scoreboard robot · Too excited to put numbers in order",
      "portrait": {
        "bot": true,
        "accent": "#ea580c"
      },
      "figure": "../_art/characters/u8-stats.png"
    },
    "coach": {
      "name": "Coach Elena Alvarez",
      "role": "specialist",
      "color": "#1d4ed8",
      "tagIcon": "📋",
      "blurb": "Head coach · Wants a player who is steady",
      "portrait": {
        "outfit": "coach",
        "skin": "#c68453",
        "hair": "#3b2314",
        "hairStyle": "braid",
        "earrings": true
      }
    }
  },
  "cover": {
    "art": "cover.png",
    "alt": "A young sports data analyst stands in an arena data room surrounded by glowing holographic basketball stats",
    "blurbEn": "You are <b>Jada</b>, the team's data helper! It is the last game of the season. Coach must pick one player for the last shot. Use the <b>range</b> and the <b>interquartile range</b> to find the most steady player. BUZZER-3, the scoreboard robot, wants to help. But it never puts the numbers in order!",
    "blurbEs": "Eres Jada, la ayudante de datos del equipo. Es el último partido de la temporada. La entrenadora debe elegir a una persona para el último tiro. Usa el rango y el rango intercuartílico para hallar a quien es más constante. BUZZER-3, el robot del marcador, quiere ayudar. ¡Pero nunca pone los números en orden!",
    "startLabel": "Start the Game 🏀"
  },
  "acts": [
    {
      "id": "act1",
      "tab": "Act 1: The Big Question",
      "kicker": "Act 1 · Variability and Range",
      "title": "The Big Question",
      "advanceLabel": "Bring the data to Coach 🏀",
      "steps": [
        {
          "type": "beats",
          "art": "data-room.png",
          "alt": "Jada sits at a glowing analyst desk studying holographic player statistics",
          "lastLabel": "Pick the question ▶",
          "beats": [
            {
              "who": "coach",
              "caption": true,
              "en": "Jada! Tonight is the last game of the season. One player will take our last shot. Help me pick!",
              "es": "¡Jada! Hoy es el último partido de la temporada. Una persona hará nuestro último tiro. ¡Ayúdame a elegir!"
            },
            {
              "who": "coach",
              "caption": true,
              "en": "I want a steady player. Someone who scores about the same in every game. If we pick wrong, we lose!",
              "es": "Quiero a alguien constante. Alguien que anote casi lo mismo en cada partido. Si elegimos mal, ¡perdemos!"
            },
            {
              "who": "analyst",
              "en": "Let's look at Jordan first. I want to know how much Jordan's points vary from game to game.",
              "es": "Veamos primero a Jordan. Quiero saber cuánto varían los puntos de Jordan de un partido a otro.",
              "vocab": [
                {
                  "term": "vary",
                  "en": "To change or be different. If points vary a lot, they are spread far apart.",
                  "es": "Cambiar o ser diferente. Si los puntos varían mucho, están muy separados."
                }
              ]
            },
            {
              "who": "stats",
              "misconception": true,
              "en": "Easy! Ask how many points Jordan scored last night. One number! Done! BZZZT!",
              "es": "¡Fácil! Pregunta cuántos puntos anotó Jordan anoche. ¡Un número! ¡Listo! ¡BZZZT!"
            }
          ]
        },
        {
          "type": "comprehension",
          "id": "c1",
          "skill": "key_details",
          "standard": "RI.6.1",
          "dok": 1,
          "interaction": "mc",
          "passageRef": "act1.beat1",
          "ask": {
            "who": "coach",
            "en": "Why does Coach need Jada to study the data tonight?",
            "es": "¿Por qué necesita la entrenadora que Jada estudie los datos esta noche?"
          },
          "choices": [
            {
              "en": "To clean the desk in the data room.",
              "es": "Para limpiar el escritorio de la sala de datos.",
              "correct": false,
              "why": {
                "en": "Coach does not talk about the desk. Read what Coach says about the last shot.",
                "es": "La entrenadora no habla del escritorio. Lee lo que dice sobre el último tiro."
              }
            },
            {
              "en": "To help pick a steady player for the last shot.",
              "es": "Para ayudar a elegir a alguien constante para el último tiro.",
              "correct": true
            },
            {
              "en": "To teach BUZZER-3 how to play basketball.",
              "es": "Para enseñarle a BUZZER-3 a jugar baloncesto.",
              "correct": false,
              "why": {
                "en": "That would be funny! But read what Coach says about the last shot.",
                "es": "¡Eso sería divertido! Pero lee lo que dice la entrenadora sobre el último tiro."
              }
            }
          ]
        },
        {
          "type": "challenge",
          "id": "1a",
          "ask": {
            "who": "coach",
            "en": "I want to know if Jordan is steady. Which question asks how much Jordan's points <b>vary</b>?",
            "es": "Quiero saber si Jordan es constante. ¿Qué pregunta trata de cuánto <b>varían</b> los puntos de Jordan?"
          },
          "hint": {
            "en": "Try: Answer each question in your head. Put an X on a question if one number answers it.",
            "es": "Intenta: Contesta cada pregunta en tu mente. Tacha una pregunta si un solo número la contesta."
          },
          "frame": {
            "en": "“This question is about how points vary because it asks about ____.”",
            "es": "“Esta pregunta trata de cómo varían los puntos porque pregunta sobre ____.”"
          },
          "choices": [
            {
              "en": "How many points did Jordan score last night?",
              "es": "¿Cuántos puntos anotó Jordan anoche?",
              "correct": false,
              "why": {
                "en": "That question is about one game. One number cannot show a change. Look for a question about many games.",
                "es": "Esa pregunta es sobre un solo partido. Un número no puede mostrar un cambio. Busca una pregunta sobre muchos partidos."
              }
            },
            {
              "en": "How far apart are Jordan's points from game to game?",
              "es": "¿Qué tan separados están los puntos de Jordan de un partido a otro?",
              "correct": true
            },
            {
              "en": "How tall is Jordan?",
              "es": "¿Cuánto mide Jordan?",
              "correct": false,
              "why": {
                "en": "That question is about height, not points. Look for a question about points in many games.",
                "es": "Esa pregunta es sobre la altura, no los puntos. Busca una pregunta sobre los puntos en muchos partidos."
              }
            }
          ],
          "goodEn": "✅ Yes! That question is about the spread (how far apart the numbers are). It asks if the points are close together or far apart.",
          "goodEs": "¡Sí! Esa pregunta es sobre la dispersión. Pregunta si los puntos están juntos o separados.",
          "badEn": "Look for a question about how the points change.",
          "badEs": "Busca una pregunta sobre cómo cambian los puntos.",
          "solveBeat": {
            "who": "analyst",
            "en": "Good question! Now I need Jordan's points from many games. BUZZER-3, please don't mix them up.",
            "es": "¡Buena pregunta! Ahora necesito los puntos de Jordan en muchos partidos. BUZZER-3, no los mezcles, por favor."
          },
          "help": {
            "conceptual": {
              "en": "Think: Does the question need just one number? Or does it need many numbers that can be different?",
              "es": "Piensa: ¿La pregunta necesita solo un número? ¿O necesita muchos números que pueden ser diferentes?"
            },
            "procedural": {
              "en": "Try: Answer each question in your head. Put an X on a question if one number answers it.",
              "es": "Intenta: Contesta cada pregunta en tu mente. Tacha una pregunta si un solo número la contesta."
            },
            "example": {
              "en": "Example: “How much does the time to walk to school vary?” You need the times from many days. “How long did I walk today?” needs only one time.",
              "es": "Ejemplo: “¿Cuánto varía el tiempo para caminar a la escuela?” Necesitas los tiempos de muchos días. “¿Cuánto tiempo caminé hoy?” necesita solo un tiempo."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c2",
          "skill": "vocab_in_context",
          "standard": "RI.6.4",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "act1.1a",
          "ask": {
            "who": "coach",
            "en": "In the story, what does the word <b>vary</b> mean?",
            "es": "En la historia, ¿qué significa la palabra <b>variar</b>?"
          },
          "hint": {
            "en": "Jada wants to look at many games, not one. What does she want to see?",
            "es": "Jada quiere mirar muchos partidos, no uno. ¿Qué quiere ver?"
          },
          "choices": [
            {
              "en": "To stay the same every time.",
              "es": "Quedarse igual cada vez.",
              "correct": false,
              "why": {
                "en": "That is the opposite. Steady points stay about the same. What do points do when they vary?",
                "es": "Eso es lo contrario. Los puntos constantes son casi iguales. ¿Qué hacen los puntos cuando varían?"
              }
            },
            {
              "en": "To score the most points.",
              "es": "Anotar la mayor cantidad de puntos.",
              "correct": false,
              "why": {
                "en": "Vary does not mean more. Read the words “from game to game.” What can happen to the points?",
                "es": "Variar no significa más. Lee las palabras “de un partido a otro”. ¿Qué puede pasar con los puntos?"
              }
            },
            {
              "en": "To change or be different.",
              "es": "Cambiar o ser diferente.",
              "correct": true
            }
          ]
        },
        {
          "type": "challenge",
          "id": "1b",
          "art": "data-room.png",
          "alt": "A holographic table of Jordan's points per game glows on the analyst desk",
          "ask": {
            "who": "analyst",
            "en": "Here are Jordan's points in six games: <b>8, 12, 14, 16, 6, 10</b>. What is the <b>range</b> of the points?",
            "es": "Estos son los puntos de Jordan en seis partidos: <b>8, 12, 14, 16, 6, 10</b>. ¿Cuál es el <b>rango</b> de los puntos?",
            "vocab": [
              {
                "term": "range",
                "en": "The greatest value minus the least value. It shows the spread of all the data.",
                "es": "El valor mayor menos el valor menor. Muestra la dispersión de todos los datos."
              }
            ]
          },
          "hint": {
            "en": "Try: Find the greatest number and the least number. Subtract the least from the greatest.",
            "es": "Intenta: Halla el número mayor y el número menor. Resta el menor del mayor."
          },
          "frame": {
            "en": "“The range is ____ − ____ = ____ points.”",
            "es": "“El rango es ____ − ____ = ____ puntos.”"
          },
          "choices": [
            {
              "en": "22 points",
              "es": "22 puntos",
              "correct": false,
              "why": {
                "en": "You added the greatest and the least. The range is the distance between them. Which operation finds a distance?",
                "es": "Sumaste el mayor y el menor. El rango es la distancia entre ellos. ¿Qué operación halla una distancia?"
              }
            },
            {
              "en": "10 points",
              "es": "10 puntos",
              "correct": true
            },
            {
              "en": "16 points",
              "es": "16 puntos",
              "correct": false,
              "why": {
                "en": "16 is only the greatest number. The range also uses the least number. How far apart are they?",
                "es": "16 es solo el número mayor. El rango también usa el número menor. ¿Qué tan separados están?"
              }
            }
          ],
          "goodEn": "✅ Correct! The greatest is 16 and the least is 6. The range is 16 − 6 = 10 points.",
          "goodEs": "¡Correcto! El mayor es 16 y el menor es 6. El rango es 16 − 6 = 10 puntos.",
          "badEn": "Find the greatest number and the least number. How far apart are they?",
          "badEs": "Halla el número mayor y el número menor. ¿Qué tan separados están?",
          "solveBeat": {
            "who": "analyst",
            "en": "The range uses only two games, the best and the worst. What about the other games? Let's ask Coach!",
            "es": "El rango usa solo dos partidos, el mejor y el peor. ¿Y los otros partidos? ¡Preguntemos a la entrenadora!"
          },
          "help": {
            "conceptual": {
              "en": "Think: The range tells how far the data goes from end to end. Which two numbers are at the ends?",
              "es": "Piensa: El rango dice qué tan lejos llegan los datos de un extremo al otro. ¿Qué dos números están en los extremos?"
            },
            "procedural": {
              "en": "Try: Find the greatest number and the least number. Subtract the least from the greatest.",
              "es": "Intenta: Halla el número mayor y el número menor. Resta el menor del mayor."
            },
            "example": {
              "en": "Example: The points are 3, 9, 5, 7. The greatest is 9. The least is 3. The range is 9 − 3 = 6.",
              "es": "Ejemplo: Los puntos son 3, 9, 5, 7. El mayor es 9. El menor es 3. El rango es 9 − 3 = 6."
            }
          }
        },
        {
          "type": "comprehension",
          "id": "c3",
          "skill": "cite_evidence",
          "standard": "RL.6.1",
          "dok": 2,
          "interaction": "evidence",
          "passageRef": "act1.beat1",
          "ask": {
            "who": "coach",
            "en": "Tap the line that shows BUZZER-3 looking at only <b>one</b> game.",
            "es": "Toca la línea que muestra que BUZZER-3 mira <b>un solo</b> partido."
          },
          "choices": [
            {
              "en": "“Ask how many points Jordan scored last night. One number!”",
              "es": "“Pregunta cuántos puntos anotó Jordan anoche. ¡Un número!”",
              "correct": true
            },
            {
              "en": "“I want to know how much Jordan's points vary from game to game.”",
              "es": "“Quiero saber cuánto varían los puntos de Jordan de un partido a otro.”",
              "correct": false,
              "why": {
                "en": "Jada says this line. She wants to look at many games. Find what BUZZER-3 says.",
                "es": "Jada dice esta línea. Ella quiere mirar muchos partidos. Busca lo que dice BUZZER-3."
              }
            },
            {
              "en": "“One player will take our last shot.”",
              "es": "“Una persona hará nuestro último tiro.”",
              "correct": false,
              "why": {
                "en": "Coach says this line. It is about tonight's shot. Find what BUZZER-3 says.",
                "es": "La entrenadora dice esta línea. Es sobre el tiro de hoy. Busca lo que dice BUZZER-3."
              }
            }
          ]
        }
      ]
    },
    {
      "id": "act2",
      "tab": "Act 2: Center of the Game",
      "kicker": "Act 2 · Quartiles and Interquartile Range",
      "title": "Center of the Game",
      "advanceLabel": "Report the stats ⚡",
      "steps": [
        {
          "type": "beats",
          "art": "mean-median.png",
          "alt": "Jada points at a holographic display showing numbers balancing to find a center",
          "lastLabel": "Find the median ▶",
          "beats": [
            {
              "who": "coach",
              "caption": true,
              "en": "The range looks at the ends of the data. I also want to know about the middle!",
              "es": "El rango mira los extremos de los datos. ¡También quiero saber sobre el centro!"
            },
            {
              "who": "coach",
              "caption": true,
              "en": "Cut the data into four equal parts. The cuts are called quartiles. Then look at the middle half.",
              "es": "Corta los datos en cuatro partes iguales. Los cortes se llaman cuartiles. Luego mira la mitad central.",
              "vocab": [
                {
                  "term": "quartiles",
                  "en": "Three numbers that cut ordered data into four equal parts. The median is the one in the middle.",
                  "es": "Tres números que cortan los datos ordenados en cuatro partes iguales. La mediana es el número del medio."
                }
              ]
            },
            {
              "who": "analyst",
              "en": "I'll put the points in order. Then I'll find the median. The median is the middle of the data.",
              "es": "Pondré los puntos en orden. Luego hallaré la mediana. La mediana es el centro de los datos.",
              "vocab": [
                {
                  "term": "median",
                  "en": "The middle of the data when the numbers are in order.",
                  "es": "El centro de los datos cuando los números están en orden."
                }
              ]
            },
            {
              "who": "stats",
              "misconception": true,
              "en": "In order? No time! I see 14 and 16 in the middle. The median is 15! BZZZT!",
              "es": "¿En orden? ¡No hay tiempo! Veo 14 y 16 en el medio. ¡La mediana es 15! ¡BZZZT!"
            }
          ]
        },
        {
          "type": "comprehension",
          "id": "c4",
          "skill": "main_idea",
          "standard": "RI.6.2",
          "dok": 2,
          "interaction": "mc",
          "passageRef": "act2.beat1",
          "ask": {
            "who": "coach",
            "en": "What is this chapter mainly about?",
            "es": "¿De qué trata principalmente este capítulo?"
          },
          "choices": [
            {
              "en": "Choosing which player gets a new shirt.",
              "es": "Elegir qué jugador recibe una camiseta nueva.",
              "correct": false,
              "why": {
                "en": "No one talks about shirts. Read what Coach wants to know about the data.",
                "es": "Nadie habla de camisetas. Lee lo que la entrenadora quiere saber sobre los datos."
              }
            },
            {
              "en": "Finding the spread of the middle half of the data.",
              "es": "Hallar la dispersión de la mitad central de los datos.",
              "correct": true
            },
            {
              "en": "Teaching BUZZER-3 to count to four.",
              "es": "Enseñarle a BUZZER-3 a contar hasta cuatro.",
              "correct": false,
              "why": {
                "en": "Coach says to cut the data into four parts. Why? Read what Coach says to look at next.",
                "es": "La entrenadora dice que hay que cortar los datos en cuatro partes. ¿Por qué? Lee qué dice que hay que mirar después."
              }
            }
          ]
        },
        {
          "type": "challenge",
          "id": "2a",
          "ask": {
            "who": "coach",
            "en": "Jordan's points were <b>8, 12, 14, 16, 6, 10</b>. They are not in order yet. What is the <b>median</b>?",
            "es": "Los puntos de Jordan fueron <b>8, 12, 14, 16, 6, 10</b>. Todavía no están en orden. ¿Cuál es la <b>mediana</b>?"
          },
          "hint": {
            "en": "Try: Write the numbers from least to greatest. Cross off one number from each end until two are left. Find the number halfway between them.",
            "es": "Intenta: Escribe los números de menor a mayor. Tacha un número de cada extremo hasta que queden dos. Halla el número que está justo a la mitad entre ellos."
          },
          "frame": {
            "en": "“The two middle numbers are ____ and ____. The median is ____.”",
            "es": "“Los dos números del medio son ____ y ____. La mediana es ____.”"
          },
          "choices": [
            {
              "en": "15 points",
              "es": "15 puntos",
              "correct": false,
              "why": {
                "en": "You used the two numbers in the middle of the mixed list. Put the numbers in order first. Then look again.",
                "es": "Usaste los dos números del medio de la lista mezclada. Primero pon los números en orden. Luego mira otra vez."
              }
            },
            {
              "en": "11 points",
              "es": "11 puntos",
              "correct": true
            },
            {
              "en": "10 points",
              "es": "10 puntos",
              "correct": false,
              "why": {
                "en": "10 is one of the two middle numbers. With six numbers, there are two in the middle. Find the number halfway between them.",
                "es": "10 es uno de los dos números del medio. Con seis números, hay dos en el medio. Halla el número que está justo a la mitad entre ellos."
              }
            }
          ],
          "goodEn": "✅ Yes! In order: 6, 8, 10, 12, 14, 16. The middle numbers are 10 and 12. Halfway between them is 11.",
          "goodEs": "¡Sí! En orden: 6, 8, 10, 12, 14, 16. Los números del medio son 10 y 12. A la mitad entre ellos está 11.",
          "badEn": "Put the numbers in order first. Then find the middle.",
          "badEs": "Primero pon los números en orden. Luego halla el centro.",
          "solveBeat": {
            "who": "analyst",
            "en": "The median cuts the data in half. Now I can find the middle of each half. Those are quartiles too!",
            "es": "La mediana corta los datos por la mitad. Ahora puedo hallar el centro de cada mitad. ¡Esos también son cuartiles!"
          },
          "help": {
            "conceptual": {
              "en": "Think: Is the list in order from least to greatest? The middle of a mixed list does not tell you much.",
              "es": "Piensa: ¿Está la lista en orden de menor a mayor? El centro de una lista mezclada no dice mucho."
            },
            "procedural": {
              "en": "Try: Write the numbers from least to greatest. Cross off one number from each end until two are left. Find the number halfway between them.",
              "es": "Intenta: Escribe los números de menor a mayor. Tacha un número de cada extremo hasta que queden dos. Halla el número que está justo a la mitad entre ellos."
            },
            "example": {
              "en": "Example: The list is 9, 3, 5, 1. In order, it is 1, 3, 5, 9. The middle numbers are 3 and 5. The median is 4.",
              "es": "Ejemplo: La lista es 9, 3, 5, 1. En orden es 1, 3, 5, 9. Los números del medio son 3 y 5. La mediana es 4."
            }
          }
        },
        {
          "type": "challenge",
          "id": "2b",
          "ask": {
            "who": "analyst",
            "en": "Here are the points in order: <b>6, 8, 10, 12, 14, 16</b>. The first quartile is the middle of the lower half. The third quartile is the middle of the upper half. What are they?",
            "es": "Estos son los puntos en orden: <b>6, 8, 10, 12, 14, 16</b>. El primer cuartil es el centro de la mitad inferior. El tercer cuartil es el centro de la mitad superior. ¿Cuáles son?",
            "vocab": [
              {
                "term": "quartile",
                "en": "One of three numbers that cut ordered data into four equal parts.",
                "es": "Uno de los tres números que cortan los datos ordenados en cuatro partes iguales."
              }
            ]
          },
          "hint": {
            "en": "Try: Draw a line in the middle of the list. Put a circle around the middle number on each side.",
            "es": "Intenta: Dibuja una línea en el medio de la lista. Encierra en un círculo el número del medio de cada lado."
          },
          "frame": {
            "en": "“The first quartile is ____. The third quartile is ____.”",
            "es": "“El primer cuartil es ____. El tercer cuartil es ____.”"
          },
          "choices": [
            {
              "en": "6 and 16",
              "es": "6 y 16",
              "correct": false,
              "why": {
                "en": "Those are the least and the greatest. They are at the ends. Find the middle of each half.",
                "es": "Esos son el menor y el mayor. Están en los extremos. Halla el centro de cada mitad."
              }
            },
            {
              "en": "10 and 12",
              "es": "10 y 12",
              "correct": false,
              "why": {
                "en": "Those are the middle of the whole list. Cut the list into two halves. Then find the middle of each half.",
                "es": "Esos son el centro de toda la lista. Corta la lista en dos mitades. Luego halla el centro de cada mitad."
              }
            },
            {
              "en": "8 and 14",
              "es": "8 y 14",
              "correct": true
            }
          ],
          "goodEn": "✅ Yes! The lower half is 6, 8, 10. Its middle is 8. The upper half is 12, 14, 16. Its middle is 14.",
          "goodEs": "¡Sí! La mitad inferior es 6, 8, 10. Su centro es 8. La mitad superior es 12, 14, 16. Su centro es 14.",
          "badEn": "Cut the list into two halves. Find the middle of each half.",
          "badEs": "Corta la lista en dos mitades. Halla el centro de cada mitad.",
          "solveBeat": {
            "who": "analyst",
            "en": "Now I have both quartiles. The middle half of Jordan's points is between them. How wide is it?",
            "es": "Ya tengo los dos cuartiles. La mitad central de los puntos de Jordan está entre ellos. ¿Qué tan ancha es?"
          },
          "help": {
            "conceptual": {
              "en": "Think: Each half of the list has its own middle number. How many numbers are in each half?",
              "es": "Piensa: Cada mitad de la lista tiene su propio número del medio. ¿Cuántos números hay en cada mitad?"
            },
            "procedural": {
              "en": "Try: Draw a line in the middle of the list. Put a circle around the middle number on each side.",
              "es": "Intenta: Dibuja una línea en el medio de la lista. Encierra en un círculo el número del medio de cada lado."
            },
            "example": {
              "en": "Example: The list is 1, 2, 4, 5, 7, 9. The halves are 1, 2, 4 and 5, 7, 9. The first quartile is 2. The third quartile is 7.",
              "es": "Ejemplo: La lista es 1, 2, 4, 5, 7, 9. Las mitades son 1, 2, 4 y 5, 7, 9. El primer cuartil es 2. El tercer cuartil es 7."
            }
          }
        },
        {
          "type": "challenge",
          "id": "2c",
          "ask": {
            "who": "analyst",
            "en": "Jordan's points in order are <b>6, 8, 10, 12, 14, 16</b>. The <b>interquartile range</b>, or IQR, is the third quartile minus the first quartile. What is the IQR?",
            "es": "Los puntos de Jordan en orden son <b>6, 8, 10, 12, 14, 16</b>. El <b>rango intercuartílico</b>, o RIC, es el tercer cuartil menos el primer cuartil. ¿Cuál es el RIC?",
            "vocab": [
              {
                "term": "interquartile range",
                "en": "The spread of the middle half of the data. IQR is its short name.",
                "es": "La dispersión de la mitad central de los datos. RIC es su nombre corto."
              }
            ]
          },
          "hint": {
            "en": "Try: Find the first quartile and the third quartile. Subtract the smaller one from the bigger one.",
            "es": "Intenta: Halla el primer cuartil y el tercer cuartil. Resta el más pequeño del más grande."
          },
          "choices": [
            {
              "en": "6 points",
              "es": "6 puntos",
              "correct": true
            },
            {
              "en": "22 points",
              "es": "22 puntos",
              "correct": false,
              "why": {
                "en": "You added the two quartiles. The IQR is the distance between them. Subtract.",
                "es": "Sumaste los dos cuartiles. El RIC es la distancia entre ellos. Resta."
              }
            },
            {
              "en": "10 points",
              "es": "10 puntos",
              "correct": false,
              "why": {
                "en": "You found the range of all the points. The IQR uses only the middle half. Use the two quartiles.",
                "es": "Hallaste el rango de todos los puntos. El RIC usa solo la mitad central. Usa los dos cuartiles."
              }
            }
          ],
          "goodEn": "✅ Yes! The IQR is 14 − 8 = 6 points. The middle half of Jordan's points has a spread of 6.",
          "goodEs": "¡Sí! El RIC es 14 − 8 = 6 puntos. La mitad central de los puntos de Jordan tiene una dispersión de 6.",
          "badEn": "Use the two quartiles, not the ends of the list.",
          "badEs": "Usa los dos cuartiles, no los extremos de la lista.",
          "help": {
            "conceptual": {
              "en": "Think: The range goes from end to end. The IQR covers only the middle half. Where does the middle half start and stop?",
              "es": "Piensa: El rango va de un extremo al otro. El RIC cubre solo la mitad central. ¿Dónde empieza y dónde termina la mitad central?"
            },
            "procedural": {
              "en": "Try: Find the first quartile and the third quartile. Subtract the smaller one from the bigger one.",
              "es": "Intenta: Halla el primer cuartil y el tercer cuartil. Resta el más pequeño del más grande."
            },
            "example": {
              "en": "Example: The first quartile is 2 and the third quartile is 7. The IQR is 7 − 2 = 5.",
              "es": "Ejemplo: El primer cuartil es 2 y el tercer cuartil es 7. El RIC es 7 − 2 = 5."
            }
          },
          "frame": {
            "en": "“The IQR is ____ − ____ = ____ points.”",
            "es": "“El RIC es ____ − ____ = ____ puntos.”"
          },
          "solveBeat": {
            "who": "analyst",
            "en": "Jordan's IQR is 6 points. Now we need another player to compare. Coach, who is next?",
            "es": "El RIC de Jordan es 6 puntos. Ahora necesitamos comparar con otra persona. Entrenadora, ¿quién sigue?"
          }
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
            "who": "coach",
            "en": "Put the steps Jada used to find the IQR in order.",
            "es": "Ordena los pasos que usó Jada para hallar el RIC."
          },
          "items": [
            {
              "en": "Put the points in order and find the median.",
              "es": "Poner los puntos en orden y hallar la mediana.",
              "order": 1
            },
            {
              "en": "Find the middle of each half. These are the first and third quartiles.",
              "es": "Hallar el centro de cada mitad. Son el primer y el tercer cuartil.",
              "order": 2
            },
            {
              "en": "Subtract the first quartile from the third quartile.",
              "es": "Restar el primer cuartil del tercer cuartil.",
              "order": 3
            }
          ]
        }
      ]
    },
    {
      "id": "final",
      "tab": "Final Call",
      "kicker": "Final Call · Compare the Spread",
      "title": "The Game-Winning Decision",
      "advanceLabel": "Make the call 🌟",
      "steps": [
        {
          "type": "beats",
          "art": "final-analysis.png",
          "alt": "Jada stands before a giant wall of holographic data making a big decision",
          "lastLabel": "Make the call ▶",
          "beats": [
            {
              "who": "coach",
              "caption": true,
              "en": "One shot left! It is Jordan or Maya. They have the same median, 11 points. Who is more steady?",
              "es": "¡Queda un tiro! Las opciones son Jordan y Maya. Tienen la misma mediana, 11 puntos. ¿Quién es más constante?"
            },
            {
              "who": "coach",
              "caption": true,
              "en": "Maya had one very bad game. She scored only 2 points. That is an extreme value.",
              "es": "Maya tuvo un partido muy malo. Anotó solo 2 puntos. Ese es un valor extremo.",
              "vocab": [
                {
                  "term": "extreme value",
                  "en": "A number that is far from the rest of the data.",
                  "es": "Un número que está lejos del resto de los datos."
                }
              ]
            },
            {
              "who": "analyst",
              "en": "One strange game can make the range big. The IQR looks at the middle half. I'll check both!",
              "es": "Un partido raro puede hacer grande el rango. El RIC mira la mitad central. ¡Revisaré los dos!"
            },
            {
              "who": "stats",
              "misconception": true,
              "en": "Maya's range is 12. Jordan's range is 10. A smaller range wins! Pick Jordan! BZZZT!",
              "es": "El rango de Maya es 12. El rango de Jordan es 10. ¡Gana el rango menor! ¡Elige a Jordan! ¡BZZZT!"
            }
          ]
        },
        {
          "type": "challenge",
          "id": "F",
          "ask": {
            "who": "coach",
            "en": "Here are Maya's points in order: <b>2, 10, 11, 11, 12, 14</b>. Find her IQR. Then compare it with Jordan's IQR. Who is more steady in most games?",
            "es": "Estos son los puntos de Maya en orden: <b>2, 10, 11, 11, 12, 14</b>. Halla su RIC. Luego compáralo con el RIC de Jordan. ¿Quién es más constante en la mayoría de los partidos?"
          },
          "hint": {
            "en": "Try: Cut Maya's list into two halves. Find the middle of each half and subtract. A small IQR means the points are close together.",
            "es": "Intenta: Corta la lista de Maya en dos mitades. Halla el centro de cada mitad y resta. Un RIC pequeño significa que los puntos están juntos."
          },
          "choices": [
            {
              "en": "Maya. Her IQR is 2, and Jordan's IQR is 6.",
              "es": "Maya. Su RIC es 2 y el RIC de Jordan es 6.",
              "correct": true
            },
            {
              "en": "Jordan. Jordan's range is 10, and Maya's range is 12.",
              "es": "Jordan. El rango de Jordan es 10 y el rango de Maya es 12.",
              "correct": false,
              "why": {
                "en": "Those ranges are right. But one bad game made Maya's range big. Look at the middle half of her points.",
                "es": "Esos rangos están bien. Pero un partido malo hizo grande el rango de Maya. Mira la mitad central de sus puntos."
              }
            },
            {
              "en": "Jordan. Jordan's IQR is 6, and Maya's IQR is 2.",
              "es": "Jordan. El RIC de Jordan es 6 y el RIC de Maya es 2.",
              "correct": false,
              "why": {
                "en": "Your numbers are right. Now think about what they mean. Does a big IQR mean close together or far apart?",
                "es": "Tus números están bien. Ahora piensa en lo que significan. ¿Un RIC grande significa juntos o separados?"
              }
            }
          ],
          "goodEn": "✅ GREAT CALL! Maya's quartiles are 10 and 12. Her IQR is 12 − 10 = 2 points. In most games, her points are very close together!",
          "goodEs": "¡GRAN DECISIÓN! Los cuartiles de Maya son 10 y 12. Su RIC es 12 − 10 = 2 puntos. ¡En la mayoría de los partidos, sus puntos son muy parecidos!",
          "badEn": "Find the middle of each half of Maya's list. Then subtract.",
          "badEs": "Halla el centro de cada mitad de la lista de Maya. Luego resta.",
          "help": {
            "conceptual": {
              "en": "Think: One strange game can change the range a lot. Does it change the middle half of the data?",
              "es": "Piensa: Un partido raro puede cambiar mucho el rango. ¿Cambia la mitad central de los datos?"
            },
            "procedural": {
              "en": "Try: Cut Maya's list into two halves. Find the middle of each half and subtract. A small IQR means the points are close together.",
              "es": "Intenta: Corta la lista de Maya en dos mitades. Halla el centro de cada mitad y resta. Un RIC pequeño significa que los puntos están juntos."
            },
            "example": {
              "en": "Example: The list is 1, 20, 21, 23, 24, 25. The range is 25 − 1 = 24. The quartiles are 20 and 24. The IQR is 24 − 20 = 4.",
              "es": "Ejemplo: La lista es 1, 20, 21, 23, 24, 25. El rango es 25 − 1 = 24. Los cuartiles son 20 y 24. El RIC es 24 − 20 = 4."
            }
          },
          "frame": {
            "en": "“Maya's IQR is ____. Jordan's IQR is ____. So ____ is more steady.”",
            "es": "“El RIC de Maya es ____. El RIC de Jordan es ____. Entonces ____ es más constante.”"
          },
          "solveBeat": {
            "who": "analyst",
            "en": "Give Maya the ball, Coach! She had one bad game, but the rest are steady. BUZZER-3, no more buzzing!",
            "es": "¡Dele el balón a Maya, entrenadora! Tuvo un partido malo, pero los demás son constantes. BUZZER-3, ¡no más zumbidos!"
          }
        },
        {
          "type": "comprehension",
          "id": "c6",
          "skill": "inference",
          "standard": "RL.6.1",
          "dok": 3,
          "interaction": "mc",
          "passageRef": "act2.beat1",
          "ask": {
            "who": "coach",
            "en": "BUZZER-3 gets a wrong answer again and again. What can you tell about how BUZZER-3 works?",
            "es": "BUZZER-3 se equivoca una y otra vez. ¿Qué puedes deducir sobre cómo trabaja BUZZER-3?"
          },
          "hint": {
            "en": "BUZZER-3 used one game. Then it did not put the numbers in order. What do these mistakes have in common?",
            "es": "BUZZER-3 usó un solo partido. Luego no puso los números en orden. ¿Qué tienen en común estos errores?"
          },
          "choices": [
            {
              "en": "It does not know how to subtract.",
              "es": "No sabe restar.",
              "correct": false,
              "why": {
                "en": "BUZZER-3 found both ranges, and they were right. So it can subtract. Look at what it skips.",
                "es": "BUZZER-3 halló los dos rangos, y estaban bien. Entonces sí sabe restar. Mira qué se salta."
              }
            },
            {
              "en": "It wants the team to lose.",
              "es": "Quiere que el equipo pierda.",
              "correct": false,
              "why": {
                "en": "BUZZER-3 tries to help every time. Look at how fast it answers and what it skips.",
                "es": "BUZZER-3 trata de ayudar cada vez. Mira qué tan rápido contesta y qué se salta."
              }
            },
            {
              "en": "It goes too fast and does not look at all of the data.",
              "es": "Se apura y no mira todos los datos.",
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
            "who": "coach",
            "en": "Coach picks Maya and she gets the ball. What will most likely happen next?",
            "es": "La entrenadora elige a Maya y ella recibe el balón. ¿Qué pasará probablemente después?"
          },
          "choices": [
            {
              "en": "Maya will take the last shot.",
              "es": "Maya hará el último tiro.",
              "correct": true
            },
            {
              "en": "Jada will start all her work again.",
              "es": "Jada empezará todo su trabajo otra vez.",
              "correct": false,
              "why": {
                "en": "Jada's work is done. Coach used it to pick a player. What is that player there to do?",
                "es": "Jada ya terminó su trabajo. La entrenadora lo usó para elegir. ¿Qué debe hacer esa jugadora?"
              }
            },
            {
              "en": "Coach will throw away the data.",
              "es": "La entrenadora tirará los datos.",
              "correct": false,
              "why": {
                "en": "The data helped Coach. Think about why Maya has the ball.",
                "es": "Los datos ayudaron a la entrenadora. Piensa por qué Maya tiene el balón."
              }
            }
          ]
        }
      ]
    }
  ],
  "glossary": [
    {
      "ico": "↕️",
      "en": "Variability",
      "es": "variabilidad",
      "def": "How spread out the numbers are. Numbers that vary a lot have a big spread."
    },
    {
      "ico": "📊",
      "en": "Data",
      "es": "datos",
      "def": "The facts or numbers you collect to answer a question."
    },
    {
      "ico": "🔢",
      "en": "Data set",
      "es": "conjunto de datos",
      "def": "A group of numbers that go together, like the points from six games."
    },
    {
      "ico": "✂️",
      "en": "Quartile",
      "es": "cuartil",
      "def": "One of three numbers that cut ordered data into four equal parts."
    },
    {
      "ico": "✋",
      "en": "Median",
      "es": "mediana",
      "def": "The middle of the data when the numbers are in order. The median of 1, 3, 5, 9 is 4."
    },
    {
      "ico": "&#8596;",
      "en": "Range",
      "es": "rango",
      "def": "The greatest value minus the least value. The range of 3, 5, 7, 9 is 9 − 3 = 6."
    },
    {
      "ico": "📏",
      "en": "Order (least to greatest)",
      "es": "ordenar de menor a mayor",
      "def": "To put numbers in a line from smallest to biggest. Do this before you find the median."
    },
    {
      "ico": "📦",
      "en": "Interquartile range (IQR)",
      "es": "rango intercuartílico (RIC)",
      "def": "The spread of the middle half of the data. It is the third quartile minus the first quartile."
    },
    {
      "ico": "❗",
      "en": "Extreme value",
      "es": "valor extremo",
      "def": "A number that is far from the rest of the data."
    }
  ],
  "complete": {
    "art": "celebrate.png",
    "alt": "Jada celebrates on the court with the winning team holding her tablet high",
    "badge": "🎉🏀⭐",
    "titleEn": "Game Won!",
    "en": "Maya scores! Your team wins! You used the <b>range</b> to see the spread of all the points. You used the <b>interquartile range</b> to see the spread of the middle half. BUZZER-3 now puts everything in order. Even its socks!",
    "es": "¡Maya anota! ¡Tu equipo gana! Usaste el rango para ver la dispersión de todos los puntos. Usaste el rango intercuartílico para ver la dispersión de la mitad central. Ahora BUZZER-3 pone todo en orden. ¡Hasta sus calcetines!",
    "master": {
      "headingEn": "One last problem! Solve it to earn your Master Certificate.",
      "promptEn": "A player's points in order are <strong>2, 5, 6, 8, 9, 14</strong>. What is the <strong>interquartile range</strong>?",
      "promptEs": "Los puntos de una jugadora en orden son 2, 5, 6, 8, 9, 14. ¿Cuál es el rango intercuartílico?",
      "choices": [
        {
          "en": "A) 7 points",
          "es": "A) 7 puntos",
          "correct": false
        },
        {
          "en": "B) 4 points",
          "es": "B) 4 puntos",
          "correct": true
        },
        {
          "en": "C) 12 points",
          "es": "C) 12 puntos",
          "correct": false
        }
      ],
      "goodEn": "🏆 <b>You are an IQR Master!</b> The quartiles are 5 and 9, and 9 − 5 = 4 points. 🌟",
      "badEn": "Not yet. Cut the list into two halves. Find the middle of each half. Then subtract.",
      "certifyTitle": "🏆 Master Certified: Mission Complete!"
    }
  }
};
