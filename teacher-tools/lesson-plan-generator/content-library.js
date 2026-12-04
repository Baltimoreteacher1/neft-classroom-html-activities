/* =====================================================================
   Neft Teacher — Ready Lesson · General Content Library
   window.LPGContent

   Subject-neutral scaffold generator. Given a parsed source map + user
   fields, it produces the shared content shape (Do Now, worked example,
   guided + independent practice, exit ticket, vocabulary, misconceptions
   and a TWR writing block) written as starting points the teacher fills
   in from their own source. Nothing here is specific to one subject or
   grade, and nothing is computed or invented: the answer keys point back
   to the source.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- vocabulary (teacher-supplied terms get a sentence frame) ---------- */
  function vocabFor(terms) {
    return terms.map((t) => ({
      term: t,
      def: "student-friendly meaning of this term in this lesson",
      spanish: "",
      frame: `I can use "${t}" when I ___.`,
    }));
  }

  /* ---------- the scaffold ---------- */
  function genGeneric(map, fields) {
    const topic = fields.topic || map.title || "today's skill";
    const obj = map.objective || `apply ${topic}`;
    const frame = `I ___ because ___.`;
    const item = (level, stem) => ({
      level,
      q: stem,
      a: "Answer depends on your source: fill from the worked example.",
    });
    return {
      topicLabel: fields.course || "Your course",
      generic: true,
      doNow: [
        item("Access", `Warm-up: recall one fact you need for ${topic}.`),
        item("Grade-level", `Try one ${topic} task like the ones in your source.`),
        item("Stretch", `Explain, in words, the main idea behind ${topic}.`),
      ],
      worked: {
        problem: `Model one task directly from your source for: ${obj}.`,
        steps: [
          "State what the task asks.",
          "Show each step with the strategy from the lesson.",
          "Say what the result means.",
          "Check it makes sense.",
        ],
        thinkAloud: [
          "Name the strategy out loud as you choose it.",
          "Connect each step to the objective so students hear the reasoning.",
        ],
        commonMistake: `The most likely error for ${topic} (e.g., skipping a step or mixing up a key term).`,
        correction: "Clarify with a quick non-example, then re-model the correct step.",
      },
      guided: [1, 2, 3, 4].map((i) => ({
        q: `Guided task ${i}: a ${topic} task, gradually harder.`,
        a: "Use the worked-example steps.",
        prompt: "What strategy fits here?",
      })),
      collabTask: `Partners work one ${topic} task, then justify their answer to each other using the sentence frame "${frame}".`,
      independent: [1, 2, 3, 4, 5].map((i) => ({
        type: i === 5 ? "Error analysis" : i % 2 ? "Practice" : "Application",
        q: `Independent task ${i} on ${topic}.`,
        a: "From source / worked example.",
      })),
      exit: [
        { q: `Complete one ${topic} task.`, a: "From source." },
        { q: `Explain your thinking on that task.`, a: "(written response)" },
        {
          q: `Reflection: rate your confidence (1–4) and name what you still need.`,
          a: "(self-report)",
        },
      ],
      vocabTerms: map.vocabulary && map.vocabulary.length ? map.vocabulary.slice(0, 5) : [topic],
      misconceptions: [
        {
          error: `A common error students make with ${topic}.`,
          correction: "Address with a targeted non-example and re-teach.",
        },
      ],
    };
  }

  /* ---------- TWR writing block (Because / But / So + kernel) ---------- */
  function twrBlock(content, topic) {
    const t = topic || content.topicLabel || "this skill";
    return {
      kernel: `Write ONE complete sentence that states what you did to complete a task in ${t}.`,
      because: `My answer is correct because ___.`,
      but: `I thought the answer might be ___, but ___.`,
      so: `The evidence showed ___, so ___.`,
      explain: `Explain your thinking: How did you do it, and how do you know your answer makes sense?`,
      frames: [
        "First, I ___. Then, I ___. Finally, I ___.",
        "I knew to ___ because ___.",
        "My answer is ___ because ___.",
      ],
      wordBank: (content.vocabTerms || []).concat([
        "because",
        "so",
        "therefore",
        "first",
        "next",
        "finally",
      ]),
      expected: `A 2–3 sentence response that names the strategy, shows the steps in order, and justifies the answer using lesson vocabulary.`,
    };
  }

  /* ---------- public API ---------- */
  function build(map, fields) {
    const content = genGeneric(map, fields);
    content.domain = null;
    // Prefer vocabulary the teacher actually supplied.
    const terms =
      map.vocabulary && map.vocabulary.length ? map.vocabulary.slice(0, 6) : content.vocabTerms || [];
    content.vocab = vocabFor(terms);
    content.twr = twrBlock(content, fields.topic || map.title);
    return content;
  }

  window.LPGContent = { build, vocabFor };
})();
