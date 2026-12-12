// Festival Finale: the closing campaign. Nine missions across the town, from the
// programme read to the visiting school group. Original IP for The Language Page
// Studios. No third-party art, audio or hosts.

export const MISSIONS = [
  {
    id: "finale-1",
    campaign: "Festival Finale",
    title: "Read the programme",
    district: "library",
    npc: "rivera",
    band: ["3-5", "6-8"],
    content: "Read a programme and choose two events that do not overlap.",
    language: "Read a schedule and state a plan.",
    use: "Inform",
    domain: "reading",
    hook: "Ms. Rivera has the festival programme. Pick two events your family can visit.",
    steps: [
      {
        id: "finale-1-read",
        type: "read",
        text: {
          "3-5": "Festival programme. 10 a.m. Opening speech at the market. 11 a.m. Garden exhibit. 12 p.m. Lunch at the café. 1 p.m. Boat races at the beach. 2 p.m. Music on the market stage.",
          "6-8": "Festival programme, Saturday. 10:00 opening speech, Market Square (Mayor Bennett). 11:00 garden exhibit, Innovation Garden (Dr. Chen). 12:00 lunch service, Café (Omar). 13:00 boat races, beach (Ranger Tavi). 14:00 music, market stage. The garden exhibit repeats at 15:30 for late arrivals.",
        },
        prompt: "Which two events can you visit one after the other?",
        options: [
          "The opening speech, then the garden exhibit",
          "The garden exhibit, then the opening speech",
          "The boat races, then lunch",
          "The music, then the garden exhibit at 11",
        ],
        answer: 0,
        words: ["festival", "programme", "overlap"],
        supports: {
          clue: "Read the time of each event. The morning events come before the afternoon events.",
          frame: "First I will go to the ___ at ___. Then I will go to the ___ at ___.",
          model: "First I will go to the opening speech at ten. Then I will go to the garden exhibit at eleven.",
        },
        feedback: {
          right: "Yes. Ten o'clock comes before eleven o'clock.",
          wrong: "Compare the times. Which event starts first?",
        },
        domain: "reading",
      },
      {
        id: "finale-1-write",
        type: "write",
        prompt: {
          "3-5": "Write two sentences for Ms. Rivera. Say which two events you will visit and when.",
          "6-8": "Write three or four sentences for Ms. Rivera. Name two events, give their times and places, and add one reason your family will like them.",
        },
        minWords: { "3-5": 14, "6-8": 30 },
        rubric: [
          { id: "what", label: "Names two events", hint: "Say the name of each event." },
          { id: "when", label: "Gives a time", hint: "Use a time from the programme." },
          { id: "why", label: "Gives a reason", hint: "Say why your family will like it.", bands: ["6-8"] },
        ],
        words: ["programme", "festival", "because"],
        supports: {
          clue: "Two events, two times, one reason.",
          frame: "First we will go to ___. Then we will go to ___ because ___.",
          model:
            "First we will go to the opening speech at ten. Then we will go to the garden exhibit at eleven because my sister likes plants.",
        },
        feedback: {
          right: "Ms. Rivera can plan your day from your words.",
          wrong: "Add the time of one event.",
        },
        domain: "writing",
      },
    ],
    next: "finale-2",
  },
  {
    id: "finale-2",
    campaign: "Festival Finale",
    title: "The council's last check",
    district: "townhall",
    npc: "bennett",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Subtract costs from a total to find the money left.",
      "6-8": "Use a percentage of a budget and find the money left.",
    },
    language: "Read a budget and answer a question about money.",
    use: "Inform",
    domain: "reading",
    hook: "Mayor Bennett needs one last check on the festival money before the gates open.",
    steps: [
      {
        id: "finale-2-read",
        type: "read",
        text: {
          "3-5": "The festival budget is $1,200. The lights cost $500. The music costs $300. The signs cost $150.",
          "6-8": "Festival budget: $1,200. Lights: $500 (about 42 percent). Music: $300. Signs: $150. The council must hold 10 percent of the budget for repairs.",
        },
        prompt: {
          "3-5": "How much money is left after the lights and the music?",
          "6-8": "How much money must the council hold for repairs?",
        },
        options: {
          "3-5": ["$400", "$500", "$700", "$1,200"],
          "6-8": ["$12", "$100", "$120", "$1,200"],
        },
        answer: { "3-5": 0, "6-8": 2 },
        words: ["budget", "percent", "leftover"],
        supports: {
          clue: "Add the costs first, then take the total away from the budget.",
          frame: "The budget is ___. The costs are ___. The money left is ___.",
          model:
            "Five hundred dollars plus three hundred dollars is eight hundred dollars. One thousand two hundred dollars minus eight hundred dollars is four hundred dollars.",
        },
        feedback: {
          right: "Correct. You found the money that is left.",
          wrong: "Add the two costs, then take the answer away from the budget.",
        },
        domain: "reading",
      },
      {
        id: "finale-2-math",
        type: "math",
        prompt: {
          "3-5": "The council adds $250 for the signs. What is the new total for the lights, the music and the signs?",
          "6-8": "The council buys 3 banners at $18.00 each and 4 flags at $6.50 each. What is the total?",
        },
        unit: "$",
        prompt2: {
          "3-5": "Type the total in dollars.",
          "6-8": "Type the total in dollars. Use a decimal point.",
        },
        answer: { "3-5": 1050, "6-8": 80 },
        words: ["budget", "total", "price"],
        supports: {
          clue: "Multiply each price by its quantity. Then add the lines.",
          frame: "3 × $18 = $___ and 4 × $6.50 = $___.",
          model:
            "Five hundred plus three hundred plus two hundred and fifty is one thousand and fifty dollars. For the banners: 3 times 18 is 54 dollars, 4 times 6.50 is 26 dollars, so the total is 80 dollars.",
        },
        feedback: {
          right: "Correct total.",
          wrong: "Check each line: price times quantity. Then add the lines.",
        },
        domain: "reading",
      },
    ],
    next: "finale-3",
  },
  {
    id: "finale-3",
    campaign: "Festival Finale",
    title: "A sign for the garden table",
    district: "garden",
    npc: "chen",
    band: ["3-5", "6-8"],
    content: "Read two measurements and write a sign that uses one number.",
    language: "Write a short sign that informs.",
    use: "Inform",
    domain: "writing",
    hook: "Dr. Chen needs a sign for the exhibit table. It must be short and true.",
    steps: [
      {
        id: "finale-3-read",
        type: "read",
        text: {
          "3-5": "The festival beans grew 6 cm in one week. Plant A grew 4 cm. Plant B grew 4 cm. The beans by the window grew 6 cm.",
          "6-8": "Exhibit trial: beans with 200 mL water grew a mean of 6 cm in one week. The control beans with 100 mL water grew a mean of 4 cm. Twelve plants took part in each group.",
        },
        prompt: {
          "3-5": "Which beans grew the most?",
          "6-8": "What is the difference between the two means?",
        },
        options: {
          "3-5": ["the beans by the window", "Plant A", "Plant B", "They all grew the same"],
          "6-8": ["1 cm", "2 cm", "4 cm", "6 cm"],
        },
        answer: { "3-5": 0, "6-8": 1 },
        words: ["growth", "trial", "exhibit", "average"],
        supports: {
          clue: "Compare the two numbers. The bigger number is the bigger growth.",
          frame: "The ___ grew more. It grew ___ cm.",
          model: "The beans by the window grew more. They grew six centimetres.",
        },
        feedback: {
          right: "Yes. You compared the measurements.",
          wrong: "Read the two measurements again and compare them.",
        },
        domain: "reading",
      },
      {
        id: "finale-3-write",
        type: "write",
        prompt: {
          "3-5": "Write a sign for the garden table. Use two sentences. Say what you tested and what you found.",
          "6-8": "Write a sign for the exhibit table in three sentences. Name the variable, give both means, and add one caution about what the data cannot show.",
        },
        minWords: { "3-5": 12, "6-8": 30 },
        rubric: [
          { id: "what", label: "Says what was tested", hint: "Name the beans or the water." },
          { id: "number", label: "Uses a number with cm", hint: "Write one measurement." },
          {
            id: "counter",
            label: "Adds a caution",
            hint: "Say what the data cannot show yet.",
            bands: ["6-8"],
          },
        ],
        words: ["evidence", "growth", "trial", "exhibit"],
        supports: {
          clue: "A sign needs the question, the number and one caution.",
          frame: "We tested ___. The plants grew ___ cm. This shows ___, but ___.",
          model:
            "We tested water for bean plants. The plants with 200 mL water grew 6 cm and the plants with 100 mL grew 4 cm. This shows that more water helped, but we only tested one week in our garden.",
        },
        feedback: {
          right: "The sign names the variable and the numbers.",
          wrong: "Add one measurement with cm.",
        },
        domain: "writing",
      },
    ],
    next: "finale-4",
  },
  {
    id: "finale-4",
    campaign: "Festival Finale",
    title: "Who is on at two?",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Read a rota and report who is working at a set time.",
    language: "Read a schedule and tell a visitor.",
    use: "Inform",
    domain: "reading",
    hook: "Marisol keeps the stall rota. A visitor needs to know who is on this afternoon.",
    steps: [
      {
        id: "finale-4-read",
        type: "read",
        text: {
          "3-5": "Stall rota. 11 a.m. Marisol. 12 p.m. Kai. 1 p.m. Omar. 2 p.m. Sal.",
          "6-8": "Stall rota, market square. 11:00–12:00 Marisol (flour stall). 12:00–13:00 Kai (poster table). 13:00–14:00 Omar (food stall). 14:00–15:00 Sal (fish stall). Volunteers must sign the sheet before their shift.",
        },
        prompt: "Who is at the stall at 2 p.m.?",
        options: ["Marisol", "Kai", "Omar", "Sal"],
        answer: 3,
        words: ["rota", "shift", "stall"],
        supports: {
          clue: "Find the time first, then read the name beside it.",
          frame: "At ___ o'clock, ___ is at the stall.",
          model: "At two o'clock, Sal is at the stall.",
        },
        feedback: {
          right: "Yes. Two o'clock is Sal.",
          wrong: "Find two o'clock on the rota, then read the name beside it.",
        },
        domain: "reading",
      },
      {
        id: "finale-4-speak",
        type: "speak",
        prompt: "Tell a visitor who is at the fish stall at two o'clock.",
        groups: [
          { label: "name the person", words: ["sal"] },
          { label: "give the time or the place", words: ["two", "2", "o'clock", "fish stall", "market", "square"] },
        ],
        model: {
          "3-5": "At two o'clock, Sal is at the fish stall.",
          "6-8": "From two until three, Sal covers the fish stall, so she is the person to ask.",
        },
        frame: {
          "3-5": "At ___ o'clock, ___ is at the ___ stall.",
          "6-8": "From ___ to ___, ___ is on the ___ stall, so ___.",
        },
        words: ["rota", "stall", "shift"],
        supports: {
          clue: "Say the time first, then the name, then the place.",
          frame: "At ___ o'clock, ___ is at the fish stall.",
          model: "At two o'clock, Sal is at the fish stall.",
        },
        feedback: {
          right: "The visitor knows where to go.",
          partial: {
            "name the person": "Say the name of the person on the rota.",
            "give the time or the place": "Add the time or the name of the stall.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "finale-5",
  },
  {
    id: "finale-5",
    campaign: "Festival Finale",
    title: "Food for forty",
    district: "cafe",
    npc: "omar",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Add the cost of two supply lines for forty guests.",
      "6-8": "Compute the cost of a supply order with decimals.",
    },
    language: "Listen to an order and confirm the total.",
    use: "Inform",
    domain: "listening",
    hook: "Omar is cooking for forty guests. Listen to the order and check the money.",
    steps: [
      {
        id: "finale-5-listen",
        type: "multi",
        say: {
          "3-5": "For forty guests I need four bags of flour at five dollars, three jars of jam at four dollars, and two boxes of butter at three dollars.",
          "6-8": "For forty guests the order is four bags of flour at $5.25, three jars of jam at $4.50 and two boxes of butter at $3.75. I have forty dollars in the till.",
        },
        prompt: "Listen. Then choose every part of Omar's order.",
        options: ["4 bags of flour", "3 jars of jam", "2 boxes of butter", "40 guests", "4 jars of jam"],
        answer: [0, 1, 2, 3],
        words: ["order", "quantity", "bag", "jar", "box"],
        supports: {
          clue: "Listen for a number and a food word together.",
          frame: "Omar needs ___ bags of ___, ___ jars of ___ and ___ boxes of ___.",
          model: "Omar needs four bags of flour, three jars of jam and two boxes of butter.",
        },
        feedback: {
          right: "Yes. Four items with amounts, and no extra jars.",
          missing: "You left out one part of the order. Listen again for the number and the food word.",
          extra: "One choice is wrong. Listen for how many jars of jam Omar names.",
        },
        domain: "listening",
      },
      {
        id: "finale-5-math",
        type: "math",
        prompt: {
          "3-5": "What is the total for the flour and the jam only?",
          "6-8": "What is the total for the whole order?",
        },
        unit: "$",
        prompt2: {
          "3-5": "Type the total in dollars.",
          "6-8": "Type the total in dollars. Use a decimal point.",
        },
        answer: { "3-5": 32, "6-8": 42 },
        words: ["total", "price", "budget", "afford"],
        supports: {
          clue: "Multiply each price by the quantity, then add the lines.",
          frame: "4 × $5 = $___ and 3 × $4 = $___.",
          model:
            "Four times five is twenty dollars. Three times four is twelve dollars. Twenty plus twelve is thirty-two dollars.",
        },
        feedback: {
          right: "Correct total.",
          wrong: "Do the flour line first, then the jam line, then add.",
        },
        domain: "reading",
      },
    ],
    next: "finale-6",
  },
  {
    id: "finale-6",
    campaign: "Festival Finale",
    title: "The beach clean-up",
    district: "beach",
    npc: "tavi",
    band: ["3-5", "6-8"],
    content: "Follow spoken instructions and put the clean-up tasks in order.",
    language: "Sequence a set of spoken steps.",
    use: "Narrate",
    domain: "listening",
    hook: "Ranger Tavi needs the beach clean before the gates open at ten.",
    steps: [
      {
        id: "finale-6-listen",
        type: "listen",
        say: {
          "3-5": "Before the gates open, put on gloves. Then collect the bottles in the blue bag. Next weigh the bag at the hut. Last, write the weight on the board.",
          "6-8": "Before the gates open at ten, sign the volunteer sheet and put on gloves. Collect glass separately from plastic. Weigh each bag at the hut and record the weight to the nearest tenth of a kilogram. Report any sharp object before you pick it up.",
        },
        prompt: {
          "3-5": "What do you do first?",
          "6-8": "Where do glass items go?",
        },
        options: {
          "3-5": ["Put on gloves", "Collect the bottles", "Weigh the bag", "Write the weight"],
          "6-8": ["In the same bag as plastic", "Separately from plastic", "In the hut", "On the board"],
        },
        answer: { "3-5": 0, "6-8": 1 },
        words: ["safety", "volunteer", "weigh"],
        supports: {
          clue: "Listen for the words 'before' and 'first'.",
          frame: "First you ___. Then you ___.",
          model: "First you put on gloves, then you collect the bottles.",
        },
        feedback: {
          right: "Yes. You followed the order in the talk.",
          wrong: "Listen for the first job in the list.",
        },
        domain: "listening",
      },
      {
        id: "finale-6-sequence",
        type: "sequence",
        prompt: "Put the clean-up tasks in order.",
        items: [
          "Sign the volunteer sheet and put on gloves.",
          "Collect glass and plastic separately.",
          "Weigh each bag at the hut.",
          "Write the weights on the board.",
        ],
        words: ["sequence", "volunteer", "safety"],
        supports: {
          clue: "The ranger said 'before', 'collect', 'weigh' and 'report'.",
          model: "First sign in and put on gloves, then collect, then weigh, and last write the weights.",
        },
        feedback: {
          right: "In order. The clean-up can start.",
          wrong: "Which task must come before you touch any litter?",
        },
        domain: "reading",
      },
    ],
    next: "finale-7",
  },
  {
    id: "finale-7",
    campaign: "Festival Finale",
    title: "Write the opening speech",
    district: "townhall",
    npc: "bennett",
    band: ["3-5", "6-8"],
    content: "Use one fact as evidence in a short speech.",
    language: "Argue with evidence and answer the other side.",
    use: "Argue",
    domain: "writing",
    hook: "The mayor speaks at ten. The townhall keeps last year's numbers.",
    steps: [
      {
        id: "finale-7-read",
        type: "read",
        text: {
          "3-5": "Last year 180 people came to the festival. This year the team hopes for 250. The council gave $1,200. The market stalls raised $400 last year.",
          "6-8": "Festival records: 180 visitors in 2025 and 250 expected in 2026. The council grant is $1,200, and stallholders contributed $400 in 2025. A survey of 60 visitors said music (48 percent) and food (35 percent) were the best parts.",
        },
        prompt: {
          "3-5": "How many people came to the festival last year?",
          "6-8": "Which part of the festival did most visitors like best?",
        },
        options: {
          "3-5": ["180", "250", "400", "1,200"],
          "6-8": ["The music", "The food", "The stalls", "The speeches"],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["evidence", "festival", "council"],
        supports: {
          clue: "Look for the number or the percent that answers the question.",
          frame: "Last year ___ people came.",
          model: "Last year 180 people came. Most visitors liked the music best, at 48 percent.",
        },
        feedback: {
          right: "Yes. You found the right fact.",
          wrong: "Read the sentence with the year or the percent in it.",
        },
        domain: "reading",
      },
      {
        id: "finale-7-write",
        type: "write",
        prompt: {
          "3-5": "Write three sentences for the opening speech. Welcome people, use one number from the notes, and thank one group.",
          "6-8": "Write four or five sentences for the opening speech. Welcome the town, use one number as evidence, thank one group, and answer one worry that the festival costs too much.",
        },
        minWords: { "3-5": 16, "6-8": 42 },
        rubric: [
          { id: "what", label: "Welcomes the town", hint: "Start with a welcome." },
          { id: "number", label: "Uses a number", hint: "Use one fact from the notes." },
          { id: "counter", label: "Answers a worry", hint: "Say why the money is well used.", bands: ["6-8"] },
        ],
        words: ["evidence", "because", "festival"],
        supports: {
          clue: "Welcome, one number, one thank you, one answer to a worry.",
          frame: "Welcome to ___. Last year ___ people came. Thank you to ___. Some people say ___, but ___.",
          model:
            "Welcome to the Harborview Festival. Last year 180 people came, and we hope for 250 today. Thank you to the market stallholders, who gave 400 dollars. Some people say the festival costs too much, but the stalls bring that money back to the town.",
        },
        feedback: {
          right: "A speech with evidence and an answer to the other side.",
          wrong: "Add one number from the notes.",
        },
        domain: "writing",
      },
    ],
    next: "finale-8",
  },
  {
    id: "finale-8",
    campaign: "Festival Finale",
    title: "A stall cancels",
    district: "market",
    npc: "marisol",
    band: ["3-5", "6-8"],
    content: "Solve a last-minute change with a workable alternative.",
    language: "Offer an alternative and explain the reason.",
    use: "Explain",
    domain: "speaking",
    hook: "The jam stall cancelled. Marisol needs a plan before two o'clock.",
    steps: [
      {
        id: "finale-8-listen",
        type: "listen",
        say: {
          "3-5": "The jam stall cannot come. The family is sick. I need a new stall for two o'clock, or the corner stays empty.",
          "6-8": "The jam stall cancelled an hour ago. The family is unwell, so the corner will stay empty unless we find a replacement by two o'clock. The council will not refund the fee.",
        },
        prompt: {
          "3-5": "Why is the jam stall closed?",
          "6-8": "What happens if there is no replacement?",
        },
        options: {
          "3-5": ["The family is sick", "The jam is sold out", "The market is closed", "The fee is too high"],
          "6-8": [
            "The council refunds the fee",
            "The corner stays empty",
            "The festival closes",
            "The stall opens at three",
          ],
        },
        answer: { "3-5": 0, "6-8": 1 },
        words: ["alternative", "delay", "stall"],
        supports: {
          clue: "Listen for the reason words 'because' and 'so'.",
          frame: "The stall is closed because ___.",
          model: "The stall is closed because the family is sick.",
        },
        feedback: {
          right: "Yes. You heard the problem and the effect.",
          wrong: "Listen again for the reason just after the problem.",
        },
        domain: "listening",
      },
      {
        id: "finale-8-speak",
        type: "speak",
        prompt: "Offer Marisol one alternative stall, and say why it works.",
        groups: [
          { label: "offer an alternative", words: ["instead", "we could", "i can", "another", "move", "ask"] },
          { label: "give a reason", words: ["because", "so that", "fits", "room", "free", "small", "two"] },
        ],
        model: {
          "3-5": "We could move the poster table to that corner because the table is small.",
          "6-8": "We could move the poster table to the empty corner, because it needs only one table and two volunteers, so the space will not look empty at two.",
        },
        frame: {
          "3-5": "We could ___ instead because ___.",
          "6-8": "We could ___, because ___, so ___.",
        },
        words: ["alternative", "stall", "because"],
        supports: {
          clue: "Name a stall or a table that can move, then say why it fits.",
          frame: "We could ___ instead because ___.",
          model: "We could move the poster table instead because it is small.",
        },
        feedback: {
          right: "A real alternative with a reason.",
          partial: {
            "offer an alternative": "Say what you would move, or who you would ask.",
            "give a reason": "Add 'because' and one detail about the space.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "finale-9",
  },
  {
    id: "finale-9",
    campaign: "Festival Finale",
    title: "Welcome the visiting school",
    district: "library",
    npc: "rivera",
    band: ["3-5", "6-8"],
    content: "Plan and give a short welcome tour for a visiting school group.",
    language: "Give a short plan with two stops and a time.",
    use: "Inform",
    domain: "speaking",
    hook: "A Grade 5 class arrives at eleven. Ms. Rivera asks you to lead the welcome.",
    steps: [
      {
        id: "finale-9-listen",
        type: "listen",
        say: {
          "3-5": "A school group arrives at eleven. They have twenty minutes. They want to see the market and the library.",
          "6-8": "A Grade 5 group arrives at eleven with one adult for every eight students. They have twenty minutes and two requests: the market and the library. Keep the group together and give the adult the plan before you start.",
        },
        prompt: "What two places does the group want to see?",
        options: [
          "The market and the library",
          "The café and the beach",
          "The garden and the town hall",
          "The beach and the market",
        ],
        answer: 0,
        words: ["invitation", "directions", "guest"],
        supports: {
          clue: "Listen for the two place words.",
          frame: "They want to see ___ and ___.",
          model: "They want to see the market and the library.",
        },
        feedback: {
          right: "Yes. The market and the library.",
          wrong: "Listen for the two places near the end of the message.",
        },
        domain: "listening",
      },
      {
        id: "finale-9-speak",
        type: "speak",
        prompt: "Welcome the group and give your plan. Name two stops and one time.",
        groups: [
          { label: "give a welcome", words: ["welcome", "hello", "glad", "thanks for coming"] },
          { label: "name two stops", words: ["market", "library"] },
          { label: "give a time or an order", words: ["first", "then", "eleven", "minutes", "twenty"] },
        ],
        model: {
          "3-5": "Welcome to Harborview. First we will visit the market, then the library. We have twenty minutes.",
          "6-8": "Welcome to Harborview, and thank you for coming. First we will walk to the market for ten minutes, then we will visit the library, where the archive table is ready. We have twenty minutes in total, so please stay with your adult.",
        },
        frame: {
          "3-5": "Welcome to ___. First we will ___, then we will ___. We have ___ minutes.",
          "6-8": "Welcome to ___. First we will ___, then ___, because ___. We have ___ minutes, so ___.",
        },
        words: ["invitation", "directions", "guest"],
        supports: {
          clue: "Welcome, two stops in order, one time.",
          frame: "Welcome to ___. First we will ___, then we will ___.",
          model: "Welcome to Harborview. First we will visit the market, then we will visit the library.",
        },
        feedback: {
          right: "A clear plan with a welcome and a time.",
          partial: {
            "give a welcome": "Start with a welcome.",
            "name two stops": "Name the market and the library.",
            "give a time or an order": "Add 'first', 'then' or the number of minutes.",
          },
        },
        domain: "speaking",
        transfer: true,
      },
      {
        id: "finale-9-write",
        type: "write",
        prompt: {
          "3-5": "Write two sentences for the adult. Say where the group will go and how long it takes.",
          "6-8": "Write three sentences for the adult. Give the route, the time for each stop and one safety rule.",
        },
        minWords: { "3-5": 12, "6-8": 28 },
        rubric: [
          { id: "where", label: "Names the places", hint: "Use the market and the library." },
          { id: "when", label: "Gives the time", hint: "Say how many minutes." },
          { id: "next", label: "Adds a rule or a next step", hint: "Say what the group does next.", bands: ["6-8"] },
        ],
        words: ["directions", "guest", "invitation"],
        supports: {
          clue: "Route, times, one rule.",
          frame: "The group will start at ___ and finish at ___. Each stop takes ___ minutes. Please ___.",
          model:
            "The group will start at the market and finish at the library. Each stop takes ten minutes. Please keep the students together near the road.",
        },
        feedback: {
          right: "The adult has the plan in writing.",
          wrong: "Add the number of minutes.",
        },
        domain: "writing",
      },
    ],
    next: null,
  },
];

export const VOCAB = {
  programme: {
    word: "programme",
    es: "programa",
    plain: "A list that shows what happens and when.",
  },
  overlap: {
    word: "overlap",
    es: "coincidir en el tiempo",
    plain: "When two events happen at the same time, they overlap.",
  },
  percent: {
    word: "percent",
    es: "por ciento",
    plain: "A part of one hundred. 50 percent means 50 out of 100.",
  },
  leftover: {
    word: "leftover",
    es: "sobrante",
    plain: "The money or food that is left after you use some.",
  },
  rota: {
    word: "rota",
    es: "horario de turnos",
    plain: "A list that shows who works at each time.",
  },
  shift: {
    word: "shift",
    es: "turno",
    plain: "A block of time when one person works.",
  },
  stall: {
    word: "stall",
    es: "puesto",
    plain: "A small table or shop where a person sells things.",
  },
  exhibit: {
    word: "exhibit",
    es: "exposición",
    plain: "Things set out for people to look at and learn from.",
  },
  safety: {
    word: "safety",
    es: "seguridad",
    plain: "Ways to keep people free from harm.",
  },
  volunteer: {
    word: "volunteer",
    es: "voluntario",
    plain: "A person who helps without pay.",
  },
  weigh: {
    word: "weigh",
    es: "pesar",
    plain: "To find how heavy something is.",
  },
  guest: {
    word: "guest",
    es: "invitado",
    plain: "A person you invite to come.",
  },
};
