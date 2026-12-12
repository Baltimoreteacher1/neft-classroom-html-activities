// Game Plan: nine missions at the Harborview sports field.
// Original IP for The Language Page Studios. No third-party art or audio.

export const MISSIONS = [
  {
    id: "game-1",
    campaign: "Game Plan",
    title: "Where to be at four",
    district: "field",
    npc: "bell",
    band: ["3-5", "6-8"],
    content: "Read a schedule and find the time and place of an event.",
    language: "Ask and confirm where to be.",
    use: "Inform",
    domain: "reading",
    hook: "Coach Bell taped a new practice plan to the gate. Check it before four o'clock.",
    steps: [
      {
        id: "game-read-plan",
        type: "read",
        text: {
          "3-5": "Harborview team practice. Monday: warm-up on the north field at 4:00 p.m. Tuesday: team talk in the gym at 4:15 p.m. Wednesday: match at the field at 5:00 p.m. Bring water and a red shirt.",
          "6-8": "Harborview team practice plan, week 6. Monday: warm-up on the north field, 4:00 to 5:00 p.m. Tuesday: team talk and video review in the gym, 4:15 to 5:00 p.m. Wednesday: home match against North Pier, 5:00 p.m. start; arrive 40 minutes early. Bring water and the red match shirt.",
        },
        prompt: "Where is the team on Monday at four o'clock?",
        options: ["On the north field", "In the gym", "At the market", "At the beach"],
        answer: 0,
        words: ["schedule", "practice", "warmup", "team"],
        supports: {
          clue: "Read the day first, then the place, then the time.",
          frame: "On Monday the team meets on the ___ at ___.",
          model: "On Monday the team meets on the north field at 4:00 p.m.",
        },
        feedback: {
          right: "Yes. Monday, north field, four o'clock.",
          wrong: "Find the word Monday. Read the whole line before you choose.",
        },
        domain: "reading",
      },
      {
        id: "game-confirm-plan",
        type: "speak",
        prompt: "Tell Coach Bell where you will be on Monday at four, and what you will bring.",
        groups: [
          { label: "say where", words: ["field", "north field", "outside"] },
          { label: "say what to bring", words: ["water", "shirt", "bring"] },
        ],
        model: {
          "3-5": "I will be on the north field at four. I will bring water and a red shirt.",
          "6-8": "I'll be on the north field at 4:00 p.m. for the warm-up, and I'll bring water and the red match shirt.",
        },
        frame: {
          "3-5": "I will be on the ___ at ___. I will bring ___.",
          "6-8": "I'll be at ___ at ___ for the ___, and I'll bring ___.",
        },
        words: ["schedule", "warmup", "team"],
        supports: {
          clue: "Say the place, the time, then the two things you bring.",
          frame: "I will be on the ___ at ___. I will bring ___.",
          model: "I will be on the north field at four. I will bring water and a red shirt.",
        },
        feedback: {
          right: "Clear answer. Coach Bell knows where you are.",
          partial: {
            "say where": "Name the place: the north field.",
            "say what to bring": "Add the water or the shirt.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "game-2",
  },
  {
    id: "game-2",
    campaign: "Game Plan",
    title: "Coach's instructions",
    district: "field",
    npc: "bell",
    band: ["3-5", "6-8"],
    content: "Follow two-step spoken instructions and recall both jobs.",
    language: "Listen for sequence words and key nouns.",
    use: "Inform",
    domain: "listening",
    hook: "The whistle blows. Coach Bell gives the team two jobs for today.",
    steps: [
      {
        id: "game-listen-jobs",
        type: "listen",
        say: {
          "3-5": "Listen, team. Two jobs today. First, warm up for ten minutes. Then practise passing with a partner. Bring water and your red shirt.",
          "6-8": "Two jobs today before the match. Warm up for ten minutes, then practise short passes with a partner. Jun will lead the passing drill. Bring water and your red shirt.",
        },
        prompt: "What are the two jobs today?",
        options: [
          "Warm up and practise passing",
          "Run laps and clean the field",
          "Watch a video and give a team talk",
          "Count the balls and wash the shirts",
        ],
        answer: 0,
        words: ["coach", "practice", "warmup", "team"],
        supports: {
          clue: "Listen for the words first and then. They mark the two jobs.",
          frame: "First we ___ and then we ___.",
          model: "First the team warms up, then the team practises short passes.",
        },
        feedback: {
          right: "Yes. Warm up first, then passing.",
          wrong: "Listen again and catch the words right after first and then.",
        },
        domain: "listening",
      },
      {
        id: "game-multi-bring",
        type: "multi",
        say: {
          "3-5": "Bring water and your red shirt. No snacks today.",
          "6-8": "Bring water and your red shirt. Snacks stay in the bag today, because the match is on Wednesday.",
        },
        prompt: "Choose every thing Coach Bell says to bring.",
        options: ["water", "red shirt", "a ball", "a whistle", "snacks"],
        answer: [0, 1],
        words: ["coach", "team", "practice"],
        supports: {
          clue: "Two things are named. The others are said as a no.",
          frame: "Bring ___ and ___.",
          model: "Bring water and your red shirt.",
        },
        feedback: {
          right: "Exactly two things. Water and the red shirt.",
          missing: "You left out one thing the coach named.",
          extra: "One choice is something the coach said not to bring.",
        },
        domain: "listening",
      },
    ],
    next: "game-3",
  },
  {
    id: "game-3",
    campaign: "Game Plan",
    title: "Ask about a rule",
    district: "field",
    npc: "bell",
    band: ["3-5", "6-8"],
    content: "Ask an on-topic question about a game rule and read the rule card.",
    language: "Form a polite question and match it to the written rule.",
    use: "Inform",
    domain: "speaking",
    hook: "The referee called offside. You are not sure what that means.",
    steps: [
      {
        id: "game-ask-rule",
        type: "speak",
        prompt: "Ask Coach Bell or the referee a question about the offside rule.",
        groups: [
          { label: "ask a question", words: ["what", "can you", "could you", "how", "explain", "show me"] },
          { label: "name the rule", words: ["offside", "rule"] },
        ],
        model: {
          "3-5": "What does offside mean? Can you show me?",
          "6-8": "Could you explain the offside rule? I want to know when a player is offside, not just where to stand.",
        },
        frame: {
          "3-5": "What does ___ mean? Can you ___?",
          "6-8": "Could you explain ___, because I want to know ___?",
        },
        words: ["rules", "referee", "player"],
        supports: {
          clue: "Use a question word, then name the rule.",
          frame: "What does ___ mean? Can you show me?",
          model: "What does offside mean? Can you show me?",
        },
        feedback: {
          right: "Good question. It has a question word and the rule name.",
          partial: {
            "ask a question": "Start with a question word, such as what or could you.",
            "name the rule": "Say the rule name: offside.",
          },
        },
        domain: "speaking",
      },
      {
        id: "game-read-rule",
        type: "read",
        text: {
          "3-5": "Rule 4. A player is offside when they stand behind the last defender and the ball is passed to them. The referee stops play and the other team gets a free kick.",
          "6-8": "Rule 4 (offside). An attacking player is offside if, at the moment the ball is played, they are nearer the opponents' goal line than both the ball and the second-last defender, and they then take part in play. The referee gives a free kick to the other team.",
        },
        prompt: {
          "3-5": "When is a player offside?",
          "6-8": "When does the referee call offside?",
        },
        options: {
          "3-5": [
            "When they stand behind the last defender and the ball comes to them",
            "When they score with their head",
            "When they run too fast",
            "When they take a free kick",
          ],
          "6-8": [
            "When they are past the second-last defender as the ball is played and then join the play",
            "When they stand in their own half",
            "When they score from a corner",
            "When they touch the ball with their arm",
          ],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["rules", "referee", "player"],
        supports: {
          clue: "The rule has two parts: where the player is, and what they do next.",
          frame: "A player is offside when they ___ and then ___.",
          model: "A player is offside when they stand behind the last defender as the ball is passed, and then join the play.",
        },
        feedback: {
          right: "Yes. Position first, then taking part in play.",
          wrong: "Look for both parts of the rule: where the player stands and what they do.",
        },
        domain: "reading",
      },
    ],
    next: "game-4",
  },
  {
    id: "game-4",
    campaign: "Game Plan",
    title: "The score table",
    district: "field",
    npc: "jun",
    band: ["3-5", "6-8"],
    content: "Read a score table for detail and compute a ticket total.",
    language: "Match numbers in a table to a question.",
    use: "Inform",
    domain: "reading",
    hook: "Jun holds the match report. One question about it is on the board.",
    steps: [
      {
        id: "game-read-score",
        type: "read",
        text: {
          "3-5": "Harborview 3, North Pier 2. Harborview wins. Kai scored two goals. Jun scored one goal. The team passed well in the first half.",
          "6-8": "Final score: Harborview 3 – North Pier 2. Shots: Harborview 14, North Pier 9. Harborview scored in the 12th, 44th and 61st minutes. North Pier scored in the 30th and 78th minutes.",
        },
        prompt: {
          "3-5": "Who scored two goals?",
          "6-8": "Which team had more shots, and by how many?",
        },
        options: {
          "3-5": ["Kai", "Jun", "the coach", "North Pier"],
          "6-8": ["Harborview, by 5 shots", "North Pier, by 5 shots", "Harborview, by 14 shots", "The shots were equal"],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["score", "team", "goal"],
        supports: {
          clue: "Read every number in the table before you answer.",
          frame: "___ had ___ shots, which is ___ more than ___.",
          model: "Harborview had 14 shots and North Pier had 9, so Harborview had 5 more.",
        },
        feedback: {
          right: "Correct. You read the table, not just the score.",
          wrong: "Find the two shot totals, then subtract the smaller number.",
        },
        domain: "reading",
      },
      {
        id: "game-math-tickets",
        type: "math",
        prompt: {
          "3-5": "A ticket for the next match costs $6. You buy 2 tickets for your family. What is the total?",
          "6-8": "Tickets cost $6.50 each. You buy 3 tickets and one match programme for $3.50. What is the total?",
        },
        prompt2: {
          "3-5": "Type the total in dollars.",
          "6-8": "Type the total in dollars. Use a decimal point.",
        },
        answer: { "3-5": 12, "6-8": 23 },
        unit: "$",
        words: ["total", "price", "team"],
        supports: {
          clue: "Multiply the price by the number of tickets, then add the programme.",
          frame: "3 × $6.50 = ___, plus $3.50.",
          model: "3 × $6.50 is $19.50, and $19.50 + $3.50 is $23.00.",
        },
        feedback: {
          right: "Correct total. The gate will let you in.",
          wrong: "Multiply first, then add the programme price.",
        },
        domain: "reading",
      },
    ],
    next: "game-5",
  },
  {
    id: "game-5",
    campaign: "Game Plan",
    title: "Pick a starter",
    district: "field",
    npc: "bell",
    band: ["3-5", "6-8"],
    content: {
      "3-5": "Compare two goals-per-match records and choose the better scorer.",
      "6-8": "Compare two players' rates and recommend a starter with evidence.",
    },
    language: "State a comparison with numbers and a reason.",
    use: "Argue",
    domain: "reading",
    hook: "Two players want the same place. Coach Bell wants a fair answer.",
    steps: [
      {
        id: "game-read-rates",
        type: "read",
        text: {
          "3-5": "Jun scored 6 goals in 3 matches. Ada scored 8 goals in 2 matches. Both players are healthy this week.",
          "6-8": "Jun: 6 goals in 3 matches, 12 shots, 2.0 goals per match. Ada: 8 goals in 2 matches, 10 shots, 4.0 goals per match. Both players are fit this week.",
        },
        prompt: {
          "3-5": "Who scores more goals in each match?",
          "6-8": "Which player has the higher goals-per-match rate?",
        },
        options: {
          "3-5": ["Ada, with 4 goals a match", "Jun, with 2 goals a match", "They are equal", "Neither player scored"],
          "6-8": ["Ada, at 4.0 goals per match", "Jun, at 2.0 goals per match", "They are equal", "Jun, because he took more shots"],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["average", "compare", "score", "player"],
        supports: {
          clue: "Divide goals by matches for each player. Compare the two answers.",
          frame: "___ scored ___ goals in ___ matches, which is ___ goals a match.",
          model: "Ada scored 8 goals in 2 matches, which is 4 goals a match. Jun scored 2 goals a match.",
        },
        feedback: {
          right: "Yes. Same question for both players, so the comparison is fair.",
          wrong: "A bigger total is not always a higher rate. Divide goals by matches.",
        },
        domain: "reading",
      },
      {
        id: "game-recommend",
        type: "speak",
        prompt: "Tell Coach Bell which player should start. Give a number and a reason.",
        groups: [
          { label: "choose a player", words: ["ada", "jun"] },
          { label: "use the numbers", words: ["goal", "per match", "average", "4", "2"] },
        ],
        model: {
          "3-5": "Ada should start, because she scores four goals in each match.",
          "6-8": "I would start Ada, because she scores 4.0 goals per match and Jun scores 2.0. Jun had more shots, but Ada scores more often with fewer shots.",
        },
        frame: {
          "3-5": "___ should start, because ___.",
          "6-8": "I would start ___ because ___. ___ had more ___, but ___.",
        },
        words: ["average", "compare", "because", "reason"],
        supports: {
          clue: "Name the player, then say the goals-per-match number.",
          frame: "___ should start, because ___.",
          model: "Ada should start, because she scores four goals in each match.",
        },
        feedback: {
          right: "A clear choice with a number behind it.",
          partial: {
            "choose a player": "Name one player: Ada or Jun.",
            "use the numbers": "Add the goals-per-match number, such as four a match.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "game-6",
  },
  {
    id: "game-6",
    campaign: "Game Plan",
    title: "Warm-up in order",
    district: "field",
    npc: "jun",
    band: ["3-5", "6-8"],
    content: "Order a procedure and identify the steps that belong to it.",
    language: "Use sequence words to explain a routine.",
    use: "Explain",
    domain: "reading",
    hook: "Jun's warm-up list fell in the wind. Put it back in order.",
    steps: [
      {
        id: "game-sequence-warmup",
        type: "sequence",
        prompt: "Put the warm-up in order. Use the arrow buttons.",
        items: [
          "Fill your water bottle.",
          "Run two easy laps.",
          "Stretch your legs and arms.",
          "Practise short passes with a partner.",
          "Start the match.",
        ],
        words: ["warmup", "sequence", "practice"],
        supports: {
          clue: "Start with the smallest job, and finish with the match.",
          model: "First fill your bottle, then run two laps, then stretch, then pass, and last start the match.",
        },
        feedback: {
          right: "In order. The team is ready to play.",
          wrong: "Move the match to the end, and put the bottle first.",
        },
        domain: "reading",
      },
      {
        id: "game-multi-before",
        type: "multi",
        prompt: "Which jobs happen before the match starts?",
        options: [
          "Warm up",
          "Stretch your legs and arms",
          "Practise short passes",
          "Count the final score",
          "Take a half-time break",
        ],
        answer: [0, 1, 2],
        words: ["warmup", "match", "practice"],
        supports: {
          clue: "Before the match means earlier in time. The score and half-time come later.",
          frame: "Before the match we ___.",
          model: "Before the match the team warms up, stretches and practises passes.",
        },
        feedback: {
          right: "Yes. Three jobs come before the whistle.",
          missing: "You left out a job from the warm-up list.",
          extra: "One choice only happens after the match starts.",
        },
        domain: "reading",
      },
    ],
    next: "game-7",
  },
  {
    id: "game-7",
    campaign: "Game Plan",
    title: "Write the match report",
    district: "field",
    npc: "jun",
    band: ["3-5", "6-8"],
    content: "Extract facts from notes and write a short report with a score.",
    language: "Report an event with numbers and time order.",
    use: "Narrate",
    domain: "writing",
    hook: "The school news needs three sentences about the match. Jun has the notes.",
    steps: [
      {
        id: "game-read-notes",
        type: "read",
        text: {
          "3-5": "Harborview 3, North Pier 2. Kai scored in the first half. Jun scored twice. Coach Bell said the team passed well.",
          "6-8": "Match notes: Harborview 3–2 North Pier. Harborview led 2–1 at half-time. Kai scored in the 12th and 44th minutes; Jun scored in the 61st. North Pier scored again in the 78th. Coach Bell: 'Our passing was better, but we gave the ball away too often in the last ten minutes.'",
        },
        prompt: {
          "3-5": "Who scored twice?",
          "6-8": "What does Coach Bell say the team must improve?",
        },
        options: {
          "3-5": ["Jun", "Kai", "Coach Bell", "North Pier"],
          "6-8": [
            "Keeping the ball in the last ten minutes",
            "Scoring in the first half",
            "Warming up faster",
            "Choosing a new captain",
          ],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["score", "team", "goal"],
        supports: {
          clue: "Coach Bell's words are in quotation marks. Read them twice.",
          frame: "Coach Bell says the team must improve ___.",
          model: "Coach Bell says the team gave the ball away too often in the last ten minutes.",
        },
        feedback: {
          right: "Yes. You found the exact detail.",
          wrong: "Read the coach's sentence again. Look for the word but.",
        },
        domain: "reading",
      },
      {
        id: "game-write-report",
        type: "write",
        prompt: {
          "3-5": "Write two or three sentences for the school news. Tell the score, who scored, and one thing the team did well.",
          "6-8": "Write four or five sentences for the school news. Give the score and the time order of the goals, one number from the notes, and one thing the team must improve.",
        },
        minWords: { "3-5": 16, "6-8": 36 },
        rubric: [
          { id: "number", label: "Gives the score or a number", hint: "Use 3–2 or a minute." },
          { id: "order", label: "Uses time order", hint: "Use first, then, after that." },
          {
            id: "reason",
            label: "Explains the next step with 'because'",
            hint: "Say why the team must improve.",
            bands: ["6-8"],
          },
        ],
        words: ["score", "team", "because", "sequence"],
        supports: {
          clue: "Score first, then the goals in time order, then the improvement.",
          frame: "Harborview won ___ . First ___. Then ___. Next week the team must ___ because ___.",
          model: "Harborview beat North Pier 3–2. Kai scored first, then Jun scored in the second half. North Pier scored again late in the match. The team must keep the ball because they lost it too often at the end.",
        },
        feedback: {
          right: "A reader can follow the match from your words.",
          wrong: "Add the score and one time word, such as first or then.",
        },
        domain: "writing",
      },
    ],
    next: "game-8",
  },
  {
    id: "game-8",
    campaign: "Game Plan",
    title: "The team talk",
    district: "field",
    npc: "bell",
    band: ["3-5", "6-8"],
    content: "Recall a spoken instruction and give a short talk with a goal.",
    language: "Speak to a group with one praise and one change.",
    use: "Explain",
    domain: "listening",
    hook: "Half-time. Coach Bell wants the team to hear your voice too.",
    steps: [
      {
        id: "game-listen-halftime",
        type: "listen",
        say: {
          "3-5": "Listen up. We are one goal up. Keep passing and do not rush. Jun, you set the pace.",
          "6-8": "We are 2–1 up, but we lost the ball eight times in the last ten minutes. Keep the passes short and stay calm. Jun, you set the pace.",
        },
        prompt: {
          "3-5": "What does Coach Bell want the team to do?",
          "6-8": "What two things does Coach Bell ask for?",
        },
        options: {
          "3-5": [
            "Keep passing and do not rush",
            "Shoot from far away and run faster",
            "Stop passing and only defend",
            "Change the captain",
          ],
          "6-8": [
            "Short passes and a calm game",
            "Long shots and more speed",
            "A new formation and a new captain",
            "Fewer passes and more dribbling",
          ],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["coach", "team", "match"],
        supports: {
          clue: "The coach names one problem and one answer. Listen for both.",
          frame: "The coach wants ___ and ___.",
          model: "The coach wants short passes and a calm game.",
        },
        feedback: {
          right: "Yes. You caught the instruction, not just the score.",
          wrong: "Listen again for the words after but. That is the problem the coach wants to fix.",
        },
        domain: "listening",
      },
      {
        id: "game-team-talk",
        type: "speak",
        prompt: "Give a two-sentence team talk. Say one thing the team did well and one thing to change.",
        groups: [
          { label: "name something good", words: ["pass", "goal", "well", "good", "defend", "first half"] },
          { label: "name a change", words: ["keep", "must", "need", "short", "calm", "slow"] },
        ],
        model: {
          "3-5": "We passed well in the first half. Now we must keep the passes short and stay calm.",
          "6-8": "Our passing was strong in the first half, and that is why we are ahead. But we lost the ball eight times, so we must keep the passes short and stay calm in the last ten minutes.",
        },
        frame: {
          "3-5": "We ___ well. Now we must ___.",
          "6-8": "We ___ well, and that is why ___. But we ___, so we must ___.",
        },
        words: ["team", "match", "because"],
        supports: {
          clue: "One good thing, then one change. Start both sentences with we.",
          frame: "We ___ well. Now we must ___.",
          model: "We passed well in the first half. Now we must keep the passes short and stay calm.",
        },
        feedback: {
          right: "A short talk with praise and a clear change.",
          partial: {
            "name something good": "Say one thing the team did well, such as passing.",
            "name a change": "Say one thing to change, such as keeping passes short.",
          },
        },
        domain: "speaking",
      },
    ],
    next: "game-9",
  },
  {
    id: "game-9",
    campaign: "Game Plan",
    title: "Rules for a new player",
    district: "field",
    npc: "jun",
    band: ["3-5", "6-8"],
    content: "Apply team routines and rules to explain them to a newcomer.",
    language: "Give a clear explanation with a time and a rule.",
    use: "Inform",
    domain: "speaking",
    hook: "A new player joins the team. Jun asks you to explain the basics.",
    steps: [
      {
        id: "game-read-newplayer",
        type: "read",
        text: {
          "3-5": "Hi. I am new on the team. I do not know when practice starts or what to bring. Can you tell me?",
          "6-8": "Hi, I'm new to the team. I know practice starts at four, but I don't know what to bring or how long the warm-up lasts. Can you explain?",
        },
        prompt: {
          "3-5": "What does the new player need to know?",
          "6-8": "What two things does the new player ask about?",
        },
        options: {
          "3-5": [
            "When practice starts and what to bring",
            "Who won the last match",
            "How much a ticket costs",
            "Where the coach lives",
          ],
          "6-8": [
            "What to bring and how long the warm-up lasts",
            "Who won the last match and who scored",
            "The price of tickets and the match programme",
            "Where the gym is and who the captain is",
          ],
        },
        answer: { "3-5": 0, "6-8": 0 },
        words: ["practice", "team", "schedule"],
        supports: {
          clue: "Find the question marks. Each question asks for one thing.",
          frame: "The new player asks about ___ and ___.",
          model: "The new player asks what to bring and how long the warm-up lasts.",
        },
        feedback: {
          right: "Yes. Two questions, two answers.",
          wrong: "Read the sentence with the question marks again.",
        },
        domain: "reading",
      },
      {
        id: "game-explain-new",
        type: "speak",
        prompt: "Explain two rules or routines to the new player. Give a time or a number.",
        groups: [
          { label: "give a time or number", words: ["four", "4", "ten", "10", "minute", "o'clock"] },
          { label: "name a rule or routine", words: ["warm up", "warm-up", "water", "shirt", "pass", "rule", "practice"] },
        ],
        model: {
          "3-5": "Practice starts at four. Bring water and a red shirt. The warm-up takes ten minutes.",
          "6-8": "Practice starts at 4:00 p.m. on the north field. Bring water and the red match shirt. The warm-up lasts ten minutes, then we practise short passes with a partner.",
        },
        frame: {
          "3-5": "Practice starts at ___. Bring ___. The warm-up takes ___ minutes.",
          "6-8": "Practice starts at ___ on ___. Bring ___. The warm-up lasts ___, then we ___.",
        },
        words: ["rules", "practice", "warmup", "schedule"],
        supports: {
          clue: "Give the time first, then the two things to bring.",
          frame: "Practice starts at ___. Bring ___ and ___.",
          model: "Practice starts at four. Bring water and a red shirt.",
        },
        feedback: {
          right: "Your explanation gives the new player everything to start.",
          partial: {
            "give a time or number": "Add a time, such as four o'clock.",
            "name a rule or routine": "Add one rule, such as bringing water.",
          },
        },
        domain: "speaking",
        transfer: true,
      },
    ],
    next: null,
  },
];

export const VOCAB = {
  practice: {
    word: "practice",
    es: "entrenamiento",
    plain: "A time when a team trains together for a game.",
  },
  schedule: {
    word: "schedule",
    es: "horario",
    plain: "A list that shows the times and places of events.",
  },
  score: {
    word: "score",
    es: "marcador",
    plain: "The points each team has in a game.",
  },
  team: {
    word: "team",
    es: "equipo",
    plain: "A group of players who play together.",
  },
  coach: {
    word: "coach",
    es: "entrenador",
    plain: "The person who plans and leads the team.",
  },
  referee: {
    word: "referee",
    es: "árbitro",
    plain: "The person who makes sure players follow the rules.",
  },
  rules: {
    word: "rules",
    es: "reglas",
    plain: "The things players must do and must not do in a game.",
  },
  warmup: {
    word: "warm-up",
    es: "calentamiento",
    plain: "Gentle exercise before a match or a practice.",
  },
  match: {
    word: "match",
    es: "partido",
    plain: "A game between two teams.",
  },
  player: {
    word: "player",
    es: "jugador",
    plain: "A person who plays in a game.",
  },
  goal: {
    word: "goal",
    es: "gol",
    plain: "A point scored when the ball goes into the net.",
  },
  whistle: {
    word: "whistle",
    es: "silbato",
    plain: "A small tool the referee blows to stop or start play.",
  },
};
