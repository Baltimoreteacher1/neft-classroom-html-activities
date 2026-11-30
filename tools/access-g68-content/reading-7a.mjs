// Grades 6-8 publisher pass, Reading Room lessons, batch 7a: science and history explanations, one per support level.
// Original EduWonderLab texts. Every number in a made-up table is labeled as made up; the history and science
// statements are general and checkable (printing press, honeybee waggle dance, urban heat).
const family = (en, es, questions) => ({ en, es, questions });
export default [
  {
    id: "city-heat-and-tree-cover",
    level: "C",
    title: "Why Some City Blocks Feel Hotter",
    summary:
      "Read a science explanation and a made-up table to see how trees, pavement and roofs change the temperature of a neighborhood.",
    genre: "Science explanation with a table (made-up data)",
    subject: "Science and social studies",
    topics: ["urban heat", "cause and effect", "using data"],
    keyUse: "Explain",
    eldStandard: "ELD-SC",
    languageFunction:
      "Explain a cause-and-effect chain and use data from a table to support a claim.",
    languageFeatures: [
      "cause and effect connectors",
      "passive voice in science",
      "comparing with data",
    ],
    minutes: 20,
    content:
      "Read a science explanation about city heat, use a table to compare blocks, and explain how trees change a neighborhood.",
    language: "Use because, as a result and which means to connect a cause to an effect.",
    essential: "How do the things we build change the temperature around us?",
    background:
      "Think about walking across a parking lot and then through a park on a hot day. Where did it feel hotter, and why?",
    hook: "On the same afternoon, one block was 9 degrees hotter than another one a mile away. The difference was not the sun.",
    purpose:
      "Read to find out why some city blocks are hotter, how trees help, and what the table shows about the two blocks.",
    vocab: [
      [
        "absorb",
        "to take in and hold something such as heat or water",
        "Dark pavement absorbs more sunlight than grass does.",
        "absorber",
      ],
      [
        "evaporate",
        "to change from liquid water into a gas",
        "Water evaporates from leaves and cools the air.",
        "evaporar",
      ],
      [
        "shade",
        "a place that sunlight does not reach because something blocks it",
        "The tree gives shade to the bench below.",
        "sombra",
      ],
      [
        "surface",
        "the outside layer of something",
        "The surface of the road becomes very hot in summer.",
        "superficie",
      ],
    ],
    table: {
      headers: ["Block (made up)", "Tree cover", "Roads and roofs", "Afternoon air temperature"],
      rows: [
        ["Maple Street", "5% of the ground", "85% of the ground", "96°F"],
        ["Orchard Lane", "40% of the ground", "40% of the ground", "89°F"],
      ],
      description:
        "A made-up table comparing two blocks on one afternoon. Maple Street has 5 percent tree cover, 85 percent roads and roofs, and an air temperature of 96 degrees Fahrenheit. Orchard Lane has 40 percent tree cover, 40 percent roads and roofs, and an air temperature of 89 degrees Fahrenheit.",
    },
    paras: [
      {
        text: "Cities are often warmer than the countryside around them. Scientists call this the urban heat effect. It happens because a city is built from materials that behave differently from soil and plants. Dark roads and roofs absorb a large amount of sunlight, and then they release that heat slowly into the air, even after the sun goes down.",
        q: "What causes a city to be warmer than the countryside?",
      },
      {
        text: "Trees work in the opposite way. A tree’s leaves block sunlight, so the ground beneath them stays cooler. In addition, trees pull water up from the soil, and some of that water evaporates from the leaves. Evaporation takes heat from the air, which means a tree cools the space around it twice: once with shade and once with water.",
        q: "In what two ways does a tree cool the air around it?",
      },
      {
        text: "The table shows a made-up example from one afternoon. Maple Street has few trees and mostly roads and roofs. Orchard Lane has many more trees. On that afternoon the air on Maple Street was 96°F, while the air on Orchard Lane was 89°F, a difference of 7 degrees. Because the two blocks are in the same city and received the same sunshine, the difference points toward what is built and planted on each block.",
        q: "What does the table show about the two blocks?",
      },
      {
        text: "Hot blocks are more than uncomfortable. People who live there use more electricity for fans and air conditioners, and heat can be dangerous for young children and older adults. As a result, some cities plant trees along streets, add light-colored roofs that reflect sunlight, and build parks. Scientists still ask careful questions about each plan: how many trees are needed, and how quickly will they grow?",
        q: "What are some ways cities try to cool hot blocks, and why does it matter?",
      },
    ],
    qs: [
      {
        kind: "literal",
        phase: "first",
        skill: "Find a detail",
        type: "choice",
        prompt: "According to paragraph 1, what do dark roads and roofs do with sunlight?",
        opts: [
          "They absorb it and release the heat slowly.",
          "They reflect it back into the sky.",
          "They turn it into water that cools the air.",
        ],
        why: [
          "Reflecting sunlight is what light-colored roofs do, as paragraph 4 explains, not dark roads and roofs.",
          "Turning sunlight into water is not described anywhere in the text; evaporation of water from leaves is how trees cool the air.",
        ],
        rat: "Paragraph 1 says dark roads and roofs absorb a large amount of sunlight and release the heat slowly.",
      },
      {
        kind: "vocab",
        phase: "first",
        skill: "Word meaning in context",
        type: "choice",
        prompt: "In paragraph 2, water “evaporates” from leaves. What does evaporates mean?",
        opts: [
          "changes from liquid water into a gas",
          "freezes into small pieces of ice",
          "runs down a leaf and falls to the ground",
        ],
        why: [
          "The text says evaporation takes heat from the air, so the water is not freezing.",
          "Water that runs down and falls is not leaving the leaf as a gas, so it cannot be taking heat from the air.",
        ],
        rat: "Paragraph 2 says water leaves the leaf and takes heat from the air, which shows evaporates means changes from liquid into a gas.",
      },
      {
        kind: "data",
        phase: "second",
        skill: "Use data from a table",
        type: "choice",
        prompt:
          "Use the table. How many degrees warmer was the air on Maple Street than on Orchard Lane?",
        opts: ["7 degrees", "9 degrees", "89 degrees"],
        why: [
          "Nine degrees is not in the table; the table shows temperatures of 96 and 89.",
          "Eighty-nine degrees is the temperature on Orchard Lane, not the difference between the two blocks.",
        ],
        rat: "The table shows 96°F on Maple Street and 89°F on Orchard Lane, and 96 minus 89 is 7.",
      },
      {
        kind: "inference",
        phase: "second",
        skill: "Make an inference",
        type: "choice",
        prompt: "Which statement is best supported by paragraphs 2 and 3 together?",
        opts: [
          "A block with more trees and fewer roads and roofs is likely to be cooler.",
          "Trees make every block in a city exactly the same temperature.",
          "Orchard Lane gets less sunshine than Maple Street does.",
        ],
        why: [
          "The text never says every block becomes the same temperature, only that trees help cool the space around them.",
          "Paragraph 3 says both blocks received the same sunshine, so sunshine does not explain the difference.",
        ],
        rat: "Paragraph 2 explains how trees cool the air, and paragraph 3 shows the block with more trees was cooler on the same afternoon.",
      },
      {
        kind: "structure",
        phase: "second",
        skill: "Text structure",
        type: "choice",
        prompt: "In paragraph 4, which phrase signals that the writer is describing a result?",
        opts: ["As a result", "In addition", "Scientists still ask"],
        why: [
          "“In addition” appears in paragraph 2 and adds another point; it does not show a result.",
          "“Scientists still ask” introduces a question, not a result of the heat.",
        ],
        rat: "“As a result” connects the effects of heat on people to the actions cities take.",
      },
      {
        kind: "constructed",
        phase: "third",
        skill: "Explain with evidence",
        type: "short",
        prompt:
          "Explain why Orchard Lane was cooler than Maple Street. Use one idea from the text and one number from the table.",
        lookFor: [
          "States that Orchard Lane has more trees and fewer roads and roofs",
          "Uses one cause from the text, such as shade or evaporation",
          "Uses a number from the table, such as 89°F, 96°F or the 7-degree difference",
        ],
        rubric: [
          "Answer is a clear cause-and-effect explanation",
          "A detail comes from the text",
          "A number from the table is used correctly",
        ],
        frame: "Orchard Lane was cooler because ___. The table shows ___, which means ___.",
        model:
          "Orchard Lane was cooler because it has 40 percent tree cover, and trees give shade and cool the air as water evaporates from their leaves. The table shows 89°F on Orchard Lane and 96°F on Maple Street, which means the block with more trees was 7 degrees cooler.",
      },
    ],
    transfer: {
      prompt:
        "Think about a place near your home or school that feels hot and a place that feels cool. Write a short explanation of why one is hotter, using because or as a result.",
      lookFor: [
        "Names a hot place and a cool place",
        "Gives a reason connected to materials, shade or water",
        "Uses because, as a result or which means",
      ],
      frame: "___ feels hotter than ___ because ___. As a result, ___.",
    },
    guide: {
      mini: "Project the table. Ask what is the same on both blocks (city, sunshine) and what is different (trees, roads and roofs). Have students say the cause-and-effect chain in one sentence with because.",
      discussion: [
        "What would you change on Maple Street first, and why?",
        "Why is it important that both blocks received the same sunshine?",
        "What other information would you want before saying that trees are the only reason for the difference?",
      ],
      misconception:
        "Students may say trees make the air cooler only because they block the sun. Point to paragraph 2: evaporation from leaves is a second cooling effect.",
      answerNotes: [
        "Question 3: 96 minus 89 is 7; the table is made up for this lesson.",
        "Question 4: the text supports a likelihood (is likely to be cooler), not a guarantee for every block.",
      ],
      model:
        "Orchard Lane was cooler because it has 40 percent tree cover, and trees give shade and cool the air as water evaporates from their leaves. The table shows 89°F on Orchard Lane and 96°F on Maple Street.",
    },
    family: family(
      "Read the explanation together. Ask your student to explain, in any language, why shade feels cooler than a parking lot. Then look around your neighborhood for places with shade and places without it.",
      "Lean juntos la explicación. Pida a su estudiante que explique, en cualquier idioma, por qué la sombra se siente más fresca que un estacionamiento. Luego busquen en su vecindario lugares con sombra y lugares sin ella.",
      [
        "Where near our home is the coolest place on a hot day, and why?",
        "What could our neighborhood add to feel cooler?",
      ],
    ),
    connections: {
      write:
        "Write a short explanation of why one place in your community feels hotter than another, using because and as a result.",
      speak:
        "Explain the cause-and-effect chain from sunlight to a hot block to a partner, using the table.",
      listen: "Listen to a science explanation task and note the cause-and-effect words you hear.",
    },
  },
  {
    id: "printing-press-more-readers",
    level: "B",
    title: "How the Printing Press Put Books in More Hands",
    summary:
      "Read about how a new machine changed how books were made, who could own them and how ideas traveled.",
    genre: "Informational text (history, cause and effect)",
    subject: "Social studies and English language arts",
    topics: ["cause and effect", "history of technology", "how ideas spread"],
    keyUse: "Inform",
    eldStandard: "ELD-SS",
    languageFunction:
      "Describe causes and effects in a historical change using time order and cause words.",
    languageFeatures: [
      "time-order words",
      "cause and effect connectors",
      "comparing before and after",
    ],
    minutes: 18,
    content:
      "Read a history text about the printing press and identify the causes and effects of the change.",
    language: "Use before, after, so and as a result to tell what changed and why it mattered.",
    essential: "How does a new tool change who can learn and share ideas?",
    background:
      "Think about how you share a message today. How would sharing it be different if every copy had to be written by hand?",
    hook: "In the early 1400s, a single book could take a scribe many months to copy. Then a new machine changed that.",
    purpose:
      "Read to find out how books were made before the printing press, what the press changed, and why it mattered for readers.",
    vocab: [
      [
        "scribe",
        "a person whose job was to copy writing by hand",
        "A scribe copied the pages of the book one letter at a time.",
        "escriba",
      ],
      [
        "movable type",
        "small metal letters that can be arranged, used and rearranged",
        "Printers set movable type into rows to make a page.",
        "tipos móviles",
      ],
      [
        "affordable",
        "low enough in price that many people can buy it",
        "Printed books became more affordable than handwritten ones.",
        "asequible",
      ],
      [
        "spread",
        "to move from one place or person to many others",
        "News and ideas spread faster with printed pages.",
        "difundirse",
      ],
    ],
    paras: [
      {
        text: "Before the mid-1400s, almost every book in Europe was copied by hand. A scribe sat for months to copy one book, one letter at a time. Because this work was slow, books were rare and expensive, and mostly churches, schools and wealthy families owned them.",
        q: "Why were books rare and expensive before the printing press?",
      },
      {
        text: "Around 1450, a German goldsmith named Johannes Gutenberg built a printing press that used movable type. Instead of carving a whole page, printers arranged small metal letters into rows, inked them and pressed paper against them. After one page was printed, the letters could be taken apart and used again for the next page.",
        q: "How did movable type change the way a page was made?",
      },
      {
        text: "The change was quick. A printer could make many copies of the same page in the time a scribe needed to copy one. As a result, the price of books fell, and more people could afford them. Within about fifty years, printers in many cities had made millions of books.",
        q: "What happened to the price of books, and why?",
      },
      {
        text: "More books meant more readers, and more readers wanted to learn. Schools grew, new kinds of books such as cheap pamphlets appeared, and news and ideas spread faster than before. The printing press did not decide what people would read. But it made it much easier for people to share what they thought.",
        q: "What were the effects of having more books?",
      },
    ],
    qs: [
      {
        kind: "literal",
        phase: "first",
        skill: "Find a detail",
        type: "choice",
        prompt: "According to paragraph 1, how were most books made before the mid-1400s?",
        opts: [
          "A scribe copied them by hand.",
          "Machines pressed them onto paper.",
          "Students copied them in a classroom.",
        ],
        why: [
          "Machines like that did not exist yet; the printing press arrived around 1450.",
          "The text says scribes copied books for months, not students in classrooms.",
        ],
        rat: "Paragraph 1 says almost every book was copied by hand by a scribe.",
      },
      {
        kind: "vocab",
        phase: "first",
        skill: "Word meaning in context",
        type: "choice",
        prompt: "In paragraph 3, books became more “affordable.” What does affordable mean?",
        opts: [
          "low enough in price that many people can buy it",
          "light and easy to carry from one place to another",
          "written in a language that everyone around the world can read",
        ],
        why: [
          "Paragraph 3 talks about price, not about how heavy books are.",
          "The sentence is about money, so language is not the idea being explained.",
        ],
        rat: "Paragraph 3 says the price of books fell so more people could afford them.",
      },
      {
        kind: "inference",
        phase: "second",
        skill: "Cause and effect",
        type: "choice",
        prompt: "Which sentence states an effect of printers making many copies quickly?",
        opts: [
          "The price of books fell.",
          "Gutenberg was a goldsmith.",
          "Scribes worked for months.",
        ],
        why: [
          "Gutenberg’s job explains who built the press, not what happened because of it.",
          "Scribes’ slow work describes the situation before the press, not an effect of printing.",
        ],
        rat: "Paragraph 3 connects fast printing to a lower price with the words as a result.",
      },
      {
        kind: "structure",
        phase: "second",
        skill: "Text structure",
        type: "choice",
        prompt: "How is the text mostly organized?",
        opts: [
          "It tells what things were like before, what changed and what happened next.",
          "It gives a list of reasons why books are much better than newspapers are.",
          "It compares two different machines and then decides which one works better.",
        ],
        why: [
          "Newspapers are not compared with books in the text, so a list of reasons is not its structure.",
          "Only one machine, the printing press, is described, so there is nothing to compare it with.",
        ],
        rat: "Paragraph 1 shows how things were before, paragraph 2 shows the change, and paragraphs 3 and 4 show the effects.",
      },
      {
        kind: "evidence",
        phase: "second",
        skill: "Select text evidence",
        type: "evidence",
        prompt: "Select the paragraph that explains how a printed page was made.",
        evidence: ["p2"],
        rat: "Paragraph 2 explains that printers arranged and inked small metal letters and pressed paper against them.",
      },
      {
        kind: "constructed",
        phase: "third",
        skill: "Explain a change",
        type: "short",
        prompt:
          "How did the printing press change who could read books? Use at least one cause and one effect from the text.",
        lookFor: [
          "Names a cause such as printing many copies quickly",
          "Names an effect such as lower prices, more readers or faster spread of ideas",
          "Uses a connector such as because, so or as a result",
        ],
        rubric: [
          "A cause and an effect are both clear",
          "Details come from the text",
          "A connector links the cause to the effect",
        ],
        frame: "The printing press made ___, so ___. As a result, ___.",
        model:
          "The printing press made many copies of a page quickly, so books cost less. As a result, more people could afford books and more people learned to read.",
      },
    ],
    transfer: {
      prompt:
        "Choose a tool that changed how people share information, such as the telephone or the smartphone. Write two or three sentences about what changed and why it mattered.",
      lookFor: [
        "Names the tool",
        "Tells what changed",
        "Explains why it mattered with a cause word",
      ],
      frame: "The ___ changed ___. Before, ___. After, ___.",
    },
    guide: {
      mini: "Draw a two-column chart on the board with the headings Before and After. Ask students to fill it in from paragraphs 1 and 3, then say a sentence with so or as a result.",
      discussion: [
        "Why might churches, schools and wealthy families have owned books before the press?",
        "What do you think the reader of a cheap pamphlet gained that a reader of a handwritten book could not?",
        "Does a tool decide what people share, or only how easily they can share it?",
      ],
      misconception:
        "Students may think Gutenberg invented printing or books. The text says his press used movable type, which made copying much faster. Printing and books existed earlier.",
      answerNotes: [
        "Question 3: the effect in paragraph 3 is that the price of books fell.",
        "Question 5: the page-making process is in paragraph 2.",
      ],
      model:
        "The printing press made many copies of a page quickly, so books cost less. As a result, more people could afford books and more people learned to read.",
    },
    family: family(
      "Read the text together. Ask your student what they learned about how books were made long ago. Then talk about how your family shares information today, such as phone messages or a family chat. You can talk in any language.",
      "Lean juntos el texto. Pida a su estudiante que cuente qué aprendió sobre cómo se hacían los libros hace mucho tiempo. Luego conversen sobre cómo comparte información su familia hoy, por ejemplo con mensajes de teléfono o un chat familiar. Pueden hablar en cualquier idioma.",
      [
        "What is one way a new tool has changed how you learn or share?",
        "What would be hard if every copy had to be made by hand?",
      ],
    ),
    connections: {
      write:
        "Write a cause-and-effect paragraph about how one new tool changed how people share information.",
      speak:
        "Tell a partner what changed because of the printing press, using before, after and as a result.",
      listen: "Listen to a short history talk and note one cause and one effect.",
    },
  },
  {
    id: "bee-dance-directions",
    level: "A",
    title: "How a Honeybee Shows Where the Flowers Are",
    summary:
      "Read a short science explanation about how honeybees use a dance to tell other bees where food is.",
    genre: "Science explanation",
    subject: "Science",
    topics: ["animal communication", "how and why", "using evidence"],
    keyUse: "Explain",
    eldStandard: "ELD-SC",
    languageFunction:
      "Explain how an animal communicates, using sequence words and specific details.",
    languageFeatures: ["sequence words", "because and so", "specific science words"],
    minutes: 12,
    content:
      "Read a short science explanation and describe how a bee’s dance tells other bees where food is.",
    language: "Use first, then and so to explain a process, and use because to say why.",
    essential: "How do animals share information without words?",
    background:
      "Think about how you show someone where something is without talking. You might point or draw a map.",
    hook: "A bee cannot talk, but it can send a message about a flower field that is hundreds of meters away.",
    purpose:
      "Read to find out what a honeybee does after it finds food, and what the dance tells the other bees.",
    vocab: [
      [
        "forager",
        "a bee that goes out to look for food",
        "The forager flew to a field of clover.",
        "recolectora",
      ],
      ["nectar", "the sweet liquid inside a flower", "Bees turn nectar into honey.", "néctar"],
      [
        "direction",
        "the way that something is located or moving",
        "The dance shows the direction of the flowers.",
        "dirección",
      ],
      [
        "distance",
        "how far it is from one place to another",
        "A long dance shows a longer distance.",
        "distancia",
      ],
    ],
    paras: [
      "A honeybee that looks for food is called a forager. When a forager finds flowers with a lot of nectar, it flies back to the hive. Inside the hive it is dark and crowded, but the forager can still tell the other bees where the flowers are.",
      {
        text: "It does this with a dance. First, the forager walks forward in a straight line while it waggles its body from side to side. Then it circles back to the start and walks the line again. Other bees gather close and follow it.",
        q: "What does the forager do first, and what do the other bees do?",
      },
      "The dance carries two messages. The angle of the straight line shows the direction of the flowers compared with the sun. The length of the waggling part shows the distance. A longer waggle means the flowers are farther away.",
      "Scientists first learned this by watching bees in glass hives. Karl von Frisch, an Austrian scientist, studied the dances for many years and won a Nobel Prize in 1973. Bees from the hive can find the flowers using the dance, and then they can come back to dance for others.",
    ],
    qs: [
      {
        kind: "literal",
        phase: "first",
        skill: "Find a detail",
        type: "choice",
        prompt: "What is a forager?",
        opts: [
          "a bee that looks for food",
          "a bee that builds the hive",
          "a bee that guards the hive",
        ],
        why: [
          "The text does not say foragers build the hive; it says they look for flowers with nectar.",
          "The text does not mention guard bees; a forager is the bee that goes out to find food.",
        ],
        rat: "Paragraph 1 says a honeybee that looks for food is called a forager.",
      },
      {
        kind: "vocab",
        phase: "first",
        skill: "Word meaning in context",
        type: "choice",
        prompt: "In the text, what does “distance” mean?",
        opts: [
          "how far it is from one place to another",
          "the special way that a bee moves when it dances",
          "the bright color that a flower shows to a bee",
        ],
        why: [
          "The way a bee dances is the dance itself, not the distance to the flowers.",
          "The color of a flower is not one of the dance’s messages in the text.",
        ],
        rat: "Paragraph 3 says the length of the waggling part shows the distance, and a longer waggle means farther away.",
      },
      {
        kind: "inference",
        phase: "second",
        skill: "Make an inference",
        type: "choice",
        prompt: "If a forager waggles for a very short time, what can the other bees infer?",
        opts: [
          "The flowers are close to the hive.",
          "The flowers are far from the hive.",
          "There are no flowers at all.",
        ],
        why: [
          "Paragraph 3 says a longer waggle means the flowers are farther, so a short waggle points to the opposite.",
          "The dance only happens when the forager has found flowers, so there are flowers.",
        ],
        rat: "Paragraph 3 says the length of the waggle shows the distance, so a very short waggle shows the flowers are close.",
      },
      {
        kind: "structure",
        phase: "second",
        skill: "Text structure",
        type: "choice",
        prompt: "Which words in paragraph 2 show the order of the dance?",
        opts: ["First, then", "Inside, dark", "Close, gather"],
        why: [
          "“Inside” and “dark” describe where the hive is, not the order of steps.",
          "“Close” and “gather” describe where the bees stand, not the order of steps.",
        ],
        rat: "Paragraph 2 uses First and Then to show what the forager does in order.",
      },
      {
        kind: "constructed",
        phase: "third",
        skill: "Explain a process",
        type: "short",
        prompt:
          "Explain how a forager tells the other bees where flowers are. Use two details from the text.",
        lookFor: [
          "Says the forager dances",
          "Names the direction message (angle of the line compared with the sun)",
          "Names the distance message (length of the waggle)",
        ],
        rubric: [
          "The explanation says what the forager does",
          "Two details come from the text",
          "Words such as first, then, so or because are used",
        ],
        frame: "First, the forager ___. The angle shows ___. The length shows ___.",
        model:
          "First, the forager dances by walking in a line and waggling. The angle of the line shows the direction of the flowers, and the length of the waggle shows the distance. So the other bees know where to go.",
      },
    ],
    transfer: {
      prompt:
        "Think of another way people or animals show where something is without words. Write two or three sentences that explain how it works, using first, then or so.",
      lookFor: [
        "Names the way to show a place",
        "Puts the steps in order",
        "Uses first, then or so",
      ],
      frame: "To show where ___ is, first ___. Then ___. So ___.",
    },
    guide: {
      mini: "Have two students stand in front of the class. One uses only body movement to show the direction and distance of an object; the other guesses. Then read paragraph 3 and compare.",
      discussion: [
        "Why is it important for bees to share where food is?",
        "Which of the two messages, direction or distance, would be harder to show with your body?",
        "What makes the evidence in the text trustworthy?",
      ],
      misconception:
        "Students may think bees dance for fun or to say there is danger. The text says the dance gives the direction and distance of food.",
      answerNotes: [
        "Question 3: a very short waggle shows the flowers are close.",
        "Question 4: First and then show the order of steps.",
      ],
      model:
        "First, the forager dances by walking in a line and waggling. The angle of the line shows the direction of the flowers, and the length of the waggle shows the distance. So the other bees know where to go.",
    },
    family: family(
      "Read the text together. Ask your student to show you, with their body or a drawing, how you could tell someone where something is without speaking. You can talk in any language.",
      "Lean juntos el texto. Pida a su estudiante que le muestre, con el cuerpo o con un dibujo, cómo se puede decir dónde está algo sin hablar. Pueden hablar en cualquier idioma.",
      [
        "How did the bee’s dance help the other bees?",
        "How would you show direction and distance without words?",
      ],
    ),
    connections: {
      write: "Write a short explanation of a process, using first, then and so.",
      speak:
        "Explain the bee dance to a partner using first, then and so, and use your hands to show direction.",
      listen: "Listen to a science explanation and note the sequence words you hear.",
    },
  },
];
