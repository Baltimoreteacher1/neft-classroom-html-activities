// Activity builders for generated BCPSS lesson companions. Every activity is assembled from the unit's
// written lesson record (lesson-content/<unit>.mjs) and word cards. Deterministic: same record -> same lesson.

const hash = (s) => {
  let h = 2166136261;
  for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return h;
};
export const pick = (list, seed, n = 1) =>
  [...list]
    .map((item, i) => ({ item, k: hash(`${seed}:${i}`) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, n)
    .map((x) => x.item);
export const rotate = (list, by) =>
  list.length ? list.slice(by % list.length).concat(list.slice(0, by % list.length)) : list;
const q = (t) => `“${t}”`;
export const stripEnd = (s) =>
  String(s || "")
    .trim()
    .replace(/[.!?]+$/, "");
const lc1 = (s) => s.charAt(0).toLowerCase() + s.slice(1);
const blank = (sentence, term) => {
  const re = new RegExp(
    `\\b${term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:s|es|d|ed|ing)?\\b`,
    "i",
  );
  return re.test(sentence) ? sentence.replace(re, "_____") : null;
};

const SUPPORT = (l1, l2, l3) => ({ l1_2: l1, l3_4: l2, l5_6: l3 });

// ── Mentor sentence parts ────────────────────────────────────────────────────
const CONNECTORS =
  /^(?:because|so|since|but|and|after|before|when|while|if|then|although|unless|until|or)\b/i;

/** Names the job of each written sentence part: an opening idea, joining parts, and details. */
export function labelChunks(chunks) {
  return chunks.map((text, i) => {
    if (i > 0 && CONNECTORS.test(text))
      return { text, role: "Joins the next idea", tone: "connector" };
    if (i === 0) return { text, role: "Starts the idea", tone: "concept" };
    if (i === chunks.length - 1) return { text, role: "Finishes the idea", tone: "evidence" };
    return { text, role: "Adds a detail", tone: "precision" };
  });
}

// ── Activity builders ────────────────────────────────────────────────────────
/** cards: [{ prompt, answer, icon?, def?, example? }]; `def` and `example` feed the word popup. */
export function flashRetrieval(cards, title) {
  return {
    kind: "flash_retrieval",
    domain: "Vocabulary",
    title,
    mission: `Tap each word to see its picture and meaning. Then press Quiz me, say each answer out loud, and flip the card to check ${cards.length} words.`,
    grouping: "Partners",
    minutes: 4,
    tip: "Partners quiz each other; wrong answers are just 'not yet' and go back in the pile.",
    support: SUPPORT(
      "Point to the picture or icon and say the word with your partner.",
      "Answer in a full sentence, then flip the card to check.",
      "Define each word in your own words, then use an example to explain a unit idea.",
    ),
    payload: { cards },
  };
}

export function listenAndShow(items, title, firstTerm) {
  return {
    kind: "listen_and_show",
    domain: "Listening",
    title,
    mission: `Listen to each sentence, then tap the word it is about. Start with the one about ${q(firstTerm)}.`,
    grouping: "Solo",
    minutes: 5,
    tip: "Play each sentence twice; read it aloud slowly for the first listen if the audio is not available.",
    support: SUPPORT(
      "Listen once, tap, then listen again with the words showing.",
      "Listen, tap, and say the sentence back to a partner.",
      "Choose the clue word that supports your answer, then explain why another clue does not fit.",
    ),
    payload: { items },
  };
}

export function sentenceXray(mentor, title, ask) {
  return {
    kind: "sentence_xray",
    domain: "Reading",
    title,
    mission:
      "Look inside the sentence: every chunk has a job, so drag the chunks back into the right order.",
    grouping: "Whole Class",
    minutes: 5,
    tip: "Say each chunk's job out loud before students rebuild; have them point to the joining word.",
    support: SUPPORT(
      "Tap each colored chunk and listen to it.",
      "Rebuild the sentence, then name the job of each chunk.",
      "Rebuild it, then use its pattern in a new sentence that explains a unit idea.",
    ),
    payload: { text: mentor.text, chunks: mentor.chunks, ask },
  };
}

export function speakAndRecord({ prompt, frame, model, checklist }, title) {
  return {
    kind: "speak_and_record",
    domain: "Speaking",
    title,
    mission: "Say your answer out loud, record it, listen back, and check it against the list.",
    grouping: "Solo",
    minutes: 5,
    tip: "Recordings stay on the student's device; ask a partner to listen for one item from the checklist.",
    support: SUPPORT(
      "Say one sentence with the frame and the word bank.",
      "Say two connected sentences and use one joining word.",
      "Say three connected sentences, vary your linking words, and support your idea with a reason or evidence.",
    ),
    payload: { prompt, frame, model, checklist },
  };
}

export function exitCheck(items, canDo, title) {
  return {
    kind: "exit_check",
    domain: "Vocabulary",
    title,
    mission: "Answer the questions, then tell us how confident you feel about today's goal.",
    grouping: "Solo",
    minutes: 3,
    tip: "Collect the can-do ratings; students who choose 'with help' meet you at the next small-group time.",
    support: SUPPORT(
      "Listen to each question with the audio button, then tap an answer.",
      "Read each question, tap an answer, and read the reason.",
      "Answer each question, check the reason, revise any error, then rate your confidence.",
    ),
    payload: { can_do: canDo, items },
  };
}

export function pointAndSay(items, title) {
  return {
    kind: "point_and_say",
    domain: "Vocabulary",
    title,
    mission: `Look at each picture clue, point to it, and say the word with the audio. You will meet ${items.length} words.`,
    grouping: "Partners",
    minutes: 5,
    tip: "No reading is needed: show the cue, say the word, and let the student repeat it.",
    support: SUPPORT(
      "Point and say one word at a time.",
      "Point, say the word, and say the whole sentence.",
      "Use the word in a new sentence and explain how its context shows the meaning.",
    ),
    payload: { items },
  };
}

export function tprCards(items, title) {
  return {
    kind: "tpr_cards",
    domain: "Listening",
    title,
    mission: "Listen to each command and show it with your body or an object.",
    grouping: "Whole Class",
    minutes: 4,
    tip: "Model each action first, then give the command without modeling.",
    support: SUPPORT(
      "Copy the action with a partner.",
      "Do the action on your own.",
      "Give a partner the command, then explain how the action matches its meaning.",
    ),
    payload: { items },
  };
}

export function homeLanguageBridge(items, title) {
  return {
    kind: "home_language_bridge",
    domain: "Vocabulary",
    title,
    mission:
      "Say each word in English and in your home language, then tell a partner how the two words are alike.",
    grouping: "Partners",
    minutes: 4,
    tip: "Invite students to add words in any language; Spanish glosses are drafts that no fluent reviewer has checked yet.",
    support: SUPPORT(
      "Say both words with your partner.",
      "Say both words and one way they are alike or different.",
      "Use both words in a sentence in each language, then compare how they work in context.",
    ),
    payload: { items },
  };
}

const FALSE_FRIEND_RE = /false friend|careful|do not confuse|not the same|means .* not/i;
const COGNATE_RE = /cognate|true cognates|same root|share a (latin )?root/i;

export function cognateStatusOf(v) {
  const note = String(v.es_note || "");
  if (FALSE_FRIEND_RE.test(note)) return "false_friend";
  if (COGNATE_RE.test(note) && !/\bnot a cognate\b|\bno exact cognate\b/i.test(note)) return "true";
  return "none";
}

export function cognateDetective(items, title) {
  return {
    kind: "cognate_detective",
    domain: "Vocabulary",
    title,
    mission:
      "Say each English and Spanish word pair, then sort them into true cognate, false friend, or no look-alike.",
    grouping: "Partners",
    minutes: 4,
    tip: "Say each pair aloud first, and let students decide before you show the answer.",
    support: SUPPORT(
      "Say both words and listen for the same sounds.",
      "Sort the pairs and read the reason for each answer.",
      "Sort the pairs, cite a word clue for each choice, then use two English words to explain an idea.",
    ),
    payload: { items },
  };
}

const ENDINGS = [
  "ed",
  "ing",
  "er",
  "or",
  "ly",
  "ful",
  "less",
  "ness",
  "ment",
  "ion",
  "al",
  "able",
  "ity",
  "ist",
  "ism",
  "ship",
  "hood",
  "ous",
  "y",
];
/** Words that only look like a base word plus an ending or beginning. */
const NOT_PARTS = new Set(["republic", "treaty"]);
const BEGINNINGS = ["re", "un", "dis", "in", "im", "non", "pre", "mis", "sub", "over", "inter"];

/** Words from a word family that split cleanly into another real word of that family plus one beginning or ending. */
export function wordPartItems(vocab, max = 4) {
  const items = [];
  for (const v of vocab) {
    const family = [...new Set([v.term, ...(v.family || [])])].filter((w) => /^[a-z]+$/i.test(w));
    for (const word of family) {
      if (items.length >= max) return items;
      const base = family.find(
        (b) =>
          b !== word &&
          b.length >= 3 &&
          ((word.startsWith(b) && ENDINGS.includes(word.slice(b.length))) ||
            (word.endsWith(b) && BEGINNINGS.includes(word.slice(0, -b.length)))),
      );
      if (!base || NOT_PARTS.has(word) || items.some((x) => x.word === word || x.base === base))
        continue;
      const parts = word.startsWith(base)
        ? [base, word.slice(base.length)]
        : [word.slice(0, -base.length), base];
      const def = stripEnd(v.def);
      items.push({
        base,
        word,
        parts,
        meaning: word === v.term ? def : `in the “${v.term}” word family. “${v.term}” means ${def}`,
      });
    }
  }
  return items;
}

export function morphLab(items, title) {
  return {
    kind: "morph_lab",
    domain: "Vocabulary",
    title,
    mission: `Build ${items.length} words from their parts, starting with ${q(items[0].word)}, and read what each word means.`,
    grouping: "Partners",
    minutes: 6,
    tip: "Ask students which part carries the core meaning and which part changes the ending or adds a prefix.",
    support: SUPPORT(
      "Say each word part out loud before you place it in order.",
      "Build each word, then tell a partner what the parts mean together.",
      "Build each word, explain how its parts shape meaning, then make a related word and compare.",
    ),
    payload: { items },
  };
}

export function paragraphBuilder({ klu, slots, connectors, checklist, model }, title) {
  return {
    kind: "paragraph_builder",
    domain: "Writing",
    title,
    mission: `Fill each part of the ${klu} organizer, join your ideas with ${q(connectors[0])} and ${q(connectors[1])}, and check your paragraph.`,
    grouping: "Solo",
    minutes: 5,
    klu,
    tip: "Have students read their joined paragraph aloud to a partner before checking the boxes.",
    support: SUPPORT(
      "Use the frame starter in each box and finish it with words from today's lesson.",
      "Fill all parts and connect two ideas with a joining word.",
      "Write a connected paragraph, vary your linking words, and support its main idea with a specific example or reason.",
    ),
    payload: { klu, slots, connectors, checklist, model },
  };
}

export function escapeLocksFor(studio, seq) {
  const letters = ["A", "B", "C"];
  const vocab = rotate(studio.vocab, seq);
  const locks = [];
  for (let i = 0; i < Math.min(6, vocab.length); i++) {
    const v = vocab[i];
    const wrong = pick(
      studio.vocab.filter((o) => o.term !== v.term),
      `esc:${seq}:${i}:${v.term}`,
      2,
    ).map((o) => o.term);
    const options = pick([v.term, ...wrong], `escpos:${seq}:${i}`, 3);
    const answer = options.indexOf(v.term);
    const gap = i % 2 === 1 ? blank(v.example, v.term) : null;
    locks.push({
      title: `Lock ${i + 1}: ${v.term}`,
      q: gap
        ? `Which word unlocks the sentence? ${gap}`
        : `Which word means: ${stripEnd(lc1(v.def))}?`,
      options,
      answer,
      why: `${q(v.term)} means ${stripEnd(lc1(v.def))}.`,
      code: `${letters[answer]}${i + 1}`,
    });
  }
  return locks;
}

export function missionEscape({ locks, certificate }, title) {
  return {
    kind: "mission_escape",
    domain: "Game",
    title,
    mission: `Solve all ${locks.length} unit locks, starting with ${q(locks[0].title)}, to unlock your ${certificate.badge} certificate.`,
    grouping: "Partners",
    minutes: 8,
    tip: "Partners solve each lock together and read the reason aloud before moving to the next lock; print the certificate at the end.",
    support: SUPPORT(
      "Listen to each lock clue with the audio button and use the Hint button if you need to narrow the choices.",
      "Read each lock clue, explain why your choice fits, and record the vault code.",
      "Solve each lock, cite a clue that supports your choice, then explain how the words answer the unit's big question.",
    ),
    payload: { locks, certificate },
  };
}

// ---------- lesson games ----------
export const secretWord = (payload, title) => ({
  kind: "secret_word",
  domain: "Speaking",
  title,
  mission: "Describe a secret word without saying it. Your partner finds it on the board.",
  grouping: "Partners",
  minutes: 5,
  tip: "Whole class: one student sits with their back to the board, and the class gives the clues.",
  materials: [],
  support: {
    l1_2: "Point, act, or draw your clue. Then say one word about it.",
    l3_4: "Give your clue in a full sentence.",
    l5_6: "Give two clues that do not use any word from the meaning on the card.",
  },
  payload,
});

export const talkDice = (payload, title) => ({
  kind: "talk_dice",
  domain: "Speaking",
  title,
  mission: "Roll a word and a job. Say a sentence that does the job, then answer the big question.",
  grouping: "Partners",
  minutes: 5,
  tip: "Project the cubes for a class round: pairs whisper a sentence first, then two pairs share.",
  materials: [],
  support: {
    l1_2: "Finish the sentence starter with one word or a picture.",
    l3_4: "Finish the starter and add “because.”",
    l5_6: "Say it without the starter, then ask your partner a question.",
  },
  payload,
});

export const sentenceBridge = (mentor, title, ask) => ({
  kind: "sentence_bridge",
  domain: "Reading",
  title,
  mission: "Put the planks in order so the walker can cross the river.",
  grouping: "Partners",
  minutes: 5,
  tip: "When the walker stops, have partners read the planks aloud up to that point before they move one.",
  materials: [],
  support: {
    l1_2: "Find the plank with the capital letter and the plank with the period first.",
    l3_4: "Build the sentence, then read it aloud to check it.",
    l5_6: "Build it, then change two planks and keep the sentence true.",
  },
  payload: { text: mentor.text, chunks: mentor.chunks, ask },
});

export const pictureReveal = (payload, title) => ({
  kind: "picture_reveal",
  domain: "Listening",
  title,
  mission: "Listen to each clue, watch the tiles open, and guess the picture.",
  grouping: "Partners",
  minutes: 5,
  tip: "Ask for a guess and a reason after the first clue, when only a few tiles are open.",
  materials: ["Device with sound, or read the clues aloud"],
  support: {
    l1_2: "Listen twice. Point to a word you think it could be.",
    l3_4: "Say “I think it is ___ because I heard ___.”",
    l5_6: "Try to name it after one clue, and say which words you can rule out.",
  },
  payload,
});
