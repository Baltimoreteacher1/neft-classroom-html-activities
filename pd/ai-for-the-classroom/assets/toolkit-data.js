/* Teacher toolkit data: the ONE source for the prompt starters, fix-it guide, red flags, myths, scenarios, quiz,
   stretch challenges, partner roles and facilitator FAQ. The decks (S1, S2, keynote), the Participant Hub and the
   Facilitator Console all read window.TK. Edit wording here only.
   Everything is invented for teaching: classes, counts and names are synthetic. No real student data, ever.
   Policy wording stays at "follow City Schools guidance"; no specific district rule is invented. */
window.TK = (function () {
  /* ---------- R.T.C.F. prompt starters (copy, then swap the brackets) ---------- */
  const starters = [
    {
      id: "math-35",
      label: "Grade 3-5 Math: lesson plan",
      band: "3-5",
      subject: "Math",
      role: "You are an experienced Grade 4 math teacher in a City Schools classroom.",
      task: "Draft a 45-minute lesson plan for [standard text pasted here]: objective, 5-minute hook, 10-minute mini-lesson, guided practice, and a 3-question exit ticket.",
      context:
        "Several students mix up numerators and denominators. Many are multilingual learners at WIDA levels 2 to 4. We use area models and fraction strips.",
      format:
        "A table with columns Time, Teacher does, Students do. Then the exit ticket with answers. Plain language, no more than 400 words.",
    },
    {
      id: "ela-35",
      label: "Grade 3-5 ELA: text-dependent questions",
      band: "3-5",
      subject: "ELA",
      role: "You are a Grade 5 ELA teacher who writes text-dependent questions.",
      task: "Write 6 questions about the passage I paste below that move from finding evidence to explaining the author's choice. Use only the passage.",
      context:
        "Reading levels in the room range from two grades below to one above. Students are practicing citing evidence with a sentence frame.",
      format:
        "Numbered list. After each question, one line saying which sentence in the passage holds the answer. Then 2 sentence frames for students who need support.",
    },
    {
      id: "sci-68",
      label: "Grade 6-8 Science: misconception probe",
      band: "6-8",
      subject: "Science",
      role: "You are a middle school science teacher who designs quick formative checks.",
      task: "Write a 4-question probe on [topic, for example, why seasons happen] that surfaces the 3 most common misconceptions.",
      context:
        "Students have done one lab and one reading. I want to know what to reteach tomorrow, not assign a grade.",
      format:
        "Each question is multiple choice with one right answer and three distractors, each distractor tied to a named misconception. Add a one-line reteach move per misconception.",
    },
    {
      id: "ss-68",
      label: "Grade 6-8 Social Studies: sources",
      band: "6-8",
      subject: "Social Studies",
      role: "You are a social studies teacher who teaches students to question sources.",
      task: "Using only the two excerpts I paste below, write a 10-minute activity where students compare the authors' purposes and decide which is more reliable for one question.",
      context:
        "Students can summarize but rarely question who wrote a source and why. No outside facts or quotes, please.",
      format:
        "Student handout with 3 steps and a 2-column comparison chart. Teacher page with a model answer. Say 'not in the excerpts' if a question needs outside information.",
    },
    {
      id: "k2-lit",
      label: "Grade K-2: phonics practice",
      band: "K-2",
      subject: "ELA",
      role: "You are a K-2 reading teacher.",
      task: "Write 8 short decodable sentences that practice the vowel team 'ai' and 'ay', using only words with patterns we have already taught: [list the patterns].",
      context:
        "Students are early readers. Sentences should be 4 to 7 words, with familiar vocabulary and no names of real children.",
      format:
        "A numbered list of sentences, then a list of every word that is not decodable with the taught patterns so I can check it.",
    },
    {
      id: "esol-all",
      label: "Multilingual learners: sentence frames",
      band: "All",
      subject: "ESOL / language",
      role: "You are an ESOL teacher who builds language supports for content classes.",
      task: "Write sentence frames at three proficiency levels (entering, developing, bridging) for students to explain [the math or science idea] orally and in writing.",
      context:
        "The content goal stays the same for everyone. Only the language support changes. Include a short list of key words with simple definitions.",
      format:
        "A 3-row table by level, then the key words list. I will have a bilingual colleague check any Spanish before students see it.",
    },
    {
      id: "diff-3",
      label: "Any subject: one text, three routes",
      band: "All",
      subject: "Any",
      role: "You are a differentiation coach who keeps the learning target the same for every route.",
      task: "Take the text I paste below and write three versions of the same task: a supported route, an on-level route and a stretch route. The target and the evidence students must produce stay identical.",
      context:
        "Do not lower the rigor of the question. Change only access: scaffolds, chunking, vocabulary support and sentence frames. Class-level needs only.",
      format:
        "Three labeled sections with the same final question. List exactly what is different between the routes in one line each.",
    },
    {
      id: "family",
      label: "Any subject: family update",
      band: "All",
      subject: "Any",
      role: "You are a warm, clear teacher writing to families.",
      task: "Write a 120-word update about what we are learning in [unit] this week and one thing a family can do at home in 5 minutes.",
      context:
        "Families read on phones, and many read more easily in Spanish. Avoid jargon and acronyms. No student names.",
      format:
        "English version, then a Spanish version. Short paragraphs. I will have a bilingual colleague check the Spanish before it goes out.",
    },
  ];

  /* ---------- Fix-it guide: what you see, why it happens, what to add ---------- */
  const fixes = [
    {
      sees: "The answer is generic, like it could be for any class",
      why: "The prompt gave no context, so the AI wrote for the average class.",
      fix: "Add one sentence of class-level context and one thing the draft must include.",
      add: "Context: Several students confuse X with Y. Include one example that addresses that.",
    },
    {
      sees: "It is far too long to use",
      why: "Nothing told it where to stop.",
      fix: "Set a limit and a shape.",
      add: "Format: no more than 300 words, as a table with three columns.",
    },
    {
      sees: "The reading level is too high or too low",
      why: "It guessed the grade.",
      fix: "Name the grade, the sentence length and the vocabulary you want.",
      add: "Write for Grade 5 readers. Sentences under 15 words. Define any science word in plain language.",
    },
    {
      sees: "It ignored the standard or drifted off the target",
      why: "It filled the gap with common lessons, not yours.",
      fix: "Paste the exact standard and tell it to stay on it.",
      add: "Stay strictly on this standard: [paste text]. If something does not serve it, leave it out.",
    },
    {
      sees: "A source, quote or fact you cannot find",
      why: "AI predicts likely words. A convincing citation can be invented.",
      fix: "Give it the source text and forbid outside facts, then check anyway.",
      add: "Use only the text I pasted. If the answer is not in it, say 'not in the text'.",
    },
    {
      sees: "Wrong math or a wrong answer key",
      why: "It can sound sure and still be wrong. Errors can drift in later steps.",
      fix: "Solve every item yourself. Ask it to show its work, then compare.",
      add: "Show each step. Then list any step where you are not certain.",
    },
    {
      sees: "The first draft is close, but not quite right",
      why: "First drafts are a starting point.",
      fix: "Revise with one targeted instruction instead of starting over.",
      add: "Keep everything the same except: make question 3 harder and add a sentence frame to question 1.",
    },
    {
      sees: "It does not match your format",
      why: "It did not see what 'done' looks like.",
      fix: "Show a short example of the format you want, filled with made-up content.",
      add: "Use this exact layout: Time | Teacher does | Students do. Example row: 5 min | Poses question | Pair talk.",
    },
  ];

  /* ---------- Seven red flags to check in any AI output ---------- */
  const redFlags = [
    ["Numbers", "Recalculate every number, answer and unit."],
    [
      "Sources",
      "Search every title, author, quote and link. If you cannot find it, delete it.",
    ],
    ["Standard", "Does it teach the standard, or something nearby?"],
    [
      "Level",
      "Read it as a student. Is the language and the thinking at the right level?",
    ],
    [
      "Voice",
      "Does it sound like you and fit your students? Rewrite what does not.",
    ],
    [
      "Fairness",
      "Check names, examples and assumptions for stereotypes or missing perspectives.",
    ],
    [
      "Privacy",
      "Does the draft or your prompt contain anything that identifies a child?",
    ],
  ];

  /* ---------- Myth or fact (thumbs up = fact, thumbs down = myth) ---------- */
  const myths = [
    {
      claim: "If the AI sounds confident, it is probably right.",
      truth: "myth",
      why: "Fluent writing is what AI does best. Confidence tells you nothing about accuracy.",
    },
    {
      claim:
        "Asking the same question twice can give you two different answers.",
      truth: "fact",
      why: "AI generates each answer fresh. Treat every response as one draft to check, not the answer.",
    },
    {
      claim:
        "A specific prompt usually gets a better first draft than a short one.",
      truth: "fact",
      why: "Role, task, context and format give the tool something to work from.",
    },
    {
      claim:
        "If I remove the student's name, the information is safe to paste.",
      truth: "myth",
      why: "Indirect identifiers count: grade, schedule, a rare need or event, 'the only student who'. Describe the group instead.",
    },
    {
      claim: "AI can replace knowing my students.",
      truth: "myth",
      why: "It cannot know who needs what tomorrow. You supply that. It drafts, you decide.",
    },
    {
      claim: "Checking AI output takes longer than writing it myself.",
      truth: "myth",
      why: "A focused check on numbers, sources and fit is usually a few minutes. The time saved is in the draft you do not start from blank.",
    },
  ];

  /* ---------- Scenario cards: table talk, then the strong move ---------- */
  const scenarios = [
    {
      id: "iep",
      title: "The shared document",
      story:
        "A colleague wants to paste a student's IEP into an AI tool to get goal ideas, 'just this once, to save time'.",
      ask: "What do you say, and what could you offer instead?",
      move: "Do not paste it. Offer to describe the need at class level (for example, 'a student who needs sentence frames for explaining') or use a synthetic example. Follow City Schools guidance, and ask the school's data steward or administrator if you are unsure.",
    },
    {
      id: "key",
      title: "The wrong answer key",
      story:
        "At 7:45 a.m. you notice the answer key on an AI-drafted worksheet says question 6 is 3/8. You get 5/8.",
      ask: "What went wrong in the process, and what is the new rule for next time?",
      move: "The worksheet reached copies before anyone solved it. New rule: solve every item yourself before anything student-facing is printed. Fix the key, tell students if copies went out.",
    },
    {
      id: "family-ask",
      title: "The family question",
      story:
        "A family member asks, kindly, whether you use AI to write your classroom updates.",
      ask: "What is an honest, short answer that builds trust?",
      move: "Say yes, plainly, what it helps with (drafts and translations), and what you do (you read, check and own every message). Have a bilingual colleague check Spanish before it goes out.",
    },
    {
      id: "essay",
      title: "The too-perfect paragraph",
      story:
        "A student turns in a paragraph that is far above their usual writing, and says they 'did it themselves'.",
      ask: "What do you do first, before accusing anyone?",
      move: "Start with a conversation about the thinking: ask the student to explain a sentence or rewrite one live. Check your assignment's AI rules (the Traffic-Light matrix) and whether the task invited it. Detectors are unreliable, so do not rely on them alone.",
    },
    {
      id: "translation",
      title: "The Spanish update",
      story:
        "AI translated your family newsletter into Spanish. It reads smoothly, but you do not speak Spanish.",
      ask: "How do you decide whether it is ready to send?",
      move: "Smooth is not accurate. Have a fluent colleague or family liaison check meaning and tone, especially math terms and dates. Send the English version if you cannot get it checked.",
    },
    {
      id: "bias",
      title: "The example that missed",
      story:
        "Your AI-written word problems all feature the same kinds of names and settings. None look like your students' lives.",
      ask: "What do you change in the prompt and in your check?",
      move: "Add context ('use names and places familiar to our students in Baltimore') and read for fairness before using it. The check is yours, and your students are the standard.",
    },
  ];

  /* ---------- Spot the best prompt: five quick questions (answer index is the 0-based correct choice) ---------- */
  const quiz = [
    {
      q: "Which prompt is most likely to give a usable first draft?",
      choices: [
        "Make a fractions lesson.",
        "You are a Grade 4 math teacher. Draft a 45-minute lesson on equivalent fractions for multilingual learners, as a table with Time, Teacher does, Students do.",
        "Please write a very good, high-quality, engaging fractions lesson that students will love.",
      ],
      answer: 1,
      why: "It has a role, task, context and format. Adjectives like 'engaging' do not tell the tool what to produce.",
    },
    {
      q: "Which sentence is safe to paste into an AI tool?",
      choices: [
        "Maria in 3rd period, who has an IEP, keeps missing the exit ticket.",
        "Several students in my 3rd period miss the exit ticket when time runs short.",
        "My only student who speaks Haitian Creole struggles with word problems.",
      ],
      answer: 1,
      why: "It describes a group and has no direct or indirect identifier. The others point to one child.",
    },
    {
      q: "The AI cites 'Dr. Lena Hartwell, 2019' for a claim. What now?",
      choices: [
        "Keep it. It sounds credible.",
        "Search for the source, and delete the citation if you cannot find it.",
        "Ask the AI if it is real and trust its answer.",
      ],
      answer: 1,
      why: "AI can invent convincing sources, and it may 'confirm' them too. Verify outside the tool.",
    },
    {
      q: "Your differentiated text has three routes. What must stay the same?",
      choices: [
        "The reading level",
        "The length",
        "The learning target and the evidence students produce",
      ],
      answer: 2,
      why: "Routes change access, not rigor. The target and the evidence stay the same.",
    },
    {
      q: "The first draft is close, but question 3 is too easy. Best next move?",
      choices: [
        "Start over with a new prompt.",
        "Keep everything and revise only question 3 with a precise instruction.",
        "Use it as is. Students will adjust.",
      ],
      answer: 1,
      why: "Targeted revision is faster and keeps what already works.",
    },
  ];

  /* ---------- Early-finisher and stretch challenges, by build ---------- */
  const stretch = {
    "build-1": [
      [
        "Add a check",
        "Ask the AI for a 2-question mid-lesson check and decide what you would do if half the room misses it.",
      ],
      [
        "Add language",
        "Add one language objective and two sentence frames for multilingual learners, then check each against your standard.",
      ],
      [
        "Shrink it",
        "Ask for a 20-minute version. What did it cut? Is that cut okay for your students?",
      ],
      [
        "Break it",
        "Find one thing in the draft you would not teach, and write the one-line revision prompt.",
      ],
    ],
    "build-2": [
      [
        "Name the difference",
        "Write one line per route naming exactly what changed (scaffold, chunk, vocabulary, frame). If you cannot, the routes are not different enough.",
      ],
      [
        "Same target?",
        "Underline the final question in all three routes. Is it identical?",
      ],
      [
        "Add a visual",
        "Ask for a simple diagram description for the supported route, and decide whether to draw it by hand.",
      ],
      [
        "Family bridge",
        "Draft a 3-sentence family note that explains the routes without labeling any child.",
      ],
    ],
    "build-3": [
      [
        "Edge case",
        "Give your Gem a request it should refuse or redirect, such as a student name, and see what happens.",
      ],
      [
        "Second job",
        "Write the one-line instruction for a second Gem you would use every week.",
      ],
      [
        "Share-ready",
        "Rewrite the Gem's instructions so a new teacher at your school could use them tomorrow.",
      ],
    ],
    "build-4": [
      [
        "Opposite check",
        "Ask for the strongest reason NOT to reteach this way, then decide if it changes your plan.",
      ],
      [
        "Student voice",
        "Rewrite the reteach opener in the way you would say it to your own class.",
      ],
      [
        "Next-day plan",
        "Write the 3-line plan for the day after the reteach: what will you look for in the work?",
      ],
    ],
  };

  /* ---------- Partner roles for pair and table work ---------- */
  const roles = [
    [
      "Prompter",
      "Types the prompt and the revisions. Reads each instruction aloud first.",
    ],
    [
      "Checker",
      "Verifies numbers, sources and the standard against the real materials.",
    ],
    ["Skeptic", "Asks 'what would a student misread?' and 'what is missing?'"],
    [
      "Scribe",
      "Keeps the final prompt and one lesson learned. Reports out in one sentence.",
    ],
  ];

  /* ---------- Facilitator FAQ: questions teachers actually ask ---------- */
  const faq = [
    {
      q: "Is using AI for planning cheating or lazy?",
      a: "You are doing the professional work: choosing the target, knowing the students, checking and owning the result. AI shortens the blank-page step. Compare it to using a district curriculum guide, a template or a colleague's draft.",
    },
    {
      q: "Will AI replace teachers?",
      a: "Nothing today knows your students, your room or what happened at recess. The keynote's argument is that drafting gets faster and judgment matters more. Say what you believe, and say what is uncertain.",
    },
    {
      q: "Which tools am I allowed to use?",
      a: "Use only the tools City Schools has approved, signed in with a City Schools account. Do not use personal accounts for school work. If you are unsure whether a tool is approved, ask before using it. Policy changes, so point people to current district guidance.",
    },
    {
      q: "What counts as student information I cannot paste?",
      a: "Names, IDs, grades or scores tied to a child, photos, IEP/504 or language-status details about one student, and any combination that could identify a child ('the only student who...'). When in doubt, describe the class, not the child.",
    },
    {
      q: "The AI gave me a different answer today. Is it broken?",
      a: "No. AI generates each answer fresh, so two runs differ. Save a prompt that works and treat each result as a new draft to check.",
    },
    {
      q: "How do I know if what it says is true?",
      a: "You check. Solve the math yourself, search the sources, compare to the standard. Giving the tool your own text and telling it to use only that text lowers the risk but does not remove it.",
    },
    {
      q: "What do I say to families?",
      a: "Be honest and short: AI helps with drafts and translations, you read and own everything, and no student information goes into it.",
    },
    {
      q: "Can I let students use AI?",
      a: "Start from the Traffic-Light matrix: red for tasks that must show the student's own thinking, yellow for AI as thought partner with disclosure, green for explorer and access uses. Follow City Schools guidance and set the light per assignment.",
    },
    {
      q: "Do AI detectors work?",
      a: "Not reliably. They produce false positives, and the risk falls hardest on multilingual writers. Use a conversation about the student's thinking, process evidence and clear assignment rules instead.",
    },
    {
      q: "I am not technical. Where do I begin?",
      a: "One workflow, once a week: a draft lesson plan, a leveled text, a family update. Use the starters in the Prompt Library, check the result, and keep the prompt that worked.",
    },
  ];

  /* ---------- Anatomy of a teacher-ready draft: a synthetic Grade 4 skeleton and what to check in each part ---------- */
  const anatomy = {
    title: "Grade 4 equivalent fractions: 45-minute lesson (synthetic example)",
    parts: [
      {
        part: "Objective",
        min: "",
        text: "Students explain why 2/4 and 1/2 name the same amount, using an area model.",
        checks: ["math", "language"],
      },
      {
        part: "Hook",
        min: "5 min",
        text: "Two same-size bars, one cut in 2 and one in 4. Who has more? Partners say why.",
        checks: ["thinking"],
      },
      {
        part: "Mini-lesson",
        min: "10 min",
        text: "Fold and shade 1/2, 2/4 and 4/8. Name the pattern: smaller pieces, and more of them.",
        checks: ["math", "language"],
      },
      {
        part: "Guided practice",
        min: "25 min",
        text: "Partners match fraction strips and finish the frame: 'These are equal because ___.'",
        checks: ["language", "thinking"],
      },
      {
        part: "Exit ticket",
        min: "5 min",
        text: "Shade 3/4 and 6/8. Are they equal? Explain in one sentence.",
        checks: ["math", "thinking"],
      },
    ],
    checks: {
      math: {
        label: "Math",
        ask: "Solve every item yourself. Do the numbers match from the hook to the exit ticket?",
      },
      language: {
        label: "Language support",
        ask: "Is there a frame and a short word list? Can a student still show the idea with limited English?",
      },
      thinking: {
        label: "Student thinking",
        ask: "What would a student misread? Where do students explain, not only answer?",
      },
    },
  };

  /* ---------- Session 2 additions (worker S2): Gems, reteach menu, class AI norms, Spot the best move ---------- */
  /* Gem ideas for Build 3. Lines are short on purpose so one recipe fits on a slide. neverDo always carries the privacy line. */
  const gems = [
    {
      name: "Lesson Plan Drafter",
      short: "Lesson plan",
      job: "Turns a pasted standard into a 45-minute draft.",
      rules: [
        "Use only the standard I paste.",
        "Hook, mini-lesson, practice, 3-question exit ticket.",
        "Add one language support for multilingual learners.",
      ],
      format: "Table: Time, Teacher does, Students do. 400 words.",
      neverDo: [
        "Never accept student names, IDs or support plans.",
        "Never invent sources or numbers.",
      ],
    },
    {
      name: "Three-Route Text Maker",
      short: "Leveled text",
      job: "Turns one passage into supported, on-level, stretch.",
      rules: [
        "Same target and final question in all three routes.",
        "Change access only: chunks, words, sentence frames.",
        "Use only the passage I paste.",
      ],
      format: "Three sections, plus one line per route on changes.",
      neverDo: [
        "Never accept student names, IDs or support plans.",
        "Never lower the rigor of the question.",
      ],
    },
    {
      name: "Exit Ticket Pattern Reader",
      short: "Exit tickets",
      job: "Reads a class-level error pattern, drafts a reteach.",
      rules: [
        "Work only from a class pattern, like 14 of 24.",
        "Name the likely misconception and how to confirm it.",
        "Draft a 10-minute reteach and a 2-question check.",
      ],
      format: "Misconception, evidence, steps with times, check.",
      neverDo: [
        "Never accept student names, IDs or support plans.",
        "Never give a check answer without the steps.",
      ],
    },
    {
      name: "Family Update Drafter",
      short: "Family update",
      job: "Drafts a short weekly update in English and Spanish.",
      rules: [
        "120 words or fewer, plain language, no acronyms.",
        "Include one 5-minute thing to do at home.",
        "Write Spanish separately; flag idioms for a colleague.",
      ],
      format: "English, then Spanish, in short paragraphs.",
      neverDo: [
        "Never accept student names or anything about one child.",
        "Never promise policy, grades or dates I did not give.",
      ],
    },
    {
      name: "Feedback Frames Writer",
      short: "Feedback frames",
      job: "Turns class-level notes into student feedback frames.",
      rules: [
        "Each frame: what worked, one next step, one question.",
        "Under 15 words each, in a teacher's voice.",
        "Give two support levels for multilingual learners.",
      ],
      format: "Numbered list of 6 frames, grouped by purpose.",
      neverDo: [
        "Never accept student names or student work with names.",
        "Never grade or rank students.",
      ],
    },
  ];

  /* Reteach move menu: common class-level error patterns, two reteach moves and one quick formative check each. */
  const reteach = [
    {
      id: "added-denominators",
      pattern: "Added denominators",
      band: "Grades 3-5 math",
      sees: "1/4 + 2/4 = 3/8: the class added tops and bottoms.",
      moves: [
        "Fraction strips: shade 1/4 and 2/4, then say what size the pieces are.",
        "Frame: All the pieces are fourths, so I add ___ fourths.",
      ],
      check: "Exit item: 2/5 + 1/5. Answer and explain in one sentence.",
    },
    {
      id: "main-idea-detail",
      pattern: "Main idea vs detail",
      band: "Grades 3-5 ELA",
      sees: "Students underline a vivid detail as the main idea.",
      moves: [
        "Sort 6 sentence strips from one paragraph into main idea and details.",
        "Title test: could this sentence be a title for the whole paragraph?",
      ],
      check:
        "New 4-sentence paragraph: underline the main idea, cross out one detail.",
    },
    {
      id: "cause-effect",
      pattern: "Cause and effect reversed",
      band: "Grades 2-5 ELA",
      sees: "Students write the effect first and call it the cause.",
      moves: [
        "Say it both ways: Because ___, ___. ___, so ___.",
        "Timeline: number the events, then draw an arrow from first to next.",
      ],
      check:
        "Two story events: write the cause, the effect and a because sentence.",
    },
    {
      id: "variable-unknown",
      pattern: "Variable vs unknown",
      band: "Grades 6-8 math",
      sees: "Students try to solve y = x + 3 for one value of x.",
      moves: [
        "Table: pick x = 1, 2, 3 and watch y change. Many values work.",
        "Card sort: one value (x + 3 = 8) or many values (y = x + 3).",
      ],
      check: "Which has one solution: x + 2 = 7 or y = x + 2? Say why.",
    },
    {
      id: "claim-evidence",
      pattern: "Claim without evidence",
      band: "Grades 4-8, any subject",
      sees: "Answers state an opinion and never point to the text.",
      moves: [
        "Stem: I know this because the text says ___.",
        "Highlight the proof. No proof in the text? Change the claim.",
      ],
      check:
        "One claim, one sentence of evidence, one sentence on why it fits.",
    },
    {
      id: "unit-confusion",
      pattern: "Unit confusion",
      band: "Grades 4-8 math and science",
      sees: "Students write 12 for an area answer and skip the units.",
      moves: [
        "Label every number with its unit at every step.",
        "Build a 3 by 4 rectangle of square tiles and count the tiles.",
      ],
      check: "Area word problem: write the answer with units and say why.",
    },
  ];

  /* Class AI norm: a three-sentence frame, one sample per grade band, and the version to say to students. */
  const normFrame = [
    "In our class, AI is for ______.",
    "AI is off when ______ because ______.",
    "When AI helps me, I ______.",
  ];
  const norms = [
    {
      band: "K-2",
      norm: [
        "We use AI only when our teacher says.",
        "We do our own thinking first.",
        "We tell our teacher when AI helped.",
      ],
      say: "A computer helper can give ideas. Your ideas come first. Tell me when the helper helped.",
    },
    {
      band: "3-5",
      norm: [
        "AI is for brainstorming and checking when my teacher names it.",
        "On red-light tasks I do all the thinking myself.",
        "I say what AI did and what I changed.",
      ],
      say: "I tell you the color before every task. Red: just your brain. Yellow: AI can give ideas if I say so. Always tell me what AI did.",
    },
    {
      band: "6-8",
      norm: [
        "I check the light first and use AI only as the task allows.",
        "I never turn in AI writing as my own thinking.",
        "I note the tool, what it did, and what I checked or changed.",
      ],
      say: "You get the light before the task. Not sure? Ask first. Always say what the tool did and what you did yourself.",
    },
  ];

  /* Spot the best move (Session 2): fingers for A, B, C. answer is the 0-based index of the right choice. */
  const quiz2 = [
    {
      topic: "F.A.C.T.",
      q: "An AI-drafted worksheet explains the full solution before students try anything. Which F.A.C.T. check flags it?",
      choices: ["Format", "Accuracy", "Thinking"],
      answer: 2,
      why: "Thinking asks whether students still do the reasoning. A draft that explains first has done it for them.",
    },
    {
      topic: "Anonymize",
      q: "Which line is safe to use when you ask for a reteach plan?",
      choices: [
        "Three students in 4th period who have IEPs missed question 5.",
        "14 of 24 students added both numerators and denominators.",
        "The new student from Honduras got every item wrong.",
      ],
      answer: 1,
      why: "It describes the class and cannot point to one child. The others name a small group or one student through supports or background.",
    },
    {
      topic: "Traffic-Light",
      q: "When do you tell students the light color for an assignment?",
      choices: [
        "Before the assignment begins",
        "When you return the grades",
        "Only if a paper looks suspicious",
      ],
      answer: 0,
      why: "Students can follow a rule only if they hear it first. Say the color and the reason at the start.",
    },
    {
      topic: "Disclosure",
      q: "A Grade 4 student brainstormed with AI, then wrote alone. Which disclosure fits?",
      choices: [
        "AI helped me brainstorm. I wrote it myself and checked my facts.",
        "AI was utilized to facilitate ideation per policy.",
        "No disclosure needed. Brainstorming does not count.",
      ],
      answer: 0,
      why: "Honest disclosure sounds like the student: what the tool did, what I did, what I checked. Under a yellow light it is part of the rule.",
    },
  ];
  /* ---------- Facilitator Console: what to say if a hard question gets pushback (joined to faq by exact question text) ---------- */
  const faqPush = [
    {
      q: "Is using AI for planning cheating or lazy?",
      push: "Ask what they already use: the curriculum guide, a template, a colleague's unit. Then: 'The difference is the check. If you read it, fix it and own it, the judgment is still yours.' If they still disagree, say that is a fair view. Nobody has to use it.",
    },
    {
      q: "Will AI replace teachers?",
      push: "If the worry is about jobs, do not promise a future. Say what is true today: it drafts, it does not know your students, and the check is yours.",
    },
    {
      q: "Which tools am I allowed to use?",
      push: "If they name a tool you do not know, say you do not know whether it is approved. Send them to current City Schools guidance and the school administrator. Do not guess.",
    },
    {
      q: "What counts as student information I cannot paste?",
      push: "If they say 'I took the name out': 'Indirect clues count: grade, schedule, a rare need or event, the only student who.' Go back to the Safe to paste? round and ask the room to vote on one more example.",
    },
    {
      q: "The AI gave me a different answer today. Is it broken?",
      push: "If they say 'then I cannot trust it': 'You are not trusting it. You are checking it.' Save the prompt that worked, and treat every answer as a new draft.",
    },
    {
      q: "How do I know if what it says is true?",
      push: "If they say checking takes as long as writing: a focused check on numbers, sources and fit usually takes a few minutes. Offer to run the red flags on a synthetic draft with them right now.",
    },
    {
      q: "What do I say to families?",
      push: "If they ask whether to tell families at all, ask your administrator what the school already says and match it. Point them to Handout P, The family question, to practice the answer.",
    },
    {
      q: "Can I let students use AI?",
      push: "If they want a yes or no, it depends on the assignment: red, yellow or green, set per task. If they would rather students never use it, red on every task is a legitimate choice.",
    },
    {
      q: "Do AI detectors work?",
      push: "If they already use one, do not shame it. Say it is not reliable and that multilingual writers are flagged unfairly. Start with a conversation about the student's thinking. Handout P has a practice case, The too-perfect paragraph.",
    },
    {
      q: "I am not technical. Where do I begin?",
      push: "If they feel behind: one prompt from the Prompt Library and one check from the red flags is enough for this week.",
    },
  ];

  return {
    starters,
    fixes,
    redFlags,
    myths,
    scenarios,
    quiz,
    stretch,
    roles,
    faq,
    faqPush,
    anatomy,
    gems,
    reteach,
    normFrame,
    norms,
    quiz2,
  };
})();
