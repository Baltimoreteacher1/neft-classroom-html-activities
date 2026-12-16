// Authored pilot lesson for g8-ss-u1 (Grade 8 Social Studies). Only lesson 1 is written here; the others stay drafts.
// Quotations are public domain and were checked word for word on 2026-12-16 against:
//   Federalist No. 45: avalon.law.yale.edu/18th_century/fed45.asp
//   Brutus No. 1 (October 18, 1787): teachingamericanhistory.org/document/brutus-i/
//   Tenth Amendment (ratified December 15, 1791): archives.gov/founding-docs/bill-of-rights-transcript
// Everything else is original. Review is pending.
import studio from "../units/g8-ss-u1.mjs";

const support = (l1_2, l3_4, l5_6) => ({ l1_2, l3_4, l5_6 });

const brutus = {
  kind: "Source 1: against the plan",
  title: "Brutus No. 1",
  by: "A New York writer who used the name Brutus, October 1787",
  text: "“…every man, and every body of men, invested with power, are ever disposed to increase it…”",
  note: "In simpler words: people who have power always try to get more.",
};
const madison = {
  kind: "Source 2: for the plan",
  title: "Federalist No. 45",
  by: "James Madison, January 1788",
  text: "“The powers delegated by the proposed Constitution to the federal government are few and defined. Those which are to remain in the State governments are numerous and indefinite.”",
  note: "In simpler words: the national government gets a short, clear list of powers. The states keep many powers.",
};
const tenth = {
  type: "source",
  items: [
    {
      kind: "New source",
      title: "Tenth Amendment",
      by: "Part of the Bill of Rights, ratified December 15, 1791",
      text: "“The powers not delegated to the United States by the Constitution, nor prohibited by it to the States, are reserved to the States respectively, or to the people.”",
      note: "“Delegated” means given. “Reserved” means kept.",
    },
  ],
};

const transfer = {
  kind: "exit_check",
  domain: "Reading",
  title: "A Later Answer",
  mission: "Read one new source from 1791 and use it to think again about the argument, on your own.",
  grouping: "Solo",
  minutes: 5,
  tip: "This is the transfer check. Students read a source they have not seen. Let them work alone before they talk.",
  support: support(
    "Press Listen to hear the question and choices. Use the simpler words under the source.",
    "Find the words in the source that help before you choose.",
    "Choose, then say what this source still does not settle.",
  ),
  payload: {
    can_do: "I can tell a claim from the words of a source and from its context.",
    items: [
      {
        figure: tenth,
        q: "A power is not given to the national government in the Constitution. Who keeps it, if the Constitution does not take it from the states?",
        options: ["The president", "The states or the people", "The Supreme Court"],
        answer: 1,
        why: "The source says those powers are kept by the states, or by the people.",
        feedback: [
          "The source does not name the president. Look for the word “reserved” and read what follows it.",
          null,
          "The source does not name a court. Look for the word “reserved” and read what follows it.",
        ],
      },
      {
        figure: tenth,
        q: "Whose worry does this source answer most directly?",
        options: [
          "Madison’s worry that the states were too weak",
          "A king’s worry about losing the colonies",
          "Brutus’s worry that national power would keep growing",
        ],
        answer: 2,
        why: "It puts a limit on national power in writing, which is what critics such as Brutus were worried about.",
        feedback: [
          "Madison said the states would keep many powers. Who worried about power that grows?",
          "This source is about the national government and the states. Who wrote about that argument?",
          null,
        ],
      },
      {
        q: "Which one is context, not a claim and not the words of a source?",
        options: [
          "The Tenth Amendment became part of the Constitution in December 1791.",
          "“The powers not delegated … are reserved to the States”",
          "The Tenth Amendment is the best part of the Bill of Rights.",
        ],
        answer: 0,
        why: "Context tells when, where and what was happening. This sentence tells when.",
        feedback: [
          null,
          "These are the source’s own words. Context tells you about the time around it.",
          "“Best” is a judgment that someone could argue with, so this is a claim.",
        ],
      },
    ],
  },
};

const lesson1 = {
  id: "g8-ss-u1-l01",
  unit_id: "g8-ss-u1",
  version: 1,
  sequence: 1,
  source: "authored",
  title: "Who keeps the power? Two views on ratifying",
  core_lesson_ref: { label: "Language session 1: claim, source and context", source: "language_pathway" },
  content_objective:
    "Students compare Brutus and Madison on state and national power, and judge what each source can and cannot prove.",
  language_objective: {
    klu: "Argue",
    function: "tell a claim from source evidence and context, and explain what a source can prove",
    forms: ["[Writer] claims that ___.", "The source says “___,” which shows ___.", "However, it does not show ___."],
    by_level: support(
      "I can say who was for the plan and who was against it, and point to their words.",
      "I can say a writer’s claim and use words from the source to support it.",
      "I can explain what a source shows, what it does not show, and why its context matters.",
    ),
  },
  standards: ["D2.Civ.4.6-8", "D2.His.14.6-8"],
  wida: {
    framework: "2020",
    language_expectation: "SocialStudies.6-8.Argue.Expressive",
    pld_targets: ["discourse", "sentence", "word"],
  },
  vocab: [
    { term: "federalism", tier: 3, new_or_review: "new" },
    { term: "ratify", tier: 3, new_or_review: "new" },
    { term: "Federalist", tier: 3, new_or_review: "new" },
    { term: "Anti-Federalist", tier: 3, new_or_review: "new" },
  ],
  mentor_sentence: {
    text: "Although Madison wrote that national powers were “few and defined,” his words describe a plan, not what would happen later.",
    chunks: [
      { text: "Although Madison wrote", role: "Who said it", tone: "connector", ask: "Which word tells you another idea is coming?" },
      { text: "that national powers were “few and defined,”", role: "The source’s words", tone: "evidence", ask: "Which words come straight from the source?" },
      { text: "his words describe a plan,", role: "What the source shows", tone: "concept", ask: "What do his words describe?" },
      { text: "not what would happen later.", role: "What it does not show", tone: "precision", ask: "What can this source not tell us?" },
    ],
  },
  arc: [
    {
      step: "warm_up",
      minutes: 4,
      activity: {
        kind: "flash_retrieval",
        domain: "Vocabulary",
        title: "Power Words",
        mission: "Say what each government word means, then flip to check before you read two people who disagreed.",
        grouping: "Partners",
        minutes: 4,
        tip: "Ask for a school example of shared power: what does the principal decide, and what does a class decide?",
        support: support(
          "Say the word, then use your home language to explain it.",
          "Explain the word in a sentence before you flip.",
          "Explain the word, then give an example that is not on the card.",
        ),
        payload: {
          cards: ["federalism", "ratify", "Federalist", "Anti-Federalist"].map((term) => {
            const v = studio.vocab.find((x) => x.term === term);
            return { prompt: `Which word means: ${v.def}?`, answer: v.term, def: v.def, example: v.example };
          }),
        },
      },
    },
    {
      step: "input",
      minutes: 5,
      activity: {
        kind: "listen_and_show",
        domain: "Listening",
        title: "Claim, Source or Context?",
        mission: "Listen to each statement about the fight over the Constitution and decide what kind of statement it is.",
        grouping: "Solo",
        minutes: 5,
        tip: "Use three questions: Could someone argue with it? Are these the writer’s own words? Does it tell when or where?",
        support: support(
          "Listen twice. Listen for quotation words such as “wrote”.",
          "Tap, then say which word helped you decide.",
          "Tap, then change the statement so it becomes a different kind.",
        ),
        payload: {
          prompt: "Listen. Is it a claim, the words of a source, or context?",
          groupLabel: "What kind of statement is it?",
          items: [
            {
              say: "The new national government will take away the power of the states.",
              options: [{ label: "Claim" }, { label: "Words of a source" }, { label: "Context" }],
              answer: 0,
              why: "It is an idea about the future that someone could argue with, so it is a claim.",
              feedback: [
                null,
                "Nobody is quoted here. Could someone disagree with this sentence?",
                "It does not tell when or where something happened. Could someone disagree with it?",
              ],
            },
            {
              say: "Brutus published his first essay in October 1787, before any state had ratified the Constitution.",
              options: [{ label: "Claim" }, { label: "Words of a source" }, { label: "Context" }],
              answer: 2,
              why: "It tells when the essay came out and what had not happened yet. That is context.",
              feedback: [
                "You can check this date. A claim is an idea people can argue about.",
                "This sentence is about the essay. It does not give the essay’s own words.",
                null,
              ],
            },
            {
              say: "Madison wrote that the powers given to the federal government are “few and defined.”",
              options: [{ label: "Claim" }, { label: "Words of a source" }, { label: "Context" }],
              answer: 1,
              why: "“Few and defined” are Madison’s own words, so this gives evidence from a source.",
              feedback: [
                "Madison is making a claim, but listen for “wrote”. What does this sentence give you?",
                null,
                "It does not tell when or where. Listen for the words that Madison wrote himself.",
              ],
            },
          ],
        },
      },
    },
    {
      step: "notice",
      minutes: 4,
      activity: {
        kind: "sentence_xray",
        domain: "Reading",
        title: "What Can a Source Show?",
        mission: "Find the job of each part in a sentence that uses a source carefully, then rebuild it.",
        grouping: "Whole Class",
        minutes: 4,
        tip: "Ask, “Which part are Madison’s words, and which part is the student’s thinking?” Have students point to each.",
        support: support(
          "Tap each part and listen. Point to the words in quotation marks.",
          "Rebuild it, then name the part that comes from the source.",
          "Rebuild it, then write the same kind of sentence about Brutus.",
        ),
        payload: {
          text: "Although Madison wrote that national powers were “few and defined,” his words describe a plan, not what would happen later.",
          chunks: [
            { text: "Although Madison wrote", role: "Who said it", tone: "connector" },
            { text: "that national powers were “few and defined,”", role: "The source’s words", tone: "evidence" },
            { text: "his words describe a plan,", role: "What the source shows", tone: "concept" },
            { text: "not what would happen later.", role: "What it does not show", tone: "precision" },
          ],
          ask: "Which part comes straight from the source?",
        },
      },
    },
    {
      step: "interact",
      minutes: 8,
      activity: {
        kind: "read_annotate",
        domain: "Reading",
        title: "Two Writers, One Question",
        mission: "Mark the claims, the sources’ own words, and the context in a short account of Brutus and Madison.",
        grouping: "Partners",
        minutes: 8,
        tip: "Partners split the writers: one marks Brutus, one marks Madison, then they explain each mark. Working alone, mark one writer at a time.",
        support: support(
          "Mark the words in quotation marks first.",
          "Mark all three, then tell a partner why you chose one mark.",
          "Mark all three, then find one thing the account does not tell you.",
        ),
        payload: {
          text: "In October 1787, people in New York were arguing about the new Constitution. A writer who used the name Brutus was against it. He claimed that the national government would keep growing. He warned that people with power “are ever disposed to increase it.” In January 1788, James Madison answered critics like Brutus. He claimed that the states would stay strong. He wrote that national powers would be “few and defined.”",
          marks: [
            {
              label: "Claim",
              instruction: "Mark each writer’s main idea that someone could argue with.",
              targets: ["the national government would keep growing", "the states would stay strong"],
            },
            {
              label: "Words of a source",
              instruction: "Mark the words the writers wrote themselves.",
              targets: ["“are ever disposed to increase it.”", "“few and defined.”"],
            },
            {
              label: "Context",
              instruction: "Mark the words that tell when.",
              targets: ["In October 1787", "In January 1788"],
            },
          ],
          questions: [
            {
              q: "Which words from Brutus support his claim?",
              options: [
                "People with power “are ever disposed to increase it.”",
                "National powers would be “few and defined.”",
                "He used the name Brutus.",
              ],
              answer: 0,
              why: "If people with power always try to get more, then the national government would keep growing.",
              feedback: [
                null,
                "Those are Madison’s words. Find the words in quotation marks near Brutus’s name.",
                "That tells about the writer. It does not support his idea about power.",
              ],
            },
            {
              q: "What do the two writers disagree about?",
              options: [
                "If New York is a good place to live",
                "If states should have any leaders",
                "If the plan would protect the power of the states",
              ],
              answer: 2,
              why: "Brutus thought national power would grow. Madison thought the states would stay strong.",
              feedback: [
                "New York is where the argument happened. Compare the two claims you marked.",
                "Neither writer says that. Compare the two claims you marked.",
                null,
              ],
            },
          ],
        },
      },
    },
    {
      step: "produce",
      minutes: 8,
      activity: {
        kind: "write_scaffold",
        domain: "Writing",
        title: "Does That Prove It?",
        mission: "Judge if Madison’s words prove the states were safe, choose facts that matter, and defend your answer.",
        grouping: "Solo",
        minutes: 8,
        tip: "Press on the word “prove”. Ask, “What did Madison know in January 1788? What could he not know yet?”",
        support: support(
          "Use the simpler words under each source. You can plan in your home language.",
          "Name the writer, give a few of his words, then say what they show.",
          "Include the strongest point for the other side before you answer it.",
        ),
        payload: {
          figure: { type: "source", items: [brutus, madison] },
          prompt: "A classmate says, “Madison wrote that national powers are few, so that proves the states were safe.” Is that good reasoning?",
          decide: {
            q: "Do Madison’s words prove that the states were safe?",
            options: [
              { label: "Yes. Madison said so.", note: "A writer can believe something that is not certain yet. When did he write it?" },
              { label: "No. His words show what the plan promised, not what would happen.", note: "You separate what the source says from what it can prove." },
              { label: "No. Brutus is always right.", note: "Brutus is also making a claim about the future. Test Madison’s words by when and why he wrote them." },
            ],
            answer: 1,
          },
          evidence: {
            ask: "Which facts help you judge what Madison’s words can prove?",
            items: [
              { text: "Madison wrote in January 1788, before the new government began in 1789.", fits: true, why: "He was describing a plan. He could not see yet how it would work." },
              { text: "Madison wanted New York to ratify the Constitution.", fits: true, why: "He had a goal, so a careful reader checks his claim against other sources." },
              { text: "Brutus did not use his real name.", fits: false, why: "This is about Brutus. It does not help you test Madison’s words." },
              { text: "Madison’s essay has a number, 45.", fits: false, why: "This helps you find the essay. It does not tell you if his claim is right." },
            ],
          },
          structure: [
            { part: "Your claim", frame: "Madison’s words ___ prove that the states were safe." },
            { part: "Words from the source", frame: "He wrote that national powers are “___,” which shows ___." },
            { part: "What the source cannot show", frame: "However, he wrote this in ___, so ___." },
            { part: "The other side", frame: "Brutus would answer that ___.", optional: true },
          ],
          word_bank: ["claim", "source", "context", "ratify", "federalism", "however", "because", "few and defined"],
          hints: [
            "“Proves” is a strong word. What would you need to see to be sure the states were safe?",
            "Check two things about any source: when it was written, and what the writer wanted.",
            "Here is a different case: a coach says in August, “We will win every game.” Those words show what the coach hopes. They cannot show what happened in October. Use the same thinking with Madison.",
          ],
          checklist: [
            "I used a few of the source’s own words.",
            "I said when or why the source was written.",
            "I said what the source cannot show.",
          ],
          model:
            "Madison’s words do not prove that the states were safe. He wrote that national powers are “few and defined,” which shows that the plan gave the national government a limited list. However, he wrote this in January 1788, before the government began, so he could not know how it would work. Brutus would answer that people with power always try to get more.",
          revise: [
            "Can a reader tell your words from Madison’s words?",
            "Did you say what the source shows before you said what it cannot show?",
          ],
        },
      },
    },
    { step: "check", minutes: 5, activity: transfer },
  ],
  newcomer_path: [
    {
      kind: "point_and_say",
      domain: "Vocabulary",
      title: "Point and Say: Shared Power",
      mission: "Look at each picture clue, point to it, and say the government word with the audio.",
      grouping: "Partners",
      minutes: 5,
      tip: "Sketch two circles on the board, one for the nation and one for the states, and point as you say each word.",
      support: support(
        "Point and say one word at a time.",
        "Say the word, then the sentence.",
        "Say the sentence with a new example.",
      ),
      payload: {
        items: [
          { term: "nation", icon: "🏛️", cue: "One big building for the whole country.", say: "The nation has one government for everyone.", es: "nación" },
          { term: "state", icon: "📍", cue: "One pin on a map for Maryland.", say: "Maryland is a state.", es: "estado" },
          { term: "power", icon: "⚖️", cue: "A scale with the nation on one side and the states on the other.", say: "The nation and the states share power.", es: "poder" },
          { term: "ratify", icon: "🗳️", cue: "A hand puts a yes vote in a box.", say: "The states voted to ratify the plan.", es: "ratificar" },
        ],
      },
    },
    {
      kind: "tpr_cards",
      domain: "Listening",
      title: "Yes to the Plan, No to the Plan",
      mission: "Listen to each command and show your answer by moving or pointing.",
      grouping: "Whole Class",
      minutes: 4,
      tip: "Model each action once. Then give the commands without showing them.",
      support: support("Copy a partner.", "Do it on your own.", "Give the next command."),
      payload: {
        items: [
          { command: "Raise one hand for the nation.", icon: "🏛️" },
          { command: "Raise the other hand for the states.", icon: "📍" },
          { command: "Nod your head: Madison says yes to the plan.", icon: "👍" },
          { command: "Shake your head: Brutus says no to the plan.", icon: "👎" },
        ],
      },
    },
    {
      kind: "home_language_bridge",
      domain: "Vocabulary",
      title: "Home Language Bridge: Government",
      mission: "Say each government word in English and in your home language, then tell a partner how they are alike.",
      grouping: "Partners",
      minutes: 4,
      tip: "The Spanish here is a draft that no fluent reviewer has checked. Invite words in every home language.",
      support: support(
        "Say both words with a partner.",
        "Say both words and one way they are alike.",
        "Use both words to explain shared power.",
      ),
      payload: {
        items: [
          { term: "power", es: "poder", note: "In Spanish, “poder” is also the verb “can”. Here it means the right to decide." },
          { term: "state", es: "estado", note: "A cognate. “Estado” can also mean condition, as in “estado de salud”." },
          { term: "ratify", es: "ratificar", note: "A cognate. Both mean to give formal approval." },
        ],
      },
    },
  ],
  extension: {
    ...studio.activities.find((a) => a.kind === "write_scaffold"),
    minutes: 8,
    mission: "Answer an Anti-Federalist critic: admit one fair point, then use evidence from the Constitution.",
  },
  exit_check: transfer,
  teacher_card: {
    minutes: 34,
    materials: ["The two sources on the board or printed", "Device with sound, or read aloud"],
    listen_for: [
      "Students name the writer before they quote him.",
      "Students keep the source’s words apart from their own thinking.",
      "Students use the date to say what Madison could not know.",
    ],
    watchouts: [
      "Students may treat a famous writer’s words as proof. Ask what he wanted and when he wrote.",
      "Students may think “Federalist” means “for the states”. Federalists supported the new Constitution.",
      "Brutus’s identity is not certain. Many historians think he was Robert Yates. Say “the writer called Brutus”.",
    ],
    differentiation: {
      l1_2: "Use the simpler words under each source. Accept a sort, a drawing or home-language notes before English.",
      l3_4: "Ask for the writer, a few source words and what they show.",
      l5_6: "Ask for the other side’s strongest point and a reply to it.",
      newcomer: "Use the two-circle sketch for nation and states. Accept pointing, drawing and home-language answers.",
    },
  },
  media: { images: [], audio: [] },
  review: { pedagogy: "pending", language_qa: "pending", translation: {} },
};

export default { version: 1, unit_id: "g8-ss-u1", source: "authored", partial: true, lessons: [lesson1] };
