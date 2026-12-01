// Writing Lab steps: Mentor Sentence Lab (feature 8) and Sentence Gym (feature 9).
// Same conventions as wl-steps-a.js/wl-steps-b.js: h/feedback/textBox/save/get/markDone from wl-core.js,
// one card per authored/real data item, feedback via a live-region <p>, never blocking the student.
import { feedback, get, h, lessonTag, markDone, save, speakBtn, textBox, wl } from "./wl-core.js";
import { checkParallelSentence, scoreColorCoding } from "./wl-mentor-sentence.js";
import {
  RUNGS,
  checkAddReason,
  checkAddUnit,
  checkCombine,
  startingRung,
} from "./wl-sentence-gym.js";

// ---------- Mentor Sentence Lab ----------
const CATEGORIES = [
  { token: "concept", label: "The goal" },
  { token: "precision", label: "The strategy" },
  { token: "connector", label: "The reason signal" },
  { token: "evidence", label: "The proof" },
];

export function stepMentor(root) {
  const m = wl.connections?.mentor_sentence_unpacking;
  if (!m?.chunks?.length) {
    root.append(h("p", { class: "wl-field__hint" }, "This unit has no mentor sentence yet."));
    return;
  }
  root.append(
    h(
      "div",
      { class: "wl-item__top" },
      h("p", { class: "wl-kernel wl-kernel--big" }, m.mentor_sentence),
      speakBtn(m.mentor_sentence, "Hear the mentor sentence"),
    ),
  );
  const saved = get("mentor").taps || {};
  const chunkFb = feedback();
  m.chunks.forEach((c, i) => {
    const card = h(
      "section",
      { class: "wl-item wl-mentor-chunk" },
      h("p", { class: "wl-item__q" }, c.text),
      h("p", { class: "wl-field__hint" }, c.student_question),
    );
    const row = h("div", {
      class: "wl-choices",
      role: "group",
      "aria-label": `Category for part ${i + 1}`,
    });
    for (const cat of CATEGORIES) {
      const b = h(
        "button",
        {
          type: "button",
          class: "st-chip wl-choice",
          "aria-pressed": String(saved[i] === cat.token),
        },
        cat.label,
      );
      if (saved[i] === cat.token)
        b.classList.add(cat.token === c.color_token ? "st-chip--ok" : "st-chip--no");
      b.addEventListener("click", () => {
        saved[i] = cat.token;
        save("mentor", { taps: saved });
        for (const btn of row.children) {
          btn.setAttribute("aria-pressed", "false");
          btn.classList.remove("st-chip--ok", "st-chip--no");
        }
        b.setAttribute("aria-pressed", "true");
        const correct = cat.token === c.color_token;
        b.classList.add(correct ? "st-chip--ok" : "st-chip--no");
        const score = scoreColorCoding(
          m.chunks,
          m.chunks.map((_, j) => saved[j]),
        );
        chunkFb.set(
          correct
            ? score.correct === score.total
              ? "All four parts tapped correctly! Now build your own sentence below."
              : `Yes — that part is ${cat.label.toLowerCase()}.`
            : `Not quite. Read the question again: "${c.student_question}"`,
          correct ? "ok" : "no",
        );
      });
      row.append(b);
    }
    card.append(row);
    root.append(card);
  });
  root.append(chunkFb);

  const parallelFb = feedback();
  const connectorChunk = m.chunks.find((c) => c.color_token === "connector");
  root.append(
    h(
      "h3",
      { class: "wl-sub" },
      "Now write your own sentence about new content, built the same way.",
    ),
    textBox({
      section: "mentor",
      field: "parallel",
      label: "My parallel sentence",
      hint: `Use a reason word like "${connectorChunk?.text || "because"}" — do not copy the mentor sentence.`,
      rows: 2,
      onInput: (v) => {
        const r = checkParallelSentence(v, m);
        if (r.ok)
          return parallelFb.set(
            "Good — your sentence follows the same pattern with new content.",
            "ok",
          );
        const MSG = {
          "too-similar": "This is too close to the mentor sentence. Write about different content.",
          "no-reason-signal": "Add a reason word, like because, since or so.",
          "too-few-parts": "Add more parts to your sentence — a goal, a strategy and a reason.",
        };
        if (MSG[r.issue]) parallelFb.set(MSG[r.issue], "hint");
      },
    }),
    parallelFb,
  );
  markDone("mentor");
}

// ---------- Sentence Gym ----------
const RUNG_LABEL = {
  combine: "Combine the two sentences",
  "add-reason": "Add a reason",
  "add-unit": "Add a measurement unit",
};
const RUNG_ISSUE_MSG = {
  empty: "",
  "no-connector": "Use one of this unit's connecting words to join them.",
  "lost-content": "Keep the meaning of both sentences — don't change the topic.",
  "no-reason-word": "Add a reason word, like because, since or so.",
  "no-number": "Add a number to your sentence.",
  "no-unit-word": "Add a measurement word, like centimeters or square centimeters.",
};
const fieldFor = (pairIdx, rungIdx) => `p${pairIdx}r${rungIdx}`;

/** A deterministic starting sentence for a band that skips the combine rung (Stretch) — built from the unit's
 * own connector, never invented content. */
function seedCombined(a, b, connectors) {
  const c = connectors[0] || "because";
  const first = String(a.sentence || "").replace(/[.!?]\s*$/, "");
  const rest = String(b.sentence || "").replace(/^([A-Z])/, (m) => m.toLowerCase());
  return `${first} ${c} ${rest}`;
}

export function stepGym(root) {
  const connectors = wl.studio?.connectors || [];
  const notes = wl.w.notes || [];
  const pairs = [];
  for (let i = 0; i + 1 < notes.length && pairs.length < 2; i += 2)
    pairs.push([notes[i], notes[i + 1]]);
  if (!pairs.length || !connectors.length) {
    root.append(
      h(
        "p",
        { class: "wl-field__hint" },
        "This unit does not have enough source sentences or connectors for Sentence Gym yet.",
      ),
    );
    return;
  }
  root.append(
    h(
      "p",
      { class: "wl-rule" },
      `Use one of this unit's connecting words: ${connectors.join(", ")}.`,
    ),
  );
  const start = startingRung(wl.level);
  pairs.forEach(([a, b], i) => {
    const card = h(
      "section",
      { class: "wl-item wl-gym" },
      h(
        "div",
        { class: "wl-item__top" },
        h("p", { class: "wl-kernel" }, a.sentence),
        h("p", { class: "wl-kernel" }, b.sentence),
      ),
    );
    if (start > 0) {
      const seeded = seedCombined(a, b, connectors);
      save("gym", { [fieldFor(i, 0)]: get("gym")[fieldFor(i, 0)] || seeded });
      card.append(
        h("p", { class: "wl-field__hint" }, "Starting sentence:"),
        h("p", { class: "wl-kernel" }, get("gym")[fieldFor(i, 0)]),
      );
    }
    RUNGS.forEach((rung, rungIdx) => {
      if (rungIdx < start) return;
      const fb = feedback();
      const check =
        rung === "combine"
          ? (v) => checkCombine(a.sentence, b.sentence, v, connectors)
          : (v) => check_(rung, fieldFor(i, rungIdx - 1), v);
      function check_(r, priorField, v) {
        const prior = get("gym")[priorField] || "";
        return r === "add-reason" ? checkAddReason(prior, v) : checkAddUnit(prior, v);
      }
      card.append(
        textBox({
          section: "gym",
          field: fieldFor(i, rungIdx),
          label: RUNG_LABEL[rung],
          rows: 2,
          onInput: (v) => {
            const r = check(v);
            fb.set(
              r.ok
                ? "Good — you kept the meaning and did the job."
                : RUNG_ISSUE_MSG[r.issue] || "Try again.",
              r.ok ? "ok" : "hint",
            );
          },
        }),
        fb,
      );
    });
    root.append(card);
  });
  markDone("gym");
}
