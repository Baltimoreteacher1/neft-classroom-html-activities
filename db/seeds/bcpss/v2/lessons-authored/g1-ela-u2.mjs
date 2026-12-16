// Authored pilot lesson for g1-ela-u2 (Grade 1 ELA). Only lesson 1 is written here; the other lessons stay drafts.
// The short text about the turtle and the fox is original. Review is pending.
import studio from "../units/g1-ela-u2.mjs";

const support = (l1_2, l3_4, l5_6) => ({ l1_2, l3_4, l5_6 });

const turtleText = {
  type: "source",
  items: [
    {
      kind: "Story",
      title: "Turtle and Fox",
      text: "A turtle walks on the sand. A fox comes near. The turtle is slow. It pulls in its head and legs. Its hard shell protects it. The fox goes away.",
    },
  ],
};
const turtlePicture = { type: "scene", panels: [{ scene: "turtle" }] };
const porcupine = {
  type: "scene",
  panels: [{ scene: "porcupine", caption: "A fox comes near. The porcupine lifts its quills." }],
};

const transfer = {
  kind: "exit_check",
  domain: "Reading",
  title: "A New Animal",
  mission: "Look at a new animal. Tell which body part keeps it safe.",
  grouping: "Solo",
  minutes: 5,
  tip: "This is the transfer check. Read it aloud or use Listen. Accept pointing. Ask “How do you know?” and write down the child’s words.",
  support: support(
    "Press Listen. Point to the body part. Say one word.",
    "Press Listen. Choose, then say a whole sentence.",
    "Choose, then say how it is like the turtle’s shell.",
  ),
  payload: {
    can_do: "I can tell how a body part helps an animal stay safe.",
    items: [
      {
        figure: porcupine,
        q: "Which feature keeps the porcupine safe?",
        options: ["Its nose", "Its sharp quills", "Its feet"],
        answer: 1,
        why: "The quills are sharp. They can hurt the fox, so the fox stays away.",
        feedback: [
          "The nose helps it smell. What would hurt the fox?",
          null,
          "The feet help it walk. What would hurt the fox?",
        ],
      },
      {
        figure: porcupine,
        q: "Why does the fox stay away?",
        options: [
          "Because the porcupine runs fast",
          "Because the fox is not hungry",
          "Because the quills can hurt it",
        ],
        answer: 2,
        why: "The word “because” gives the reason. The quills can hurt the fox.",
        feedback: [
          "Look at the picture. Is the porcupine running, or standing?",
          "We do not know that. What did the porcupine lift up?",
          null,
        ],
      },
    ],
  },
};

const lesson1 = {
  id: "g1-ela-u2-l01",
  unit_id: "g1-ela-u2",
  version: 1,
  sequence: 1,
  source: "authored",
  title: "Find the feature that keeps an animal safe",
  core_lesson_ref: { label: "Language session 1: feature and reason", source: "language_pathway" },
  content_objective:
    "Students use details from a short text to tell how one body part helps an animal stay safe.",
  language_objective: {
    klu: "Explain",
    function: "tell how a body part helps an animal and give a reason with because",
    forms: ["The [animal] has a [feature].", "It stays safe because ___."],
    by_level: support(
      "I can point to a body part and say what it is.",
      "I can say how a body part helps an animal.",
      "I can give a reason from the story with “because”.",
    ),
  },
  standards: ["RI.1.2", "W.1.2"],
  wida: {
    framework: "2020",
    language_expectation: "ELA.K-2.Explain.Expressive",
    pld_targets: ["sentence", "word"],
  },
  vocab: [
    { term: "feature", tier: 3, new_or_review: "new" },
    { term: "shell", tier: 3, new_or_review: "new" },
    { term: "protect", tier: 2, new_or_review: "new" },
    { term: "danger", tier: 2, new_or_review: "new" },
  ],
  mentor_sentence: {
    text: "The turtle stays safe because its hard shell protects it.",
    chunks: [
      { text: "The turtle stays safe", role: "What happens", tone: "concept", ask: "Is the turtle safe or hurt?" },
      { text: "because", role: "The reason word", tone: "connector", ask: "Which word tells us a reason is coming?" },
      { text: "its hard shell", role: "The feature", tone: "precision", ask: "Which body part helps?" },
      { text: "protects it.", role: "What the feature does", tone: "evidence", ask: "What does the shell do?" },
    ],
  },
  arc: [
    {
      step: "warm_up",
      minutes: 4,
      activity: {
        kind: "flash_retrieval",
        domain: "Vocabulary",
        title: "Animal Word Flip",
        mission: "Look at the picture. Say the word. Then flip the card.",
        grouping: "Partners",
        minutes: 4,
        tip: "Say each word and have children show it: make a shell with two hands, or hide behind your arms for “protect”.",
        support: support(
          "Point to the picture and say the word.",
          "Say the word in a sentence.",
          "Name one more animal that has this.",
        ),
        payload: {
          cards: ["shell", "feature", "protect", "danger"].map((term) => {
            const v = studio.vocab.find((x) => x.term === term);
            return {
              prompt: `Which word means: ${v.def}?`,
              answer: v.term,
              def: v.def,
              example: v.example,
              icon: v.icon,
            };
          }),
        },
      },
    },
    {
      step: "input",
      minutes: 6,
      activity: {
        kind: "listen_and_show",
        domain: "Listening",
        title: "Turtle and Fox",
        mission: "Listen to the story. Then tap what the turtle does and why.",
        grouping: "Whole Class",
        minutes: 6,
        tip: "Play each part twice, or read it aloud. Act it out: one child is the turtle and pulls in, one is the fox. Then ask each question.",
        support: support(
          "Listen. Point to the turtle in the picture.",
          "Listen, tap, and say the sentence back.",
          "Tap, then say which sentence in the story told you.",
        ),
        payload: {
          figure: turtlePicture,
          prompt: "Listen to the story. Then tap the answer.",
          groupLabel: "What does the story say?",
          items: [
            {
              say: "A turtle walks on the sand. A fox comes near. The turtle is slow. It pulls in its head and legs. What does the turtle do?",
              options: [{ label: "It runs away." }, { label: "It pulls in its head and legs." }, { label: "It bites the fox." }],
              answer: 1,
              why: "The story says it pulls in its head and legs.",
              feedback: [
                "The story says the turtle is slow. Listen again. What comes after that?",
                null,
                "The story does not say that. Listen again and act it out.",
              ],
            },
            {
              say: "The fox sees the turtle. The turtle’s hard shell protects it. Which body part protects the turtle?",
              options: [{ label: "its shell" }, { label: "its tail" }, { label: "its eyes" }],
              answer: 0,
              why: "The story says its hard shell protects it.",
              feedback: [
                null,
                "The story does not talk about a tail. Listen for the word “protects”.",
                "Eyes help it see. Listen for the word “protects”.",
              ],
            },
            {
              say: "The fox cannot bite the hard shell. The fox goes away. What happens at the end?",
              options: [{ label: "The fox eats the turtle." }, { label: "The turtle runs fast." }, { label: "The fox goes away." }],
              answer: 2,
              why: "The last sentence says the fox goes away.",
              feedback: [
                "The shell protects the turtle. Listen to the last sentence again.",
                "The turtle is slow. Listen to the last sentence again.",
                null,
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
        title: "The Because Sentence",
        mission: "Look at each part of the turtle sentence. Then build it again.",
        grouping: "Whole Class",
        minutes: 4,
        tip: "Have children stand up when they hear “because”. Ask, “What comes after it: the animal or the reason?”",
        support: support(
          "Tap each part and listen.",
          "Build the sentence. Point to the reason word.",
          "Build it. Then say a new one about a crab.",
        ),
        payload: {
          text: "The turtle stays safe because its hard shell protects it.",
          chunks: [
            { text: "The turtle stays safe", role: "What happens", tone: "concept" },
            { text: "because", role: "The reason word", tone: "connector" },
            { text: "its hard shell", role: "The feature", tone: "precision" },
            { text: "protects it.", role: "What the feature does", tone: "evidence" },
          ],
          ask: "Which word tells us a reason is coming?",
        },
      },
    },
    {
      step: "interact",
      minutes: 6,
      activity: {
        kind: "word_sort",
        domain: "Speaking",
        title: "What Does It Do?",
        mission: "Sort each card. Is it a body part, or how it helps?",
        grouping: "Partners",
        minutes: 6,
        tip: "When all cards are sorted, partners join one from each group: “Long legs help it walk in water.” Listen for pairs that make sense.",
        support: support(
          "Say the words. Show the action with your body.",
          "Sort, then say one whole sentence with your partner.",
          "Sort, then name an animal for each body part.",
        ),
        payload: {
          categories: [{ name: "Body part" }, { name: "How it helps" }],
          items: [
            { text: "hard shell", cat: 0, feedback: "Say “a turtle has a …”. Then try “it …”. Which one sounds right?" },
            { text: "webbed feet", cat: 0, feedback: "Say “a duck has …”. Then try “it …”. Which one sounds right?" },
            { text: "sharp beak", cat: 0, feedback: "Say “a bird has a …”. Then try “it …”. Which one sounds right?" },
            { text: "long legs", cat: 0, feedback: "Say “a heron has …”. Then try “it …”. Which one sounds right?" },
            { text: "keeps it safe", cat: 1, feedback: "Say “a turtle has …”. Then say “the shell …”. Which one sounds right?" },
            { text: "helps it swim", cat: 1, feedback: "Say “a duck has …”. Then say “the part …”. Which one sounds right?" },
            { text: "helps it catch fish", cat: 1, feedback: "Say “a bird has …”. Then say “the part …”. Which one sounds right?" },
            { text: "helps it walk in water", cat: 1, feedback: "Say “a heron has …”. Then say “the part …”. Which one sounds right?" },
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
        title: "What Saved the Turtle?",
        mission: "Decide what helped the turtle. Find proof in the story. Then tell why.",
        grouping: "Solo",
        minutes: 8,
        tip: "Children may draw and talk, and you can write their words. Ask, “Where does the story say that?” before you help with spelling.",
        support: support(
          "Draw the turtle. Point to the part that helps. Use the frames.",
          "Write or say each sentence. Use “because”.",
          "Tell what could happen to a turtle with no shell.",
        ),
        payload: {
          figure: [turtlePicture, turtleText],
          prompt: "The fox came near, but the turtle was safe. What helped the turtle most?",
          decide: {
            q: "What helped the turtle most?",
            options: [
              { label: "It is slow.", note: "Being slow does not stop a fox. Read what covers its body." },
              { label: "Its hard shell", note: "The story says the shell protects it." },
              { label: "The sand", note: "The turtle walks on the sand. Does the sand stop the fox?" },
            ],
            answer: 1,
          },
          evidence: {
            ask: "Which sentences in the story help you know?",
            items: [
              { text: "The turtle is slow.", fits: false, why: "This is in the story, but it does not tell how the turtle stays safe." },
              { text: "It pulls in its head and legs.", fits: true, why: "Now all of its body is under the hard part." },
              { text: "Its hard shell protects it.", fits: true, why: "This sentence tells what keeps the turtle safe." },
            ],
          },
          structure: [
            { part: "The feature", frame: "The turtle has a ___." },
            { part: "How it helps", frame: "The ___ helps it ___." },
            { part: "Why", frame: "The turtle stays safe because ___." },
          ],
          word_bank: ["turtle", "hard", "shell", "feature", "protects", "safe", "fox", "because"],
          hints: [
            "Look at the picture. What is hard?",
            "Read the story again. Stop when you hear how the turtle is safe.",
            "Here is a crab. A crab has claws. The claws help it hold food. It can eat because its claws hold the food. Now tell about the turtle.",
          ],
          checklist: ["I named the feature.", "I told how it helps.", "I used “because”."],
          model:
            "The turtle has a hard shell. The shell helps it hide. The turtle stays safe because the fox cannot bite the shell.",
          revise: ["Did you tell a reason after “because”?", "Can you add one word from the story?"],
        },
      },
    },
    { step: "check", minutes: 5, activity: transfer },
  ],
  newcomer_path: [
    {
      kind: "point_and_say",
      domain: "Vocabulary",
      title: "Point to the Part",
      mission: "Look at each picture. Point to the part. Say the word.",
      grouping: "Partners",
      minutes: 5,
      tip: "Say the word in English and invite the home-language word. Pointing is a full answer.",
      support: support("Point and listen.", "Point and say the word.", "Say the sentence with a new animal."),
      payload: {
        items: ["shell", "beak", "claw", "quill"].map((term) => {
          const v = studio.vocab.find((x) => x.term === term);
          return { term: v.term, icon: v.icon, cue: v.cue, say: v.example, es: v.es };
        }),
      },
    },
    {
      kind: "tpr_cards",
      domain: "Listening",
      title: "Be the Turtle",
      mission: "Listen. Show each action with your body.",
      grouping: "Whole Class",
      minutes: 4,
      tip: "Model each action once. Then say it without showing it and see who can do it.",
      support: support("Copy a partner.", "Do it on your own.", "Say one for the class."),
      payload: {
        items: [
          { command: "Walk slowly like a turtle.", icon: "🐢" },
          { command: "A fox comes! Pull in your head.", icon: "🦊" },
          { command: "Pull in your arms and legs.", icon: "🛡️" },
          { command: "The fox goes away. Come out.", icon: "👋" },
        ],
      },
    },
    {
      kind: "home_language_bridge",
      domain: "Vocabulary",
      title: "Two Words, One Animal",
      mission: "Say each word in English and in your home language.",
      grouping: "Partners",
      minutes: 4,
      tip: "The Spanish here is a draft that no fluent reviewer has checked. Invite words in every home language.",
      support: support("Say both words.", "Say both words. Are they alike?", "Use one word in a sentence."),
      payload: {
        items: ["shell", "protect", "danger"].map((term) => {
          const v = studio.vocab.find((x) => x.term === term);
          return { term: v.term, es: v.es, note: v.es_note };
        }),
      },
    },
  ],
  extension: {
    ...studio.activities.find((a) => a.kind === "write_scaffold"),
    minutes: 8,
    mission: "Pick a different animal. Draw it and tell how one feature helps it stay alive.",
  },
  exit_check: transfer,
  teacher_card: {
    minutes: 33,
    materials: ["The turtle picture and story on the board", "Paper and crayons", "Device with sound, or read aloud"],
    listen_for: [
      "The child names a body part, not only the animal.",
      "The child tells what the part does: it protects, covers or hides.",
      "The reason after “because” comes from the story.",
    ],
    watchouts: [
      "Children may say the turtle is safe because it is slow. Ask, “Would slow stop the fox?”",
      "Children may say the turtle wants a shell. Ask what job the shell does.",
      "Children may name the part and stop. Hold up a finger for part, job and reason.",
    ],
    differentiation: {
      l1_2: "Accept pointing, drawing and one word. Say the child’s idea back as a whole sentence.",
      l3_4: "Ask for the part and its job in one sentence.",
      l5_6: "Ask what could happen to a turtle with no shell, and why.",
      newcomer: "Use Point to the Part and Be the Turtle. Accept the home language, pointing and drawing.",
    },
  },
  media: { images: [], audio: [] },
  review: { pedagogy: "pending", language_qa: "pending", translation: {} },
};

export default { version: 1, unit_id: "g1-ela-u2", source: "authored", partial: true, lessons: [lesson1] };
